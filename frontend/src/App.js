import React, { useEffect, useState } from 'react';
import { readAuthSession, writeAuthSession } from './auth/authStorage';
import { loginWithEmailPassword } from './auth/signInClient';
import { getFriendlyAuthError } from './auth/authErrors';
import { clearClientSession } from './auth/logout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { VendorForm } from './components/VendorForm';
import { TaskVendors } from './components/TaskVendors';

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
  const [services, setServices] = useState([]);
  const [servicesError, setServicesError] = useState('');

  useEffect(() => {
    writeAuthSession(auth);
  }, [auth]);

  // Task #55: load the official wedding services list once the user is signed in
  useEffect(() => {
    if (!auth) return;
    fetch(`${SERVER_URL}/api/services`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        setServices(data.services);
        setServicesError('');
      })
      .catch(() => setServicesError('Unable to load the wedding services.'));
  }, [auth]);

  const handleLogout = () => {
    clearClientSession(setAuth);
    setEmail('');
    setPassword('');
    setMessage('');
    setIsError(false);
    setMode('login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setMessage(getFriendlyAuthError(400, 'Please enter both email and password.'));
      setIsError(true);
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    if (mode === 'login') {
      const result = await loginWithEmailPassword(normalizedEmail, password);
      if (!result.ok) {
        setMessage(getFriendlyAuthError(result.status, result.error));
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
        setMessage(getFriendlyAuthError(response.status, data.detail));
        setIsError(true);
        return;
      }

      setMessage(data.message || 'Registration successful');
      setIsError(false);
      setFirstName('');
      setLastName('');
      setPassword('');
    } catch {
      setMessage(getFriendlyAuthError(0));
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

        <input
          style={styles.input}
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button type="submit" style={styles.button} disabled={isSubmitting}>
          {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>

        {message && (
          <p
            role="alert"
            style={{
              color: isError ? 'crimson' : 'seagreen',
              textAlign: 'center',
              marginTop: 12,
            }}
          >
            {message}
          </p>
        )}

        <p style={{ textAlign: 'center', marginTop: 16, color: '#666' }}>
          {mode === 'login' ? "Don't have an account yet? " : 'Already registered? '}
          <span
            style={{ color: '#4f46e5', cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setMessage('');
              setIsError(false);
            }}
          >
            {mode === 'login' ? 'Sign up here' : 'Log in here'}
          </span>
        </p>
      </form>
      </main>
    </div>
  );

  return (
    <ProtectedRoute auth={auth} fallback={authScreen}>
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.title}>Welcome!</h1>
          <p style={{ textAlign: 'center', color: '#555' }}>{auth?.email}</p>

          <h2 style={styles.subtitle}>Wedding services</h2>
          {servicesError ? (
            <p style={{ color: 'crimson', textAlign: 'center' }}>{servicesError}</p>
          ) : (
            <ul style={styles.list}>
              {services.map((service) => (
                <li key={service.id} style={styles.listItem}>{service.name}</li>
              ))}
            </ul>
          )}

          <TaskVendors />

          <VendorForm userId={auth?.userId} />

          <button type="button" style={styles.button} onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </ProtectedRoute>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f0f2f5',
    fontFamily: 'Arial, sans-serif',
  },
  card: {
    background: 'white',
    padding: '40px',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    width: '360px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  title: {
    textAlign: 'center',
    color: '#1a1a2e',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '18px',
    color: '#1a1a2e',
    margin: '8px 0 0',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  listItem: {
    background: '#eef2ff',
    color: '#3730a3',
    padding: '6px 12px',
    borderRadius: '999px',
    fontSize: '14px',
  },
  input: {
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '16px',
    outline: 'none',
  },
  button: {
    padding: '12px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer',
    marginTop: '4px',
  },
};

export default App;
