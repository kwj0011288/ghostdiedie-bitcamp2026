# Ghostdiedie

> **Play now → [ghostdiedie.surf](https://ghostdiedie.surf/)**  
> **Technical paper → [project_tech_paper.tex](./project_tech_paper.tex)**

A real-time multiplayer 3D fighting game controlled entirely through a standard laptop webcam.  
No VR headset. No motion sensors. No installation. Just open the URL and fight.

---

## The Name

**Ghost** — your opponent is invisible to you. You're staring at a screen, throwing punches and kicks at thin air.  
**Die die (다이다이)** — a 1-on-1 fight, head to head.

Put together: *a 1-on-1 fight against someone you can't see* — which is exactly what it feels like to play.

---

## What It Is

You punch — your character punches. You kick — your character kicks.  
Everything runs in your browser: pose detection, 3D rendering, and live multiplayer combat over the internet.

- **Webcam motion control** — punch, kick, jump, headbutt, move left/right detected live at ~20 fps
- **Real-time multiplayer** — server-authoritative combat via WebSocket
- **Live opponent video** — peer-to-peer webcam feed via WebRTC during the match
- **Two arenas** — Underground Brutalism and Neon Synthwave Grid
- **Full game loop** — room creation → arena select → character select → calibration → best-of-3 combat

---

## Architecture

```
Browser (Player A)                    Browser (Player B)
┌────────────────────────────┐        ┌────────────────────────────┐
│  Ghostdiedie-FE            │        │  Ghostdiedie-FE            │
│  React 19 + Three.js       │        │  React 19 + Three.js       │
│  MediaPipe Tasks Vision    │        │  MediaPipe Tasks Vision    │
│  (in-browser CV, WASM/GPU) │        │  (in-browser CV, WASM/GPU) │
│  Rapier physics            │        │  Rapier physics            │
└────────┬───────────────────┘        └──────────────┬─────────────┘
         │  WebSocket (game events)                   │
         │  HTTP (room / user API)                    │
         └──────────────────┬─────────────────────────┘
                            │
                  ┌─────────▼────────┐
                  │  Ghostdiedie-BE  │
                  │  FastAPI         │
                  │  Room Manager    │
                  │  Combat Engine   │
                  │  Supabase        │
                  └──────────────────┘

         ◄──────── WebRTC (peer-to-peer video) ────────►
```

| Channel | Purpose |
|---|---|
| WebSocket (`wss://api.ghostdiedie.club/ws/{room}`) | Game events, combat results, position sync, WebRTC signalling |
| WebRTC | Live webcam video between players (no game data) |
| HTTP (`https://api.ghostdiedie.club`) | Room management, user registration, face processing |

---

## Repositories

| Directory | Description |
|---|---|
| [`Ghostdiedie-FE/`](./Ghostdiedie-FE/) | React + Three.js frontend — 3D scene, in-browser CV, game UI |
| [`Ghostdiedie-BE/`](./Ghostdiedie-BE/) | FastAPI backend — room management, combat engine, WebSocket server |

---

## Live URLs

| Service | URL |
|---|---|
| Game | [ghostdiedie.surf](https://ghostdiedie.surf/) |
| API | [api.ghostdiedie.club](https://api.ghostdiedie.club) |
| API Docs | [api.ghostdiedie.club/docs](https://api.ghostdiedie.club/docs) |

---

## How to Play

1. Open **[ghostdiedie.surf](https://ghostdiedie.surf/)** in a modern browser (Chrome recommended)
2. Allow webcam access
3. Upload a face photo and enter your name
4. Create a room or join with an 8-digit code
5. Select an arena (host only) and a character
6. Complete the ~4-second calibration — stand neutral, facing the camera
7. Fight

### Controls (detected via webcam)

| Action | Gesture |
|---|---|
| Move left / right | Shift your body sideways past your shoulder-width threshold |
| Walk forward / back | Lean toward or away from the camera |
| Punch (left) | Extend your left wrist into your torso zone with speed |
| Punch (right) | Extend your right wrist into your torso zone with speed |
| Kick | Raise one hip significantly higher than the other |
| Jump | Jump — event fires on landing |
| Headbutt | Fast downward nod, straight-line motion |
