const TASKS_KEY = "task_tracker_tasks";
const CATEGORIES_KEY = "task_tracker_categories";

const DEFAULT_CATEGORIES = [
  { id: 1, name: "Work", color: "#3B82F6" },
  { id: 2, name: "Personal", color: "#10B981" },
  { id: 3, name: "Studies", color: "#8B5CF6" },
  { id: 4, name: "Home", color: "#EC4899" },
];

function getCategories() {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(CATEGORIES_KEY);
  if (!stored) {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  }
  const parsed = JSON.parse(stored);
  // Migrate away from Urgent category if it exists
  if (parsed.some(c => c.name === "Urgent")) {
    const newCategories = parsed.filter(c => c.name !== "Urgent");
    if (!newCategories.some(c => c.name === "Studies")) newCategories.push({ id: 3, name: "Studies", color: "#8B5CF6" });
    if (!newCategories.some(c => c.name === "Home")) newCategories.push({ id: 4, name: "Home", color: "#EC4899" });
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(newCategories));
    return newCategories;
  }
  return parsed;
}

const DEFAULT_TASKS = [
  {
    id: 1,
    title: "Welcome to Task Tracker! 👋",
    description: "This is your new local task management dashboard. Let's get you familiar with how things work.",
    status: "PENDING",
    priority: "HIGH",
    categoryId: 1,
    category: { id: 1, name: "Work", color: "#3B82F6" },
    subTasks: [
      { id: 101, title: "Create your first task by clicking '+ New Task'", isCompleted: false },
      { id: 102, title: "Try filtering by category or status", isCompleted: false },
    ],
    subTaskCompletion: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: "Explore the Analytics Panel 📊",
    description: "As you complete tasks and set priorities, your real-time analytics will update automatically.",
    status: "PENDING",
    priority: "MEDIUM",
    categoryId: 2,
    category: { id: 2, name: "Personal", color: "#10B981" },
    subTasks: [],
    subTaskCompletion: 100,
    createdAt: new Date(Date.now() - 10000).toISOString(),
    updatedAt: new Date(Date.now() - 10000).toISOString(),
  },
  {
    id: 3,
    title: "Mark a task as completed ✅",
    description: "Click the checkbox or toggle switch on a task to mark it as completed.",
    status: "COMPLETED",
    priority: "LOW",
    categoryId: 3,
    category: { id: 3, name: "Studies", color: "#8B5CF6" },
    subTasks: [],
    subTaskCompletion: 100,
    createdAt: new Date(Date.now() - 20000).toISOString(),
    updatedAt: new Date(Date.now() - 20000).toISOString(),
  },
];

function getTasks() {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(TASKS_KEY);
  if (!stored) {
    localStorage.setItem(TASKS_KEY, JSON.stringify(DEFAULT_TASKS));
    return DEFAULT_TASKS;
  }
  let parsed = JSON.parse(stored);
  let needsSave = false;
  parsed.forEach(t => {
    if (t.subTasks) {
      t.subTasks.forEach(st => {
        if (typeof st.title === 'object' && st.title !== null) {
          st.title = st.title.title || "Untitled";
          needsSave = true;
        }
      });
    }
  });
  if (needsSave) {
    localStorage.setItem(TASKS_KEY, JSON.stringify(parsed));
  }
  return parsed;
}

function saveTasks(tasks) {
  if (typeof window !== "undefined") {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  }
}

function generateId(items) {
  return items.length > 0 ? Math.max(...items.map((i) => i.id)) + 1 : 1;
}

export async function fetchTasks(params = {}) {
  const allTasks = getTasks();
  let filtered = [...allTasks];

  if (params.status) {
    filtered = filtered.filter((t) => t.status === params.status);
  }
  if (params.categoryId) {
    filtered = filtered.filter((t) => t.categoryId === parseInt(params.categoryId));
  }
  if (params.priority) {
    filtered = filtered.filter((t) => t.priority === params.priority);
  }
  if (params.q) {
    const query = params.q.toLowerCase();
    filtered = filtered.filter(
      (t) => t.title.toLowerCase().includes(query) || (t.description && t.description.toLowerCase().includes(query))
    );
  }

  // Sorting: Pending first, then by priority, then by date
  filtered.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "PENDING" ? -1 : 1;
    }
    const priorityWeight = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    if (priorityWeight[a.priority] !== priorityWeight[b.priority]) {
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const page = parseInt(params.page) || 1;
  const limit = parseInt(params.limit) || 6;
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  
  const startIndex = (page - 1) * limit;
  const paginatedTasks = filtered.slice(startIndex, startIndex + limit);

  return {
    data: paginatedTasks,
    pagination: {
      total,
      page,
      limit,
      totalPages,
    }
  };
}

export async function fetchAnalytics() {
  const tasks = getTasks();
  const total = tasks.length;
  
  const statusCounts = {
    COMPLETED: tasks.filter((t) => t.status === "COMPLETED").length,
    PENDING: tasks.filter((t) => t.status !== "COMPLETED").length,
  };
  
  const priorityCounts = {
    URGENT: tasks.filter((t) => t.priority === "URGENT").length,
    HIGH: tasks.filter((t) => t.priority === "HIGH").length,
    MEDIUM: tasks.filter((t) => t.priority === "MEDIUM").length,
    LOW: tasks.filter((t) => t.priority === "LOW").length,
  };

  let totalSubtasks = 0;
  let completedSubtasks = 0;

  tasks.forEach(t => {
    if (t.subTasks && Array.isArray(t.subTasks)) {
      totalSubtasks += t.subTasks.length;
      completedSubtasks += t.subTasks.filter(st => st.isCompleted).length;
    }
  });

  const subTaskMetrics = {
    total: totalSubtasks,
    completed: completedSubtasks,
    completionRate: totalSubtasks === 0 ? 0 : Math.round((completedSubtasks / totalSubtasks) * 100),
  };

  return {
    totalTasks: total,
    statusCounts,
    priorityCounts,
    subTaskMetrics,
  };
}

export async function fetchCategories() {
  return getCategories();
}

export async function createTask(data) {
  const tasks = getTasks();
  const categories = getCategories();
  
  const categoryId = parseInt(data.categoryId);
  const category = categories.find((c) => c.id === categoryId);
  if (!category) throw new Error("Invalid category");

  const newTask = {
    id: generateId(tasks),
    title: data.title,
    description: data.description || "",
    status: data.status || "PENDING",
    priority: data.priority || "MEDIUM",
    categoryId,
    category,
    subTasks: (data.subTasks || []).map((st, index) => {
      let stTitle = "Untitled";
      if (typeof st === 'string') {
        stTitle = st;
      } else if (st && typeof st.title === 'string' && st.title.trim() !== '') {
        stTitle = st.title;
      }
      return {
        id: Date.now() + index, // Simple unique ID
        title: stTitle,
        isCompleted: st.isCompleted || false,
      };
    }),
    reminder: data.reminder || { enabled: false, dateTime: null, repeat: "never" },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (newTask.subTasks.length > 0) {
    newTask.subTaskCompletion = 0;
  } else {
    newTask.subTaskCompletion = 100;
  }

  tasks.push(newTask);
  saveTasks(tasks);
  
  return newTask;
}

export async function updateTask(id, data) {
  const tasks = getTasks();
  const taskIndex = tasks.findIndex((t) => t.id === parseInt(id));
  if (taskIndex === -1) throw new Error("Task not found");

  const task = tasks[taskIndex];
  
  if (data.categoryId) {
    const categories = getCategories();
    const category = categories.find((c) => c.id === parseInt(data.categoryId));
    if (category) {
      task.categoryId = category.id;
      task.category = category;
    }
  }

  if (data.subTasks) {
    data.subTasks = data.subTasks.map((st, index) => {
      let stTitle = "Untitled";
      if (typeof st === 'string') {
        stTitle = st;
      } else if (st && typeof st.title === 'string' && st.title.trim() !== '') {
        stTitle = st.title;
      }
      return {
        id: st.id || Date.now() + index,
        title: stTitle,
        isCompleted: st.isCompleted || false,
      };
    });

    const totalSub = data.subTasks.length;
    const completedSub = data.subTasks.filter((s) => s.isCompleted).length;
    data.subTaskCompletion = totalSub === 0 ? 100 : Math.round((completedSub / totalSub) * 100);
    
    // Automatically update task status based on subtasks completion
    if (totalSub > 0 && completedSub === totalSub && task.status !== "COMPLETED") {
      data.status = "COMPLETED";
    } else if (task.status === "COMPLETED" && completedSub < totalSub) {
      data.status = "PENDING";
    }
  }

  const updatedTask = {
    ...task,
    ...data,
    updatedAt: new Date().toISOString(),
  };

  tasks[taskIndex] = updatedTask;
  saveTasks(tasks);
  
  return updatedTask;
}

export async function deleteTask(id) {
  const tasks = getTasks();
  const filtered = tasks.filter((t) => t.id !== parseInt(id));
  if (filtered.length === tasks.length) throw new Error("Task not found");
  
  saveTasks(filtered);
  return { success: true };
}

export async function toggleSubTask(subTaskId) {
  const tasks = getTasks();
  let found = false;
  let updatedTask = null;

  for (const task of tasks) {
    const subTask = task.subTasks?.find((st) => st.id === parseInt(subTaskId));
    if (subTask) {
      subTask.isCompleted = !subTask.isCompleted;
      
      const totalSub = task.subTasks.length;
      const completedSub = task.subTasks.filter((s) => s.isCompleted).length;
      task.subTaskCompletion = totalSub === 0 ? 100 : Math.round((completedSub / totalSub) * 100);
      
      if (totalSub > 0 && completedSub === totalSub) {
        task.status = "COMPLETED";
      } else if (task.status === "COMPLETED" && completedSub < totalSub) {
        task.status = "PENDING";
      }

      task.updatedAt = new Date().toISOString();
      
      updatedTask = task;
      found = true;
      break;
    }
  }

  if (!found) throw new Error("Subtask not found");
  saveTasks(tasks);
  
  return updatedTask;
}

export async function updateTaskReminder(taskId, reminderData) {
  const tasks = getTasks();
  const taskIndex = tasks.findIndex((t) => t.id === parseInt(taskId));
  if (taskIndex === -1) throw new Error("Task not found");

  tasks[taskIndex].reminder = {
    ...tasks[taskIndex].reminder,
    ...reminderData,
  };
  tasks[taskIndex].updatedAt = new Date().toISOString();

  saveTasks(tasks);
  return tasks[taskIndex];
}
