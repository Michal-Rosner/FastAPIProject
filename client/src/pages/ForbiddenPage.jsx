import ErrorPage from '../components/ErrorPage';

export default function ForbiddenPage() {
  return (
    <ErrorPage code="403" title="אין הרשאה">
      <p>אין לך הרשאה לצפות בדף זה או לבצע פעולה זו.</p>
    </ErrorPage>
  );
}
