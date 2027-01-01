const SERVER_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8000';

export async function loginWithEmailPassword(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!normalizedEmail || !rawPassword) {
    return { ok: false, status: 400, error: 'Please enter both email and password.' };
  }

  try {
    const res = await fetch(`${SERVER_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, password: rawPassword }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data.detail || 'Invalid email or password.',
      };
    }

    return {
      ok: true,
      session: {
        email: data.email || normalizedEmail,
        userId: data.user_id ?? null,
      },
    };
  } catch {
    return { ok: false, status: 0, error: 'Unable to connect to the server.' };
  }
}
