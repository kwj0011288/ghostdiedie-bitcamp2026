# Ghostdiedie — Frontend

> **Play now → [ghostdiedie.surf](https://ghostdiedie.surf/)**

React + Three.js frontend for Ghostdiedie.  
Handles the 3D game scene, in-browser pose detection, and all game UI.  
Computer vision runs entirely in the browser — no Python, no local process, no installation required.

---

## Tech Stack

| Concern | Technology |
|---|---|
| Framework | React 19 + Vite 8 |
| 3D rendering | Three.js 0.183 via React Three Fiber 9 |
| Physics | `@react-three/rapier` 2.2 (Rapier WASM) |
| 3D helpers | `@react-three/drei` 10 |
| Routing | React Router v7 |
| Styling | Tailwind CSS 4 |
| In-browser CV | `@mediapipe/tasks-vision` 0.10.34 (WASM + GPU delegate) |

---

## Project Structure

```
Ghostdiedie-FE/
├── src/
│   ├── app/
│   │   └── AppFlow.jsx           # Root router, shared state, CV lifecycle
│   ├── api/
│   │   └── client.js             # HTTP + WebSocket API helpers
│   ├── room/                     # Pre-game UI pages
│   │   ├── LandingPage.jsx
│   │   ├── LobbyPage.jsx         # Face upload + name entry
│   │   ├── CreateRoom.jsx
│   │   ├── JoinRoom.jsx
│   │   ├── ArenaSelect.jsx
│   │   ├── CharacterSelect.jsx
│   │   ├── CalibrationPage.jsx
│   │   └── HowToPlay.jsx
│   ├── game/
│   │   ├── GameScene.jsx         # Main R3F canvas + multiplayer wiring
│   │   ├── components/
│   │   │   ├── Arena.jsx         # Underground Brutalism arena
│   │   │   ├── Arena2.jsx        # Neon Synthwave Grid arena
│   │   │   ├── PlayerCharacter.jsx
│   │   │   ├── OpponentCharacter.jsx
│   │   │   ├── FighterBody.jsx   # GLB model loader + face texture
│   │   │   ├── FollowCamera.jsx
│   │   │   └── HUD.jsx           # HP bars, gauge, round counter, video overlay
│   │   ├── hooks/
│   │   │   ├── usePoseDetection.js   # MediaPipe pipeline + action detectors
│   │   │   ├── useWebcam.js
│   │   │   ├── useMultiplayer.js     # Game WebSocket
│   │   │   └── useWebRTC.js          # Peer-to-peer video
│   │   └── constants/
│   │       └── game.js           # Arena dimensions, speeds, character model paths
│   ├── components/
│   │   ├── Button.jsx            # Shared button (variant: primary | ghost)
│   │   └── FaceUpload.jsx        # Webcam capture + face API upload
│   └── assets/
│       ├── background/           # Background images, logo
│       └── howtoplay/            # Gesture tutorial videos (.webm)
├── public/
├── .env.example
├── vite.config.js
└── package.json
```

---

## Local Development

### Prerequisites

- Node.js 18+
- A webcam
- A `.env` file (see below)

### Install and run

```bash
cd Ghostdiedie-FE
npm install
npm run dev
```

Dev server runs at `http://localhost:5173`.  
No separate process needed — CV runs entirely in the browser.

### Environment Variables

Copy `.env.example` to `.env`:

```
VITE_API_BASE_URL=https://api.ghostdiedie.club
VITE_API_KEY=your_api_key_here
ASSET_BASE=https://pub-47d048287a894262a754bbc1e905b4ff.r2.dev
```

> **Note:** Vercel uses `ASSET_BASE` (without the `VITE_` prefix). The `vite.config.js` `define` block maps it to `import.meta.env.VITE_ASSET_BASE` at build time so both local (`VITE_ASSET_BASE`) and Vercel (`ASSET_BASE`) deployments work.

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `https://api.ghostdiedie.club` | Backend API base URL |
| `VITE_API_KEY` | — | `X-API-Key` header value |
| `ASSET_BASE` / `VITE_ASSET_BASE` | R2 public URL | Base URL for `.glb` character models |

### Build

```bash
npm run build     # Outputs to dist/
npm run preview   # Preview the production build locally
```

Deployable as a static site to Vercel, Netlify, or any static host.

---

## Application Flow

```
/                   LandingPage      — logo, START, HOW TO PLAY
/how-to-play        HowToPlay        — looping gesture tutorial videos
/start              LobbyPage        — webcam face capture + name entry
/create             CreateRoom       — create room, share 8-digit code
/join               JoinRoom         — enter 8-digit code to join
/arena              ArenaSelect      — host picks arena; guest polls
/select             CharacterSelect  — both players pick a character
/calibration        CalibrationPage  — ~4 s neutral-stance calibration
/game               GameScene        — live 3D combat
```

All pages are connected through `AppFlow.jsx`, which owns shared state (userId, roomCode, selectedCharacter, etc.) and the MediaPipe CV lifecycle.

---

## Computer Vision Layer

CV runs entirely in the browser via `usePoseDetection.js`:

1. Loads MediaPipe WASM runtime from CDN
2. Creates `PoseLandmarker` (lite float16 model, GPU delegate, VIDEO mode)
3. Runs a `requestAnimationFrame` loop throttled to ~20 fps (50 ms)
4. On each frame: extracts 33 body landmarks → feeds five detectors → emits at most one action via priority filter

**Per-session calibration** (75 frames ≈ 3.75 s) anchors two reference values to the current player:
- `cal_nose_x` — lateral centre
- `cal_shoulder_w` — depth neutral / shoulder width baseline

**Action detectors:**

| Action | Detection Principle |
|---|---|
| Punch (L/R) | Wrist zone-entry into torso bounding box + speed > 12 px/frame + 0.25 s cooldown |
| Kick | Hip tilt asymmetry `Δy > 0.06` + 0.6 s cooldown |
| Jump | Hip `y` rises above 20-frame baseline; fires on landing |
| Headbutt | Downward nose velocity > 0.025 + straight-line constraint + 0.8 s cooldown |
| Walk L/R | Nose `x` displacement from `cal_nose_x` beyond ±60% of `cal_shoulder_w` |
| Walk F/B | Smoothed shoulder width vs. baseline: >140% = forward, <80% = backward |

**Priority** (one action per frame): `headbutt > jump > kick > punch > walk-lateral > walk-depth`

---

## Multiplayer

Two concurrent real-time channels per game session:

| Channel | Path | Used For |
|---|---|---|
| WebSocket | Client → Server → Client | Action labels, combat results, position sync, animation relay, WebRTC signalling |
| WebRTC | Client ↔ Client (P2P) | Live webcam video only |

The game WebSocket is established after both players complete calibration and confirm readiness. All damage calculation happens server-side; the client only sends action label strings.

---

## Character Models

Four `.glb` models served from Cloudflare R2:

| Key | Model File |
|---|---|
| `blue` | `character_blue.glb` |
| `red` | `character_red.glb` |
| `black` | `character_black.glb` |
| `white` | `character_white.glb` |

Each player's face (256×256 circular PNG, base64) is applied as a texture to the head mesh at runtime.
