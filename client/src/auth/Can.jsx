import { useAuth } from './AuthContext';

// Renders its children only if the logged-in user has the permission.
// Usage: <Can permission="tasks:edit"><button>עריכה</button></Can>
export default function Can({ permission, children }) {
  const { hasPermission } = useAuth();
  return hasPermission(permission) ? children : null;
}
