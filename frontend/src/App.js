import React, { useEffect, useRef, useState } from 'react';
import { readAuthSession, writeAuthSession } from './auth/authStorage';
import { loginWithEmailPassword } from './auth/signInClient';
import { getFriendlyAuthError } from './auth/authErrors';
import { clearClientSession } from './auth/logout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { VendorForm } from './components/VendorForm';
import { TaskVendors } from './components/TaskVendors';
import { VendorRegistrationModal } from './components/VendorRegistrationModal';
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
  const [activeSpace, setActiveSpace] = useState('guest');
  const [services, setServices] = useState([]);
  const [servicesError, setServicesError] = useState('');
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [receivedInvitations, setReceivedInvitations] = useState([]);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [invitationsError, setInvitationsError] = useState('');
  const [showInvitationDetails, setShowInvitationDetails] = useState(false);
  const invitationDetailsRef = useRef(null);
const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [registeredVendor, setRegisteredVendor] = useState(null);

  // User Story #22: Pre-populated task list opened via "+" button
  const [showPrepopulatedTasks, setShowPrepopulatedTasks] = useState(false);
  const [prepopulatedTasks, setPrepopulatedTasks] = useState([]);
  const [prepopulatedLoading, setPrepopulatedLoading] = useState(false);
  const [prepopulatedError, setPrepopulatedError] = useState('');
  const [taskActionMessage, setTaskActionMessage] = useState('');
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
        setServices(data.services || []);
        setServicesError('');
      })
      .catch(() => setServicesError('Unable to load the wedding services.'));
  }, [auth]);

  // Task #103: load pending invitations for the signed-in user
  useEffect(() => {
    if (!auth?.email) {
      setPendingInvitations([]);
      return;
    }
    fetch(`${SERVER_URL}/api/invitations/pending?email=${encodeURIComponent(auth.email)}`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        setPendingInvitations(data.invitations || []);
      })
      .catch(() => setPendingInvitations([]));
  }, [auth]);

  // User Story #20: load received invitations sorted from most recent to oldest
  useEffect(() => {
    if (!auth?.email) {
      setReceivedInvitations([]);
      setInvitationsError('');
      return;
    }

    setInvitationsLoading(true);
    setInvitationsError('');

    fetch(`${SERVER_URL}/api/invitations/received?email=${encodeURIComponent(auth.email)}`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        const list = Array.isArray(data.invitations) ? [...data.invitations] : [];
        list.sort((a, b) => {
          const dateA = a.event_date ? new Date(a.event_date).getTime() : 0;
          const dateB = b.event_date ? new Date(b.event_date).getTime() : 0;
          if (dateB !== dateA) return dateB - dateA;
          return (b.id ?? 0) - (a.id ?? 0);
        });
        setReceivedInvitations(list);
      })
      .catch(() => {
        setInvitationsError('Unable to load received invitations.');
        setReceivedInvitations([]);
      })
      .finally(() => setInvitationsLoading(false));
  }, [auth]);

  const handleOpenPrepopulatedTasks = () => {
    const nextState = !showPrepopulatedTasks;
    setShowPrepopulatedTasks(nextState);
    setTaskActionMessage('');

    if (!nextState) return;

    setPrepopulatedLoading(true);
    setPrepopulatedError('');

    fetch(`${SERVER_URL}/api/tasks/prepopulated`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        setPrepopulatedTasks(data.tasks || []);
      })
      .catch(() => {
        setPrepopulatedError('Unable to load the pre-populated task list.');
        setPrepopulatedTasks([]);
      })
      .finally(() => setPrepopulatedLoading(false));
  };

  const handleAddPrepopulatedTask = async (task) => {
    if (!auth?.userId) return;
    setTaskActionMessage('');

    try {
      const response = await fetch(`${SERVER_URL}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: auth.userId,
          title: task.title,
          category: task.category || 'Wedding Services',
        }),
      });
      if (!response.ok) throw new Error();
      setTaskActionMessage(`"${task.title}" added to your task list.`);
    } catch {
      setTaskActionMessage(`Unable to add "${task.title}".`);
    }
  };

  const handleLogout = () => {
    clearClientSession(setAuth);
    setFirstName('');
    setLastName('');
    setEmail('');
    setPassword('');
    setMessage('');
    setIsError(false);
    setActiveSpace('guest');
    setPendingInvitations([]);
    setReceivedInvitations([]);
    setInvitationsError('');
    setShowInvitationDetails(false);
    setIsVendorModalOpen(false);
    setRegisteredVendor(null);
    setShowPrepopulatedTasks(false);
    setPrepopulatedTasks([]);
    setPrepopulatedError('');
    setTaskActionMessage('');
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
      setActiveSpace('guest');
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

  const authScreen = (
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
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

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
                marginBottom: 0,
              }}
            >
              {message}
            </p>
          )}

          <p style={{ textAlign: 'center', marginTop: 16, marginBottom: 0, color: '#666', fontSize: 14 }}>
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

      <footer style={styles.footer}>
        Guestify · Curated by Tamar Bernat, Eden Amzallag, Sara Levy &amp; Ester Madar
      </footer>
    </div>
  );

  return (
    <ProtectedRoute auth={auth} fallback={authScreen}>
      <div style={styles.page}>
        <header style={styles.header}>
          <span style={styles.brand}>Guestify</span>
          <span style={styles.headerTag}>Private Wedding Coordination</span>
        </header>

        <main style={styles.main}>
          {pendingInvitations.length > 0 && (
            <div
              role="button"
              tabIndex={0}
              aria-expanded={showInvitationDetails}
              style={{ ...styles.banner, cursor: 'pointer' }}
              onClick={() => {
                setShowInvitationDetails(true);
                setTimeout(() => {
                  invitationDetailsRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                  });
                }, 0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setShowInvitationDetails(true);
                }
              }}
            >
              <span>
                You have <strong>{pendingInvitations.length}</strong> pending wedding{' '}
                {pendingInvitations.length === 1 ? 'invitation' : 'invitations'}.
              </span>
              <span style={{ fontWeight: '600', textDecoration: 'underline' }}>
                {showInvitationDetails ? 'View details' : 'Open invitation details →'}
              </span>
            </div>
          )}

          {pendingInvitations.length > 0 && showInvitationDetails && (
            <section
              ref={invitationDetailsRef}
              aria-label="Pending invitation details"
              style={styles.invitationDetailsCard}
            >
              <div style={styles.invitationDetailsHeader}>
                <h2 style={styles.sectionTitle}>Pending Invitation Details</h2>
                <button
                  type="button"
                  style={styles.closeBtn}
                  onClick={() => setShowInvitationDetails(false)}
                >
                  Close
                </button>
              </div>

              {pendingInvitations.map((inv, index) => (
                <div key={inv.id ?? index} style={styles.invitationItem}>
                  <div>
                    <strong>{inv.event_name || 'Wedding Event'}</strong>
                  </div>
                  {inv.event_date && (
                    <div style={{ fontSize: '13px', color: '#4b5563' }}>
                      Date: {inv.event_date}
                    </div>
                  )}
                  <div style={{ fontSize: '13px', color: '#92400e' }}>
                    Status: {inv.status || 'pending'}
                  </div>
                </div>
              ))}
            </section>
          )}

          <div style={styles.workspaceCard}>
            <div style={styles.cardHeader}>
              <div style={styles.badge}>Connected</div>
              <h1 style={styles.title}>
                {auth?.first_name ? `Welcome back, ${auth.first_name}` : 'Welcome back'}
              </h1>
              <p style={styles.subtitle}>{auth?.email}</p>
            </div>

            <div style={styles.tabBar} role="tablist" aria-label="Workspace spaces">
              <button
                type="button"
                role="tab"
                aria-selected={activeSpace === 'guest'}
                style={activeSpace === 'guest' ? styles.activeTabBtn : styles.tabBtn}
                onClick={() => setActiveSpace('guest')}
              >
                Guest
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSpace === 'vendor'}
                style={activeSpace === 'vendor' ? styles.activeTabBtn : styles.tabBtn}
                onClick={() => setActiveSpace('vendor')}
              >
                Vendor
              </button>
            </div>

            {activeSpace === 'guest' ? (
              <>
                <div style={styles.section}>
                  <h2 style={styles.sectionTitle}>Received Invitations</h2>
                  {invitationsLoading ? (
                    <p style={styles.subtitle}>Loading received invitations...</p>
                  ) : invitationsError ? (
                    <p style={{ color: 'crimson', margin: 0 }}>{invitationsError}</p>
                  ) : receivedInvitations.length === 0 ? (
                    <p style={styles.subtitle}>No received invitations yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {receivedInvitations.map((inv, index) => (
                        <div key={inv.id ?? index} style={styles.invitationItem}>
                          <div>
                            <strong>{inv.event_name || 'Wedding Event'}</strong>
                          </div>
                          {inv.event_date && (
                            <div style={{ fontSize: '13px', color: '#4b5563' }}>
                              Date: {inv.event_date}
                            </div>
                          )}
                          <div style={{ fontSize: '13px', color: '#92400e' }}>
                            Status: {inv.status || 'pending'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={styles.section}>
                  <div style={styles.sectionHeaderRow}>
                    <h2 style={styles.sectionTitle}>Wedding services</h2>
                    <button
                      type="button"
                      aria-label="Open pre-populated task list"
                      aria-expanded={showPrepopulatedTasks}
                      style={styles.plusBtn}
                      onClick={handleOpenPrepopulatedTasks}
                    >
                      +
                    </button>
                  </div>

                  {servicesError ? (
                    <p style={{ color: 'crimson', margin: 0 }}>{servicesError}</p>
                  ) : (
                    <ul style={styles.list}>
                      {services.map((service) => (
                        <li key={service.id} style={styles.listItem}>
                          {service.name}
                        </li>
                      ))}
                    </ul>
                  )}

                  {showPrepopulatedTasks && (
                    <div style={styles.taskPickerCard} aria-label="Pre-populated task list">
                      <div style={styles.invitationDetailsHeader}>
                        <strong style={{ fontSize: '14px' }}>Pre-populated Wedding Tasks</strong>
                        <button
                          type="button"
                          style={styles.closeBtn}
                          onClick={() => setShowPrepopulatedTasks(false)}
                        >
                          Close
                        </button>
                      </div>

                      {prepopulatedLoading ? (
                        <p style={styles.subtitle}>Loading task list...</p>
                      ) : prepopulatedError ? (
                        <p style={{ color: 'crimson', margin: 0, fontSize: '13px' }}>
                          {prepopulatedError}
                        </p>
                      ) : (
                        <ul style={styles.taskPickerList}>
                          {prepopulatedTasks.map((task) => (
                            <li key={task.id} style={styles.taskPickerItem}>
                              <span>{task.title}</span>
                              <button
                                type="button"
                                style={styles.addTaskBtn}
                                onClick={() => handleAddPrepopulatedTask(task)}
                              >
                                Add
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {taskActionMessage && (
                        <p style={{ margin: 0, fontSize: '13px', color: '#4f46e5' }}>
                          {taskActionMessage}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div style={styles.section}>
                  <TaskVendors />
                </div>
              </>
            ) : (
              <div style={styles.section}>
                <div
                  style={{
                    background: '#FBF6F4',
                    border: '1px solid #ECDCD9',
                    borderRadius: '12px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: '#9E5D6D',
                      }}
                    >
                      Partner Network · Guestify Atelier
                    </div>
                    <h2 style={{ ...styles.sectionTitle, marginTop: '4px', color: '#4E3940' }}>
                      Showcase your studio on Guestify
                    </h2>
                    <p style={{ ...styles.subtitle, color: '#665057' }}>
                      Publish an editorial portfolio and connect directly with couples across Israel.
                    </p>
                  </div>

                  {registeredVendor && (
                    <div
                      role="status"
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        background: '#EFF7F3',
                        border: '1px solid #C9E0D5',
                        color: '#2F6B54',
                        fontSize: '13px',
                      }}
                    >
                      Vendor space created for <strong>{registeredVendor.businessName}</strong> (
                      {registeredVendor.location} · {registeredVendor.services.join(', ')}).
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      style={{ ...styles.button, background: '#9E5D6D', marginTop: 0 }}
                      onClick={() => setIsVendorModalOpen(true)}
                    >
                      Create Vendor Space →
                    </button>
                  </div>
                </div>
                <VendorForm userId={auth?.userId} />
              </div>
            )}

            <button type="button" style={styles.button} onClick={handleLogout}>
              Log out
            </button>
          </div>
        </main>
<VendorRegistrationModal
          isOpen={isVendorModalOpen}
          onClose={() => setIsVendorModalOpen(false)}
          currentUser={auth}
          onRegisterVendor={(vendor) => setRegisteredVendor(vendor)}
        />
        <footer style={styles.footer}>
          Guestify · Curated by Tamar Bernat, Eden Amzallag, Sara Levy &amp; Ester Madar
        </footer>
      </div>
    </ProtectedRoute>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#faf8f5',
    fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
    color: '#1a1a2e',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '18px 36px',
    background: '#ffffff',
    borderBottom: '1px solid #ece6de',
  },
  brand: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#1a1a2e',
    letterSpacing: '-0.02em',
  },
  headerTag: {
    fontSize: '13px',
    color: '#6b7280',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '36px 20px',
    gap: '20px',
  },
  footer: {
    textAlign: 'center',
    padding: '18px 20px',
    fontSize: '12px',
    color: '#9ca3af',
    borderTop: '1px solid #ece6de',
    background: '#ffffff',
  },
  card: {
    background: '#ffffff',
    padding: '36px',
    borderRadius: '14px',
    boxShadow: '0 8px 28px rgba(26, 26, 46, 0.07)',
    border: '1px solid #f0ece6',
    width: '100%',
    maxWidth: '400px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    boxSizing: 'border-box',
  },
  workspaceCard: {
    background: '#ffffff',
    padding: '36px',
    borderRadius: '14px',
    boxShadow: '0 8px 28px rgba(26, 26, 46, 0.07)',
    border: '1px solid #f0ece6',
    width: '100%',
    maxWidth: '640px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    boxSizing: 'border-box',
  },
  cardHeader: {
    marginBottom: '4px',
  },
  badge: {
    display: 'inline-block',
    fontSize: '11px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
    color: '#4f46e5',
    background: '#eef2ff',
    padding: '4px 10px',
    borderRadius: '999px',
    marginBottom: '10px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1a1a2e',
    margin: '0 0 6px 0',
  },
  subtitle: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '4px 0 0 0',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#374151',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    paddingTop: '14px',
    borderTop: '1px solid #f0ece6',
  },
  sectionHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#1a1a2e',
    margin: 0,
  },
  plusBtn: {
    width: '32px',
    height: '32px',
    borderRadius: '999px',
    border: 'none',
    background: '#4f46e5',
    color: '#ffffff',
    fontSize: '20px',
    fontWeight: '600',
    lineHeight: '1',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskPickerCard: {
    background: '#faf8f5',
    border: '1px solid #ece6de',
    borderRadius: '10px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '6px',
  },
  taskPickerList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  taskPickerItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    background: '#ffffff',
    border: '1px solid #ece6de',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '14px',
  },
  addTaskBtn: {
    padding: '4px 10px',
    background: '#eef2ff',
    color: '#4f46e5',
    border: '1px solid #c7d2fe',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  tabBar: {
    display: 'flex',
    gap: '8px',
  },
  tabBtn: {
    flex: 1,
    padding: '10px 14px',
    background: '#f3f4f6',
    color: '#374151',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  activeTabBtn: {
    flex: 1,
    padding: '10px 14px',
    background: '#eef2ff',
    color: '#4f46e5',
    border: '1px solid #4f46e5',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  banner: {
    width: '100%',
    maxWidth: '640px',
    background: '#fffbeb',
    border: '1px solid #fcd34d',
    color: '#92400e',
    padding: '14px 18px',
    borderRadius: '12px',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    boxSizing: 'border-box',
  },
  invitationDetailsCard: {
    width: '100%',
    maxWidth: '640px',
    background: '#ffffff',
    border: '1px solid #f0ece6',
    borderRadius: '14px',
    padding: '24px',
    boxShadow: '0 8px 28px rgba(26, 26, 46, 0.07)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    boxSizing: 'border-box',
  },
  invitationDetailsHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
  invitationItem: {
    background: '#faf8f5',
    border: '1px solid #ece6de',
    borderRadius: '10px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  closeBtn: {
    background: 'transparent',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    padding: '6px 10px',
    fontSize: '12px',
    cursor: 'pointer',
    color: '#374151',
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
    fontSize: '13px',
  },
  input: {
    padding: '12px 14px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '15px',
    outline: 'none',
    background: '#ffffff',
    color: '#111827',
    width: '100%',
    boxSizing: 'border-box',
  },
  button: {
    padding: '12px 16px',
    background: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '4px',
  },
};

export default App;