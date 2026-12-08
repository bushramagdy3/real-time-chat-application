# Real-Time Chat Application

A browser-based messaging app for the CSEN 503 Computer Networks project. Team members use their phones to exchange direct and group messages while a laptop runs the app and database. The project compares two application-layer protocols for the same chat experience. Users can choose **HTTP polling** or **WebSocket** on the home page.

## How the app works

One laptop runs the Express backend and SQL Server. The React frontend runs in each user's browser. On the same Wi-Fi network or hotspot, each phone opens the app using the laptop's local IP address. After signing in, users can open their conversations, read stored history, and send messages.

The connection choice applies to each browser. Both modes use the same accounts, conversation membership, and message history.

Registration, login, logout, and checking login status use the existing HTTP authentication flow. WebSocket routes and events are only for chat operations, such as retrieving or reading messages and adding messages; they do not implement authentication or login-status checks. WebSocket connections reuse the existing session and authentication middleware, and chat actions still require conversation membership.

| Mode | When you send a message | When you receive a message |
| --- | --- | --- |
| **HTTP polling** | The browser submits a `POST` request and Express saves the message in SQL Server. | The browser sends a `GET` request roughly every 500 ms to check for updates. A new message appears when the next successful poll returns it. |
| **WebSocket** | The browser sends the message over an open WebSocket connection and the backend saves it in SQL Server. | The server pushes saved messages to connected recipients. After a disconnect, the browser reconnects and retrieves missed messages from stored history. |

Two people can choose different modes for the same conversation. If you choose WebSocket and your friend chooses HTTP, your message appears on their next successful poll. If they reply over HTTP, the server saves the reply and pushes it through your WebSocket connection.

## Project plan

1. **Accounts and persistent history.** Use registration, login, and cookie-based sessions to identify users. Keep messages in SQL Server so users can open their history on another device and after a server restart.
2. **HTTP messaging.** Use authenticated HTTP routes to create chats, open conversations, and send messages. Poll the chat list and active conversation to receive updates automatically.
3. **WebSocket messaging.** Attach a dedicated WebSocket endpoint to the existing server for chat operations. Reuse the existing authenticated session, push messages to connected recipients, and catch up from the database after reconnecting. Keep authentication in the HTTP flow.
4. **Group chat.** Use conversation membership to send a message to multiple people and keep group history separate from direct chats. Group members should receive missed messages once after reconnecting.
5. **Demo and comparison.** Test both protocols with multiple phones on the same local network. Verify routing, reconnect behavior, and live metrics, then compare results such as message delivery latency under the same conditions.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, and CSS |
| Backend | Node.js, Express, and `express-session` |
| Database | Microsoft SQL Server, T-SQL stored procedures, and the `mssql` driver with `msnodesqlv8` |
| Messaging | HTTP with JSON requests and responses, and WebSocket |
| Demo network | Local Wi-Fi or hotspot with one server laptop and multiple phone browsers |

## Repository structure

| Path | What goes there |
| --- | --- |
| `client/src/pages/` | Home page and protocol selector, registration, login, conversation list, and chat screens |
| `client/src/components/` | Reusable interface elements, including chat headers, message bubbles, and the message composer |
| `client/src/context/` | Shared React state for the selected protocol and chat list |
| `client/src/services/HTTP/` | Browser-side HTTP requests for authentication and chat actions |
| `client/src/styles/` | Styles for the React screens and components |
| `client/vite.config.js` | Vite configuration and proxy that forwards `/api` requests to Express |
| `server/index.js` | Express entry point, session setup, and HTTP route mounting |
| `server/HTTP/routes/` | HTTP endpoints for authentication and chats |
| `server/HTTP/services/` | Input validation, application logic, and HTTP responses |
| `server/HTTP/repositories/` | Queries and stored procedure calls to SQL Server |
| `server/HTTP/middleware/` | Session checks for protected routes |
| `server/websocket/` | Reserved for the future WebSocket implementation |
| `server/db.js` and `server/database.sql` | SQL Server connection settings, schema, and stored procedures |

See [AGENTS.md](AGENTS.md) for the boundaries on AI-assisted changes and where to add the WebSocket code.

## Local setup

### 1. Prepare the database

Use a machine with Node.js and npm, access to a Microsoft SQL Server instance, and **ODBC Driver 17 for SQL Server**. The existing backend configuration uses Windows integrated authentication through `msnodesqlv8`, so the account running the backend needs access to the SQL Server instance and database.

On a fresh instance, open [server/database.sql](server/database.sql) in SQL Server Management Studio and execute it once. It creates the `ChatApp` database, its stored procedures, and four tables.

| Table | What it stores |
| --- | --- |
| `Users` | Usernames and password hashes |
| `Chats` | Conversation IDs and optional names |
| `ChatMembers` | Which users belong to each direct or group conversation |
| `Messages` | The sender, conversation, content, and timestamp for each message |

If an earlier version of `ChatApp` already exists, coordinate a schema upgrade before running a fresh setup against that database.

### 2. Configure and start Express

Create `server/.env`. Set `SQL_SERVER` to your SQL Server instance, such as `localhost` or `localhost\SQLEXPRESS`, and generate a random session secret. Keep the real `.env` out of Git.

```dotenv
SQL_SERVER=localhost
SQL_DATABASE=ChatApp
SESSION_SECRET=replace-with-a-long-random-secret
```

From the repository root, open a terminal and run the backend on port `3000`.

```sh
cd server
npm ci
node index.js
```

### 3. Start Vite

In a second terminal, starting from the repository root, run the client.

```sh
cd client
npm ci
npm run dev -- --host
```

Open the **Local** URL printed by Vite on the laptop. For a phone, connect it to the same Wi-Fi or hotspot and open Vite's **Network** URL, such as `http://192.168.1.20:5173`. Use the address shown in your terminal. On a phone, `localhost` refers to the phone itself.

Append `/api/health` to that URL to check that the phone can reach Express through Vite. A response of `{"status":"ok"}` confirms the connection. Registering and signing in also exercises the database.

### 4. Try a conversation

Open the app on two phones or in two separate browser profiles. Select **HTTP** on the home page to test the polling flow, then sign in as two different users. Use the new chat button to start a conversation by username, open the conversation on both devices, and send a message in each direction.

To create a group in HTTP mode, select the new chat button, choose **Group**, and enter at least two other registered usernames. Use **Add another member** for additional people, optionally enter a chat name, and select **Create chat**. To add someone later, open the conversation, select the add-member icon in the header, and enter their username. Usernames are checked before the chat is created. If a database error occurs while adding members afterward, the chat may be created with only some of its members; open it and add the remaining members.

The group routes use the existing `CreateChat` and `AddChatMember` procedures; no database migration is needed when both procedures are already installed. Restart Express after updating the backend. Group operations currently use HTTP; WebSocket messaging is not yet implemented.
