# Changelog

All notable changes to this project are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses Semantic Versioning
for its release versions.

## [0.3.0] - 2026-12-28

### Added

- A native DeepSeek Harness settings page for the plugin. It registers a `plugins.row.config` page on
  the `@local/dsh-wolfram#wolfram-math` row and a `settings.section` page in Settings.
- An exported Schemastery `Config` with 15 editable fields: kernel and launcher paths, the tool,
  guidance and skill switches, kernel timeout, output limit, concurrency, nudge mode and threshold,
  cache settings, sandbox mode, and refused patterns.
- Automatic detection of the newest Wolfram installation, shown as a read-only path line in the
  form. The path fields remain empty by default so auto-detection stays the effective setting.
- Live configuration: saving updates the running plugin without a restart. The tool, guidance,
  nudge, and skill registrations are reconciled from the current volatile references.
- Per-field reset in the settings page. Resetting restores the inherited value and removes the
  profile override instead of persisting a copy of it.
- Hoisted pnpm dependency metadata (`pnpm-workspace.yaml`, `pnpm-lock.yaml`) for the single declared
  runtime dependency, `@deepseek-ai/schemastery`.

### Changed

- The bundle patch no longer hard-codes `kernelPath` or `wolframscriptPath`; both are optional and
  default to automatic detection.
- The plugin remains active when the configured or detected kernel path is invalid. A call reports a
  configuration error and the settings page stays available so the path can be corrected.
- Changing the cache size or lifetime replaces the in-memory cache and clears its entries. The tool's
  declarative deadline is fixed above the largest configurable kernel budget.

### Documentation

- The README gained development and verification instructions, and this changelog was added.
- `package.json` now declares the GitHub repository, homepage, issue tracker, and MIT license.

## [0.2.0] - 2026-12-28

### Added

- `engines.dsh` requirement `^0.4.0-rc.1`.

### Fixed

- DeepSeek Harness 0.4 compatibility: guidance visibility now uses
  `ctx.tools.getRegistration()`, and the call card kind uses the current `ToolCallKind` union.
- Locale descriptions disclose that evaluated code can read and write files and use the network,
  and that confined sessions limit writes with the sandbox.

## [0.1.0] - 2026-11-21

### Added

- Initial `wolfram-math` DeepSeek Harness plugin: the `wolfram` tool, routing guidance, per-step
  nudge, bundled `wolfram-math` skill, answer cache, write-confined kernel execution, structured
  failures, and the detector and cache test suites.

[0.3.0]: https://github.com/HeliumOI/dsh-wolfram/releases/tag/v0.3.0
