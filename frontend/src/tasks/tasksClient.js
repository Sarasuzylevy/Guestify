const SERVER_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8000';

export async function fetchUserTasks(userId, category = 'All') {
  const params = new URLSearchParams({ user_id: String(userId) });
  if (category && category.toLowerCase() !== 'all') {
    params.set('category', category);
  }

  const response = await fetch(`${SERVER_URL}/api/tasks?${params.toString()}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || 'Failed to load tasks');
  }
  return data.tasks || [];
}

export async function fetchTaskCategories(userId) {
  const params = new URLSearchParams({ user_id: String(userId) });
  const response = await fetch(`${SERVER_URL}/api/tasks/categories?${params.toString()}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || 'Failed to load task categories');
  }
  return data.categories || [];
}

export async function toggleTaskCompleted(taskId, userId, isCompleted) {
  const response = await fetch(`${SERVER_URL}/api/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: String(userId), is_completed: isCompleted }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || 'Failed to update task');
  }
  return data.task;
}
