import { useEffect, useRef } from 'react';

export const IDLE_LIMIT_MS = 15 * 60 * 1000;
const CHECK_INTERVAL_MS = 10 * 1000;
const LAST_ACTIVITY_KEY = 'lastActivity';
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];

// Called on login, so an old activity time can't log a new session out.
export function resetIdleTimer() {
  localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

// Calls onIdle after IDLE_LIMIT_MS without user activity.
// The last activity time is kept in localStorage, so all open tabs share it
// and a tab that was closed or asleep is still logged out when it comes back.
export function useIdleLogout(enabled, onIdle) {
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!enabled) return undefined;

    const lastActivity = () => Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || 0;
    const check = () => {
      if (Date.now() - lastActivity() >= IDLE_LIMIT_MS) {
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        onIdleRef.current();
        return true;
      }
      return false;
    };

    // Coming back to an old session: check before resetting the timer.
    if (lastActivity() && check()) return undefined;

    let lastWrite = 0;
    const markActive = () => {
      const now = Date.now();
      if (now - lastWrite > 1000) {
        lastWrite = now;
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      }
    };
    markActive();

    ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, markActive, { passive: true }));
    const interval = setInterval(check, CHECK_INTERVAL_MS);

    return () => {
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, markActive));
      clearInterval(interval);
    };
  }, [enabled]);
}
