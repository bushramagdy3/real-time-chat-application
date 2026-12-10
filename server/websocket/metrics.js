// Each connected socket records the chats it has successfully joined. The
// union of those IDs is the set of rooms with at least one connected client.
function getWebSocketMetrics(wss) {
  const chatIds = new Set();
  let connections = 0;
  for (const socket of wss.clients) {
    if (socket.readyState !== 1) continue; // WebSocket.OPEN
    connections += 1;
    for (const chatId of socket.joinedChats || []) chatIds.add(chatId);
  }
  return { connections, rooms: chatIds.size };
}

module.exports = getWebSocketMetrics;
