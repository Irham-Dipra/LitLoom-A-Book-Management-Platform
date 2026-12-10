// Sign-in state lives in localStorage (keys the pages already read: token, user, loggedIn, userId).
// Visitors without an account are signed in automatically as the shared demo reader,
// unless they signed out on purpose (demoOptOut).
import API_URL from '../config/api';

const KEYS = ['token', 'user', 'loggedIn', 'userId', 'authToken', 'demo'];

export function saveSession({ token, user }, { demo = false } = {}) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('loggedIn', 'true');
  localStorage.setItem('userId', user.id);
  if (demo) {
    localStorage.setItem('demo', '1');
  } else {
    localStorage.removeItem('demo');
    localStorage.removeItem('demoOptOut');
  }
}

// Signing out keeps the visitor signed out (no automatic demo sign-in afterwards).
export function clearSession() {
  KEYS.forEach((k) => localStorage.removeItem(k));
  localStorage.setItem('demoOptOut', '1');
}

export const isDemoSession = () => localStorage.getItem('demo') === '1';

function tokenExpired(token) {
  try {
    const { exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !exp || exp * 1000 < Date.now() + 60 * 1000;
  } catch {
    return true;
  }
}

// Called once before the app renders. Never blocks for more than a few seconds.
export async function ensureDemoSession() {
  const token = localStorage.getItem('token');
  if (token && !(isDemoSession() && tokenExpired(token))) return;
  if (!token && localStorage.getItem('demoOptOut') === '1') return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${API_URL}/auth/demo`, { method: 'POST', signal: controller.signal });
    clearTimeout(timer);
    const data = await res.json();
    if (data.success) saveSession(data, { demo: true });
  } catch {
    // Offline or slow: the site still works signed out.
  }
}

// "Explore with the demo account" on the sign-in pages: undo an earlier sign-out and sign in as the demo reader.
export async function startDemo() {
  localStorage.removeItem('demoOptOut');
  ['token', 'user', 'loggedIn', 'userId', 'demo'].forEach((k) => localStorage.removeItem(k));
  await ensureDemoSession();
}
