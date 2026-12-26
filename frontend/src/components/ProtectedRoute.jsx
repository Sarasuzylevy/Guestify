import React from 'react';

export function ProtectedRoute({ auth, fallback, children }) {
  if (!auth || !auth.email) {
    return fallback;
  }
  return children;
}
