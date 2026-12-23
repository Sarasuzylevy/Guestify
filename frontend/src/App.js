import React, { useState, useEffect, useRef } from 'react';

const API_URL = 'http://localhost:8000';

export default function App() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [rsvpStatus, setRsvpStatus] = useState(null);
  const [pendingInvitations, setPendingInvitations] = useState([]);

  const rsvpSectionRef = useRef(null);

  // שליפת הזמנות ממתינות מהבקאנד (טסק 82)
  const fetchPendingInvitations = async (user) => {
    if (!user) {
      setPendingInvitations([]);
      return;
    }

    try {
      const params = new URLSearchParams();
      if (user.user_id) params.append('guest_uid', String(user.user_id));
      if (user.email) params.append('guest_email', user.email);

      const res = await fetch(`${API_URL}/api/invitations/pending?${params.toString()}`);
      if (!res.ok) {
        setPendingInvitations([]);
        return;
      }
      const data = await res.json();
      setPendingInvitations(data.pending_invitations || []);
    } catch {
      setPendingInvitations([]);
    }
  };

  useEffect(() => {
    fetchPendingInvitations(currentUser);
  }, [currentUser]);

  // התחברות או הרשמה
  const handleAuth = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const endpoint = isLoginMode ? '/api/login' : '/api/register';

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || 'Authentication failed');
        setLoading(false);
        return;
      }

      if (isLoginMode) {
        const userObj = {
          user_id: data.user_id,
          email: data.email || email,
        };
        setCurrentUser(userObj);
        setRsvpStatus(data.rsvp_status || null);
        setMessage(data.message);
      } else {
        setMessage('Registration successful! You can now log in.');
        setIsLoginMode(true);
        setPassword('');
      }
    } catch {
      setError('Cannot connect to server. Make sure Uvicorn is running.');
    } finally {
      setLoading(false);
    }
  };

  // עדכון סטטוס RSVP מול הבקאנד
  const handleRsvp = async (status) => {
    if (!currentUser) return;
    setError(null);
    setMessage(null);

    try {
      const firstPending = pendingInvitations[0];
      const bodyPayload = firstPending?.id
        ? { invitation_id: firstPending.id, status }
        : { user_id: currentUser.user_id, status };

      const res = await fetch(`${API_URL}/api/rsvp`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || 'Failed to update RSVP');
        return;
      }

      setRsvpStatus(status);
      setMessage(data.message || `RSVP updated to ${status}`);
      fetchPendingInvitations(currentUser);
    } catch {
      setError('Failed to update RSVP. Check server connection.');
    }
  };

  // לחיצה על הבאנר (טסק 80) — מעבירה וגוללת ישירות לאזור התגובה
  const handleBannerClick = () => {
    if (rsvpSectionRef.current) {
      rsvpSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setRsvpStatus(null);
    setPendingInvitations([]);
    setEmail('');
    setPassword('');
    setMessage(null);
    setError(null);
  };

  // מסך התחברות / הרשמה
  if (!currentUser) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <h1 style={styles.logo}>Guestify</h1>
          <p style={styles.subtitle}>
            {isLoginMode ? 'Sign in to your account' : 'Create a new account'}
          </p>

          <form onSubmit={handleAuth} style={styles.form}>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
            />
            <button type="submit" disabled={loading} style={styles.primaryBtn}>
              {loading ? 'Please wait...' : isLoginMode ? 'Sign In' : 'Sign Up'}
            </button>
          </form>

          {error && <p style={styles.errorText}>{error}</p>}
          {message && <p style={styles.successText}>{message}</p>}

          <button
            type="button"
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setError(null);
              setMessage(null);
            }}
            style={styles.linkBtn}
          >
            {isLoginMode
              ? "Don't have an account? Sign Up"
              : 'Already have an account? Sign In'}
          </button>
        </div>
      </div>
    );
  }

  // מסך ראשי למשתמש מחובר
  return (
    <div style={styles.loggedInPage}>
      {/* === TASK 80: באנר התראה עליון להזמנות ממתינות === */}
      {pendingInvitations.length > 0 && (
        <div style={styles.banner}>
          <span>
            You have <strong>{pendingInvitations.length}</strong> pending invitation
            {pendingInvitations.length > 1 ? 's' : ''}!
          </span>
          <button onClick={handleBannerClick} style={styles.bannerBtn}>
            Respond now
          </button>
        </div>
      )}

      <div style={styles.mainContent}>
        <div style={styles.card}>
          <h1 style={styles.logo}>Welcome!</h1>
          <p style={styles.subtitle}>{currentUser.email}</p>

          <div ref={rsvpSectionRef} style={styles.rsvpBox}>
            <h3 style={styles.rsvpTitle}>Wedding Invitation RSVP</h3>
            <p style={styles.rsvpCurrent}>
              Current status:{' '}
              <strong>{rsvpStatus ? rsvpStatus : 'Not responded yet'}</strong>
            </p>

            <div style={styles.rsvpButtons}>
              <button
                onClick={() => handleRsvp('confirmed')}
                style={{
                  ...styles.rsvpBtn,
                  backgroundColor: rsvpStatus === 'confirmed' ? '#16a34a' : '#ffffff',
                  color: rsvpStatus === 'confirmed' ? '#ffffff' : '#16a34a',
                  borderColor: '#16a34a',
                }}
              >
                Yes
              </button>

              <button
                onClick={() => handleRsvp('maybe')}
                style={{
                  ...styles.rsvpBtn,
                  backgroundColor: rsvpStatus === 'maybe' ? '#d97706' : '#ffffff',
                  color: rsvpStatus === 'maybe' ? '#ffffff' : '#d97706',
                  borderColor: '#d97706',
                }}
              >
                Maybe
              </button>

              <button
                onClick={() => handleRsvp('declined')}
                style={{
                  ...styles.rsvpBtn,
                  backgroundColor: rsvpStatus === 'declined' ? '#dc2626' : '#ffffff',
                  color: rsvpStatus === 'declined' ? '#ffffff' : '#dc2626',
                  borderColor: '#dc2626',
                }}
              >
                No
              </button>
            </div>
          </div>

          {error && <p style={styles.errorText}>{error}</p>}
          {message && <p style={styles.successText}>{message}</p>}

          <button onClick={handleLogout} style={styles.logoutBtn}>
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f3f4f6',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '16px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  loggedInPage: {
    minHeight: '100vh',
    backgroundColor: '#f3f4f6',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  banner: {
    backgroundColor: '#fffbeb',
    borderBottom: '1px solid #f59e0b',
    padding: '12px 16px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '16px',
    color: '#78350f',
    fontSize: '14px',
  },
  bannerBtn: {
    backgroundColor: