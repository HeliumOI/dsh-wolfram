# dsh-wolfram

A DeepSeek Harness plugin that evaluates Wolfram Language in the local Wolfram Engine, so demanding
mathematics is computed rather than estimated.

Current release: **v0.3.0**. See [CHANGELOG.md](CHANGELOG.md) for the release history.

## What it does

- **`wolfram` tool.** One call evaluates one Wolfram Language expression and returns a structured
  result: `status`, `inputForm`, `tex`, kernel `messages`, kernel time, wall time, and an optional
  `detail`.
- **Routing guidance.** A system-prompt section tells the model which problems warrant a call — exact
  symbolic work, large or stiff systems, high-precision numerics, multi-step derivations — and asks
  it to state assumptions such as `Assumptions -> a > 0`.
- **Settings page.** Open **Plugins → Wolfram 数学求解 → the Wolfram component**, or **Settings →
   Wolfram 数学求解**, to edit the kernel and launcher paths, tool/guidance/skill switches, kernel
   timeout, output cap, concurrency, nudge mode and threshold, cache, sandbox mode, and refused
   patterns. Both paths start empty so the plugin auto-detects the newest installed engine, and the
   page shows the read-only detected kernel path; Reset removes an override. Saves are validated by
   DSH and take effect without restarting the plugin.
- **Per-step nudge.** When the newest message looks like demanding mathematics, one sentence is added
  to the turn asking the model to verify with the tool first. It is a fixed set of text rules: no extra
  model call, no session state, at most once per turn.
- **Wolfram Language skill.** A `wolfram-math` skill lists the idioms that change an answer — `xy` is
  one symbol, `=` versus `==`, `Log` is the natural log, `Solve` drops parameter cases, where
  `Assumptions` belongs, exact versus numeric functions, and how to check a result. The model loads the
  body only while preparing a real call.
- **Answer cache.** An identical call within ten minutes is answered from memory and says `cached`
  instead of starting another kernel.
- **Write-confined execution.** When the session's sandbox policy is confined, the kernel runs through
  the session sandbox: a runaway expression cannot modify files outside the workspace and its private
  temporary directory, and the result is marked `sandboxed`. Reads and network are outside that
  backend's scope — see Limits.
- **Structured failures.** Syntax errors carry the kernel's own message (for example
  `ToExpression::sntxi`), `$Failed` evaluations, timeouts, and crashes each return a distinct status
  with an actionable hint. A conditional answer is labelled `Conditional:` so the model reports the
  condition with the result.

## Requirements

- **DeepSeek Harness 0.4.0-rc.1 or newer in the 0.4 line** (`"engines": { "dsh": "^0.4.0-rc.1" }`).
  Earlier Harness releases reject the bundle as incompatible: the guidance section now resolves
  tool visibility with `ctx.tools.getRegistration()`, and the call card uses the current
  `ToolCallKind` vocabulary.
- **One declared runtime dependency.** `@deepseek-ai/schemastery` `~3.21.0` provides the editable
  `Config`. After cloning or checking out this linked directory, run `pnpm install --prod` from the
  plugin directory so its `node_modules` contains that package; `pnpm-workspace.yaml` selects the
  hoisted layout. (A packaged registry/Git install resolves the declared dependency normally.)
- Wolfram Engine (or Mathematica), activated on this machine, with the kernel binary `wolfram.exe`
  beside the `wolframscript` launcher. The install is discovered under
  `C:\Program Files\Wolfram Research`; override the kernel with `kernelPath`, or the launcher used to
  locate it with `wolframscriptPath`.
- **The kernel runs directly, not through `wolframscript`.** On Windows the launcher forwards its kernel's
  output through a pipe; a confined process cannot create that pipe, so all of the launcher's stdout is
  lost (its configuration warning is noise, not a failure). The kernel writes to the inherited handles and
  needs no configuration write, so launching it directly keeps diagnostics intact under confinement.
- No shell, PATH, or sandbox configuration is involved: the tool spawns the kernel binary with
  `-noprompt -script` and reads the JSON result from the child's stdout, so a confined kernel never has to
  write a file.

## Install

This bundle is installed by **linking** its directory into a profile, not by copying it, so the files in
this repository are the running plugin. The linked directory also supplies its own dependency, so
install that first.

1. **Install the plugin's dependency.** From `C:\Users\sophon\Documents\dsh-wolfram\wolfram-plugin` run
   `pnpm install --prod` (this repository's `pnpm-workspace.yaml` requests a hoisted `node_modules`).
   The Host loads the linked directory directly and resolves `@deepseek-ai/schemastery` from here.
2. **Check the prerequisite first.** Wolfram Engine must be installed and activated. The plugin finds the
   kernel automatically under `C:\Program Files\Wolfram Research`; if the engine lives elsewhere, point
   `kernelPath` at it (see Configuration).
3. **Add the plugin.** Open the **Plugins** panel in the sidebar → **Add plugin** → **Install a third-party
   plugin** (it accepts npm packages, Git repositories, and local directories), then choose this directory:
   `C:\Users\sophon\Documents\dsh-wolfram\wolfram-plugin`.
   *Chinese UI: 插件 → 添加插件 → 安装第三方插件.*
4. **Restart when the profile asks.** A first install can activate through hot reload; the profile tells
   you when it needs a full restart. After editing this linked directory, toggle its component off and
   on, or restart, to recompose the revised Host and Client files.
5. **Open the settings page and verify.** Open **Plugins → Wolfram 数学求解** and select the **Wolfram**
   component; the path fields are empty with an “auto-detect” placeholder because the plugin has already
   probed the installation, and the kernel field shows that detected path read-only. All other options
   show their current values. Ask something like
   *"solve x^3 - 2x + 1 = 0 for its exact roots"* and expect a
   `wolfram` call. The card shows the timing and, when the session's policy is confined, a `· sandboxed`
   marker. Calling the same expression again should answer `cached`.

### What installation changes

- The profile's `package.json` gains `"@local/dsh-wolfram": "link:…/wolfram-plugin"` and lists the package
  in `dsh.profile.bundles`; `node_modules/@local/dsh-wolfram` becomes a junction to this directory.
- Editable options live in the **profile**, not in this repository. The settings page writes them to
  `%USERPROFILE%\.dsh\profiles\<profile>\cordis.patch.yml`, row `id: wolfram-math`, under `config`.
  Resetting a field removes its override and restores the plugin default; the file remains editable by
  hand. The page is shown both on the plugin's own row and under Settings, and follows the bundle's
  row state.
- Installing affects every session in that profile and survives a restart. Other profiles are untouched.
- The repository is independent of the profile: installing, disabling, or removing the plugin never
  modifies these files.

### Update, disable, remove

- **Update:** edit this directory, run `pnpm install --prod` if the dependency changed, then toggle the
  component off and on (or restart DSH).
- **Disable:** toggle the component off in the Plugins panel. The tool, its guidance, the nudge, the
  skill, and the settings page disappear; the package stays installed and can be re-enabled.
- **Remove:** remove it from the Plugins panel. This directory and its Git history stay as they are.

### If something is wrong

| Symptom | Cause and fix |
|---|---|
| No settings page under **Settings** | The page follows the active `wolfram-math` row: switch the component back on. The bundle's own page has the same form under its **Settings** tab. |
| No `wolfram` tool in a session | **Enable the wolfram tool** may be off in settings, the component may be switched off, or the current step predates the install. Open the settings page, check the switch, then continue; if it is still missing, restart DSH. |
| `configuration error: … kernelPath … does not exist` | The explicit path is wrong. Open settings, set the correct `wolfram.exe`, or Reset the field to return to auto-detection. The settings page stays reachable when this error appears. |
| `configuration error: … no Wolfram installation was found` | Auto-detection found no installation under `C:\Program Files\Wolfram Research`. Open settings and set `kernelPath` to the absolute `wolfram.exe` path (or `wolframscriptPath`). |
| `crashed · could not start … (ENOENT)` | The selected `kernelPath` is wrong, or the engine is not activated. Point it at `wolfram.exe` in settings. |
| `crashed · the session's sandbox could not be enforced` | No sandbox backend could wrap the kernel. Fix the backend, or set `sandbox: off` to accept an unconfined run. |
| `timeout` on a hard integral | The budget defaults to 30 s. Raise `timeoutMs`, or pass a larger `timeoutSec` up to that budget. |
| Every call takes 5–8 s | Expected: each call starts a fresh kernel. Batch related questions into one expression. |

## Usage

The model calls it on its own when a problem warrants it. Example arguments:

```json
{ "code": "Integrate[Exp[-a x^2] Cos[b x], {x, -Infinity, Infinity}]", "label": "Gaussian cosine integral" }
```

Write **one** expression; sequence steps with `;` or wrap them in `Module`. Optional `timeoutSec`
is capped by the configured `timeoutMs` (30 s by default) and bounds the kernel's own budget.

## Configuration

Open **Plugins → Wolfram 数学求解**, select the **Wolfram** component, and edit the form. The same page
is under **Settings → Wolfram 数学求解**. Changes are staged and written atomically on **Save**; a field
you override shows **Overridden**, and **Reset** stages the inherited default. Reset the two path fields
to return to automatic detection; they are empty by default, and the plugin probes the newest
installation under `C:\Program Files\Wolfram Research` on every start and at each tool call. A read-only
line under **Kernel path** shows the kernel that auto-detection would use. Invalid numbers,
whitespace-only patterns, and unknown fields are rejected before or by the Host without changing the
running configuration.

The tool/guidance/skill switches, nudge mode and threshold, kernel budget, output cap, concurrency,
cache sizing, sandbox mode, and refused patterns are live: saving updates the running plugin without a
restart. Turning **Enable the wolfram tool** off unregisters the tool, guidance, and nudge while leaving
the skill and this settings page available; turning it back on restores them. Changing cache size or
lifetime replaces the cache and clears its entries.

The page writes overrides to the profile's `cordis.patch.yml` — the same file the Harness tells you to
edit. The equivalent file view is:

```yaml
- id: wolfram-math
  name: "@local/dsh-wolfram"
  config:
    # kernelPath: 'C:\Program Files\Wolfram Research\...\wolfram.exe'   # omit for auto-detect
    timeoutMs: 30000
    autoNudge: heuristic     # off | heuristic | model (reserved; behaves like heuristic)
    nudgeThreshold: 5
    enableTool: true
    guidance: true
    enableSkill: true
    enableCache: true
    cacheMaxEntries: 16
    cacheTtlMs: 600000
    sandbox: auto            # auto | off
    denyPatterns: ['Run[', 'SystemOpen[', 'DeleteFile[', 'Import["http']
```

`kernelPath` is the only executable the tool starts; `wolframscriptPath` is consulted only to find the
kernel beside it when `kernelPath` is unset. `sandbox: auto` honours the calling session's policy —
`workspace-write` and `read-only` confine the kernel, `danger-full-access` does not — and `off` always
runs unconfined. Every other field has a default; a value outside its range or type fails validation without
changing the running configuration. The two path fields are optional and have no default: leaving them
unset means automatic detection.

## Limits

- **Write-confined, not sandboxed.** When the calling session's policy is confined (`workspace-write`
  or `read-only`), the kernel runs through the session's sandbox and can write only where that policy
  allows — the workspace and its private temporary directory. The result then says `· sandboxed`. What
  the Windows backend does **not** restrict is reads and network: `Get["…"]` over files and
  `Import["http://…"]` still work, so confinement prevents damage to files, not data leaving the
  machine. Its enforcement is also reported as `partial`. A `danger-full-access` session, or
  `sandbox: off`, runs the kernel with no confinement at all.
- **Arbitrary code execution.** Wolfram Language can read and write files, start processes, and reach
  the network. Confinement narrows writes only; treat the tool's reach as equivalent to trusting the
  model with a shell, and use a container when the whole environment must be isolated.
- **Fail-closed.** If the session is confined but no sandbox backend can enforce it, the call fails
  with a message and an explicit opt-out (`sandbox: off`) rather than silently running unconfined.
- **Lexical refusals are advisory.** The `denyPatterns` setting refuses obvious `Run[...]`,
  `Import["http...]`, and similar constructs, but string construction can bypass it. The `refused`
  card is not proof that code was confined.
- **No plotting.** The tool returns textual forms only; graphics are not rendered.
- **Start-up cost.** Each call starts a fresh kernel — a few seconds regardless of the computation.
  Batch related questions into one expression; the cache covers exact repeats.
- **Cached answers are reused as-is.** Results are cached by expression text and timeout, so a
  deliberately non-deterministic expression such as `RandomReal[]` returns its first value until the
  entry expires. Disable the cache when that matters. Changing the cache entry count or lifetime clears
  the in-memory cache.
- **Auto-detection picks one installation.** With both path fields empty, the newest version directory
  under the Wolfram Engine root (then Mathematica) wins. To use another installation, set `kernelPath`
  explicitly; `wolframscriptPath` only helps locate a kernel beside a chosen launcher. The page's
  read-only detected-path line comes from the Host plugin's start-up probe, so an installation added
  while DSH is running appears there only after the plugin reloads; the next tool call detects again.
  With nothing installed, the page says auto-detection found no installation, and a tool call reports a
  configuration error.
- **The nudge reads only the newest message.** A short follow-up such as "and the third one?" carries
  no math signal of its own, so it is not nudged; the model handles multi-step work inside a turn. A
  message that quotes this tool's own output is explicitly discounted, so pasting a result does not
  spawn another kernel.
- **Displayed precision is restated, not implied.** Arbitrary-precision numbers are shown without
  Wolfram's `` `30. `` mark and get a `Precision: 30 digits` line instead.

## Development

The plugin ships source only: `index.js` is the Host half, `client.js` is the browser settings half,
and `lib/` holds the shared implementation. Use Node 24+ (the DSH installation bundles a compatible
Node runtime) and install the one runtime dependency from this directory:

```powershell
pnpm install --prod
```

Run the unit suites and the acceptance harness from the same directory:

```powershell
# 41 unit tests: detector and cache
node --test --test-isolation=none test/detect.test.js test/cache.test.js

# 36 acceptance checks: starts real Wolfram kernels
$env:ELECTRON_RUN_AS_NODE = '1'
& "<DSH install>\DeepSeek Harness.exe" test/verify.mjs
```

`test/verify.mjs` requires an activated Wolfram Engine on Windows. If a shell sandbox prevents
`wolfram.exe` from starting, run the harness outside that sandbox. It covers the manifest and locale
metadata, exported `Config` fields and constraints, automatic detection metadata, both browser slot
registrations, live settings reconciliation, and the kernel success, error, timeout, cancellation,
cache, and sandbox paths.
