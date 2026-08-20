"use client";

export default function TaskCard({ task, onToggle, onDelete, onSubTaskToggle, deleting }) {
  const isCompleted = task.status === "COMPLETED";

  return (
    <div className={`glass-card task-card ${deleting ? "deleting" : ""}`}>
      <button
        className={`task-card-toggle ${isCompleted ? "completed" : ""}`}
        onClick={() => onToggle(task)}
        title={isCompleted ? "Mark as pending" : "Mark as completed"}
        aria-label={`Toggle status for ${task.title}`}
      />

      <div className="task-card-body">
        <div className="task-card-header">
          <span className={`task-card-title ${isCompleted ? "completed-text" : ""}`}>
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
      </div>

      <div className="task-card-actions">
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
  );
}
