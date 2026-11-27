import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * ProtectedRoute
 * - Redirects to /login if the user is NOT authenticated (no token).
 * - If authenticated and the user's role matches the required role → renders children.
 * - If authenticated but on a DIFFERENT portal route → auto-switches role so
 *   the demo user can navigate between portals (needed for college eval demo).
 */
const ProtectedRoute = ({ children, role }) => {
  const { user, token, loading, isAuthenticated, switchRole } = useAuth();
  const location = useLocation();

  // Auto-switch role when navigating between portals (only when already authenticated)
  useEffect(() => {
    if (isAuthenticated && role && user?.role !== role && user?.role !== 'admin') {
      if (switchRole) switchRole(role);
    }
  }, [role, user?.role, switchRole, isAuthenticated]);

  // Show loader during async auth checks
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <div className="loader">Loading...</div>
      </div>
    );
  }

  // ✅ KEY CHECK: not logged in → redirect to login, remembering where they tried to go
  if (!isAuthenticated || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;
