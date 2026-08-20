"use client";

import { useState } from "react";

export default function TaskForm({ categories, onSubmit, onClose }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("PENDING");
  const [priority, setPriority] = useState("MEDIUM");
  const [categoryId, setCategoryId] = useState(
    categories.length > 0 ? String(categories[0].id) : ""
  );
  const [subTasks, setSubTasks] = useState([{ title: "" }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const addSubTask = () => {
    setSubTasks((prev) => [...prev, { title: "" }]);
  };

  const removeSubTask = (index) => {
    setSubTasks((prev) => prev.filter((_, i) => i !== index));
  };

  const updateSubTask = (index, value) => {
    setSubTasks((prev) =>
      prev.map((st, i) => (i === index ? { ...st, title: value } : st))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        categoryId: parseInt(categoryId),
        subTasks: subTasks
          .filter((st) => st.title.trim())
          .map((st) => ({ title: st.title.trim(), isCompleted: false })),
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Task</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="toast toast-error" style={{ position: "static", animation: "none", pointerEvents: "auto" }}>
                <span>✕</span> {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Title *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter task title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                placeholder="Describe the task..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="task-form-grid">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="PENDING">Pending</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Sub-tasks</label>
              {subTasks.map((st, index) => (
                <div key={index} className="subtask-row">
                  <input
                    id={`subtask-input-${index}`}
                    type="text"
                    className="form-input"
                    placeholder={`Sub-task ${index + 1}...`}
                    value={st.title}
                    onChange={(e) => updateSubTask(index, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSubTask();
                        setTimeout(() => {
                          document.getElementById(`subtask-input-${index + 1}`)?.focus();
                        }, 50);
                      }
                    }}
                  />
                  {subTasks.length > 1 && (
                    <button
                      type="button"
                      className="subtask-remove"
                      onClick={() => removeSubTask(index)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="subtask-add"
                onClick={addSubTask}
              >
                + Add Sub-task
              </button>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
