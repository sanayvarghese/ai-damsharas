# Realtime relay

A standalone WebSocket server for Prompt Pictures. It keeps rooms, retained state, and team-private topics in memory. No database, no accounts.

## Run

```bash
cd realtime
npm install
npm start
```

It listens on **port 3001** by default:

```
ws://localhost:3001/ws
```

The app connects to `ws://<page-host>:3001/ws` automatically. For a different host or port, set `NEXT_PUBLIC_WS_URL` in the Next.js app:

```env
NEXT_PUBLIC_WS_URL=ws://192.168.1.20:3001
```

## At the stall

Run the relay on the same laptop as the app. The startup log prints the LAN URLs, for example:

```
Network: ws://192.168.1.20:3001/ws
```

Phones on the same WiFi reach it through the laptop's IP. Allow port 3001 through the firewall if prompted.

## Deploy

Any host that supports long-lived WebSockets works: a small VPS, Railway, Render, Fly.io, or a Cloudflare Tunnel back to the laptop. Set `PORT` if the host requires it, then point `NEXT_PUBLIC_WS_URL` at the public `wss://` URL.

## Protocol

Client → server:

```json
{ "t": "join", "room": "ABC12", "team": 1 }
{ "t": "team", "team": 2 }
{ "t": "pub", "leaf": "state", "data": {}, "retain": true }
```

Server → client:

```json
{ "t": "msg", "leaf": "state", "data": {} }
```

Leaves: `state` (public room state), `t1` / `t2` (team-private, filtered by team), `act` (client actions), `ping` (host heartbeat).
