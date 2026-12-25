export function getFriendlyAuthError(status, detail) {
  if (status === 0) return 'Unable to connect to the server.';
  if (status === 401) return 'Invalid email or password. Please try again.';
  if (status === 400) return detail || 'Please check your email and password format.';
  if (status === 429) return 'Too many attempts. Please wait a moment and try again.';
  if (status >= 500) return 'Server error. Please try again in a few minutes.';
  return detail || 'Unable to complete sign-in.';
}
