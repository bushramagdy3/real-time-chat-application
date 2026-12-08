# AGENTS.md

When developing the WebSockets API, do not modify the existing code in `server/HTTP/` or the client-side services in `client/src/services/HTTP/`. Add server-side WebSocket code as new files under `server/websocket/`. Of the existing server files, only `server/index.js` may be changed to integrate WebSockets; leave its existing HTTP route mounts and behavior unchanged.
