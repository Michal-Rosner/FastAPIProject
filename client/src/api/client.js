import axios from 'axios';
import { tokenStorage } from '../auth/tokenStorage';

const api = axios.create({ baseURL: '/api' });

// AuthProvider registers these so the API layer can react without importing React.
let handlers = {
  onTokenRefreshed: () => {},
  onSessionExpired: () => {},
  onForbidden: () => {},
};
export function setAuthHandlers(newHandlers) {
  handlers = { ...handlers, ...newHandlers };
}

// Hebrew text for the messages the FastAPI server sends.
const SERVER_MESSAGES = {
  'Invalid email or password': 'אימייל או סיסמה שגויים',
  'Invalid or expired token': 'פג תוקף החיבור, יש להתחבר מחדש',
  'Task not found': 'המשימה לא נמצאה',
  'Project not found': 'הפרויקט לא נמצא',
  'Note not found': 'ההערה לא נמצאה',
  'User not found': 'המשתמש לא נמצא',
  'Invalid status': 'סטטוס לא תקין',
  'Invalid priority': 'עדיפות לא תקינה',
  'Username or Email already exists': 'שם המשתמש או האימייל כבר קיימים',
  'You cannot change your own role': 'אי אפשר לשנות את התפקיד של עצמך',
};

// Turns a FastAPI error ({ detail: "..." } or a validation list) into one Hebrew message.
export function errorMessage(error, fallback = 'הפעולה נכשלה') {
  if (!error.response) return 'אין חיבור לשרת. ודאו ששרת ה-FastAPI פועל';
  const detail = error.response.data?.detail;
  if (typeof detail === 'string') return SERVER_MESSAGES[detail] ?? fallback;
  if (Array.isArray(detail)) return 'הנתונים שהוזנו אינם תקינים';
  return fallback;
}

// Send the JWT with every request.
api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Several requests may fail with 401 at the same time; they all share one refresh call.
let refreshPromise = null;

export function refreshAccessToken() {
  if (!refreshPromise) {
    const refreshToken = tokenStorage.getRefresh();
    refreshPromise = (refreshToken
      ? axios.post('/api/auth/refresh', { refresh_token: refreshToken })
      : Promise.reject(new Error('No refresh token')))
      .then(({ data }) => {
        tokenStorage.set(data.access_token, data.refresh_token);
        handlers.onTokenRefreshed(data.access_token);
        return data.access_token;
      })
      .catch((error) => {
        // Another tab may have used the same refresh token a moment earlier
        // (each one works only once). If it saved new tokens, use them.
        const latestAccess = tokenStorage.getAccess();
        if (refreshToken && tokenStorage.getRefresh() !== refreshToken && latestAccess) {
          return latestAccess;
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error;

    // 401: try the refresh token once, then retry the original request.
    if (response?.status === 401 && !config._retry) {
      config._retry = true;
      try {
        await refreshAccessToken();
        return api(config);
      } catch {
        handlers.onSessionExpired();
        return Promise.reject(error);
      }
    }
    if (response?.status === 401) handlers.onSessionExpired();
    if (response?.status === 403) handlers.onForbidden();

    return Promise.reject(error);
  },
);

export default api;
