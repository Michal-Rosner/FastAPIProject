import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Not logged in -> login page. Logged in without the permission -> 403.
export default function ProtectedRoute({ permission, children }) {
  const { user, ready, hasPermission } = useAuth();
  const location = useLocation();

  if (!ready) return <div className="center-page">טוען...</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (permission && !hasPermission(permission)) return <Navigate to="/403" replace />;

  return children ?? <Outlet />;
}
