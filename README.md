# G0753 – Nautilus Collimator

A 2D underwater vehicle physics and particle-beam collimator puzzle adventure built from scratch with HTML5 Canvas, CSS3, ES Modules, and procedural Web Audio.

## Overview

Deep beneath the ocean lies the abandoned **Nautilus System**, a submerged research network designed to stabilize abyssal energy vents using high-precision particle beams. Operating an experimental submersible fitted with **chamber-ballast collimator technology**, you must navigate treacherous trenches, balance ballast chambers, compress and steer particle beams into parallel rays, survive crushing depth gradients and thermal cycles, and reactivate all four sectors.

## Features

- **Hydrodynamic Vehicle Physics**: Smooth thrust acceleration, underwater drag, depth pressure, buoyancy and pitch tilt driven by twin ballast chambers, plus directional water currents.
- **Chamber-Ballast Collimator System**:
  - Independently adjust Left (`Q`) and Right (`E`) ballast chambers (`Shift + Q/E` to release).
  - In free flight, ballast alters submersible buoyancy, pitch trim, and handheld beam width.
  - Inside a Collimator Node's cyan coupling halo, `Q` and `E` synchronize the node's hydraulic chambers to narrow wide beams (`<= 14.5 px`) and steer parallel rays into Target Apertures.
  - **Dual-Output Prism Splitters** divide a collimated stream into two perpendicular beams simultaneously.
  - **Cryo-Coolant Pulse (`C`)** expends Beam Energy to chill nearby collimator chambers, suppressing thermal expansion.
- **Navigation & Survival**:
  - **Live Tactical Sonar Minimap & Edge Objective Pings** plus an active **Sonar Ping (`F`)** to locate hazards and distant nodes.
  - **Safe-Zone Hull Stabilization, Repair Cells, and Mid-Sector Checkpoints** allow tactical recovery and checkpoint respawning in deeper sectors.
- **Clues, Themes & UI/UX**:
  - **3-Tier Progressive Clues (`H`)**, **World-Space Clue Beacons**, **Live Alignment Coach**, and a **Sector Field Notes Checklist (`N`)**.
  - **5 Switchable Visual Themes (`T`)**: *Abyssal Cyan*, *Bioluminescent Violet*, *Volcanic Thermal Amber*, *Emerald Trench*, and *High-Contrast Sonar*.
  - **Mission Timer, S/A/B Sector Ranks, Zero-Hint Mastery Badges**, clickable HUD ballast `−/+` steppers, event toast notifications, and an optional **On-Screen Touch Flight Pad**.
- **Environmental Physics**:
  - **Crushing Depth Gradients**: Sweeping and pulsing high-pressure zones with warning telegraphs and Safe Zone shelters.
  - **Thermal Vents & Cycles**: Ambient temperature cycles and localized thermal vents expand collimator chambers asymmetrically, requiring active compensation.
  - **Underwater Currents**: Directional fluid forces affecting vehicle trajectory.
- **Procedural Web Audio Engine**: Synthesized deep-ocean ambience, speed-reactive engine & propeller sound, pneumatic ballast valves, harmonic beam hum, collimator chimes, pressure alarms, and victory fanfare with Master/Music/SFX/Mute controls.

## Controls

| Input | Action |
| :--- | :--- |
| `W` / `Up Arrow` | Ascend (vertical upward thrust) |
| `S` / `Down Arrow` | Dive (vertical downward thrust) |
| `A` / `Left Arrow` | Move backward (left thrust) |
| `D` / `Right Arrow` | Move forward (right thrust) |
| `Q` (`Shift + Q`) | Adjust Left Ballast Chamber (up / down) |
| `E` (`Shift + E`) | Adjust Right Ballast Chamber (up / down) |
| `Space` | Fire / hold Particle Beam |
| `Mouse Move` | Aim submersible particle beam emitter |
| `C` | Vent Cryo-Coolant pulse (cools nearby collimators) |
| `F` | Emit active sonar ping (reveals hazards & targets) |
| `H` | Toggle 3-tier dynamic stage hint & clue beacons |
| `N` | Open Sector Field Notes & clue checklist |
| `T` | Cycle visual UI & ocean theme |
| `Escape` | Pause / Resume |

## Four Playable Sectors

1. **Sector 01 – The Abyssal Entry (Medium)**: Calm introductory trench with interactive 5-step flight & collimator training, an offline relay node, and a two-node collimator chamber leading to the Research Station airlock.
2. **Sector 02 – The Pressure Corridor (Hard)**: Narrow industrial corridor with strong opposing currents, pulsing and sweeping crushing depth gradients, Safe Zone alcoves, and thermal vent expansion.
3. **Sector 03 – The Fractured Trench (Very Hard)**: Dark volcanic trench with branching passages, two damaged Power Nodes, volcanic thermal vents, strong shear currents, and a five-collimator puzzle network.
4. **Sector 04 – The Nautilus Core (Expert / Final)**: Massive abyssal reactor dome with extreme temperature cycles, four active crushing gradients, West/East/Zenith collimator chains, and an interactive Core Awakening finale cinematic.

## Local Execution

Because the game uses native ES modules (`<script type="module">`), serve the directory over a local HTTP server:

```bash
# Using Python 3
python3 -m http.server 8080

# Or using Node.js
npx serve .
```

Then open `http://localhost:8080` in any modern desktop browser.

## Project Structure

```text
g0753-nautilus-collimator/
├── index.html          # Viewport, HUD, and native <dialog> screens
├── css/
│   └── styles.css      # Layered CSS3 architecture and abyssal UI styling
├── js/
│   ├── main.js         # Application entry point
│   ├── engine.js       # Game loop, state machine, tutorial, and HUD sync
│   ├── physics.js      # Hydrodynamics, collisions, thermal/pressure, ray optics
│   ├── levels.js       # Configurations for Sectors 1–4
│   ├── renderer.js     # 2D Canvas visuals, submarine animations, beam FX
│   └── audio.js        # Procedural Web Audio synthesizer
├── .gitignore
└── README.md
```
