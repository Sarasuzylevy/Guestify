import React, { useState } from 'react';

const SERVER_URL = 'http://localhost:8000';

const RSVP_OPTIONS = [
  { value: 'yes', label: 'Yes', color: '#16a34a' },
  { value: 'maybe', label: 'Maybe', color: '#d97706' },
  { value: 'no', label: 'No', color: '#dc2626' }
];

function App() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [rsvpStatus, setRsvpStatus] = useState(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpError, setRsvpError] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) {
      setMessage('Please enter both email and password.');
      setIsError(true);
      return;
    }

    const endpoint = mode === 'login' ? '/api/login' : '/api/register';
    try {
      const response = await fetch(`${SERVER_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      if (response.ok) {
        setMessage(data.message);
        setIsError(false);
        if (mode === 'login') {
          setLoggedInUser(email);
          setUserId(data.user_id ?? null);
          setRsvpStatus(data.rsvp_status ?? null);
          setRsvpMessage('');
          setRsvpError(false);
        }
      } else {
        setMessage(data.detail || 'An error occurred.');
        setIsError(true);
      }
    } catch (err) {
      setMessage('Unable to connect to the server.');
      setIsError(true);
    }
  };

  const handleRsvp = async (status) => {
    if (userId === null) {
      setRsvpMessage('Missing user ID.');
      setRsvpError(true);
      return;
    }

    setRsvpLoading(true);
    setRsvpMessage('');
    setRsvpError(false);

    try {
      const response = await fetch(`${SERVER_URL}/api/rsvp`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, status })
      });

      const data = await response.json();
      if (response.ok) {
        setRsvpStatus(data.rsvp_status);
        setRsvpMessage(`Your RSVP is saved: ${data.rsvp_status.toUpperCase()}`);
        setRsvpError(false);
      } else {
        setRsvpMessage(data.detail || 'Failed to save RSVP.');
        setRsvpError(true);
      }
    } catch (err) {
      setRsvpMessage('Unable to connect to the server.');
      setRsvpError(true);
    } finally {
      setRsvpLoading(false);
    }
  };

  if (loggedInUser) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.title}>Welcome!</h1>
          <p style={{ textAlign: 'center', color: '#555' }}>{loggedInUser}</p>

          <div style={styles.rsvpSection}>
            <p style={styles.rsvpTitle}>Are you attending?</p>
            <div style={styles.rsvpRow}>
              {RSVP_OPTIONS.map((option) => {
                const isSelected = rsvpStatus === option.value;
                return (
                  <button
                    key={option.value}
                    disabled={rsvpLoading}
                    onClick={() => handleRsvp(option.value)}
                    style={{
                      ...styles.rsvpButton,
                      background: isSelected ? option.color : '#f3f4f6',
                      color: isSelected ? 'white' : '#1f2937',
                      border: `2px solid ${option.color}`,
                      opacity: rsvpLoading ? 0.6 : 1
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {rsvpMessage && (
              <p
                style={{
                  color: rsvpError ? 'crimson' : 'seagreen',
                  textAlign: 'center',
                  marginTop: 8,
                  fontSize: '14px'
                }}
              >
                {rsvpMessage}
              </p>
            )}
          </div>

          <button
            style={styles.button}
            onClick={() => {
              setLoggedInUser(null);
              setUserId(null);
              setRsvpStatus(null);
              setRsvpMessage('');
              setEmail('');
              setPassword('');
              setMessage('');
            }}
          >
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>
          {mode === 'login' ? 'Log In' : 'Sign Up'}
        </h1>

        <input
          style={styles.input}
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          style={styles.input}
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button style={styles.button} onClick={handleSubmit}>
          {mode === 'login' ? 'Log in' : 'Sign up'}
        </button>

        {message && (
          <p style={{ color: isError ? 'crimson' : 'seagreen', textAlign: 'center', marginTop: 12 }}>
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
            }}
          >
            {mode === 'login' ? 'Sign up here' : 'Log in here'}
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f0f2f5',
    fontFamily: 'Arial, sans-serif'
  },
  card: {
    background: 'white',
    padding: '40px',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    width: '360px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  title: {
    textAlign: 'center',
    color: '#1a1a2e',
    marginBottom: '8px'
  },
  input: {
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    fontSize: '16px',
    outline: 'none'
  },
  button: {
    padding: '12px',
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer',
    marginTop: '4px'
  },
  rsvpSection: {
    marginTop: '8px',
    marginBottom: '8px'
  },
  rsvpTitle: {
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: '10px'
  },
  rsvpRow: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'space-between'
  },
  rsvpButton: {
    flex: 1,
    padding: '10px 8px',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: 'pointer'
  }
};

export default App;