/**
 * Prompt Pictures realtime relay.
 *
 * A tiny standalone WebSocket server: rooms, retained messages, and
 * team-private topics. Runs on its own port so the Next.js app can be
 * deployed anywhere.
 *
 *   cd realtime
 *   npm install
 *   npm start          # ws://localhost:3001/ws
 */

const { createServer } = require("http");
const { networkInterfaces } = require("os");
const { WebSocketServer } = require("ws");

const port = parseInt(process.env.PORT || "3001", 10);
const hostname = process.env.HOST || "0.0.0.0";

const server = createServer((req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/plain",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
  });
  res.end("Prompt Pictures realtime relay\n");
});

const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  let pathname = "";
  try {
    pathname = new URL(req.url || "/", "http://localhost").pathname;
  } catch {
    return;
  }
  if (pathname !== "/ws") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit("connection", ws, req);
  });
});

/** roomCode -> { clients: Set<ws>, retained: Map<leaf, string> } */
const rooms = new Map();

function getRoom(code) {
  let room = rooms.get(code);
  if (!room) {
    room = { clients: new Set(), retained: new Map() };
    rooms.set(code, room);
  }
  return room;
}

function send(ws, msg) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

function broadcast(room, msg) {
  const raw = JSON.stringify(msg);
  for (const client of room.clients) {
    if (client.readyState === client.OPEN) client.send(raw);
  }
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.roomCode = null;
  ws.team = 0;

  ws.on("pong", () => {
    ws.isAlive = true;
  });

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.t === "join") {
      const code = String(msg.room || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 8);
      if (!code) return;
      if (ws.roomCode && ws.roomCode !== code) leaveRoom(ws);
      ws.roomCode = code;
      ws.team = Number(msg.team) || 0;
      const room = getRoom(code);
      room.clients.add(ws);
      for (const [leaf, data] of room.retained) {
        if (leaf === "t1" && ws.team !== 1) continue;
        if (leaf === "t2" && ws.team !== 2) continue;
        send(ws, { t: "msg", leaf, data: JSON.parse(data) });
      }
      return;
    }

    if (msg.t === "team") {
      ws.team = Number(msg.team) || 0;
      return;
    }

    if (msg.t === "pub" && ws.roomCode) {
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      const leaf = String(msg.leaf || "");
      const data = msg.data;

      if (msg.retain) {
        if (data === "" || data == null) room.retained.delete(leaf);
        else room.retained.set(leaf, JSON.stringify(data));
      }

      if (leaf === "t1" || leaf === "t2") {
        const team = leaf === "t1" ? 1 : 2;
        const rawMsg = JSON.stringify({ t: "msg", leaf, data });
        for (const client of room.clients) {
          if (client.team === team && client.readyState === client.OPEN) {
            client.send(rawMsg);
          }
        }
        return;
      }

      broadcast(room, { t: "msg", leaf, data });
    }
  });

  ws.on("close", () => leaveRoom(ws));
  ws.on("error", () => {});
});

function leaveRoom(ws) {
  if (!ws.roomCode) return;
  const room = rooms.get(ws.roomCode);
  if (room) {
    room.clients.delete(ws);
    if (room.clients.size === 0) rooms.delete(ws.roomCode);
  }
  ws.roomCode = null;
}

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      /* ignore */
    }
  }
}, 30000);

wss.on("close", () => clearInterval(heartbeat));

server.listen(port, hostname, () => {
  console.log("");
  console.log("  Prompt Pictures realtime relay");
  console.log(`  Local:   ws://localhost:${port}/ws`);
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`  Network: ws://${net.address}:${port}/ws`);
      }
    }
  }
  console.log("");
});

function shutdown() {
  clearInterval(heartbeat);
  wss.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
