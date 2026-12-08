import { Link } from 'react-router-dom';

export default function ErrorPage({ code, title, children, linkTo = '/', linkText = 'חזרה לדף הבית' }) {
  return (
    <div className="center-page">
      <div className="card error-card">
        <div className="error-code">{code}</div>
        <h1>{title}</h1>
        {children}
        <Link className="btn" to={linkTo}>{linkText}</Link>
      </div>
    </div>
  );
}
