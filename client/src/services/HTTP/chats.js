export async function getChats() {
  let response;
  try {
    response = await fetch('/api/chats');
  } catch (error) {
    throw new Error('Unable to connect to the server. Please try again.');
  }

  if (response.status === 401) {
    const error = new Error('Please sign in to see your conversations.');
    error.status = 401;
    throw error;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !Array.isArray(data.chats)) {
    throw new Error(data.message || 'Unable to load conversations. Please try again.');
  }
  return data.chats;
}

async function chatRequest(path, options, fallbackMessage) {
  let response;
  try {
    response = await fetch(path, options);
  } catch (error) {
    throw new Error('Unable to connect to the server. Please try again.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || fallbackMessage);
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function getChat(chatId) {
  const data = await chatRequest(`/api/chats/${encodeURIComponent(chatId)}`, undefined, 'Unable to load this conversation.');
  if (!data.chat || !Array.isArray(data.chat.members) || !Array.isArray(data.chat.messages)) {
    throw new Error('Unable to load this conversation.');
  }
  return data;
}

export async function createChat(username, chatName) {
  return chatRequest('/api/chats', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, chatName }),
  }, 'Unable to create this chat. Please try again.');
}

export async function sendMessage(chatId, content) {
  return chatRequest(`/api/chats/${encodeURIComponent(chatId)}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  }, 'Unable to send the message. Please try again.');
}
