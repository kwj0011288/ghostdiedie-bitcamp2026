# Ghostdiedie — Backend

FastAPI backend for Ghostdiedie.  
Handles room lifecycle, user registration, face processing, server-authoritative combat, and WebSocket game sessions.

- **API:** `https://api.ghostdiedie.club`
- **Docs:** `https://api.ghostdiedie.club/docs`

---

## Tech Stack

| Component | Technology |
|---|---|
| Web framework | FastAPI 0.115 + Uvicorn 0.32 |
| Database | Supabase (PostgreSQL) via `supabase-py` 2.9.1 |
| Room state | In-memory Python `dict` (600 s TTL) |
| Face processing | OpenCV Headless + Pillow (Haar cascade crop → 256×256 circular PNG) |
| Auth | Static API key (`X-API-Key` header) |
| Deployment | Procfile-based (Railway-compatible) |
| Domain | `api.ghostdiedie.club` |

---

## Project Structure

```
Ghostdiedie-BE/
├── main.py                  # FastAPI app entry point, router registration
├── core/
│   ├── config.py            # Supabase client + env vars
│   └── auth.py              # X-API-Key verification dependency
├── routers/
│   ├── face.py              # POST /api/face — face crop + base64 encoding
│   ├── users.py             # GET /api/user/register
│   ├── rooms.py             # Room CRUD + calibration + status endpoints
│   ├── characters.py        # Character query + image endpoints
│   ├── matches.py           # Match persistence + leaderboard
│   └── websocket.py         # WebSocket game server + combat engine dispatch
├── models/
│   └── schemas.py           # Pydantic models for requests, responses, WS messages
├── services/
│   ├── room_manager.py      # In-memory room dict + background cleanup thread
│   ├── combat.py            # Damage calculation, gauge, round/match logic
│   └── user_manager.py      # Supabase user helpers
├── schema.sql               # DB schema (run in Supabase SQL Editor)
├── test_ws.html             # Manual WebSocket test page
├── Procfile                 # `web: uvicorn main:app --host 0.0.0.0 --port $PORT`
└── requirements.txt
```

---

## Local Setup

### 1. Create a virtual environment

```bash
cd Ghostdiedie-BE
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Environment variables

Create `.env` in `Ghostdiedie-BE/`:

```
SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
SUPABASE_KEY=your-supabase-anon-key
API_KEY=your-api-key
```

### 3. Run

```bash
uvicorn main:app --reload --port 8000
```

- `http://localhost:8000` — health check
- `http://localhost:8000/docs` — Swagger UI
- `http://localhost:8000/test` — WebSocket test page

---

## Authentication

All `/api/*` HTTP endpoints require the `X-API-Key` header.  
WebSocket connections are excluded (no header support in browser WebSocket API).

```
X-API-Key: <your-api-key>
```

---

## HTTP API

### Face — `POST /api/face`

Accepts a multipart image upload. Processing pipeline:
1. Decode with OpenCV
2. Run Haar cascade frontal face detector (`scaleFactor=1.1`, `minNeighbors=5`, `minSize=(60,60)`)
3. Fall back to centre crop if no face detected
4. Apply 35% padding → resize to 256×256 (LANCZOS) → circular alpha mask
5. Encode as PNG → base64 data URL

**Response:** `{ face_id, face_url }` — `face_url` is a `data:image/png;base64,...` string applied as a texture on the character head mesh.

### User — `GET /api/user/register`

| Param | Description |
|---|---|
| `name` | Display name |
| `face_id` | ID from `/api/face` |

**Response:** `{ user_id, name, profile_image_url }`

### Room

| Method | Endpoint | Key Params | Response |
|---|---|---|---|
| `GET` | `/api/room/create` | `user_id`, `character_id` | `{ code, owner, expires_in }` |
| `GET` | `/api/room/join` | `code`, `user_id`, `character_id` | `{ success, code, owner, guest }` |
| `GET` | `/api/room/confirm` | `code`, `user_id` | `{ confirmed, both_confirmed }` |
| `GET` | `/api/room/arena` | `code`, `user_id`, `arena_key` | `{ updated, arena_key }` |
| `GET` | `/api/room/character` | `code`, `user_id`, `character_id` | `{ updated, character_id, both_characters_selected }` |
| `GET` | `/api/room/calibration` | `code`, `user_id`, `ready` | `{ updated, ready, both_calibrated }` |
| `GET` | `/api/room/status` | `code` | `{ code, status, arena_key, owner, guest, both_confirmed, both_calibrated, expires_in }` |

**Room state machine:**
```
waiting → ready → calibrated → confirmed → playing → finished
```

**Room TTL:** 600 seconds. Rooms not in `playing` state are deleted by a background cleanup thread running every 10 s.  
Room codes are 8-digit random decimal strings.

### Characters

| Method | Endpoint | Response |
|---|---|---|
| `GET` | `/api/characters` | `[{ id, name, max_hp, attack, max_special_gauge }]` |
| `GET` | `/api/characters/{id}` | Single character record |
| `GET` | `/api/characters/{id}/image` | WebP image binary (no auth) |

### Matches

| Method | Endpoint | Response |
|---|---|---|
| `POST` | `/api/matches` | `{ match_id, created_at }` |
| `GET` | `/api/leaderboard` | `[{ player_name, wins }]` |

---

## WebSocket — `wss://api.ghostdiedie.club/ws/{room_code}`

**Query param:** `?user_id={user_id}`

### Connection preconditions (checked before accepting)

The server rejects (close code 4001) unless:
1. Room exists and both players have joined
2. Both players confirmed via `/api/room/confirm`
3. Both players selected a character via `/api/room/character`
4. Both players completed calibration via `/api/room/calibration`

Duplicate connections by the same `user_id` are rejected (close code 4003).

### Game start

When both connections are established the server initialises combat state and sends `game_start` to both players:

```json
{
  "type": "game_start",
  "player_index": 0,
  "server_now_ms": 1712900000000,
  "countdown_start_ms": 1712900001500,
  "me": { "name": "...", "character_id": 1, "profile_image_url": "data:...", "hp": 200, "special_gauge": 0 },
  "opponent": { ... }
}
```

Countdown duration: `6400 ms` (5 × 1000 ms steps + 1400 ms "FIGHT!" display).  
Actions received before `fight_start_time` are silently dropped.

### Server → Client messages

| Type | Trigger | Key Fields |
|---|---|---|
| `game_start` | Both WS connected | `player_index`, `server_now_ms`, `countdown_start_ms`, `me`, `opponent` |
| `action_result` | You attacked | `damage`, `first_hit`, `blocked`, `is_special`, `missed`, `my_hp`, `opponent_hp`, `my_gauge`, `opponent_gauge` |
| `hit_received` | Opponent attacked | Same fields, perspective-swapped |
| `round_end` | HP reaches 0 | `round_number`, `winner_index`, `round_wins`, `game_over` |
| `round_start` | New round begins | `round_number`, `server_now_ms`, `countdown_start_ms` |
| `game_end` | Match over | `winner_name`, `loser_name`, `duration_seconds`, `round_wins` |
| `position_sync` | Opponent moved | `position`, `isMoving`, `movingBackward` |
| `attack_anim` | Opponent attacking | `action` |
| `opponent_left` | Opponent disconnected | — |
| `afk_timeout` | 30 s inactivity | — |

### Client → Server messages

| Type | Payload |
|---|---|
| `player_action` | `{ type: "player_action", action: "right punch" \| "left punch" \| "kick" \| "headbutt" \| "special" }` |
| `position_sync` | `{ type: "position_sync", position: [x, y, z], isMoving: bool, movingBackward: bool }` |
| `attack_anim` | `{ type: "attack_anim", action: string }` |
| `webrtc_offer` / `webrtc_answer` / `webrtc_ice` | WebRTC signalling — relayed verbatim to opponent |

---

## Combat System

All damage is computed server-side. Clients send only action label strings.

### Base damage

| Action | Base | Multiplier | Final |
|---|---|---|---|
| `right punch` | 8 | 1.0× | 8 |
| `left punch` | 8 | 1.0× | 8 |
| `kick` | 8 | 1.3× | ~10 |
| `headbutt` | 8 | 1.15× | ~9 |
| `special` | 8 | 3.0× | 24 |

### Modifiers (applied in order)

1. **First-hit bonus (1.2×):** opponent's last action was >1.0 s ago and attack is not a special
2. **Block (0.5×):** defender gains +8 gauge
3. **Special cost:** requires exactly 100 gauge; silently discarded if insufficient

### Gauge economy

| Event | Change |
|---|---|
| Land punch / kick / headbutt | +12 |
| Land special | −100 |
| Block a hit | +8 (defender) |

Gauge caps at 100, floors at 0.

### Attack range enforcement

Server tracks 3D world position from `position_sync`. Attacks beyond max range return `missed=True` with zero damage.

| Action | Max Range (world units) |
|---|---|
| `left punch` / `right punch` | 2.3 |
| `kick` | 3.0 |
| `headbutt` | 1.9 |
| `special` | 2.5 |

### Round and match structure

- **Best of 3 rounds** — first to 2 round wins takes the match
- Round ends on KO (HP ≤ 0)
- 3.5 s pause after KO, then `round_start` or `game_end`
- HP resets to 200, gauge to 0 between rounds
- **AFK timeout:** 30 s inactivity → `afk_timeout` broadcast, room terminated

---

## Database Schema

Run `schema.sql` in the Supabase SQL Editor.

| Table | Description |
|---|---|
| `characters` | Character records (name, max_hp, attack, max_special_gauge) |
| `users` | Registered players (user_id, name, profile_image_url) |
| `matches` | Match history (room_code, winner, loser, duration, character IDs) |

---

## Deployment

The backend ships with a `Procfile` compatible with Railway, Heroku, and Render:

```
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

Required environment variables:

```
SUPABASE_URL=...
SUPABASE_KEY=...
API_KEY=...
```

### Temporary player registration for a demo

Registration and room lookup use Supabase by default. If the database is unavailable,
set `DEMO_IN_MEMORY_USERS=1` and restart a single worker on one replica. Keep the three
required variables above configured. The API key check still applies.

The worker retains the last 64 registrations in memory. Restarting it clears them.
Character data, match history and the leaderboard still require Supabase. Remove
`DEMO_IN_MEMORY_USERS` and restart to resume persistent registration. Demo registrations
are never copied to Supabase.
