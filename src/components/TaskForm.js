"use client";

import { useState } from "react";
import { requestNotificationPermission } from "@/lib/reminderService";

export default function TaskForm({ categories, onSubmit, onClose, initialData = null }) {
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [status, setStatus] = useState(initialData?.status || "PENDING");
  const [priority, setPriority] = useState(initialData?.priority || "MEDIUM");
  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId ? String(initialData.categoryId) : (categories.length > 0 ? String(categories[0].id) : "")
  );
  const [subTasks, setSubTasks] = useState(
    initialData?.subTasks?.length > 0
      ? initialData.subTasks.map(st => ({ title: st.title, isCompleted: st.isCompleted, id: st.id }))
      : [{ title: "" }]
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Reminder state
  const [reminderEnabled, setReminderEnabled] = useState(initialData?.reminder?.enabled || false);
  const [reminderDateTime, setReminderDateTime] = useState(
    initialData?.reminder?.dateTime
      ? new Date(initialData.reminder.dateTime).toISOString().slice(0, 16)
      : ""
  );
  const [reminderRepeat, setReminderRepeat] = useState(initialData?.reminder?.repeat || "never");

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

  const handleReminderToggle = async () => {
    if (!reminderEnabled) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        return; // Don't enable if permission denied
      }
    }
    setReminderEnabled(!reminderEnabled);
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
    if (reminderEnabled && !reminderDateTime) {
      setError("Please select a date and time for the reminder.");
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
          .map((st) => ({ id: st.id, title: st.title.trim(), isCompleted: st.isCompleted || false })),
        reminder: reminderEnabled
          ? { enabled: true, dateTime: new Date(reminderDateTime).toISOString(), repeat: reminderRepeat }
          : { enabled: false, dateTime: null, repeat: "never" },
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
          <h2>{initialData ? "Edit Task" : "Create New Task"}</h2>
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
              <div className="reminder-toggle-row" onClick={handleReminderToggle}>
                <span className="reminder-toggle-label">
                  <span className="reminder-clock-icon">🕐</span>
                  Set Reminder
                </span>
                <span className={`reminder-switch ${reminderEnabled ? "active" : ""}`}>
                  <span className="reminder-switch-thumb" />
                </span>
              </div>

              <div className={`reminder-options-wrapper ${reminderEnabled ? "open" : ""}`}>
                <div className="reminder-options-inner">
                  <div className="reminder-options-grid">
                    <div className="form-group">
                      <label className="form-label">Date &amp; Time</label>
                      <input
                        type="datetime-local"
                        className="form-input"
                        value={reminderDateTime}
                        onChange={(e) => setReminderDateTime(e.target.value)}
                        min={new Date().toISOString().slice(0, 16)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Repeat</label>
                      <select
                        className="form-select"
                        value={reminderRepeat}
                        onChange={(e) => setReminderRepeat(e.target.value)}
                      >
                        <option value="never">Never</option>
                        <option value="everyday">Every Day</option>
                        <option value="every_week">Every Week</option>
                        <option value="every_month">Every Month</option>
                      </select>
                    </div>
                  </div>
                </div>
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
              {submitting ? (initialData ? "Updating..." : "Creating...") : (initialData ? "Update Task" : "Create Task")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
