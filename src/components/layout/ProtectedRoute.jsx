import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading, isAuthenticated, switchRole } = useAuth();

  useEffect(() => {
    // If authenticated user visits a specific portal route (farmer, trader, publicBuyer),
    // sync their role smoothly rather than redirecting away or blocking them.
    if (role && user?.role !== role && user?.role !== 'admin') {
      if (switchRole) {
        switchRole(role);
      }
    }
  }, [role, user?.role, switchRole]);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
      <div className="loader">Loading...</div>
    </div>
  );

  return children;
};

export default ProtectedRoute;
