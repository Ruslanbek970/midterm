import React, { useEffect, useState } from "react";
import { fetchTasks, deleteTask, updateTask } from "../api";
import { useNavigate } from "react-router-dom";

export default function TaskList() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    fetchTasks()
      .then(res => setTasks(res.data))
      .catch(err => {
        console.error(err);
        alert("Ошибка при загрузке задач. Проверь backend.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const onDelete = async (id) => {
    if (!window.confirm("Удалить задачу?")) return;
    try {
      await deleteTask(id);
      load();
    } catch (e) {
      console.error(e);
      alert("Не удалось удалить задачу.");
    }
  };

  const toggleComplete = async (t) => {
    try {
      await updateTask(t.id, { ...t, completed: !t.completed });
      load();
    } catch (e) {
      console.error(e);
      alert("Ошибка обновления.");
    }
  };

  return (
    <div>
      <h4>Задачи</h4>
      {loading ? (
        <p>Загрузка...</p>
      ) : tasks.length === 0 ? (
        <p>Нет задач. Создайте новую.</p>
      ) : (
        <table className="table table-striped">
          <thead>
            <tr><th>Заголовок</th><th>Описание</th><th>Выполнено</th><th>Действия</th></tr>
          </thead>
          <tbody>
            {tasks.map(t => (
              <tr key={t.id}>
                <td>{t.title}</td>
                <td style={{maxWidth: "400px", whiteSpace: "pre-wrap"}}>{t.description}</td>
                <td>
                  <input type="checkbox" checked={!!t.completed} onChange={()=>toggleComplete(t)} />
                </td>
                <td>
                  <button className="btn btn-sm btn-secondary me-2" onClick={()=>navigate(`/edit/${t.id}`)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={()=>onDelete(t.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
