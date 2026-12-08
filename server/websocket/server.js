
const WebSocket = require("ws");
// Import HTTP tools so we can create a response object for session checking.
const http = require("http");
// Import existing database functions for retrieving chats and saving messages.
const { getUserChat, saveMessage } = require("../HTTP/repositories/chats.js");
// Store connected clients according to the chats they have joined.
const chatRooms = new Map();

// Create a WebSocket server and connect it to the existing HTTP server.
function createWebSocketServer(server, sessionMiddleware) {

    // Create the WebSocket server without opening a separate port.
    const wss = new WebSocket.Server({ noServer: true });

    // Listen for requests trying to upgrade an HTTP connection to WebSocket.
    server.on("upgrade", (request, socket, head) => {

       // Create a response object for the session middleware.
const response = new http.ServerResponse(request);


        // Check the user's existing login session.
        sessionMiddleware(request, response, (error) => {

            // Reject the connection if checking the session fails.
            if (error) {
                socket.write("HTTP/1.1 500 Internal Server Error\r\n\r\n");
                socket.destroy();
                return;
            }

            // Reject the connection if the user is not logged in.
            if (!request.session || !request.session.userId) {
                socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
                socket.destroy();
                return;
            }

            // Accept the WebSocket connection for logged-in users.
            wss.handleUpgrade(request, socket, head, (ws) => {
                wss.emit("connection", ws, request);
            });
        });


            // Accept the WebSocket connection for logged-in users.
            wss.handleUpgrade(request, socket, head, (ws) => {
                wss.emit("connection", ws, request);
            });
        });
    

    // Run this code whenever a user successfully connects.
    wss.on("connection", (ws, request) => {

        // Get the ID of the user from their login session.
        const userId = request.session.userId;

        // Display a message in the server terminal.
        console.log(`User ${userId} connected through WebSocket`);

        // Listen for messages sent by this client.
        ws.on("message", async (rawData) => {

            // Convert the received message into JavaScript data.
            let data;

            try {
                data = JSON.parse(rawData.toString());
            } catch (error) {
                // Create a room for this chat if one does not already exist.
if (!chatRooms.has(chatId)) {
    chatRooms.set(chatId, new Set());
}

// Add this client to the chat room.
chatRooms.get(chatId).add(ws);

// Remember which chats this client has joined.
if (!ws.joinedChats) {
    ws.joinedChats = new Set();
}
ws.joinedChats.add(chatId);

// Send the previous messages to the client.
ws.send(JSON.stringify({
    type: "chat:history",
    chatId: chatId,
    messages: chat.messages
}));
                return;
            }

            // Handle a request to join a chat.
            if (data.type === "chat:join") {

                const chatId = Number(data.chatId);

                // Make sure the chat ID is a valid positive integer.
                if (!Number.isSafeInteger(chatId) || chatId <= 0) {
                    ws.send(JSON.stringify({
                        type: "error",
                        message: "Invalid chat ID"
                    }));
                    return;
                }

                try {
                    // Check that this user belongs to the requested chat.
                    const chat = await getUserChat(chatId, userId);

                    if (!chat) {
                        ws.send(JSON.stringify({
                            type: "error",
                            message: "Chat not found or access denied"
                        }));
                        return;
                    }

                    // Send the previous messages to the client.
                    ws.send(JSON.stringify({
                        type: "chat:history",
                        chatId: chatId,
                        messages: chat.messages
                    }));

                } catch (error) {
                    console.error("Error loading chat history:", error);

                    ws.send(JSON.stringify({
                        type: "error",
                        message: "Could not load chat history"
                    }));
                }
            }
        });


        // Detect when the user disconnects.
        ws.on("close", () => {
            console.log(`User ${userId} disconnected`);
        });

        // Detect WebSocket connection errors.
        ws.on("error", (error) => {
            console.log(`WebSocket error for user ${userId}:`, error.message);
        });
    });

    // Return the WebSocket server so other files can use it.
    return wss;
}

// Export the function so index.js can import it.
module.exports = createWebSocketServer;
