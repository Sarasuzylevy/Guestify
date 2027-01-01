import React, { useEffect, useState } from 'react';

// User Story #46, Task #114
// The couple selects a wedding task and sees the vendors offering that exact service.

const SERVER_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8000';

export function TaskVendors() {
  const [tasks, setTasks] = useState([]);
  const [taskId, setTaskId] = useState('');
  const [vendors, setVendors] = useState(null); // null = nothing searched yet
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${SERVER_URL}/api/services`)
      .then((r) => r.json())
      .then((data) => setTasks(data.services || []))
      .catch(() => setError('Unable to load the wedding tasks.'));
  }, []);

  const handleViewVendors = async () => {
    if (!taskId) {
      setError('Please choose a task first.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const response = await fetch(`${SERVER_URL}/api/vendors?service_id=${taskId}`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      setVendors(data.vendors);
    } catch {
      setError('Unable to load the vendors.');
      setVendors(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section style={styles.section}>
      <h2 style={styles.subtitle}>Find vendors for a task</h2>

      <div style={styles.row}>
        <select
          style={styles.select}
          value={taskId}
          aria-label="Wedding task"
          onChange={(e) => {
            setTaskId(e.target.value);
            setVendors(null);
          }}
        >
          <option value="">Choose a task…</option>
          {tasks.map((task) => (
            <option key={task.id} value={task.id}>{task.name}</option>
          ))}
        </select>
        <button type="button" style={styles.button} onClick={handleViewVendors} disabled={isLoading}>
          {isLoading ? 'Loading…' : 'View vendors'}
        </button>
      </div>

      {error && <p role="alert" style={styles.error}>{error}</p>}

      {vendors && vendors.length === 0 && (
        <p style={styles.empty}>No vendors available for this task yet</p>
      )}

      {vendors && vendors.map((vendor) => (
        <article key={vendor.id} style={styles.card}>
          <h3 style={styles.cardTitle}>{vendor.business_name}</h3>
          <p style={styles.cardLine}><strong>Area:</strong> {vendor.area}</p>
          <p style={styles.cardLine}><strong>Services:</strong> {vendor.services.join(', ')}</p>
          {/* The profile page itself is User Story #47 (next sprint) */}
          <button type="button" style={styles.profileButton} disabled title="Coming soon (User Story #47)">
            View profile
          </button>
        </article>
      ))}
    </section>
  );
}

const styles = {
  section: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' },
  subtitle: { fontSize: '18px', color: '#1a1a2e', margin: '8px 0 0' },
  row: { display: 'flex', gap: '8px' },
  select: { flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '15px' },
  button: { padding: '10px 14px', background: '#4f46e5', color: 'white', border: 'none', borderRadius: '8px', fontSize: '15px', cursor: 'pointer' },
  error: { color: 'crimson', margin: 0, fontSize: '14px' },
  empty: { color: '#555', textAlign: 'center', margin: '4px 0', fontSize: '14px' },
  card: { border: '1px solid #e5e7eb', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' },
  cardTitle: { margin: 0, fontSize: '16px', color: '#1a1a2e' },
  cardLine: { margin: 0, fontSize: '14px', color: '#333' },
  profileButton: { alignSelf: 'flex-start', marginTop: '6px', padding: '6px 12px', background: '#eef2ff', color: '#3730a3', border: 'none', borderRadius: '8px', fontSize: '14px' },
};
