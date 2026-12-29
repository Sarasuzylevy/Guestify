import { clearUserScopedCache } from './authStorage';

export function clearClientSession(setAuth) {
  clearUserScopedCache();
  setAuth(null);
}
