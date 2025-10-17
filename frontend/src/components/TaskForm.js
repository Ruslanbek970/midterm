import React, { useEffect, useState } from "react";
import { createTask, fetchTasks, updateTask } from "../api";
import { useNavigate, useParams } from "react-router-dom";

export default function TaskForm() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    if (!id) return;
  
    fetchTasks()
      .then(res => {
        const t = res.data.find(x => String(x.id) === String(id));
        if (t) {
          setTitle(t.title || "");
          setDescription(t.description || "");
          setCompleted(!!t.completed);
        } else {
          alert("Задача не найдена");
          navigate("/");
        }
      })
      .catch(err => {
        console.error(err);
        alert("Ошибка при загрузке задачи");
      });
  }, [id, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { alert("Введите заголовок"); return; }
    setSaving(true);
    const payload = { title, description, completed };
    try {
      if (id) {
        await updateTask(id, payload);
      } else {
        await createTask(payload);
      }
      navigate("/");
    } catch (e) {
      console.error(e);
      alert("Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h4>{id ? "Редактировать задачу" : "Новая задача"}</h4>
      <form onSubmit={onSubmit}>
        <div className="mb-3">
          <label className="form-label">Заголовок</label>
          <input className="form-control" value={title} onChange={e=>setTitle(e.target.value)} required />
        </div>
        <div className="mb-3">
          <label className="form-label">Описание</label>
          <textarea className="form-control" rows="4" value={description} onChange={e=>setDescription(e.target.value)} />
        </div>
        <div className="form-check mb-3">
          <input className="form-check-input" id="completed" type="checkbox" checked={completed} onChange={e=>setCompleted(e.target.checked)} />
          <label className="form-check-label" htmlFor="completed">Выполнено</label>
        </div>
        <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Сохраняю..." : "Сохранить"}</button>
        <button type="button" className="btn btn-secondary ms-2" onClick={()=>navigate("/")}>Отмена</button>
      </form>
    </div>
  );
}
