import { jwtDecode } from 'jwt-decode';
import { permissionsForRole } from './permissions';

const ACCESS_KEY = 'accessToken';
const REFRESH_KEY = 'refreshToken';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set(accessToken, refreshToken) {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// Reads the user details from the access token payload and works out the permissions from the role.
export function userFromToken(token) {
  if (!token) return null;
  try {
    const { sub, username, role } = jwtDecode(token);
    return { id: Number(sub), username, role, permissions: permissionsForRole(role) };
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  try {
    return jwtDecode(token).exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
