import { writeAuthSession } from './authStorage';

export function clearClientSession(setAuth) {
  writeAuthSession(null);
  try {
    sessionStorage.clear();
  } catch {
    // מתעלם משגיאות אחסון בסביבות מוגבלות
  }
  setAuth(null);
}
