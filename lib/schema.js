/**
 * The editable Config for @local/dsh-wolfram.
 *
 * Every field is volatile: DSH's settings service projects the fields into the
 * plugin's form, and an accepted write updates the running references instead
 * of remounting the plugin. `apply` reads the references at each operation and
 * reconciles the registrations whose presence depends on a setting.
 *
 * This is the plugin's only `@deepseek-ai/*` import. The schema package is a
 * declared dependency so a profile-linked directory resolves it from its own
 * node_modules; all other DSH capabilities still arrive through `ctx`.
 *
 * @module @local/dsh-wolfram/lib/schema
 */

import Schema from '@deepseek-ai/schemastery'

import { DEFAULTS, detectWolframKernel } from './config.js'

/**
 * Read-only metadata for the form's "auto-detected kernel" line. The value is
 * computed once when the Host module loads; a tool call still resolves the
 * path again, so a later installation is picked up without a settings save.
 */
const detectedKernel = detectWolframKernel()

/** DSH configuration schema and settings-page field definitions. */
export const Config = Schema.object({
  kernelPath: Schema.string()
    .description('Absolute path to wolfram.exe. Leave empty to auto-detect the newest Wolfram installation.')
    .extra('detectedKernel', detectedKernel ?? '')
    .volatile(),
  wolframscriptPath: Schema.string()
    .description('Optional wolframscript.exe used to locate the kernel beside it when kernelPath is empty.')
    .volatile(),
  timeoutMs: Schema.number().step(1).min(1_000).max(600_000)
    .default(DEFAULTS.timeoutMs)
    .description('Default and maximum kernel budget per call, in milliseconds.')
    .volatile(),
  maxOutputChars: Schema.number().step(1).min(500).max(100_000)
    .default(DEFAULTS.maxOutputChars)
    .description('Maximum length of the InputForm returned to the model.')
    .volatile(),
  maxConcurrent: Schema.number().step(1).min(1).max(8)
    .default(DEFAULTS.maxConcurrent)
    .description('Maximum number of kernels running at once.')
    .volatile(),
  autoNudge: Schema.union(['off', 'heuristic', 'model'])
    .default(DEFAULTS.autoNudge)
    .description('Per-step nudge mode. "model" is reserved and currently behaves like "heuristic".')
    .volatile(),
  nudgeThreshold: Schema.number().step(1).min(0).max(50)
    .default(DEFAULTS.nudgeThreshold)
    .description('Minimum detector score required to add the nudge.')
    .volatile(),
  enableTool: Schema.boolean()
    .default(DEFAULTS.enableTool)
    .description('Register the wolfram tool and its guidance.')
    .volatile(),
  guidance: Schema.boolean()
    .default(DEFAULTS.guidance)
    .description('Show the routing guidance while the wolfram tool is registered.')
    .volatile(),
  enableSkill: Schema.boolean()
    .default(DEFAULTS.enableSkill)
    .description('Register the bundled wolfram-math skill.')
    .volatile(),
  enableCache: Schema.boolean()
    .default(DEFAULTS.enableCache)
    .description('Reuse an identical recent answer within the cache lifetime.')
    .volatile(),
  sandbox: Schema.union(['auto', 'off'])
    .default(DEFAULTS.sandbox)
    .description('auto follows the session sandbox policy; off always runs the kernel unconfined.')
    .volatile(),
  cacheMaxEntries: Schema.number().step(1).min(1).max(200)
    .default(DEFAULTS.cacheMaxEntries)
    .description('Maximum number of cached answers.')
    .volatile(),
  cacheTtlMs: Schema.number().step(1).min(1_000).max(86_400_000)
    .default(DEFAULTS.cacheTtlMs)
    .description('How long a cached answer stays reusable, in milliseconds.')
    .volatile(),
  denyPatterns: Schema.array(Schema.string())
    .default([...DEFAULTS.denyPatterns])
    .description('Substrings refused before a kernel starts. Advisory only, not a security boundary.')
    .volatile(),
})
