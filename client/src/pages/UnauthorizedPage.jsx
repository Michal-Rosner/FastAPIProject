import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ErrorPage from '../components/ErrorPage';

const REDIRECT_SECONDS = 5;

// 401: the session is no longer valid, so send the user to log in again.
export default function UnauthorizedPage() {
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    if (seconds <= 0) {
      navigate('/login', { replace: true });
      return undefined;
    }
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds, navigate]);

  return (
    <ErrorPage code="401" title="נדרשת התחברות" linkTo="/login" linkText="להתחברות עכשיו">
      <p>פג תוקף החיבור שלך או שאינך מחובר.</p>
      <p>מעבר לדף ההתחברות בעוד {seconds} שניות...</p>
    </ErrorPage>
  );
}
