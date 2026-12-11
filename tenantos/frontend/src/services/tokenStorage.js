// Keeps the JWT and the signed-in user in localStorage.
// Note: localStorage is simple and fine for development. For production, consider
// httpOnly cookies, which JavaScript cannot read (better protection against XSS).

const TOKEN_KEY = 'tenantos_token';
const USER_KEY = 'tenantos_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function getStoredUser() {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function setStoredUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
