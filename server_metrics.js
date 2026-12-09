/**
 * Minimal real-time metrics for the CSEN 503 checklist item:
 * "Server provides real-time metrics and statistics (e.g., number of active
 * connections, transmission rates) for monitoring and debugging."
 *
 * Drop this file into server/metrics.js and wire it from index.js
 * (see the short integration notes at the bottom).
 */

const metrics = {
  messagesSentTotal: 0,
  messagesSentWindow: [], // timestamps of recent sends (ms)
  startedAt: Date.now(),
};

/** Call once for every successfully persisted message (HTTP or WebSocket). */
function recordMessageSent() {
  const now = Date.now();
  metrics.messagesSentTotal += 1;
  metrics.messagesSentWindow.push(now);
  // keep only the last 60 seconds
  const cutoff = now - 60_000;
  while (metrics.messagesSentWindow.length && metrics.messagesSentWindow[0] < cutoff) {
    metrics.messagesSentWindow.shift();
  }
}

/**
 * Build a snapshot. Pass the live WebSocket server instance and (optionally)
 * the chatRooms Map so the numbers stay accurate.
 *
 * @param {import('ws').Server | null} wss
 * @param {Map | null} chatRooms
 * @param {import('express-session').Store | null} sessionStore  (optional)
 */
function getSnapshot(wss = null, chatRooms = null, sessionStore = null) {
  const now = Date.now();
  const cutoff = now - 60_000;
  // defensive filter in case recordMessageSent was not called for a while
  const recent = metrics.messagesSentWindow.filter((t) => t >= cutoff);

  let activeWebSocketConnections = 0;
  if (wss && wss.clients) {
    activeWebSocketConnections = wss.clients.size;
  }

  let openChatRooms = 0;
  if (chatRooms) {
    openChatRooms = chatRooms.size;
  }

  return {
    activeWebSocketConnections,
    openChatRooms,
    messagesSentTotal: metrics.messagesSentTotal,
    messagesSentLastMinute: recent.length,
    uptimeSeconds: Math.floor((now - metrics.startedAt) / 1000),
    timestamp: new Date(now).toISOString(),
  };
}

/**
 * Express route handler.
 * Usage:
 *   const { metricsHandler, recordMessageSent } = require('./metrics');
 *   app.get('/metrics', (req, res) => metricsHandler(req, res, wss, chatRooms));
 */
function metricsHandler(req, res, wss = null, chatRooms = null) {
  res.json(getSnapshot(wss, chatRooms));
}

module.exports = {
  recordMessageSent,
  getSnapshot,
  metricsHandler,
};

/*
 * ---------- Integration sketch (edit server/index.js) ----------
 *
 * const { metricsHandler, recordMessageSent } = require('./metrics');
 *
 * // after createWebSocketServer(...)
 * // export chatRooms from websocket/server.js if you want room counts, or
 * // leave it null – connection count alone already satisfies the checklist.
 *
 * app.get('/metrics', (req, res) => {
 *   metricsHandler(req, res, wss, null);
 * });
 *
 * // In the HTTP sendMessage service and in websocket persistMessageOnce /
 * // broadcast path, call recordMessageSent() after a successful insert.
 *
 * // Vite proxy already forwards /api/* → Express, so phones can open
 * // http://<laptop-ip>:5173/api/metrics during the demo.
 */
