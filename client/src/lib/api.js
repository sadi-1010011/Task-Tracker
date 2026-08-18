const API_BASE = "http://localhost:4000/api";

export async function fetchTasks(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", params.page);
  if (params.limit) query.set("limit", params.limit);
  if (params.status) query.set("status", params.status);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.q) query.set("q", params.q);

  const res = await fetch(`${API_BASE}/tasks?${query.toString()}`);
  if (!res.ok) throw new Error((await res.json()).error || "Failed to fetch tasks");
  return res.json();
}

export async function fetchAnalytics() {
  const res = await fetch(`${API_BASE}/tasks/analytics`);
  if (!res.ok) throw new Error("Failed to fetch analytics");
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${API_BASE}/tasks/categories`);
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

export async function createTask(data) {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || err.message || "Failed to create task");
  }
  return res.json();
}

export async function updateTask(id, data) {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || err.message || "Failed to update task");
  }
  return res.json();
}

export async function deleteTask(id) {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || err.message || "Failed to delete task");
  }
  return res.json();
}

export async function toggleSubTask(subTaskId) {
  const res = await fetch(`${API_BASE}/tasks/subtasks/${subTaskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || err.message || "Failed to toggle subtask");
  }
  return res.json();
}
