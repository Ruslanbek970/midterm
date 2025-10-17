import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import TaskList from "./components/TaskList";
import TaskForm from "./components/TaskForm";

export default function App() {
  return (
    <BrowserRouter>
      <div className="container mt-4">
        <header className="d-flex justify-content-between align-items-center mb-4">
          <h2>Task Manager</h2>
          <nav>
            <Link to="/" className="btn btn-outline-primary me-2">Tasks</Link>
            <Link to="/new" className="btn btn-primary">New Task</Link>
          </nav>
        </header>

        <Routes>
          <Route path="/" element={<TaskList />} />
          <Route path="/new" element={<TaskForm />} />
          <Route path="/edit/:id" element={<TaskForm />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
