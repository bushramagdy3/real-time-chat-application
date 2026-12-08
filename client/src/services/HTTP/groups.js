async function groupRequest(path, body) {
  let response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new Error('Unable to connect to the server. Please try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Unable to update the group. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export function createGroup(usernames, chatName) {
  return groupRequest('/api/chats/groups', { usernames, chatName });
}

export function addChatMember(chatId, username) {
  return groupRequest(`/api/chats/${encodeURIComponent(chatId)}/members`, { username });
}
