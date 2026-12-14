import React, { useEffect, useState } from 'react';

const SERVER_URL = 'http://localhost:8000';

function App() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [services, setServices] = useState([]);
  const [servicesError, setServicesError] = useState('');

  useEffect(() => {
    if (!loggedInUser) return;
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
  }, [loggedInUser]);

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

  if (loggedInUser) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.title}>Welcome!</h1>
          <p style={{ textAlign: 'center', color: '#555' }}>{loggedInUser}</p>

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

          <button
            style={styles.button}
            onClick={() => {
              setLoggedInUser(null);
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
  subtitle: {
    fontSize: '18px',
    color: '#1a1a2e',
    margin: '8px 0 0'
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  listItem: {
    background: '#eef2ff',
    color: '#3730a3',
    padding: '6px 12px',
    borderRadius: '999px',
    fontSize: '14px'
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
  }
};

export default App;