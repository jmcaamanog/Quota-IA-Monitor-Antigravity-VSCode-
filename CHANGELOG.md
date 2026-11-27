# Changelog

All notable changes to **Quota IA Monitor (Antigravity & VS Code · JMC)** are documented in this file.

## [1.0.0] - 2026-11-27

### Added
- **Multi-AI Status Bar Modes:** Choose between `gemini` (5h + 7d), `all` (Gemini + Claude/GPT), or `compact` in the status bar, plus customizable `statusBarLabel`.
- **3 Avatar Packs:**
  - `jmc` (default): 7 expressive illustrated JMC avatars (`100` to `0`).
  - `minimal`: 7 original Multi-AI vector SVG orb avatars.
  - `custom`: Load your own images (`.png`, `.svg`, `.webp`, `.gif`, `.jpg`) from any folder via `Antigravity Quota: Choose Custom Avatar Folder...`.
- **Bilingual Support (EN + ES):** Full localization for manifest settings/commands (`package.nls.json`, `package.nls.es.json`), status bar, tooltip, and dashboard panel (`auto`, `en`, `es`).
- **Themes:** Added `antigravity` (signature dark) and `vscode` (adaptive light/dark) panel themes.
- **Professional Tooling:** Migrated to TypeScript + `esbuild`, unit tests with `node:test`, GitHub Actions CI & Release workflows, and MIT license.

### Fixed & Improved
- **Performance:** Decoupled the fast logo color cycle from quota/tooltip/date formatting and paused animations when the IDE window loses focus. Added async `fs.promises` daemon discovery and progressive backoff when the local server is offline.
- **Security:** Replaced inline Webview scripts/styles with external assets protected by a cryptographic `nonce` CSP, restricted `MarkdownString.isTrusted` strictly to the extension's commands, and escaped dynamic Markdown text.
- **Stability:** Reused a single `OutputChannel` for diagnostics, fixed millisecond vs. second timestamp parsing, enforced UTF-8 chunk decoding + 2 MB response cap, and added `ss -tlnp` fallback for Linux.

## [0.0.5] - 2026-11-24

### Added
- Initial personal prototype (`jmcaamanog.jmc-uso-gemini`) with local Antigravity server discovery, status bar indicators, and JMC animated panel.
