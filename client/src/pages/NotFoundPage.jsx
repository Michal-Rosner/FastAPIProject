import ErrorPage from '../components/ErrorPage';

export default function NotFoundPage() {
  return (
    <ErrorPage code="404" title="הדף לא נמצא">
      <p>הכתובת שחיפשת לא קיימת.</p>
    </ErrorPage>
  );
}
