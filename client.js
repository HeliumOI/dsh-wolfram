/**
 * Browser half of the Wolfram math plugin: the settings page shown on the
 * Plugins page and in Settings.
 *
 * It registers a `plugins.row.config` entry for `@local/dsh-wolfram#wolfram-math`
 * and a `settings.section` entry, both edited through the shared configForms
 * service. The page stages every field and writes one atomic mutation on Save;
 * the Host validates the full Config and updates the running volatile references.
 *
 * Written in the client module loader's lazy-CJS factory format so the bundle
 * needs no build step. React comes from the browser module table.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-wolfram',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PACKAGE = '@local/dsh-wolfram'
    const ROW_ID = 'wolfram-math'
    const ENTRY_ID = 'wolfram-math'
    const NS = 'wolframSettings'
    /** Read-only detection facts carried in the kernelPath schema metadata. */
    let detection = { known: false, path: '' }

    const EN = {
      title: 'Wolfram math',
      summary: 'Wolfram Engine evaluation with settings for the kernel, nudge, cache, and sandbox.',
      intro: 'Evaluate Wolfram Language in a local Wolfram Engine kernel. The plugin detects the newest installed engine automatically; leave the paths empty to use it.',
      kernelSection: 'Kernel',
      kernelPath: 'Kernel path',
      kernelPathHint: 'Absolute path to wolfram.exe. Leave it empty to auto-detect the newest Wolfram Engine or Mathematica installation.',
      wolframscriptPath: 'Launcher path',
      wolframscriptPathHint: 'Optional wolframscript.exe. Used only to locate the kernel beside it when Kernel path is empty.',
      autoPlaceholder: 'Auto-detect',
      autoDetected: 'Auto-detected kernel (used when Kernel path is empty):',
      autoDetectedNone: 'Auto-detection currently finds no Wolfram installation.',
      toolSection: 'Tool and guidance',
      enableTool: 'Enable the wolfram tool',
      enableToolHint: 'When off, the tool, guidance, and nudge are unregistered. The settings page remains available.',
      guidance: 'Add routing guidance',
      guidanceHint: 'Show the system-prompt guidance while the wolfram tool is registered.',
      enableSkill: 'Register the wolfram-math skill',
      enableSkillHint: 'Make the bundled Wolfram Language skill available to the model.',
      timeoutMs: 'Default kernel timeout (ms)',
      timeoutMsHint: 'Default and maximum kernel budget for one call. Whole number from 1,000 to 600,000.',
      maxOutputChars: 'Output limit (characters)',
      maxOutputCharsHint: 'Maximum InputForm length returned to the model. Whole number from 500 to 100,000.',
      maxConcurrent: 'Concurrent kernels',
      maxConcurrentHint: 'Maximum kernels running at once. Whole number from 1 to 8.',
      nudgeSection: 'Automatic nudge',
      autoNudge: 'Nudge mode',
      autoNudgeHint: 'Ask the model to verify demanding math before answering. Model is reserved and currently behaves like Heuristic rules.',
      autoNudgeOff: 'Off',
      autoNudgeHeuristic: 'Heuristic rules',
      autoNudgeModel: 'Model (reserved)',
      nudgeThreshold: 'Nudge threshold',
      nudgeThresholdHint: 'Minimum detector score required to add the nudge. Whole number from 0 to 50.',
      cacheSection: 'Answer cache',
      enableCache: 'Cache repeated answers',
      enableCacheHint: 'Reuse an identical recent call and mark the result cached.',
      cacheMaxEntries: 'Cache entries',
      cacheMaxEntriesHint: 'Maximum stored answers. Whole number from 1 to 200. Changing the size or lifetime clears the cache.',
      cacheTtlMs: 'Cache lifetime (ms)',
      cacheTtlMsHint: 'How long a stored answer stays reusable. Whole number from 1,000 to 86,400,000.',
      sandboxSection: 'Sandbox and safety',
      sandbox: 'Sandbox mode',
      sandboxHint: 'Auto confines the kernel when the calling session is confined; Off always runs unconfined.',
      sandboxAuto: 'Auto (follow session)',
      sandboxOff: 'Off (unconfined)',
      denyPatterns: 'Refused patterns',
      denyPatternsHint: 'One substring per line. Code containing any of these is refused before a kernel starts. These checks are advisory, not a security boundary.',
      overridden: 'Overridden',
      reset: 'Reset',
      save: 'Save',
      saving: 'Saving…',
      saveFailed: 'The deployment did not accept the settings. Correct the values and try again.',
      loading: 'Reading settings…',
      unavailable: 'The plugin is not loaded, so its settings are unavailable right now.',
      readOnly: 'This deployment stores settings read-only.',
      invalidNumber: 'Enter a whole number within the allowed range, or use Reset to inherit the default.',
      invalidPatterns: 'Remove blank lines; every pattern must contain a non-whitespace character.',
    }

    const ZH = {
      title: 'Wolfram 数学求解',
      summary: 'Wolfram Engine 求值，可设置内核、自动提醒、缓存与沙箱。',
      intro: '在本机 Wolfram Engine 内核中求值 Wolfram 语言。插件会自动探测最新安装的引擎；路径留空即使用自动探测结果。',
      kernelSection: '内核',
      kernelPath: '内核路径',
      kernelPathHint: 'wolfram.exe 的绝对路径。留空则自动探测最新安装的 Wolfram Engine 或 Mathematica。',
      wolframscriptPath: '启动器路径',
      wolframscriptPathHint: '可选的 wolframscript.exe，仅在「内核路径」为空时用来定位旁边的内核。',
      autoPlaceholder: '自动探测',
      autoDetected: '自动探测到的内核（内核路径留空时使用）：',
      autoDetectedNone: '当前未自动探测到 Wolfram 安装。',
      toolSection: '工具与引导',
      enableTool: '启用 wolfram 工具',
      enableToolHint: '关闭时会注销工具、路由引导和自动提醒；设置页面仍然可用。',
      guidance: '添加路由引导',
      guidanceHint: '当 wolfram 工具已注册时显示系统提示引导。',
      enableSkill: '注册 wolfram-math 技能',
      enableSkillHint: '把内置的 Wolfram 语言技能提供给模型使用。',
      timeoutMs: '默认内核超时（毫秒）',
      timeoutMsHint: '单次调用的默认及最大内核预算。填 1,000 到 600,000 之间的整数。',
      maxOutputChars: '输出上限（字符）',
      maxOutputCharsHint: '返回给模型的 InputForm 最大长度。填 500 到 100,000 之间的整数。',
      maxConcurrent: '并发内核数',
      maxConcurrentHint: '同时运行的内核上限。填 1 到 8 之间的整数。',
      nudgeSection: '自动提醒',
      autoNudge: '提醒模式',
      autoNudgeHint: '在回答前提醒模型用工具验证复杂数学问题。模型模式目前保留，行为与启发式规则相同。',
      autoNudgeOff: '关闭',
      autoNudgeHeuristic: '启发式规则',
      autoNudgeModel: '模型（保留）',
      nudgeThreshold: '提醒阈值',
      nudgeThresholdHint: '触发自动提醒所需的最低检测分数。填 0 到 50 之间的整数。',
      cacheSection: '答案缓存',
      enableCache: '缓存重复答案',
      enableCacheHint: '复用近期相同的调用，并在结果中标记为缓存命中。',
      cacheMaxEntries: '缓存条目数',
      cacheMaxEntriesHint: '最多保存的答案数。填 1 到 200 之间的整数。修改条目数或有效期会清空缓存。',
      cacheTtlMs: '缓存有效期（毫秒）',
      cacheTtlMsHint: '已保存答案可复用的时长。填 1,000 到 86,400,000 之间的整数。',
      sandboxSection: '沙箱与安全',
      sandbox: '沙箱模式',
      sandboxHint: '自动：调用会话受限时限制内核；关闭：始终不限制运行。',
      sandboxAuto: '自动（跟随会话）',
      sandboxOff: '关闭（不限制）',
      denyPatterns: '拒绝模式',
      denyPatternsHint: '每行一个子串。包含任一子串的代码会在内核启动前被拒绝。这些检查只是提示性的，不是安全边界。',
      overridden: '已覆盖',
      reset: '恢复默认',
      save: '保存',
      saving: '保存中…',
      saveFailed: '部署未接受这些设置，请修正后重试。',
      loading: '正在读取设置…',
      unavailable: '插件当前未加载，暂时无法读取设置。',
      readOnly: '本部署的设置只读。',
      invalidNumber: '请填写允许范围内的整数，或点击「恢复默认」。',
      invalidPatterns: '请删除空行；每个模式都必须包含非空白字符。',
    }

    // Field metadata mirrors the Host Config schema. The defaults are used only
    // to display and reset a field whose resolved base is absent.
    const GROUPS = [
      {
        titleKey: 'kernelSection',
        fields: [
          { key: 'kernelPath', type: 'string', optional: true, path: true, labelKey: 'kernelPath', hintKey: 'kernelPathHint', placeholderKey: 'autoPlaceholder' },
          { key: 'wolframscriptPath', type: 'string', optional: true, path: true, labelKey: 'wolframscriptPath', hintKey: 'wolframscriptPathHint', placeholderKey: 'autoPlaceholder' },
        ],
      },
      {
        titleKey: 'toolSection',
        fields: [
          { key: 'enableTool', type: 'boolean', labelKey: 'enableTool', hintKey: 'enableToolHint', defaultValue: true },
          { key: 'guidance', type: 'boolean', labelKey: 'guidance', hintKey: 'guidanceHint', defaultValue: true },
          { key: 'enableSkill', type: 'boolean', labelKey: 'enableSkill', hintKey: 'enableSkillHint', defaultValue: true },
          { key: 'timeoutMs', type: 'integer', min: 1000, max: 600000, labelKey: 'timeoutMs', hintKey: 'timeoutMsHint', defaultValue: 30000 },
          { key: 'maxOutputChars', type: 'integer', min: 500, max: 100000, labelKey: 'maxOutputChars', hintKey: 'maxOutputCharsHint', defaultValue: 6000 },
          { key: 'maxConcurrent', type: 'integer', min: 1, max: 8, labelKey: 'maxConcurrent', hintKey: 'maxConcurrentHint', defaultValue: 2 },
        ],
      },
      {
        titleKey: 'nudgeSection',
        fields: [
          {
            key: 'autoNudge', type: 'select', labelKey: 'autoNudge', hintKey: 'autoNudgeHint', defaultValue: 'heuristic',
            options: [
              { value: 'off', labelKey: 'autoNudgeOff' },
              { value: 'heuristic', labelKey: 'autoNudgeHeuristic' },
              { value: 'model', labelKey: 'autoNudgeModel' },
            ],
          },
          { key: 'nudgeThreshold', type: 'integer', min: 0, max: 50, labelKey: 'nudgeThreshold', hintKey: 'nudgeThresholdHint', defaultValue: 5 },
        ],
      },
      {
        titleKey: 'cacheSection',
        fields: [
          { key: 'enableCache', type: 'boolean', labelKey: 'enableCache', hintKey: 'enableCacheHint', defaultValue: true },
          { key: 'cacheMaxEntries', type: 'integer', min: 1, max: 200, labelKey: 'cacheMaxEntries', hintKey: 'cacheMaxEntriesHint', defaultValue: 16 },
          { key: 'cacheTtlMs', type: 'integer', min: 1000, max: 86400000, labelKey: 'cacheTtlMs', hintKey: 'cacheTtlMsHint', defaultValue: 600000 },
        ],
      },
      {
        titleKey: 'sandboxSection',
        fields: [
          {
            key: 'sandbox', type: 'select', labelKey: 'sandbox', hintKey: 'sandboxHint', defaultValue: 'auto',
            options: [
              { value: 'auto', labelKey: 'sandboxAuto' },
              { value: 'off', labelKey: 'sandboxOff' },
            ],
          },
          {
            key: 'denyPatterns', type: 'lines', labelKey: 'denyPatterns', hintKey: 'denyPatternsHint',
            defaultValue: ['Run[', 'SystemOpen[', 'DeleteFile[', 'Import["http'],
          },
        ],
      },
    ]

    const CSS = `
.dsh-wolfram-settings {
  display: flex;
  flex-direction: column;
  color: var(--dsw-alias-label-primary);
}
.dsh-wolfram-settings h2 {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}
.dsh-wolfram-settings .w-intro {
  margin: 0 0 6px;
  max-width: 760px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--dsw-alias-label-secondary);
}
.dsh-wolfram-settings .w-group {
  margin-top: 20px;
}
.dsh-wolfram-settings[data-surface='row'] > section:first-of-type {
  margin-top: 0;
}
.dsh-wolfram-settings .w-group-title {
  margin: 0 0 2px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary);
}
.dsh-wolfram-settings .w-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
}
.dsh-wolfram-settings .w-field + .w-field {
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.dsh-wolfram-settings .w-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.dsh-wolfram-settings .w-label {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary);
}
.dsh-wolfram-settings .w-badge {
  flex: 0 0 auto;
  border-radius: 999px;
  padding: 1px 7px;
  background: var(--dsw-alias-bg-layer-4, var(--dsw-alias-bg-layer-2));
  font-size: 11px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
}
.dsh-wolfram-settings .w-reset {
  flex: 0 0 auto;
  border: 0;
  padding: 0;
  background: none;
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
@media (hover: hover) {
  .dsh-wolfram-settings .w-reset:hover:not(:disabled) {
    color: var(--dsw-alias-label-primary);
  }
}
.dsh-wolfram-settings .w-reset:disabled {
  cursor: default;
}
.dsh-wolfram-settings .w-input,
.dsh-wolfram-settings .w-select,
.dsh-wolfram-settings .w-textarea {
  box-sizing: border-box;
  width: 100%;
  max-width: 680px;
  border: 0.5px solid var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2));
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary);
}
.dsh-wolfram-settings .w-input,
.dsh-wolfram-settings .w-select {
  height: 34px;
  padding: 0 12px;
}
.dsh-wolfram-settings .w-textarea {
  min-height: 84px;
  padding: 8px 12px;
  resize: vertical;
  font-family: var(--dsw-font-mono, ui-monospace, monospace);
}
.dsh-wolfram-settings .w-input:focus-visible,
.dsh-wolfram-settings .w-select:focus-visible,
.dsh-wolfram-settings .w-textarea:focus-visible {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
.dsh-wolfram-settings .w-input:disabled,
.dsh-wolfram-settings .w-select:disabled,
.dsh-wolfram-settings .w-textarea:disabled {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  cursor: default;
}
.dsh-wolfram-settings .w-input[aria-invalid='true'],
.dsh-wolfram-settings .w-select[aria-invalid='true'],
.dsh-wolfram-settings .w-textarea[aria-invalid='true'] {
  border-color: var(--dsw-alias-state-error-primary);
}
.dsh-wolfram-settings .w-hint {
  margin: 0;
  max-width: 760px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
}
.dsh-wolfram-settings .w-hint.w-error {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-wolfram-settings .w-hint.w-detected {
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary);
}
.dsh-wolfram-settings .w-switch {
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  box-sizing: border-box;
  margin-left: auto;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  cursor: pointer;
}
.dsh-wolfram-settings .w-switch[aria-checked='true'] {
  background: var(--dsw-alias-brand-primary);
}
.dsh-wolfram-settings .w-switch:disabled {
  cursor: default;
  opacity: 0.5;
}
.dsh-wolfram-settings .w-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 2px;
}
.dsh-wolfram-settings .w-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
  transition: transform 120ms ease;
}
.dsh-wolfram-settings .w-switch[aria-checked='false'] .w-thumb {
  background: var(--dsw-alias-switch-thumb, var(--dsw-alias-label-secondary));
}
.dsh-wolfram-settings .w-switch[aria-checked='true'] .w-thumb {
  transform: translateX(16px);
}
.dsh-wolfram-settings .w-notice {
  margin: 0 0 12px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
}
.dsh-wolfram-settings .w-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding-top: 16px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.dsh-wolfram-settings .w-footer .w-failed {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-error, var(--dsw-alias-state-error-primary));
}
.dsh-wolfram-settings .w-save {
  appearance: none;
  border: 1px solid transparent;
  border-radius: var(--dsw-radius-md, 8px);
  padding: 5px 14px;
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  cursor: pointer;
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2));
}
.dsh-wolfram-settings .w-save:disabled {
  cursor: default;
  opacity: 0.4;
}
.dsh-wolfram-settings .w-save:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
  outline-offset: 1px;
}
`

    function isRecord(value) {
      return value !== null && typeof value === 'object' && !Array.isArray(value)
    }

    function hasOwn(object, key) {
      return isRecord(object) && Object.prototype.hasOwnProperty.call(object, key)
    }

    function sameValue(left, right) {
      if (Array.isArray(left) || Array.isArray(right)) {
        if (!Array.isArray(left) || !Array.isArray(right)) return false
        return left.length === right.length && left.every((item, index) => item === right[index])
      }
      return Object.is(left, right)
    }

    function toDraft(spec, value) {
      if (spec.type === 'boolean') return value === true
      if (spec.type === 'lines') return Array.isArray(value) ? value.join('\n') : ''
      if (value === undefined || value === null) return ''
      return String(value)
    }

    function parseDraft(spec, draft) {
      if (spec.type === 'boolean') {
        return typeof draft === 'boolean' ? { valid: true, value: draft } : { valid: false }
      }
      if (spec.type === 'integer') {
        const text = String(draft).trim()
        if (!/^-?\d+$/.test(text)) return { valid: false }
        const value = Number(text)
        if (!Number.isSafeInteger(value) || value < spec.min || value > spec.max) return { valid: false }
        return { valid: true, value }
      }
      if (spec.type === 'select') {
        const value = String(draft)
        if (!spec.options.some(option => option.value === value)) return { valid: false }
        return { valid: true, value }
      }
      if (spec.type === 'lines') {
        const items = String(draft).split(/\r?\n/).filter(line => line.length > 0)
        if (items.some(line => line.trim().length === 0)) return { valid: false }
        return { valid: true, value: items }
      }
      let value = String(draft)
      if (spec.path === true) value = value.trim()
      if (spec.optional === true && value.length === 0) return { valid: true, value: undefined }
      return { valid: true, value }
    }

    function valueFrom(object, spec) {
      return hasOwn(object, spec.key) ? object[spec.key] : spec.defaultValue
    }

    /** Render the plugin's settings form for either slot surface. */
    function WolframSettings(props) {
      const t = props.t
      const subscribe = React.useCallback(listener => form.subscribe(listener), [])
      const getSnapshot = React.useCallback(() => form.getSnapshot(), [])
      const snapshot = React.useSyncExternalStore(subscribe, getSnapshot)
      const rawId = React.useId()
      const idPrefix = `wolfram-settings-${String(rawId).replace(/[^a-zA-Z0-9_-]/g, '')}`
      const [drafts, setDrafts] = React.useState({})
      const [saving, setSaving] = React.useState(false)
      const [message, setMessage] = React.useState('')

      if (props.view === 'summary') return t('summary')

      if (snapshot.status !== 'ready') {
        const notice = snapshot.status === 'loading' ? t('loading') : t('unavailable')
        return h('div', {
          className: 'dsh-wolfram-settings',
          'data-surface': props.view === 'page' ? 'row' : 'section',
          'data-plugin': PACKAGE,
        },
        h('style', { key: 'style' }, CSS),
        h('p', { key: 'notice', className: 'w-notice', role: 'status' }, notice),
        )
      }

      const effective = isRecord(snapshot.value) ? snapshot.value : {}
      const baseLayer = isRecord(snapshot.base) ? snapshot.base : {}
      const userLayer = isRecord(snapshot.user) ? snapshot.user : {}
      const writable = snapshot.writable === true && !saving
      const showHeader = props.view !== 'page'
      const specs = GROUPS.flatMap(group => group.fields)

      const fieldState = (spec) => {
        const hasDraft = hasOwn(drafts, spec.key)
        const current = valueFrom(effective, spec)
        const base = valueFrom(baseLayer, spec)
        const draft = hasDraft ? drafts[spec.key] : toDraft(spec, current)
        const parsed = parseDraft(spec, draft)
        return {
          spec,
          hasDraft,
          current,
          base,
          draft,
          parsed,
          invalid: hasDraft && !parsed.valid,
          overridden: hasOwn(userLayer, spec.key),
        }
      }

      const states = new Map(specs.map(spec => [spec.key, fieldState(spec)]))
      const ops = []
      let hasInvalid = false
      for (const spec of specs) {
        const state = states.get(spec.key)
        if (!state.hasDraft) continue
        if (!state.parsed.valid) {
          hasInvalid = true
          continue
        }
        const target = state.parsed.value
        if (sameValue(target, state.base)) {
          // A Reset writes the inherited value back, removing the override
          // instead of persisting a copy of it.
          if (state.overridden) ops.push({ op: 'unset', path: [spec.key] })
        } else if (!sameValue(target, state.current)) {
          ops.push({ op: 'set', path: [spec.key], value: target })
        }
      }

      const setDraft = (key, value) => {
        setDrafts(previous => ({ ...previous, [key]: value }))
      }

      const resetField = (state) => {
        setDraft(state.spec.key, toDraft(state.spec, state.base))
      }

      const save = async () => {
        if (!writable || hasInvalid || ops.length === 0) return
        setSaving(true)
        setMessage('')
        let accepted = false
        try {
          accepted = await form.mutate(ops, snapshot.revision)
        } catch (error) {
          setSaving(false)
          setMessage(`${t('saveFailed')} ${error instanceof Error ? error.message : String(error)}`)
          return
        }
        setSaving(false)
        if (accepted) {
          setDrafts({})
        } else {
          setMessage(t('saveFailed'))
        }
      }

      const renderField = (spec) => {
        const state = states.get(spec.key)
        const labelText = t(spec.labelKey)
        const controlId = `${idPrefix}-${spec.key}`
        const hintId = `${controlId}-hint`
        const labelId = `${controlId}-label`
        const disabled = !writable
        const describedBy = hintId
        const invalid = state.invalid
        const label = spec.type === 'boolean'
          ? h('span', { id: labelId, className: 'w-label' }, labelText)
          : h('label', { htmlFor: controlId, className: 'w-label' }, labelText)
        const badges = []
        if (state.overridden) {
          badges.push(h('span', { key: 'badge', className: 'w-badge' }, t('overridden')))
          badges.push(h('button', {
            key: 'reset',
            type: 'button',
            className: 'w-reset',
            disabled,
            'aria-label': `${t('reset')} ${labelText}`,
            onClick: () => resetField(state),
          }, t('reset')))
        }

        let control
        if (spec.type === 'boolean') {
          control = null
        } else if (spec.type === 'select') {
          const options = spec.options.slice()
          if (!options.some(option => option.value === String(state.draft))) {
            options.push({ value: String(state.draft), label: String(state.draft) })
          }
          control = h('select', {
            id: controlId,
            className: 'w-select',
            value: String(state.draft),
            disabled,
            'aria-invalid': invalid || undefined,
            'aria-describedby': describedBy,
            onChange: event => setDraft(spec.key, event.target.value),
          }, options.map(option => h('option', { key: option.value, value: option.value }, option.label ?? t(option.labelKey))))
        } else if (spec.type === 'lines') {
          control = h('textarea', {
            id: controlId,
            className: 'w-textarea',
            rows: 5,
            value: String(state.draft),
            disabled,
            spellCheck: false,
            'aria-invalid': invalid || undefined,
            'aria-describedby': describedBy,
            onChange: event => setDraft(spec.key, event.target.value),
          })
        } else {
          control = h('input', {
            id: controlId,
            className: 'w-input',
            type: 'text',
            value: String(state.draft),
            placeholder: spec.placeholderKey === undefined ? '' : t(spec.placeholderKey),
            disabled,
            spellCheck: false,
            autoComplete: 'off',
            ...(spec.type === 'integer' ? { inputMode: 'numeric' } : {}),
            'aria-invalid': invalid || undefined,
            'aria-describedby': describedBy,
            onChange: event => setDraft(spec.key, event.target.value),
          })
        }

        const headChildren = [label, ...badges]
        if (spec.type === 'boolean') {
          headChildren.push(h('button', {
            key: 'switch',
            type: 'button',
            role: 'switch',
            className: 'w-switch',
            'aria-checked': state.draft === true,
            'aria-labelledby': labelId,
            'aria-describedby': describedBy,
            disabled,
            onClick: () => setDraft(spec.key, state.draft !== true),
          }, h('span', { className: 'w-thumb' })))
        }

        const hint = invalid
          ? t(spec.type === 'lines' ? 'invalidPatterns' : 'invalidNumber')
          : t(spec.hintKey)
        const detectionLine = spec.key === 'kernelPath' && detection.known
          ? h('p', { className: 'w-hint w-detected' },
            detection.path.length > 0 ? `${t('autoDetected')} ${detection.path}` : t('autoDetectedNone'))
          : null

        return h('div', { key: spec.key, className: 'w-field' },
          h('div', { className: 'w-head' }, headChildren),
          control,
          h('p', { id: hintId, className: invalid ? 'w-hint w-error' : 'w-hint' }, hint),
          detectionLine,
        )
      }

      const header = showHeader
        ? [
          h('h2', { key: 'title' }, t('title')),
          h('p', { key: 'intro', className: 'w-intro' }, t('intro')),
        ]
        : []

      return h('div', {
        className: 'dsh-wolfram-settings',
        'data-surface': showHeader ? 'section' : 'row',
        'data-plugin': PACKAGE,
      },
      h('style', { key: 'style' }, CSS),
      ...header,
      ...GROUPS.map(group => h('section', { key: group.titleKey, className: 'w-group' },
        h('h3', { className: 'w-group-title' }, t(group.titleKey)),
        ...group.fields.map(renderField),
      )),
      !writable && !saving
        ? h('p', { key: 'readonly', className: 'w-notice', role: 'status' }, t('readOnly'))
        : null,
      h('div', { key: 'footer', className: 'w-footer' },
        message.length > 0
          ? h('p', { className: 'w-failed', role: 'status' }, message)
          : null,
        h('button', {
          type: 'button',
          className: 'w-save',
          disabled: !writable || hasInvalid || ops.length === 0,
          onClick: save,
        }, saving ? t('saving') : t('save')),
      ),
      )
    }

    /**
     * Read the Host's one-time auto-detection result from the form schema's
     * public metadata. A missing service or schema leaves the line hidden rather
     * than claiming that no installation exists.
     */
    function readDetection(ctx) {
      try {
        const view = ctx.configForms.describe().getSnapshot().view?.namespaces
          .find(row => row.ns === ENTRY_ID)
        if (view?.schema === undefined) return { known: false, path: '' }
        const root = ctx.settingsSchema.rehydrate(view.schema)
        const node = ctx.settingsSchema.nodeAtPath(root, ['kernelPath'])
        const path = node?.meta?.detectedKernel
        return typeof path === 'string' ? { known: true, path } : { known: false, path: '' }
      } catch {
        return { known: false, path: '' }
      }
    }

    let form

    return {
      inject: ['slots', 'locale', 'configForms', 'settingsSchema'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(
          () => ctx.locale.register(NS, { en: EN, zh: ZH }),
          'wolfram-math: settings dictionary',
        )
        form = ctx.configForms.get(ENTRY_ID)
        ctx.effect(
          () => ctx.configForms.whileServed([ENTRY_ID], () => {
            detection = readDetection(ctx)
            const offRow = ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
              name: 'plugins.row.config',
              key: `${PACKAGE}#${ROW_ID}`,
              locale: NS,
            }, WolframSettings))
            const offSection = ctx.slots.inject('settings.section', () => ctx.slots.register({
              name: 'settings.section',
              id: ENTRY_ID,
              order: 60,
              label: () => t('title'),
              locale: NS,
            }, WolframSettings))
            return () => {
              offRow()
              offSection()
            }
          }),
          'wolfram-math: settings pages',
        )
      },
    }
  },
})
