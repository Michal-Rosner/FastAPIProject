import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ROLE_NAMES } from '../auth/permissions';
import Can from '../auth/Can';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/users')
      .then(({ data }) => setUsers(data))
      .catch((err) => setError(errorMessage(err, 'טעינת המשתמשים נכשלה')))
      .finally(() => setLoading(false));
  }, []);

  async function deleteUser(id) {
    if (!window.confirm('למחוק את המשתמש?')) return;
    setError('');
    try {
      await api.delete(`/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err) {
      if (![401, 403].includes(err.response?.status)) setError(errorMessage(err, 'מחיקת המשתמש נכשלה'));
    }
  }

  if (loading) return <p>טוען משתמשים...</p>;

  return (
    <section>
      <h1>משתמשים</h1>
      {error && <div className="alert alert-error">{error}</div>}
      <table className="table">
        <thead>
          <tr>
            <th>מזהה</th>
            <th>שם משתמש</th>
            <th>תפקיד</th>
            <Can permission="users:delete"><th /></Can>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.username}</td>
              <td>{ROLE_NAMES[u.role] ?? u.role}</td>
              <Can permission="users:delete">
                <td>
                  {u.id !== currentUser.id && (
                    <button className="btn btn-danger" onClick={() => deleteUser(u.id)}>מחיקה</button>
                  )}
                </td>
              </Can>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
