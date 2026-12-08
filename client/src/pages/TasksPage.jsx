import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/client';
import Can from '../auth/Can';

const STATUS_NAMES = { todo: 'לביצוע', in_progress: 'בתהליך', done: 'בוצע' };
const PRIORITY_NAMES = { low: 'נמוכה', medium: 'בינונית', high: 'גבוהה' };

const EMPTY_TASK = { title: '', status: 'todo', priority: 'medium', project_id: '' };

// The API expects null (not '') when no project is chosen.
const toPayload = (task) => ({ ...task, project_id: task.project_id ? Number(task.project_id) : null });

function TaskFields({ value, onChange, projects }) {
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value });
  return (
    <>
      <input className="grow" value={value.title} onChange={set('title')} placeholder="כותרת המשימה" required />
      <select value={value.status} onChange={set('status')}>
        {Object.entries(STATUS_NAMES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <select value={value.priority} onChange={set('priority')}>
        {Object.entries(PRIORITY_NAMES).map(([key, name]) => <option key={key} value={key}>עדיפות {name}</option>)}
      </select>
      <select value={value.project_id ?? ''} onChange={set('project_id')}>
        <option value="">ללא פרויקט</option>
        {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </>
  );
}

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newTask, setNewTask] = useState(EMPTY_TASK);
  const [editingId, setEditingId] = useState(null);
  const [editTask, setEditTask] = useState(EMPTY_TASK);

  useEffect(() => {
    Promise.all([api.get('/tasks'), api.get('/projects')])
      .then(([tasksRes, projectsRes]) => {
        setTasks(tasksRes.data);
        setProjects(projectsRes.data);
      })
      .catch((err) => setError(errorMessage(err, 'טעינת המשימות נכשלה')))
      .finally(() => setLoading(false));
  }, []);

  async function run(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      // 401 and 403 are already handled (redirect) by the API layer.
      if (![401, 403].includes(err.response?.status)) setError(errorMessage(err));
    }
  }

  const addTask = (event) => {
    event.preventDefault();
    run(async () => {
      const { data } = await api.post('/tasks', toPayload(newTask));
      setTasks((prev) => [...prev, data]);
      setNewTask(EMPTY_TASK);
    });
  };

  const saveTask = (event) => {
    event.preventDefault();
    run(async () => {
      const { data } = await api.put(`/tasks/${editingId}`, toPayload(editTask));
      setTasks((prev) => prev.map((t) => (t.id === editingId ? data : t)));
      setEditingId(null);
    });
  };

  const deleteTask = (id) =>
    run(async () => {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    });

  const startEdit = (task) => {
    setEditingId(task.id);
    setEditTask({ title: task.title, status: task.status, priority: task.priority, project_id: task.project_id ?? '' });
  };

  const projectName = (id) => projects.find((p) => p.id === id)?.name;

  if (loading) return <p>טוען משימות...</p>;

  return (
    <section>
      <h1>משימות</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <Can permission="tasks:write">
        <form className="card row wrap" onSubmit={addTask}>
          <TaskFields value={newTask} onChange={setNewTask} projects={projects} />
          <button className="btn" type="submit">הוספה</button>
        </form>
      </Can>

      <ul className="item-list">
        {tasks.map((task) => (
          <li key={task.id} className="card item">
            {editingId === task.id ? (
              <form className="row wrap grow" onSubmit={saveTask}>
                <TaskFields value={editTask} onChange={setEditTask} projects={projects} />
                <button className="btn" type="submit">שמירה</button>
                <button className="btn btn-secondary" type="button" onClick={() => setEditingId(null)}>ביטול</button>
              </form>
            ) : (
              <>
                <div className="grow">
                  <div className={task.status === 'done' ? 'done' : ''}>{task.title}</div>
                  <small className="muted">
                    {STATUS_NAMES[task.status] ?? task.status} · עדיפות {PRIORITY_NAMES[task.priority] ?? task.priority}
                    {task.project_id && ` · ${projectName(task.project_id) ?? `פרויקט ${task.project_id}`}`}
                  </small>
                </div>
                <Can permission="tasks:write">
                  <button className="btn btn-secondary" onClick={() => startEdit(task)}>עריכה</button>
                  <button className="btn btn-danger" onClick={() => deleteTask(task.id)}>מחיקה</button>
                </Can>
              </>
            )}
          </li>
        ))}
        {tasks.length === 0 && <li className="muted">אין משימות</li>}
      </ul>
    </section>
  );
}
