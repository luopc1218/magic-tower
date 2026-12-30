<div align="center">

# Magic Tower · HD-2D

**A Modern HD-2D Remake of the Classic Turn-Based Strategy Dungeon RPG**

[![Version](https://img.shields.io/badge/version-1.1.0-d4a040?style=flat-square)](https://github.com/luopc1218/magic-tower/releases)
[![Play Online](https://img.shields.io/badge/Play-GitHub%20Pages-2ea44f?style=flat-square)](https://luopc1218.github.io/magic-tower/)
[![Three.js](https://img.shields.io/badge/Three.js-HD--2D-000000?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)

[简体中文](./README.md) · **English** · [日本語](./README.ja.md)

</div>

---

## Overview

**Magic Tower · HD-2D** is a modern HD-2D pixel-art strategy dungeon game built with **Three.js, React, and TypeScript**. It combines 3D depth, tilt-shift bokeh, dynamic torch lighting, and classic pixel-art sprites in a responsive web experience for both desktop and mobile browsers, alongside a standalone single-file offline build.

## Screenshots

| Title Screen | HD-2D Dungeon Exploration |
| :---: | :---: |
| ![Title Screen](./docs/screenshots/title.jpg) | ![HD-2D Dungeon Exploration](./docs/screenshots/exploration.jpg) |

| Turn-Based Combat | Mobile Touch Layout |
| :---: | :---: |
| ![Turn-Based Combat](./docs/screenshots/battle.jpg) | <img src="./docs/screenshots/mobile.jpg" alt="Mobile Touch Layout" width="240" /> |

## Key Features

- **Real-Time HD-2D Rendering**: Three.js 3D stone architecture, dynamic torch lighting, bloom post-processing, rotatable camera angles, and configurable graphics quality.
- **Desktop & Mobile Ready**: Full keyboard controls on desktop; precision D-Pad, tap-to-move pathfinding, and touch-friendly UI on mobile devices.
- **Dual Audio Profiles**: Switch seamlessly between classic original tracks and JRPG arranged soundtracks with gapless looping and pre-decoded startup audio.
- **Multi-Language Support**: Built-in **Simplified Chinese, English, and Japanese** with automatic browser locale detection and live in-game switching.
- **Modern QoL & Offline Play**: 5 manual save slots, real-time auto-save, multi-step undo, bestiary damage analysis, floor warping, and single-file HTML offline packaging.

## Quick Start

### Play Online

Launch directly in any desktop or mobile browser via GitHub Pages:

👉 **[https://luopc1218.github.io/magic-tower/](https://luopc1218.github.io/magic-tower/)**

### Standalone Offline Version

Download `MagicTower-HD2D-v1.1.html` from [Releases](https://github.com/luopc1218/magic-tower/releases) and open it directly in any modern browser — no installation or local server required.

## Controls

| Action | Desktop (Keyboard) | Mobile (Touch) |
|---|---|---|
| Move / Interact / Battle | `↑ ↓ ← →` or `W A S D` | On-screen D-Pad / Tap tile to pathfind |
| Speed Up Battle | Hold `Space` | Press and hold anywhere on screen |
| Bestiary | `L` | Bottom **Bestiary** button |
| Floor Warp | `G` | Bottom **Warp** button |
| Undo Step | `Z` | Bottom **Undo** button |
| Rotate 3D Camera | `Q` / `E` | Bottom **Camera** button |
| Save & Load / Settings | `F` / `O` | Bottom **Save** / **Settings** buttons |
| Mute / Title Menu | `M` / `Esc` | Top mute / home buttons |

## Local Development & Build

Requirements: Node.js `>= 18`

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Type-check & production build (outputs to dist/)
npm run build

# Bundle standalone offline HTML (outputs to release/MagicTower-HD2D-v1.1.html)
npm run build:singlefile
```

## Tech Stack

- **Rendering**: Three.js (WebGL, UnrealBloomPass, custom Tilt-Shift shader)
- **Framework**: React 19, TypeScript 5, Vite 6
- **Audio**: Web Audio API (gapless looping, live soundtrack switching, boot pre-decoding)
- **Persistence**: Browser `localStorage` (auto-save & multi-slot save manager)
