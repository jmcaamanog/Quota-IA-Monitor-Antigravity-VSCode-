# Antigravity Quota Monitor (Multi-AI · JMC)

> **Watch your Gemini, Claude & GPT quotas in real time — before your AI runs out of coffee.**  
> Built for **Google Antigravity** and **VS Code** by [**José Manuel Caamaño (JMC)**](https://jmcaamanog.com).

[![Version](https://img.shields.io/badge/version-1.0.0-3186FF?style=flat-square)](https://github.com/jmcaamanog/antigravity-quota-monitor)
[![License: MIT](https://img.shields.io/badge/license-MIT-00B95C?style=flat-square)](LICENSE)
[![Multi-AI](https://img.shields.io/badge/Multi--AI-Gemini%20%7C%20Claude%20%7C%20GPT-FBBC04?style=flat-square)](https://jmcaamanog.com)
[![Privacy](https://img.shields.io/badge/telemetry-zero%20(100%25%20local)-00B95C?style=flat-square)](#privacy--security)

---

## Why this exists

When you are deep in flow with **Gemini**, **Claude**, or **GPT** inside **Antigravity IDE** or **VS Code**, nothing breaks the rhythm faster than suddenly hitting your 5-hour or weekly quota wall.

**Antigravity Quota Monitor** puts a clean, live **Multi-AI fuel gauge** right in your status bar and opens an animated dashboard panel with expressive mood avatars that react to your remaining quota — from *sunglasses-on at 100%* to *dizzy stars at 0%*.

---

## Key Features

- **Multi-AI Live Tracking:** Monitors **Gemini Models** and **Claude & GPT Models** across both **5-hour session** and **7-day weekly** windows (with live reset countdowns).
- **3 Avatar Modes (Yes, bring your own memes!):**
  1. **JMC Edition (Default):** 7 custom-illustrated expressive avatars by José Manuel Caamaño (`100` → `0`) with signature Antigravity glow.
  2. **Minimal Orbs:** 7 crisp, built-in Multi-AI vector SVG orbs (`100.svg` → `0.svg`) for a clean geometric look.
  3. **Custom Folder:** Point the extension to *any* local folder with your own images (`.png`, `.svg`, `.webp`, `.gif`, `.jpg`) and watch your pets, pixel art, or reaction faces panic as your tokens drop.
- **Flexible Status Bar Modes:**
  - `gemini` — Shows Gemini 5h & 7d bars + countdown clocks (all AI groups remain in the dashboard & hover tooltip).
  - `all` — Shows Gemini **and** Claude/GPT right in the status bar.
  - `compact` — A single ultra-compact Multi-AI indicator showing your lowest remaining quota.
- **Bilingual (`English` & `Español`):** Automatically adapts to your IDE language (`auto`), or force `en` / `es`.
- **Two Themes:** Signature **Antigravity Dark** palette or **VS Code Adaptive** (automatically matches your active light/dark editor theme).
- **Zero Overhead & 100% Local:** Lightweight `esbuild` bundle, pauses animations when the window loses focus, and talks **exclusively** to `127.0.0.1`.

---

## Custom Avatars Guide

Want to use your own avatars (a cat, a developer meme, your company mascot, or animated GIFs)?

1. Create a folder anywhere on your machine.
2. Drop in images named after the remaining quota thresholds (supported formats: `.png`, `.svg`, `.webp`, `.gif`, `.jpg`, `.jpeg`):

| File Name | Remaining Quota | Mood |
| :--- | :--- | :--- |
| `100.*` | **80% – 100%** | Living the dream (sunglasses on) |
| `80.*` | **60% – 79%** | Cruising smooth |
| `60.*` | **40% – 59%** | Thinking twice before refactoring |
| `40.*` | **20% – 39%** | Eyes wide open |
| `20.*` | **10% – 19%** | Cold sweat |
| `10.*` | **1% – 9%** | Running on fumes and hope |
| `0.*` | **0%** | Out of gas — coffee break |
| `default.*` *(optional)* | Fallback | Used for any missing threshold above |

3. Open the dashboard panel and click **Custom → Folder…** (or run **`Antigravity Quota: Choose Custom Avatar Folder...`** from the Command Palette). Any missing levels seamlessly fall back to the built-in **Minimal** SVG orbs.

---

## Configuration

| Setting | Default | Description |
| :--- | :--- | :--- |
| `antigravityQuota.avatarPack` | `"jmc"` | `"jmc"`, `"minimal"`, or `"custom"`. |
| `antigravityQuota.customAvatarDir` | `""` | Folder path for your custom avatar images. |
| `antigravityQuota.statusBarMode` | `"gemini"` | `"gemini"`, `"all"`, or `"compact"`. |
| `antigravityQuota.statusBarLabel` | `"JMC"` | Short label next to the hexagon icon (empty = icon only). |
| `antigravityQuota.refreshInterval` | `60` | Polling interval in seconds (minimum `20`). |
| `antigravityQuota.animate` | `true` | Toggle status bar color cycle and floating marker animation. |
| `antigravityQuota.theme` | `"antigravity"` | `"antigravity"` (signature dark) or `"vscode"` (adapts to light/dark theme). |
| `antigravityQuota.language` | `"auto"` | `"auto"`, `"en"`, or `"es"`. |

---

## Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`):

- **`Antigravity Quota: Open Dashboard Panel`** — Opens the live Multi-AI dashboard.
- **`Antigravity Quota: Select Avatar Pack`** — Quick switch between **JMC**, **Minimal**, and **Custom**.
- **`Antigravity Quota: Choose Custom Avatar Folder...`** — Pick your custom avatar folder.
- **`Antigravity Quota: Refresh Now`** — Force an immediate quota check.
- **`Antigravity Quota: Toggle Bar & Avatar Animation`** — Pause/resume animations.
- **`Antigravity Quota: Run Diagnostics`** — Prints safe server discovery details (without tokens) to the Output panel.

---

## Privacy & Security

- **100% Local:** Queries only `127.0.0.1` (the local Antigravity server via `daemon/hub_*.json`, local env vars, or local process discovery).
- **Zero Telemetry / Zero External Calls:** Never sends data, prompts, or tokens outside your machine.
- **CSRF Token Hygiene:** Tokens are kept strictly in memory for local loopback headers and are **never** logged or printed in diagnostics.
- **Strict Webview CSP:** Nonce-based Content Security Policy with no inline scripts.

> **Disclaimer:** This is an independent, unofficial community extension and is not affiliated with or endorsed by Google LLC, Anthropic, or OpenAI.

---

## En Español (Resumen rápido)

**Monitor de Cuota Antigravity (Multi-IA · JMC)** te muestra en tiempo real la cuota restante de **Gemini, Claude y GPT** en **Antigravity IDE** y **VS Code**, con barras en la barra inferior y un panel animado donde tu avatar cambia de cara según te vas quedando sin tokens.

- **3 modos de avatar:** Edición **JMC** (diseño principal), **Orbes Minimal SVG**, o **Carpeta Propia** con tus propias imágenes (`100`, `80`, `60`, `40`, `20`, `10`, `0`).
- **Bilingüe automático (ES / EN)** y **100% local y privado** (sin telemetría, solo lee el servidor local `127.0.0.1`).

---

## Author & Web

Made with curiosity, caffeine, and AI by **José Manuel Caamaño González (JMC)** — Technical Architect, AI Educator & ConTech Developer.

- Website: **[https://jmcaamanog.com](https://jmcaamanog.com)**
- GitHub: **[https://github.com/jmcaamanog](https://github.com/jmcaamanog)**

If this extension saved you from burning your last tokens on a typo, check out more AI tools and projects at **[jmcaamanog.com](https://jmcaamanog.com)**!
