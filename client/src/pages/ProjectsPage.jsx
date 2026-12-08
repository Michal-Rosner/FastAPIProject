import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';
import Can from '../auth/Can';

const EMPTY_PROJECT = { name: '', description: '' };

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newProject, setNewProject] = useState(EMPTY_PROJECT);
  const [editingId, setEditingId] = useState(null);
  const [editProject, setEditProject] = useState(EMPTY_PROJECT);

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => setProjects(data))
      .catch((err) => setError(errorMessage(err, 'טעינת הפרויקטים נכשלה')))
      .finally(() => setLoading(false));
  }, []);

  async function run(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      if (![401, 403].includes(err.response?.status)) setError(errorMessage(err));
    }
  }

  const addProject = (event) => {
    event.preventDefault();
    run(async () => {
      const { data } = await api.post('/projects', newProject);
      setProjects((prev) => [...prev, data]);
      setNewProject(EMPTY_PROJECT);
    });
  };

  const saveProject = (event) => {
    event.preventDefault();
    run(async () => {
      const { data } = await api.put(`/projects/${editingId}`, editProject);
      setProjects((prev) => prev.map((p) => (p.id === editingId ? data : p)));
      setEditingId(null);
    });
  };

  const deleteProject = (id) =>
    run(async () => {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    });

  if (loading) return <p>טוען פרויקטים...</p>;

  return (
    <section>
      <h1>פרויקטים</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <Can permission="projects:write">
        <form className="card row wrap" onSubmit={addProject}>
          <input className="grow" value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} placeholder="שם הפרויקט" required />
          <input className="grow" value={newProject.description} onChange={(e) => setNewProject({ ...newProject, description: e.target.value })} placeholder="תיאור" />
          <button className="btn" type="submit">הוספה</button>
        </form>
      </Can>

      <ul className="item-list">
        {projects.map((project) => (
          <li key={project.id} className="card item">
            {editingId === project.id ? (
              <form className="row wrap grow" onSubmit={saveProject}>
                <input className="grow" value={editProject.name} onChange={(e) => setEditProject({ ...editProject, name: e.target.value })} required />
                <input className="grow" value={editProject.description} onChange={(e) => setEditProject({ ...editProject, description: e.target.value })} placeholder="תיאור" />
                <button className="btn" type="submit">שמירה</button>
                <button className="btn btn-secondary" type="button" onClick={() => setEditingId(null)}>ביטול</button>
              </form>
            ) : (
              <>
                <div className="grow">
                  <div>{project.name}</div>
                  {project.description && <small className="muted">{project.description}</small>}
                </div>
                <Can permission="projects:write">
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setEditingId(project.id);
                      setEditProject({ name: project.name, description: project.description ?? '' });
                    }}
                  >
                    עריכה
                  </button>
                  <button className="btn btn-danger" onClick={() => deleteProject(project.id)}>מחיקה</button>
                </Can>
              </>
            )}
          </li>
        ))}
        {projects.length === 0 && <li className="muted">אין פרויקטים</li>}
      </ul>
    </section>
  );
}
