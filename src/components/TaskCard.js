"use client";

import { useState } from "react";
import { requestNotificationPermission } from "@/lib/reminderService";

export default function TaskCard({ task, onToggle, onDelete, onSubTaskToggle, onSetReminder, onEdit, deleting }) {
  const isCompleted = task.status === "COMPLETED";
  const [showReminderForm, setShowReminderForm] = useState(false);
  const hasReminder = task.reminder && task.reminder.enabled;

  const [reminderDateTime, setReminderDateTime] = useState(
    hasReminder && task.reminder.dateTime
      ? new Date(task.reminder.dateTime).toISOString().slice(0, 16)
      : ""
  );
  const [reminderRepeat, setReminderRepeat] = useState(
    hasReminder ? task.reminder.repeat : "never"
  );

  const handleReminderToggle = async () => {
    if (!showReminderForm) {
      const granted = await requestNotificationPermission();
      if (!granted) return;
    }
    setShowReminderForm(!showReminderForm);
  };

  const handleSaveReminder = () => {
    if (!reminderDateTime) return;
    onSetReminder(task.id, {
      enabled: true,
      dateTime: new Date(reminderDateTime).toISOString(),
      repeat: reminderRepeat,
    });
    setShowReminderForm(false);
  };

  const handleRemoveReminder = () => {
    onSetReminder(task.id, {
      enabled: false,
      dateTime: null,
      repeat: "never",
    });
    setReminderDateTime("");
    setReminderRepeat("never");
    setShowReminderForm(false);
  };

  return (
    <div className={`glass-card task-card ${deleting ? "deleting" : ""}`} tabIndex={0}>
      <button
        className={`task-card-toggle ${isCompleted ? "completed" : ""}`}
        onClick={() => onToggle(task)}
        title={isCompleted ? "Mark as pending" : "Mark as completed"}
        aria-label={`Toggle status for ${task.title}`}
      />

      <div className="task-card-body">
        <div className="task-card-header">
          <span className={`task-card-title ${isCompleted ? "completed-text" : ""}`}>
            {hasReminder && <span className="reminder-badge" title={`Reminder: ${new Date(task.reminder.dateTime).toLocaleString()}`}>🔔</span>}
            {typeof task.title === 'object' ? JSON.stringify(task.title) : task.title}
          </span>
          <span className={`badge badge-${task.priority.toLowerCase()}`}>
            {task.priority}
          </span>
          <span className={`badge badge-${task.status.toLowerCase()}`}>
            {task.status}
          </span>
        </div>

        {task.description && (
          <p className="task-card-description">
            {typeof task.description === 'object' ? JSON.stringify(task.description) : task.description}
          </p>
        )}

        <div className="task-card-meta">
          {task.category && (
            <span className="task-card-category">
              <span className="dot" style={{ background: task.category.color }} />
              {task.category.name}
            </span>
          )}

          {task.subTasks && task.subTasks.length > 0 && (
            <div className="progress-bar-wrapper">
              <div className="progress-bar">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${task.subTaskCompletion}%` }}
                />
              </div>
              <span>
                {task.subTasks.filter((s) => s.isCompleted).length}/
                {task.subTasks.length} subtasks
              </span>
            </div>
          )}
        </div>

        {task.subTasks && task.subTasks.length > 0 && (
          <div className="subtask-list">
            {task.subTasks.map((st) => (
              <div
                key={st.id}
                className={`subtask-item clickable ${st.isCompleted ? "done-text" : ""}`}
                onClick={() => onSubTaskToggle(task.id, st)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSubTaskToggle(task.id, st);
                  }
                }}
                title={st.isCompleted ? "Mark as incomplete" : "Mark as complete"}
              >
                <span className={`subtask-check ${st.isCompleted ? "done" : ""}`} />
                {typeof st.title === 'object' ? JSON.stringify(st.title) : st.title}
              </div>
            ))}
          </div>
        )}

        <div className="task-card-footer-wrapper">
          <div className="task-card-footer-inner">
            <div className="task-card-timestamp" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              {task.createdAt && (
                <>
                  <span className="timestamp-desktop">
                    {`Created: ${new Date(task.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', hour12: true })}`}
                  </span>
                  <span className="timestamp-mobile">
                    {new Date(task.createdAt).toLocaleTimeString(undefined, { timeStyle: 'short', hour12: true })}
                  </span>
                </>
              )}
            </div>
            <div className="task-card-actions" style={{ position: 'relative', top: 'auto', right: 'auto' }}>
              <button
                className={`btn btn-sm reminder-btn ${hasReminder ? "has-reminder" : ""}`}
                onClick={handleReminderToggle}
                title={hasReminder ? "Edit reminder" : "Set reminder"}
              >
                <span className="reminder-btn-icon">🕐</span>
                <span className="reminder-btn-text">{hasReminder ? "Edit" : "Remind"}</span>
              </button>
              <button
                className="btn btn-sm btn-ghost task-edit-btn"
                onClick={() => onEdit(task)}
                title="Edit task"
              >
                <span className="edit-icon">✏️</span>
                <span className="edit-text">Edit</span>
              </button>
              <button
                className="btn btn-danger btn-sm task-delete-btn"
                onClick={() => onDelete(task.id)}
                disabled={deleting}
                title="Delete task"
              >
                <span className="delete-icon">🗑️</span>
                <span className="delete-text">Delete</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline reminder form */}
        <div className={`reminder-inline-wrapper ${showReminderForm ? "open" : ""}`}>
          <div className="reminder-inline-inner">
            <div className="reminder-inline-form">
              <div className="reminder-options-grid">
                <div className="form-group">
                  <label className="form-label">Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    className="form-input form-input-sm"
                    value={reminderDateTime}
                    onChange={(e) => setReminderDateTime(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Repeat</label>
                  <select
                    className="form-select form-select-sm"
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
              <div className="reminder-inline-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleSaveReminder}
                  disabled={!reminderDateTime}
                >
                  {hasReminder ? "Update" : "Save"}
                </button>
                {hasReminder && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleRemoveReminder}
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowReminderForm(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
