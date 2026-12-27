import React, { useEffect, useState } from 'react';
import { readAuthSession, writeAuthSession } from './auth/authStorage';
import { loginWithEmailPassword } from './auth/signInClient';

const SERVER_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8000';

function App() {
  const [mode, setMode] = useState('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [auth, setAuth] = useState(() => readAuthSession());

  useEffect(() => {
    writeAuthSession(auth);
  }, [auth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setMessage('Please enter both email and password.');
      setIsError(true);
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    if (mode === 'login') {
      const result = await loginWithEmailPassword(normalizedEmail, password);
      if (!result.ok) {
        setMessage(result.error);
        setIsError(true);
        setIsSubmitting(false);
        return;
      }

      setAuth(result.session);
      setMessage('Login successful');
      setIsError(false);
      setPassword('');
      setIsSubmitting(false);
      return;
    }

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();

    if (!trimmedFirstName || !trimmedLastName) {
      setMessage('Please enter both first name and last name.');
      setIsError(true);
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch(`${SERVER_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: trimmedFirstName,
          last_name: trimmedLastName,
          email: normalizedEmail,
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const detail =
          data.detail ||
          (response.status === 400
            ? 'Email address is already registered.'
            : 'An error occurred.');
        setMessage(detail);
        setIsError(true);
        return;
      }

      setMessage(data.message || 'Registration successful! You can now log in.');
      setIsError(false);
      setFirstName('');
      setLastName('');
      setPassword('');
    } catch {
      setMessage('Unable to connect to the server.');
      setIsError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (auth) {
    return (
      <div style={styles.page}>
        <header style={styles.header}>
          <span style={styles.brand}>Guestify</span>
          <span style={styles.headerTag}>Private Wedding Coordination</span>
        </header>

        <main style={styles.main}>
          <div style={styles.card}>
            <div style={styles.badge}>Connected</div>
            <h1 style={styles.title}>Welcome back</h1>
            <p style={styles.subtitle}>{auth.email}</p>
            <button
              type="button"
              style={styles.button}
              onClick={() => {
                setAuth(null);
                setFirstName('');
                setLastName('');
                setEmail('');
                setPassword('');
                setMessage('');
                setIsError(false);
              }}
            >
              Log out
            </button>
          </div>
        </main>

        <footer style={styles.footer}>
          Guestify · Curated by Tamar Bernat, Eden Amzallag, Sara Levy &amp; Ester Madar
        </footer>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <span style={styles.brand}>Guestify</span>
        <span style={styles.headerTag}>Wedding Coordination &amp; Guest Platform</span>
      </header>

      <main style={styles.main}>
        <form style={styles.card} onSubmit={handleSubmit}>
          <div style={styles.cardHeader}>
            <div style={styles.badge}>
              {mode === 'login' ? 'Member Access' : 'Create Account'}
            </div>
            <h1 style={styles.title}>
              {mode === 'login' ? 'Sign In to Guestify' : 'Join Guestify'}
            </h1>
            <p style={styles.subtitle}>
              {mode === 'login'
                ? 'Access your wedding workspace, guest list and RSVPs.'
                : 'Start planning your wedding and managing your guests.'}
            </p>
          </div>

          {mode === 'register' && (
            <>
              <div style={styles.fieldGroup}>
                <label style={styles.label} htmlFor="first-name-input">
                  First name
                </label>
                <input
                  id="first-name-input"
                  style={styles.input}
                  type="text"
                  autoComplete="given-name"
                  placeholder="Sara"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label} htmlFor="last-name-input">
                  Last name
                </label>
                <input
                  id="last-name-input"
                  style={styles.input}
                  type="text"
                  autoComplete="family-name"
                  placeholder="Levy"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </>
          )}

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="email-input">
              Email address
            </label>
            <input
              id="email-input"
              style={styles.input}
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="password-input">
              Password
            </label>
            <input
              id="password-input"
              style={styles.input}
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {message && (
            <div
              role="alert"
              style={{
                ...styles.alert,
                ...(isError ? styles.alertError : styles.alertSuccess),
              }}
            >
              {message}
            </div>
          )}

          <button type="submit" style={styles.button} disabled={isSubmitting}>
            {isSubmitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Log in'
              : 'Sign up'}
          </button>

          <p style={styles.switchText}>
            {mode === 'login' ? "Don't have an account yet? " : 'Already registered? '}
            <button
              type="button"
              style={styles.switchLink}
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setMessage('');
                setIsError(false);
              }}
            >
              {mode === 'login' ? 'Sign up here' : 'Log in here'}
            </button>
          </p>
        </form>
      </main>

      <footer style={styles.footer}>
        Guestify · Curated by Tamar Bernat, Eden Amzallag, Sara Levy &amp; Ester Madar
      </footer>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    background: '#FFFFFF',
    color: '#4E3940',
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  },
  header: {
    maxWidth: '1152px',
    width: '100%',
    margin: '0 auto',
    padding: '20px 24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottom: '1px solid #ECDCD9',
    boxSizing: 'border-box',
  },
  brand: {
    fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
    fontSize: '26px',
    fontWeight: 600,
    letterSpacing: '0.02em',
    color: '#9E5D6D',
  },
  headerTag: {
    fontSize: '12px',
    color: '#8C767D',
  },
  main: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 16px',
    background: 'linear-gradient(180deg, #FFFFFF 0%, #FBF6F4 100%)',
  },
  card: {
    background: '#FFFFFF',
    padding: '36px 32px',
    borderRadius: '14px',
    border: '1px solid #ECDCD9',
    boxShadow: '0 10px 30px rgba(78, 57, 64, 0.06)',
    width: '100%',
    maxWidth: '420px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxSizing: 'border-box',
  },
  cardHeader: {
    textAlign: 'center',
    marginBottom: '4px',
  },
  badge: {
    display: 'inline-block',
    alignSelf: 'center',
    padding: '4px 10px',
    borderRadius: '999px',
    background: '#F9ECEF',
    border: '1px solid #E6CAD1',
    color: '#9E5D6D',
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    marginBottom: '10px',
  },
  title: {
    fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
    fontSize: '28px',
    fontWeight: 600,
    color: '#4E3940',
    margin: '0 0 6px 0',
  },
  subtitle: {
    fontSize: '13px',
    color: '#665057',
    margin: 0,
    lineHeight: 1.5,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#4E3940',
  },
  input: {
    padding: '11px 13px',
    borderRadius: '8px',
    border: '1px solid #DFC9C5',
    background: '#FFFFFF',
    color: '#4E3940',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  button: {
    padding: '12px 16px',
    background: '#9E5D6D',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 600,
    letterSpacing: '0.02em',
    cursor: 'pointer',
    marginTop: '4px',
  },
  alert: {
    padding: '11px 13px',
    borderRadius: '8px',
    fontSize: '12.5px',
    lineHeight: 1.45,
    border: '1px solid transparent',
  },
  alertError: {
    background: '#FDF1F3',
    borderColor: '#F0CAD2',
    color: '#A63448',
  },
  alertSuccess: {
    background: '#EFF7F3',
    borderColor: '#C9E0D5',
    color: '#2F6B54',
  },
  switchText: {
    textAlign: 'center',
    margin: '4px 0 0 0',
    fontSize: '12.5px',
    color: '#665057',
  },
  switchLink: {
    background: 'none',
    border: 'none',
    padding: 0,
    color: '#9E5D6D',
    fontWeight: 600,
    fontSize: '12.5px',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  footer: {
    padding: '18px 24px',
    textAlign: 'center',
    fontSize: '11.5px',
    color: '#8C767D',
    borderTop: '1px solid #ECDCD9',
    background: '#FFFFFF',
  },
};

export default App;