# Project Overview

A real-time chat application comparing HTTP polling and WebSocket communication.

## Main Features

- Registration and login
- Persistent SQL Server message storage
- Direct and group chats
- HTTP polling
- WebSocket messaging
- Cross-protocol communication
- Live application metrics

## Demo Video

https://github.com/user-attachments/assets/fd131910-a383-43f4-931e-1608202fea2c

## How to Run

**Prerequisites:** Node.js 22.12 or later and npm, Microsoft SQL Server, ODBC Driver 17 for SQL Server, and a SQL Server account accessible through Windows integrated authentication.

**Database setup:** Run `server/database.sql` in SQL Server Management Studio or another SQL Server client against your server. The script creates the `ChatApp` database, tables, and stored procedures; run it on a fresh database installation.

**Environment:** Create `server/.env` with values for your installation. Use a long, unique session secret; do not commit it.

```dotenv
SQL_SERVER=localhost
SQL_DATABASE=ChatApp
SESSION_SECRET=replace-with-a-long-random-secret
```

Set `SQL_SERVER` to your SQL Server instance name if it differs from `localhost`.

**Server:** From the project root:

```sh
cd server
npm ci
node index.js
```

**Client:** In another terminal, from the project root:

```sh
cd client
npm ci
npm run dev -- --host
```

Open the Vite Network URL printed in the client terminal on another device connected to the same Wi-Fi as the server. Allow local connections through the server computer's firewall if needed. Choose a chat transport on the home page; use **Live metrics** to open the monitoring page.

## Project Structure

- `client/` contains the React interface and separate HTTP and WebSocket client services.
- `server/HTTP/` contains HTTP routes, services, repositories, and middleware.
- `server/websocket/` contains WebSocket messaging and connection helpers.
- `server/database.sql` defines the SQL Server database; `server/index.js` starts the server.
- `project-description/` contains the project specification and rubric.

## Documentation

The complete protocol design, implementation details, testing methodology, performance evaluation and limitations are documented in [design-document.pdf](./design-document.pdf).
