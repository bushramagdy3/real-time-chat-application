async function authRequest(path, body, errorMessage) {
  let response;

  try {
    response = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error('Unable to connect to the server. Please try again.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || errorMessage);
  }
  return data;
}

export async function registerUser(username, password) {
  return authRequest('register', { username, password }, 'Unable to register. Please try again.');
}

export async function loginUser(username, password) {
  return authRequest('login', { username, password }, 'Unable to log in. Please try again.');
}

export async function logOutUser() {
  return authRequest('logout', undefined, 'Unable to log out. Please try again.');
}
