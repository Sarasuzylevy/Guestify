const AUTH_STORAGE_KEY = 'guestify_auth';

export function getUserCacheKey(userId, namespace) {
  return `guestify:${userId || 'anon'}:${namespace}`;
}

export function readAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export function writeAuthSession(session) {
  try {
    if (!session) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return;
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearUserScopedCache() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && (key === AUTH_STORAGE_KEY || key.startsWith('guestify:'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
    sessionStorage.clear();
  } catch {
    // Ignore storage errors in restricted environments
  }
}
