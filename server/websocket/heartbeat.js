// Detect connections that disappear without a close frame, such as a phone
// losing its network. Terminating them also triggers the existing room cleanup.
function monitorWebSocketConnections(wss) {
  const alive = new WeakMap();
  wss.on('connection', (socket) => {
    alive.set(socket, true);
    socket.on('pong', () => alive.set(socket, true));
  });

  const timer = setInterval(() => {
    for (const socket of wss.clients) {
      if (socket.readyState !== 1) continue;
      if (alive.get(socket) === false) {
        socket.terminate();
      } else {
        alive.set(socket, false);
        socket.ping();
      }
    }
  }, 4000);
  timer.unref();
  wss.once('close', () => clearInterval(timer));
}

module.exports = monitorWebSocketConnections;
