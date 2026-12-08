import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ROLE_NAMES } from '../auth/permissions';
import Can from '../auth/Can';

export default function UsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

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

  async function changeRole(id, role) {
    setError('');
    setMessage('');
    try {
      const { data } = await api.put(`/users/${id}/role`, { role });
      setUsers((prev) => prev.map((u) => (u.id === id ? data : u)));
      setMessage(`התפקיד של ${data.username} שונה ל${ROLE_NAMES[data.role]}. השינוי ייכנס לתוקף בהתחברות הבאה שלו.`);
    } catch (err) {
      if (![401, 403].includes(err.response?.status)) setError(errorMessage(err, 'שינוי התפקיד נכשל'));
    }
  }

  const roleCell = (u) => {
    const roleName = ROLE_NAMES[u.role] ?? u.role;
    // A manager can change everyone's role except their own.
    if (!hasPermission('users:set-role') || u.id === currentUser.id) return roleName;
    return (
      <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} aria-label={`תפקיד של ${u.username}`}>
        {!ROLE_NAMES[u.role] && <option value={u.role}>{u.role}</option>}
        {Object.entries(ROLE_NAMES).map(([key, name]) => (
          <option key={key} value={key}>{name}</option>
        ))}
      </select>
    );
  };

  if (loading) return <p>טוען משתמשים...</p>;

  return (
    <section>
      <h1>משתמשים</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-info">{message}</div>}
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
              <td>{roleCell(u)}</td>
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
