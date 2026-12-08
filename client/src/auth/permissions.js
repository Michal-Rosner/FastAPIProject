// What each role (from the JWT "role" claim) may do in the UI.
// Matches the rules in the FastAPI server; the server still checks every request.
const ROLE_PERMISSIONS = {
  // Full access.
  manager: ['tasks:write', 'projects:write', 'users:view', 'users:delete', 'users:set-role'],
  // Read-only access to everything.
  secretary: ['users:view'],
  // Can create, edit and delete their own tasks only.
  user: ['tasks:write'],
};

export const ROLE_NAMES = { manager: 'מנהל', secretary: 'מזכיר/ה', user: 'משתמש' };

export function permissionsForRole(role) {
  return ROLE_PERMISSIONS[role] ?? [];
}
