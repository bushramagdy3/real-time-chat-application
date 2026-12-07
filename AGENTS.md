# AGENTS.md

## Project context

This is the CSEN 503 real-time chat project. The React/Vite client and Express server run on a laptop that phones reach over a local network. Express uses SQL Server and cookie-based sessions. HTTP mode uses regular POST requests and polls the chat list and open conversation roughly every 500 ms. WebSocket is the second messaging mode. Registration with persistent history and group chat are the chosen extra features. See [README.md](README.md) for setup and current status.

## Protect the existing HTTP implementation

- Do not edit, move, rename, or reorganize existing server routes in `server/routes/`. Preserve their paths, methods, middleware, request bodies, response shapes, and status codes. Do not change the existing route mounts in `server/index.js`.
- Do not edit existing server services, repositories, authentication middleware, database connection, or SQL schema and procedures as part of WebSocket work. Import or call existing functions where they fit. Keep WebSocket-specific code in new files. Ask the maintainer before changing protected server code or the database.
- Do not change existing HTTP fetch helpers in `client/src/services/auth.js` or `client/src/services/chats.js`. Keep their exports and behavior. React components, pages, and context may be edited to wire in WebSocket mode. Preserve HTTP polling and the existing HTTP UI flow.
- Avoid unrelated refactors, formatting, renames, and dependency upgrades. If you find an existing issue outside your task, describe it to the maintainer.

## Add WebSocket alongside Express

- Limit WebSocket routes and events to chat operations, such as retrieving or reading messages and adding messages. Registration, login, logout, and checking login status belong to the existing HTTP authentication flow; do not implement them as WebSocket routes, events, or custom authentication logic.
- Put the socket connection and message handling in a new module under `server/websocket/`. Use a dedicated endpoint such as `/chat-socket` on the same Node HTTP server. The WebSocket module should own the upgrade and socket events. It should use the same database and session configuration as Express.
- In `server/index.js`, limit changes to the wiring needed to attach the new module to the HTTP server and share the existing session middleware. Keep session settings, middleware order, HTTP mounts, and port intact. Add only the dependency needed for WebSocket to the server manifest and lockfile. If the Vite proxy needs a dedicated WebSocket entry, add it alongside the existing `/api` entry.
- Add the browser WebSocket code in a new module or hook. Use the existing mode selector to start and stop it. Leave the existing HTTP fetch helpers in place and stop the WebSocket connection when the user switches to HTTP mode or logs out.
- Reuse the existing session and authentication middleware to establish the user for a WebSocket connection; do not write a separate login-status check in WebSocket routes or events. Check chat membership before accepting an action or delivering chat data. Persist accepted messages to SQL Server before notifying recipients. Use stored message IDs to merge live and reconnect deliveries without duplicates.
- Check delivery in both directions with one browser in HTTP mode and one in WebSocket mode. HTTP clients should see messages from either mode through polling. WebSocket clients should receive messages sent over HTTP too. If that needs a hook in an existing HTTP handler, explain the proposed change and get maintainer approval before editing that handler.

## Before handing off

- List the files you added or edited and what each change does.
- Check that the existing HTTP login, chat creation, message sending, and polling flow still works. Test WebSocket sending, receiving, and automatic catch-up after a disconnect. Say which checks you ran and which still need the team's SQL Server or phones.
