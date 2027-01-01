import React, { useEffect, useState } from 'react';
import { TaskCategoryFilter } from './TaskCategoryFilter';
import {
  fetchTaskCategories,
  fetchUserTasks,
  toggleTaskCompleted,
} from '../tasks/tasksClient';

export function WeddingTasksPanel({ userId }) {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;
    let active = true;

    fetchTaskCategories(userId)
      .then((list) => {
        if (active) setCategories(list);
      })
      .catch(() => {
        if (active) setCategories([]);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setIsLoading(true);
    setError('');

    fetchUserTasks(userId, selectedCategory)
      .then((rows) => {
        if (active) setTasks(rows);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load wedding tasks.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, selectedCategory]);

  const handleToggle = async (task) => {
    try {
      const updated = await toggleTaskCompleted(task.id, userId, !task.is_completed);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...updated } : t)));
    } catch (err) {
      setError(err.message || 'Could not update task status.');
    }
  };

  return (
    <section style={styles.section}>
      <h2 style={styles.heading}>Wedding Checklist</h2>

      <TaskCategoryFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        disabled={isLoading}
      />

      {error && (
        <p role="alert" style={styles.error}>
          {error}
        </p>
      )}

      {isLoading ? (
        <p style={styles.status}>Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <div style={styles.empty}>
          {selectedCategory === 'All'
            ? 'No wedding tasks found yet.'
            : `No tasks found in "${selectedCategory}".`}
        </div>
      ) : (
        <ul style={styles.list}>
          {tasks.map((task) => (
            <li key={task.id} style={styles.item}>
              <label style={styles.label}>
                <input
                  type="checkbox"
                  checked={Boolean(task.is_completed)}
                  onChange={() => handleToggle(task)}
                />
                <span
                  style={{
                    textDecoration: task.is_completed ? 'line-through' : 'none',
                    color: task.is_completed ? '#6b7280' : '#111827',
                  }}
                >
                  {task.title}
                </span>
              </label>
              <span style={styles.badge}>{task.category}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const styles = {
  section: {
    marginTop: '16px',
    width: '100%',
    textAlign: 'left',
  },
  heading: {
    marginBottom: '12px',
    color: '#1a1a2e',
    fontSize: '18px',
  },
  status: {
    color: '#6b7280',
    fontSize: '14px',
  },
  error: {
    color: 'crimson',
    fontSize: '14px',
    marginBottom: '8px',
  },
  empty: {
    padding: '16px',
    borderRadius: '8px',
    background: '#f9fafb',
    border: '1px dashed #d1d5db',
    color: '#6b7280',
    textAlign: 'center',
    fontSize: '14px',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  item: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    background: '#ffffff',
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  badge: {
    fontSize: '12px',
    padding: '2px 8px',
    borderRadius: '999px',
    background: '#eef2ff',
    color: '#4338ca',
  },
};
