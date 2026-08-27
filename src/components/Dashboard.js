"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, Suspense } from "react";
import { fetchTasks, fetchAnalytics, fetchCategories, createTask, updateTask, deleteTask, toggleSubTask, updateTaskReminder } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import FilterBar from "@/components/FilterBar";
import TaskCard from "@/components/TaskCard";
import TaskForm from "@/components/TaskForm";
import Pagination from "@/components/Pagination";
import ThemeToggle from "@/components/ThemeToggle";

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const addToast = useToast();

  // State
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showCompleted, setShowCompleted] = useState(true);
  const [analyticsExpanded, setAnalyticsExpanded] = useState(false);

  const handleToggleSearch = () => {
    if (!showSearch) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (!showSearch && analyticsExpanded) {
      setAnalyticsExpanded(false);
      // Wait for AnalyticsPanel collapse animation (400ms) to complete before showing search
      setTimeout(() => setShowSearch(true), 400);
    } else {
      setShowSearch(prev => !prev);
    }
  };
  const [deletingIds, setDeletingIds] = useState(new Set());

  // Read filters from URL
  const filters = {
    page: parseInt(searchParams.get("page")) || 1,
    status: searchParams.get("status") || undefined,
    priority: searchParams.get("priority") || undefined,
    categoryId: searchParams.get("categoryId") || undefined,
    q: searchParams.get("q") || undefined,
    limit: 6,
  };

  // Update URL search params
  const updateURL = useCallback(
    (newFilters) => {
      const merged = { ...filters, ...newFilters };
      const params = new URLSearchParams();
      if (merged.page && merged.page > 1) params.set("page", String(merged.page));
      if (merged.status) params.set("status", merged.status);
      if (merged.priority) params.set("priority", merged.priority);
      if (merged.categoryId) params.set("categoryId", merged.categoryId);
      if (merged.q) params.set("q", merged.q);
      router.push(`?${params.toString()}`, { scroll: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchParams]
  );

  // Fetch tasks
  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchTasks(filters);
      setTasks(res.data);
      setPagination(res.pagination);
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Fetch analytics
  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const data = await fetchAnalytics();
      setAnalytics(data);
    } catch (err) {
      addToast("Failed to load analytics", "error");
    } finally {
      setAnalyticsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch categories (once)
  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => addToast("Failed to load categories", "error"));
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch tasks when URL changes
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // ─── Optimistic Toggle ──────────────────────────────────────────────────
  const handleToggle = async (task) => {
    const newStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";

    let updatedSubTasks = task.subTasks;
    let newSubTaskCompletion = task.subTaskCompletion;
    let newlyCompletedSubtasks = 0;

    if (newStatus === "COMPLETED" && task.subTasks && task.subTasks.length > 0) {
      updatedSubTasks = task.subTasks.map(st => {
        if (!st.isCompleted) newlyCompletedSubtasks++;
        return { ...st, isCompleted: true };
      });
      newSubTaskCompletion = 100;
    }

    // Store previous states for rollback
    const previousTasks = [...tasks];
    const previousAnalytics = analytics;

    // Optimistic: update local state immediately
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, status: newStatus, subTasks: updatedSubTasks, subTaskCompletion: newSubTaskCompletion } : t
      )
    );

    setAnalytics((prev) => {
      if (!prev) return prev;
      const statusCounts = { ...prev.statusCounts };
      if (newStatus === "COMPLETED") {
        statusCounts.COMPLETED = (statusCounts.COMPLETED || 0) + 1;
        statusCounts.PENDING = Math.max(0, (statusCounts.PENDING || 0) - 1);
      } else {
        statusCounts.PENDING = (statusCounts.PENDING || 0) + 1;
        statusCounts.COMPLETED = Math.max(0, (statusCounts.COMPLETED || 0) - 1);
      }
      
      const subTaskMetrics = { ...prev.subTaskMetrics };
      if (newlyCompletedSubtasks > 0) {
        subTaskMetrics.completed = (subTaskMetrics.completed || 0) + newlyCompletedSubtasks;
        subTaskMetrics.completionRate = subTaskMetrics.total ? Math.round((subTaskMetrics.completed / subTaskMetrics.total) * 100) : 0;
      }
      
      return { ...prev, statusCounts, subTaskMetrics };
    });

    try {
      await updateTask(task.id, { 
        status: newStatus, 
        ...(newlyCompletedSubtasks > 0 ? { subTasks: updatedSubTasks, subTaskCompletion: newSubTaskCompletion } : {}) 
      });
      addToast(
        `Task marked as ${newStatus.toLowerCase()}`,
        "success"
      );
      loadAnalytics(); // Refresh analytics
    } catch (err) {
      // Rollback
      setTasks(previousTasks);
      setAnalytics(previousAnalytics);
      addToast(err.message, "error");
    }
  };

  // ─── Optimistic Subtask Toggle ───────────────────────────────────────────
  const handleSubTaskToggle = async (taskId, subTask) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const newCompleted = !subTask.isCompleted;
    
    const updatedSubTasks = task.subTasks.map((st) =>
      st.id === subTask.id ? { ...st, isCompleted: newCompleted } : st
    );
    const totalSub = updatedSubTasks.length;
    const completedSub = updatedSubTasks.filter((s) => s.isCompleted).length;
    
    let newStatus = task.status;
    if (totalSub > 0 && completedSub === totalSub) {
      newStatus = "COMPLETED";
    } else if (task.status === "COMPLETED" && completedSub < totalSub) {
      newStatus = "PENDING";
    }

    // Store previous states for rollback
    const previousTasks = [...tasks];
    const previousAnalytics = analytics;

    // Optimistic: update local state immediately
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          status: newStatus,
          subTasks: updatedSubTasks,
          subTaskCompletion: totalSub === 0 ? 100 : Math.round((completedSub / totalSub) * 100),
        };
      })
    );

    setAnalytics((prev) => {
      if (!prev) return prev;
      
      const subTaskMetrics = { ...(prev.subTaskMetrics || {}) };
      if (newCompleted) {
        subTaskMetrics.completed = (subTaskMetrics.completed || 0) + 1;
      } else {
        subTaskMetrics.completed = Math.max(0, (subTaskMetrics.completed || 0) - 1);
      }
      subTaskMetrics.completionRate = subTaskMetrics.total ? Math.round((subTaskMetrics.completed / subTaskMetrics.total) * 100) : 0;
      
      const statusCounts = { ...(prev.statusCounts || {}) };
      if (newStatus !== task.status) {
        if (newStatus === "COMPLETED") {
          statusCounts.COMPLETED = (statusCounts.COMPLETED || 0) + 1;
          statusCounts.PENDING = Math.max(0, (statusCounts.PENDING || 0) - 1);
        } else {
          statusCounts.PENDING = (statusCounts.PENDING || 0) + 1;
          statusCounts.COMPLETED = Math.max(0, (statusCounts.COMPLETED || 0) - 1);
        }
      }
      
      return { ...prev, subTaskMetrics, statusCounts };
    });

    try {
      await toggleSubTask(subTask.id);
      loadAnalytics();
    } catch (err) {
      // Rollback
      setTasks(previousTasks);
      setAnalytics(previousAnalytics);
      addToast(err.message, "error");
    }
  };

  // ─── Optimistic Delete ──────────────────────────────────────────────────
  const handleDelete = async (taskId) => {
    // Store previous states for rollback
    const prevTasks = [...tasks];
    const previousAnalytics = analytics;

    // Find the task being deleted to adjust analytics
    const taskToDelete = tasks.find(t => t.id === taskId);

    // Optimistic: hide immediately
    setDeletingIds((prev) => new Set(prev).add(taskId));

    // Remove from local state after brief animation
    setTimeout(() => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    }, 250);

    if (taskToDelete) {
      setAnalytics((prev) => {
        if (!prev) return prev;
        
        const statusCounts = { ...prev.statusCounts };
        if (taskToDelete.status === "COMPLETED") {
            statusCounts.COMPLETED = Math.max(0, (statusCounts.COMPLETED || 0) - 1);
        } else {
            statusCounts.PENDING = Math.max(0, (statusCounts.PENDING || 0) - 1);
        }
        
        const priorityCounts = { ...prev.priorityCounts };
        if (taskToDelete.priority) {
            priorityCounts[taskToDelete.priority] = Math.max(0, (priorityCounts[taskToDelete.priority] || 0) - 1);
        }
        
        const subTaskMetrics = { ...prev.subTaskMetrics };
        if (taskToDelete.subTasks) {
            subTaskMetrics.total = Math.max(0, (subTaskMetrics.total || 0) - taskToDelete.subTasks.length);
            subTaskMetrics.completed = Math.max(0, (subTaskMetrics.completed || 0) - taskToDelete.subTasks.filter(s => s.isCompleted).length);
            subTaskMetrics.completionRate = subTaskMetrics.total ? Math.round((subTaskMetrics.completed / subTaskMetrics.total) * 100) : 0;
        }

        return { 
          ...prev, 
          totalTasks: Math.max(0, (prev.totalTasks || 0) - 1),
          statusCounts,
          priorityCounts,
          subTaskMetrics
        };
      });
    }

    try {
      await deleteTask(taskId);
      addToast("Task deleted", "success");
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
      loadAnalytics();
      // If we deleted the last task on a page, go back one page
      if (prevTasks.length === 1 && filters.page > 1) {
        updateURL({ page: filters.page - 1 });
      } else {
        loadTasks();
      }
    } catch (err) {
      // Rollback
      setTasks(prevTasks);
      setAnalytics(previousAnalytics);
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
      addToast(err.message, "error");
    }
  };

  // ─── Create Task ───────────────────────────────────────────────────────
  const handleCreate = async (data) => {
    await createTask(data);
    addToast("Task created successfully!", "success");
    loadTasks();
    loadAnalytics();
  };

  // ─── Update Task ───────────────────────────────────────────────────────
  const handleUpdate = async (data) => {
    await updateTask(editingTask.id, data);
    addToast("Task updated successfully!", "success");
    setEditingTask(null);
    loadTasks();
    loadAnalytics();
  };

  // ─── Set Reminder ─────────────────────────────────────────────────────
  const handleSetReminder = async (taskId, reminderData) => {
    const previousTasks = [...tasks];

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, reminder: { ...t.reminder, ...reminderData } } : t
      )
    );

    try {
      await updateTaskReminder(taskId, reminderData);
      addToast(
        reminderData.enabled ? "Reminder set! 🔔" : "Reminder removed",
        "success"
      );
    } catch (err) {
      setTasks(previousTasks);
      addToast(err.message, "error");
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="app-container">
      <div className="sticky-top">
        <header className="app-header">
          <h1 onClick={() => window.location.reload()} style={{ cursor: 'pointer' }}>Taskooli</h1>
          <div className="app-header-actions">
            <ThemeToggle />
            <button 
              className="btn btn-ghost btn-icon search-toggle-btn" 
              onClick={handleToggleSearch}
              aria-label="Toggle search and filters"
              title="Toggle search and filters"
            >
              🔍
              {(filters.q || filters.status || filters.categoryId || filters.priority) && (
                <span className="filter-active-dot" />
              )}
            </button>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>
              + New Task
            </button>
          </div>
        </header>

        <AnalyticsPanel 
          analytics={analytics} 
          loading={analyticsLoading} 
          expanded={analyticsExpanded}
          onToggleExpanded={() => setAnalyticsExpanded(prev => !prev)}
          onCardClick={(filter) => {
            if (filter.status === "COMPLETED") {
              setShowCompleted(true);
            }
            const isMobile = window.innerWidth < 768;
            const newFilter = { status: undefined, priority: undefined, categoryId: undefined, q: undefined, page: 1, ...filter };
            if (isMobile) {
              // Collapse analytics panel first, then apply filter after animation
              setAnalyticsExpanded(false);
              setTimeout(() => updateURL(newFilter), 400);
            } else {
              setShowSearch(true);
              updateURL(newFilter);
            }
          }}
        />
      </div>

      <div className={`filter-bar-container ${showSearch ? 'open' : 'closed'}`}>
        <div className="filter-bar-wrapper">
          <FilterBar
            filters={filters}
            onFilterChange={updateURL}
            categories={categories}
            isOpen={showSearch}
            onClear={() => setShowSearch(false)}
          />
        </div>
      </div>

      {loading ? (
        <div className="task-list">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No tasks found</h3>
          <p>
            {filters.q || filters.status || filters.categoryId
              ? "Try adjusting your filters or search terms."
              : "Click \"+ New Task\" to create your first task."}
          </p>
        </div>
      ) : (
        <>
          {tasks.filter((t) => t.status !== "COMPLETED").length > 0 ? (
            <div className="task-list">
              {tasks
                .filter((t) => t.status !== "COMPLETED")
                .map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                    onSubTaskToggle={handleSubTaskToggle}
                    onSetReminder={handleSetReminder}
                    onEdit={setEditingTask}
                    deleting={deletingIds.has(task.id)}
                  />
                ))}
            </div>
          ) : (
            tasks.filter((t) => t.status === "COMPLETED").length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h3>No tasks found</h3>
                <p>Click "+ New Task" to create your first task.</p>
              </div>
            )
          )}

          {tasks.filter((t) => t.status === "COMPLETED").length > 0 && (
            <div className="completed-section">
              <button
                className="completed-section-toggle"
                onClick={() => setShowCompleted(!showCompleted)}
                aria-expanded={showCompleted}
              >
                <span className={`toggle-icon ${showCompleted ? "expanded" : ""}`}>
                  ▶
                </span>
                Completed ({tasks.filter((t) => t.status === "COMPLETED").length})
              </button>
              
              <div className={`completed-section-content ${showCompleted ? "expanded" : ""}`}>
                <div className="completed-section-inner">
                  <div className="task-list completed-task-list">
                    {tasks
                      .filter((t) => t.status === "COMPLETED")
                      .map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onToggle={handleToggle}
                          onDelete={handleDelete}
                          onSubTaskToggle={handleSubTaskToggle}
                          onSetReminder={handleSetReminder}
                          onEdit={setEditingTask}
                          deleting={deletingIds.has(task.id)}
                        />
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <Pagination
        pagination={pagination}
        onPageChange={(page) => updateURL({ page })}
      />

      {(showForm || editingTask) && (
        <TaskForm
          initialData={editingTask}
          categories={categories}
          onSubmit={editingTask ? handleUpdate : handleCreate}
          onClose={() => {
            setShowForm(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={
      <div className="app-container">
        <div className="skeleton skeleton-card" style={{ marginBottom: 16 }} />
        <div className="skeleton skeleton-card" style={{ marginBottom: 16 }} />
        <div className="skeleton skeleton-card" />
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
