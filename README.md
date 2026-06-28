<div align="center">

# ◈ PRISM

**Drop a track. Watch the light bend.**

A browser-native audio visualizer with a synthwave horizon, real-time spectrum analysis, and bloom-soaked 3D scenery — no backend, no accounts, just your music.

<br />

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Web Audio API](https://img.shields.io/badge/Web_Audio_API-FF2D95?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

</div>

---

## What it does

Prism turns any audio file into a living scene. Load a track — drag-and-drop or file picker — and the Web Audio API drives both a **3D synthwave environment** and a **2D spectrum overlay** in sync.

The horizon pulses with bass. The grid scrolls into infinity. Frequency bars and a waveform layer on top while Unreal Bloom washes everything in neon.

```
     ╭──────────────────────────────────────────╮
     │              ░░▓▓██████▓▓░░              │
     │         ════ synthwave sun ════          │
     │    ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓    │
     │  ░░▒▒▓▓████ spectrum bars ████▓▓▒▒░░    │
     │  ～～～～～ waveform ～～～～～～～～～  │
     │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │
     ╰──────────────────────────────────────────╯
```

## Features

| | |
|---|---|
| **Drag & drop** | Drop audio anywhere on the canvas to start |
| **Full transport** | Play / pause, seek, loop, elapsed time |
| **Dual-layer visuals** | Three.js scene + 2D canvas spectrum & waveform |
| **Synthwave world** | Custom GLSL sky, scrolling grid, animated sun |
| **Bloom pipeline** | EffectComposer with UnrealBloomPass |
| **4 color palettes** | Neon Pulse, Cyber Dusk, Vapor Trail, Midnight Drive |
| **Custom branding** | Editable title & subtitle overlay |
| **Background images** | Upload any image with adjustable opacity |
| **Modular architecture** | Pluggable `VisualModule` system for new effects |

## Palettes

| Palette | Vibe |
|---------|------|
| **Neon Pulse** | Hot pink × cyan — classic arcade neon |
| **Cyber Dusk** | Magenta horizon, electric teal accents |
| **Vapor Trail** | Purple haze with ice-blue highlights |
| **Midnight Drive** | Deep crimson grid, late-night highway energy |

## Quick start

```bash
# clone
git clone git@github.com:callen55047/prism.git
cd prism

# install
npm install

# dev server → http://localhost:5173
npm run dev
```

Drop an `.mp3`, `.wav`, `.flac`, or any browser-supported audio file and hit play.

### Build for production

```bash
npm run build
npm run preview
```

## How it works

```
Audio File
    │
    ▼
AudioEngine ──► AnalyserNode ──► AudioFrame { freq, wave, bass, mid, treble }
    │                                    │
    │                                    ├──► Environment (3D shaders)
    │                                    └──► TwoDVisualizer (canvas bars + wave)
    │
    ▼
SceneManager ──► EffectComposer ──► Bloom ──► Screen
```

- **`AudioEngine`** — Web Audio API playback, seeking, loop, and frame analysis
- **`SceneManager`** — Three.js renderer, camera, module registry, bloom post-processing
- **`Environment`** — Persistent 3D backdrop: sky dome, infinite grid, striped sun
- **`TwoDVisualizer`** — 64-bar frequency display + oscilloscope waveform
- **`Transport`** — Playback controls and file input
- **`SettingsPanel`** — Palette, labels, background image, overlay opacity

## Project structure

```
prism/
├── src/
│   ├── audio/          AudioEngine + analysis
│   ├── core/           SceneManager, types
│   ├── theme/          Color palettes
│   ├── ui/             Transport + settings
│   ├── visuals/        3D environment + 2D visualizer
│   ├── main.ts         App entry point
│   └── style.css       UI styling
├── public/             Static assets
└── index.html
```

## Tech stack

- **[Vite](https://vitejs.dev/)** — dev server & bundler
- **[TypeScript](https://www.typescriptlang.org/)** — type-safe throughout
- **[Three.js](https://threejs.org/)** — WebGL rendering & post-processing
- **[Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)** — real-time audio analysis

## Browser support

Any modern browser with WebGL and Web Audio support — Chrome, Firefox, Safari, Edge.

> Audio playback requires a user gesture (click or drop) before the AudioContext can start, per browser autoplay policies.

---

<div align="center">

Built for people who still believe music should look as good as it sounds.

</div>
