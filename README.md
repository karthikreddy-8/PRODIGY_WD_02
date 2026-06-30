# Aether Stopwatch ⏱️
> A premium, modern, fully responsive stopwatch web application utilizing a futuristic Dark Glassmorphism aesthetic. Built entirely using semantic HTML5, Vanilla CSS3, and ES6 JavaScript.

---

## ✨ Features

- ⏱️ **High-Precision Chronometer**: Leverages high-frequency `requestAnimationFrame` updates coupled with differential delta timestamps (`performance.now()`) to prevent code-execution drifts. Works perfectly even if the browser tab runs in the background.
- 🔮 **Premium Glassmorphism UI**: Dynamic moving background gradients with glowing, blurred orbital elements. Real-time glass refraction styling, border glows, and frosted shadows.
- 🎛️ **Adaptable Button Controls**: Context-sensitive layout automatically enabling/disabling states based on the stopwatch status (Start, Pause, Resume, Reset, Lap).
- 🧬 **Zero-Dependency Sound Synthesizer**: Uses the browser's native **Web Audio API** to generate rich, electronic clicks and mechanical ticks on-the-fly. No heavy audio asset files or network dependencies needed!
- 🌓 **Integrated Theme Toggle**: Supports full Dark Mode and Light Mode frosted looks, saving the user's preference using browser `localStorage` persistent storage.
- 📜 **Detailed Lap Recorder**: Chronologically tracks lap times and splits, highlights the latest recorded lap, and auto-scrolls the panel smoothly.
- 🖥️ **Fullscreen Display Toggle**: Supports true fullscreen modes for large dashboard or timer displays.
- 📅 **Dynamic Header Clock**: Real-time localized calendar, date, and current clock time updating every second.
- ⌨️ **Keyboard Shortcut Support**: Execute key functions instantly from the keyboard.

---

## ⌨️ Keyboard Shortcuts Reference

Open the hotkey menu in the application by clicking the keyboard icon or press these bindings directly:

| Key | Action |
|---|---|
| <kbd>Space</kbd> | Toggle timer (Start / Pause / Resume) |
| <kbd>L</kbd> | Record new lap time (Running state only) |
| <kbd>R</kbd> | Reset chronometer (Paused / Idle states only) |
| <kbd>F</kbd> | Toggle Fullscreen Mode |
| <kbd>S</kbd> | Toggle Audio Effects (Click Sound & Ticking) |
| <kbd>T</kbd> | Toggle Light / Dark Mode theme |
| <kbd>Escape</kbd>| Close help overlays or dialogs |

---

## 📁 Project Structure

```text
Stopwatch/
├── index.html   # Main layout and semantic UI
├── style.css    # Responsive styles, glass effects, animations, light/dark values
├── script.js    # Time engine, Web Audio synths, shortcut events, local storage
└── README.md    # Documentation and quickstart guide
```

---

## 🚀 Getting Started

The project is entirely serverless and has zero build requirements.

1. Clone or download this project.
2. Navigate to the `Stopwatch/` directory.
3. Open `index.html` in any modern web browser (Google Chrome, Mozilla Firefox, Safari, Microsoft Edge).
4. For sound effects to work, click anywhere on the interface first to authorize the Web Audio API context.

---

## 🎨 Visual Elements

### 🌙 Dark Theme (Default)
- **Background**: Conic/radial shifting gradients between deep violet, cobalt blue, and night-sky black.
- **Glass Card**: Frosted translucency with purple/blue border highlight reflections (`backdrop-filter: blur(25px)`).
- **Text**: Solid white with radiant Orbitron shadows.

### ☀️ Light Theme
- **Background**: Soft, pastel gradients shifting across sky blue, lilac pink, and ivory white.
- **Glass Card**: High-contrast frosted glass with intense white borders and soft shadow drops.
- **Text**: Dark indigo ink text for premium legibility.
