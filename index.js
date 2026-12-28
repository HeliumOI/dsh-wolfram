/**
 * @local/dsh-wolfram — Wolfram Engine mathematics for DeepSeek Harness.
 *
 * A bundle that registers the `wolfram` tool, the routing guidance that tells
 * the model when to reach for it, a per-step nudge for demanding math problems,
 * the wolfram-math skill, and a settings page. The only `@deepseek-ai/*` import
 * is the declared Schemastery dependency used by the exported Config; every
 * other capability arrives through the injected `ctx` services.
 *
 * @module @local/dsh-wolfram
 */

import { cacheKey, createCache } from './lib/cache.js'
import { DEFAULTS, plainConfig, readConfigValue, resolveConfig } from './lib/config.js'
import { bindNudger } from './lib/detect.js'
import { runWolfram } from './lib/executor.js'
import { presentCall, renderResult } from './lib/render.js'
import { Config } from './lib/schema.js'
import { bindSkill } from './lib/skill.js'

export { Config }

/** Cordis plugin name used by loader diagnostics. */
export const name = 'wolfram-math'

/** Services this plugin registers into. */
export const inject = ['tools', 'systemPrompt']

/**
 * Model-facing routing guidance; the parameters themselves are documented on the schema.
 */
const GUIDANCE = 'wolfram evaluates one Wolfram Language expression in a local Wolfram Engine kernel '
  + 'and returns InputForm plus LaTeX. Call it before answering when the work is exact symbolic '
  + 'mathematics (integrals, sums and series, limits, derivatives, differential equations, '
  + 'polynomial algebra, determinants, eigenvalues), when the numbers are large or precision '
  + 'matters, or when a derivation has several steps and a mistake would be costly. State '
  + 'assumptions explicitly (Assumptions -> a > 0); the kernel reports unresolved conditions as '
  + 'messages instead of guessing. Do the arithmetic you can do reliably yourself without a call, '
  + 'and never present a kernel result you did not receive.'

/** Tool description: behavior and boundaries, not implementation. */
const TOOL_DESCRIPTION = 'Evaluate one Wolfram Language expression in a local Wolfram Engine kernel and '
  + 'return its exact InputForm and LaTeX. Use it for exact symbolic math, large or stiff systems, '
  + 'high-precision numerics, and any derivation where a hand calculation could slip. Pass one '
  + 'expression; sequence steps with ";" or wrap them in Module. Not for plotting, file or network '
  + 'I/O, or shell commands.'

/**
 * Statuses worth reusing. A timeout or a crash is excluded on purpose: repeating
 * the call is the natural next step and must reach the kernel again.
 */
const CACHEABLE_STATUSES = new Set(['ok', 'syntax', 'failed'])

/**
 * The tool's declarative deadline. It is a fixed ceiling above the largest
 * configurable kernel budget (600 s) plus launch overhead, so changing
 * `timeoutMs` in the settings page never leaves the tool's outer deadline
 * shorter than the new budget. `execute` enforces the configured budget itself.
 */
const TOOL_TIMEOUT_MS = 630_000

/**
 * Read one runtime setting, falling back to the shipped default when a caller
 * (or an older in-memory Config shape) omitted a field.
 *
 * @param config - the plugin Config, possibly holding volatile references.
 * @param key - one of the plugin's config fields.
 * @returns the current value, or its default.
 */
function setting(config, key) {
  const value = readConfigValue(config?.[key])
  return value === undefined ? DEFAULTS[key] : value
}

/**
 * Build the tool definition. The parameters are plain JSON Schema: the registry
 * validates only `output.schema`, so no `defineTool` import is needed.
 *
 * The definition is created once per plugin instance. It reads the current
 * settings at each call, so a live settings change applies without replacing the
 * registered definition.
 *
 * @param config - the plugin Config holding volatile references.
 * @param cacheHolder - mutable holder for the current cache instance.
 * @param sandbox - holder for the optional sandbox binding installed by `apply`.
 * @returns a registry-ready tool definition.
 */
function toolDefinition(config, cacheHolder, sandbox) {
  return {
    name: 'wolfram',
    description: TOOL_DESCRIPTION,
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['code'],
      properties: {
        code: {
          type: 'string',
          description: 'One Wolfram Language expression, e.g. "Integrate[Exp[-x^2], {x, 0, Infinity}]". '
            + 'Use ";" or Module to sequence several steps; the last value is returned.',
        },
        timeoutSec: {
          type: 'number',
          description: 'Wall-clock budget for the kernel in seconds. Defaults to timeoutMs and is capped by it.',
        },
        label: {
          type: 'string',
          description: 'Short human label for the call card, e.g. "Gaussian integral".',
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['status', 'inputForm', 'tex', 'messages', 'elapsedMs'],
        properties: {
          status: { type: 'string' },
          inputForm: { type: 'string' },
          tex: { type: 'string' },
          messages: { type: 'array', items: { type: 'string' } },
          elapsedMs: { type: 'number' },
          wallMs: { type: 'number' },
          sandboxed: { type: 'boolean' },
          truncated: { type: 'boolean' },
          cached: { type: 'boolean' },
          detail: { type: 'string' },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderResult(_args, value) }],
    },
    // Declarative only: the registry never enforces it. `execute` enforces the
    // configured budget itself and keeps the engine's start-up grace inside it.
    timeoutMs: TOOL_TIMEOUT_MS,
    // Reads no process state; concurrent calls are bounded by `maxConcurrent`.
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      let cfg
      try {
        cfg = resolveConfig(plainConfig(config))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return {
          status: 'crashed',
          inputForm: '',
          tex: '',
          messages: [],
          elapsedMs: 0,
          wallMs: 0,
          sandboxed: false,
          truncated: false,
          detail: `configuration error: ${message}`,
        }
      }

      // Normalize the timeout so an omitted `timeoutSec` and an explicit value
      // equal to the current deployment budget share one cache entry.
      const effectiveTimeout = Number.isFinite(args?.timeoutSec)
        ? Math.floor(args.timeoutSec)
        : Math.floor(cfg.timeoutMs / 1000)
      const key = cacheKey(args?.code, effectiveTimeout)
      if (cfg.enableCache && typeof args?.code === 'string') {
        const hit = cacheHolder.current.get(key)
        if (hit !== undefined) return { ...hit, cached: true }
      }
      // The policy is per call, so the confiner is bound to this call's session.
      const binding = sandbox.current
      const confiner = binding === undefined
        ? undefined
        : (argv, signal) => binding.confine(argv, signal, exec?.agent?.session)
      const value = await runWolfram(args, cfg, exec?.signal, confiner)
      if (cfg.enableCache && CACHEABLE_STATUSES.has(value.status)) cacheHolder.current.set(key, value)
      return value
    },
    presentCall,
  }
}

/**
 * Register the plugin's contributions. Everything is registered on this context
 * and disposed with it.
 *
 * The plugin's Config fields are volatile. DSH's settings service updates those
 * references in place and emits `loader/volatile-update`; this function reads
 * the references at each operation and reconciles the registrations whose
 * presence depends on a setting. A missing or invalid kernel path does not stop
 * activation: the tool reports the configuration error per call, and the
 * settings page stays reachable so it can be corrected there.
 *
 * @param ctx - plugin context carrying `tools` and `systemPrompt`.
 * @param rawConfig - the bundle row's schema-resolved Config (volatile refs).
 * @returns cleanup for every registration made here.
 */
export function apply(ctx, rawConfig) {
  const config = rawConfig ?? {}
  const cacheHolder = {
    current: createCache({
      maxEntries: setting(config, 'cacheMaxEntries'),
      ttlMs: setting(config, 'cacheTtlMs'),
    }),
  }
  let cacheShape = `${setting(config, 'cacheMaxEntries')}:${setting(config, 'cacheTtlMs')}`
  /** Holds the optional sandbox binding; undefined when the profile has none. */
  const sandbox = { current: undefined }

  let toolDispose
  let guidanceDispose
  let nudgeDispose
  let skillDispose
  let skillBound = false

  const tool = toolDefinition(config, cacheHolder, sandbox)

  /** @returns the current nudge threshold, read at each pre-step. */
  const nudgerConfig = {
    get nudgeThreshold() {
      return setting(config, 'nudgeThreshold')
    },
  }

  function disposeTool() {
    const dispose = toolDispose
    toolDispose = undefined
    try {
      dispose?.()
    } catch {
      // A disposer that already unwound must not block the others.
    }
  }

  function disposeGuidance() {
    const dispose = guidanceDispose
    guidanceDispose = undefined
    try {
      dispose?.()
    } catch {
      // Already gone.
    }
  }

  function disposeNudge() {
    const dispose = nudgeDispose
    nudgeDispose = undefined
    try {
      dispose?.()
    } catch {
      // Already gone.
    }
  }

  function disposeSkill() {
    const dispose = skillDispose
    skillDispose = undefined
    skillBound = false
    try {
      dispose?.()
    } catch {
      // Already gone.
    }
  }

  function bindGuidance() {
    if (guidanceDispose !== undefined) return
    guidanceDispose = ctx.systemPrompt.section({
      name: 'tool:wolfram',
      order: 120,
      // getRegistration resolves visibility without depending on the selected
      // tool root, so the probe also works under a PTC root where `get()`
      // exposes only `run_code`. Empty when a restriction hides the tool, so
      // guidance never advertises a capability this agent cannot call.
      text: ({ scope }) => (ctx.tools.getRegistration('wolfram', scope) === undefined ? '' : GUIDANCE),
    })
  }

  function bindNudge() {
    if (nudgeDispose !== undefined) return
    nudgeDispose = bindNudger(ctx, nudgerConfig)
  }

  function bindSkillOnce() {
    if (skillBound) return
    const dispose = bindSkill(ctx)
    if (dispose !== undefined) {
      skillDispose = dispose
      skillBound = true
    }
  }

  /**
   * Read the current settings and make the live registrations match. A tool,
   * guidance, or nudge that should be absent is unregistered; one that should
   * be present is registered. Cache sizing is rebuilt only when the size or TTL
   * changes, because those values are fixed at cache construction.
   */
  function reconcile() {
    const enableTool = setting(config, 'enableTool')
    const autoNudge = setting(config, 'autoNudge')
    const guidance = setting(config, 'guidance')

    if (enableTool) {
      if (toolDispose === undefined) toolDispose = ctx.tools.register(tool)
    } else {
      // Guidance points at the tool; withdraw it first.
      disposeGuidance()
      disposeTool()
    }

    if (enableTool && guidance) bindGuidance()
    else disposeGuidance()

    if (enableTool && autoNudge !== 'off') bindNudge()
    else disposeNudge()

    if (setting(config, 'enableSkill')) bindSkillOnce()
    else disposeSkill()

    const maxEntries = setting(config, 'cacheMaxEntries')
    const ttlMs = setting(config, 'cacheTtlMs')
    const shape = `${maxEntries}:${ttlMs}`
    if (shape !== cacheShape) {
      cacheHolder.current = createCache({ maxEntries, ttlMs })
      cacheShape = shape
    }
    if (setting(config, 'enableCache') !== true) cacheHolder.current.clear()
  }

  // Probe once at activation so the automatic discovery is visible in the log
  // and a working installation is known before the first tool call. Failure is
  // not fatal: the tool reports it per call and the settings page stays usable.
  try {
    resolveConfig(plainConfig(config))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    ctx.logger?.warn?.(`wolfram-math: ${message}`)
  }

  reconcile()

  // Optional services: a profile without a sandbox still gets the tool. When they
  // are present, a confined session's policy decides whether the kernel runs
  // wrapped. The binding is always installed; `sandbox: off` is applied per call.
  if (typeof ctx.inject === 'function') {
    ctx.inject(['sandbox', 'sandboxPolicy'], (scoped) => {
      sandbox.current = {
        async confine(argv, signal, session) {
          const policy = scoped.sandboxPolicy.resolve({ session })
          if (policy.mode === 'danger-full-access') {
            return { argv, sandboxed: false, denialSignatures: [] }
          }
          const confined = await scoped.sandbox.confine(argv, policy, signal)
          return {
            argv: confined.argv,
            sandboxed: true,
            denialSignatures: Array.isArray(confined.denialSignatures) ? confined.denialSignatures : [],
          }
        },
      }
      return () => {
        sandbox.current = undefined
      }
    })
  }

  // The client page is the plugin's own configuration surface. Marking the form
  // as having a custom page keeps a future schema-generated page from being added
  // next to it. This is optional: older or stripped compositions lack settings.
  if (typeof ctx.inject === 'function' && ctx.fiber !== undefined) {
    ctx.inject(['settings'], (scoped) => scoped.effect(
      () => scoped.settings.configure({ auto: false }, ctx.fiber),
      'wolfram-math: custom settings page',
    ))
  }

  const offVolatile = ctx.on?.('loader/volatile-update', () => {
    try {
      reconcile()
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      ctx.logger?.warn?.(`wolfram-math: applying the changed settings failed: ${message}`)
    }
  })

  return () => {
    try {
      offVolatile?.()
    } catch {
      // Already gone.
    }
    disposeGuidance()
    disposeNudge()
    disposeSkill()
    disposeTool()
    sandbox.current = undefined
    cacheHolder.current.clear()
  }
}
