import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/**
 * ProtectedRoute ensures that only authenticated users with allowed roles can access child routes.
 * If the user is not logged in, they are redirected to the login page.
 * If the user does not have one of the allowedRoles, they are redirected to an Access Restricted page.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/access-restricted" replace />;
  }

  return <Outlet />;
}
