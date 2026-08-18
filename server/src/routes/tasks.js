const express = require("express");
const prisma = require("../lib/prisma");
const rateLimiter = require("../middleware/rateLimiter");

const router = express.Router();

// ─── GET /api/tasks ─────────────────────────────────────────────────────────
// Supports pagination, status/category filtering, title search.
// Response includes sub-task completion percentage per task.
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    // Build where clause
    const where = {};

    if (req.query.status && ["PENDING", "COMPLETED"].includes(req.query.status)) {
      where.status = req.query.status;
    }

    if (req.query.categoryId) {
      const catId = parseInt(req.query.categoryId);
      if (!isNaN(catId)) where.categoryId = catId;
    }

    if (req.query.q) {
      where.title = { contains: req.query.q };
    }

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          category: true,
          subTasks: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.task.count({ where }),
    ]);

    // Compute sub-task completion percentage per task
    const tasksWithCompletion = tasks.map((task) => {
      const totalSub = task.subTasks.length;
      const completedSub = task.subTasks.filter((s) => s.isCompleted).length;
      return {
        ...task,
        subTaskCompletion: totalSub === 0 ? 100 : Math.round((completedSub / totalSub) * 100),
      };
    });

    res.json({
      data: tasksWithCompletion,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/tasks/analytics ───────────────────────────────────────────────
// Returns aggregate counts grouped by status/priority and completion metrics.
router.get("/analytics", async (req, res, next) => {
  try {
    const [byStatus, byPriority, totals, subTaskStats] = await Promise.all([
      prisma.task.groupBy({
        by: ["status"],
        _count: { id: true },
      }),
      prisma.task.groupBy({
        by: ["priority"],
        _count: { id: true },
      }),
      prisma.task.count(),
      prisma.subTask.groupBy({
        by: ["isCompleted"],
        _count: { id: true },
      }),
    ]);

    // Format status counts
    const statusCounts = { PENDING: 0, COMPLETED: 0 };
    byStatus.forEach((row) => {
      statusCounts[row.status] = row._count.id;
    });

    // Format priority counts
    const priorityCounts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
    byPriority.forEach((row) => {
      priorityCounts[row.priority] = row._count.id;
    });

    // Sub-task stats
    const totalSubTasks = subTaskStats.reduce((sum, row) => sum + row._count.id, 0);
    const completedSubTasks =
      subTaskStats.find((r) => r.isCompleted === true)?._count.id || 0;

    res.json({
      totalTasks: totals,
      statusCounts,
      priorityCounts,
      subTaskMetrics: {
        total: totalSubTasks,
        completed: completedSubTasks,
        completionRate:
          totalSubTasks === 0
            ? 100
            : Math.round((completedSubTasks / totalSubTasks) * 100),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/tasks ────────────────────────────────────────────────────────
// Validates payload, creates task + sub-tasks + audit log in a transaction.
// Protected by rate-limit middleware (max 5 creations per IP/minute).
router.post(
  "/",
  rateLimiter({ max: 5, windowMs: 60_000 }),
  async (req, res, next) => {
    try {
      const { title, description, status, priority, categoryId, subTasks } =
        req.body;

      // Validation
      if (!title || typeof title !== "string" || title.trim().length === 0) {
        return res.status(400).json({ error: "Title is required." });
      }
      if (!categoryId || isNaN(parseInt(categoryId))) {
        return res.status(400).json({ error: "Valid categoryId is required." });
      }
      if (status && !["PENDING", "COMPLETED"].includes(status)) {
        return res
          .status(400)
          .json({ error: "Status must be PENDING or COMPLETED." });
      }
      if (priority && !["LOW", "MEDIUM", "HIGH"].includes(priority)) {
        return res
          .status(400)
          .json({ error: "Priority must be LOW, MEDIUM, or HIGH." });
      }

      // Verify category exists
      const category = await prisma.category.findUnique({
        where: { id: parseInt(categoryId) },
      });
      if (!category) {
        return res.status(400).json({ error: "Category not found." });
      }

      // Transaction: create task + sub-tasks + audit log
      const task = await prisma.$transaction(async (tx) => {
        const newTask = await tx.task.create({
          data: {
            title: title.trim(),
            description: description || null,
            status: status || "PENDING",
            priority: priority || "MEDIUM",
            categoryId: parseInt(categoryId),
            subTasks:
              subTasks && Array.isArray(subTasks)
                ? {
                    create: subTasks
                      .filter((s) => s.title && s.title.trim())
                      .map((s) => ({
                        title: s.title.trim(),
                        isCompleted: s.isCompleted || false,
                      })),
                  }
                : undefined,
          },
          include: {
            category: true,
            subTasks: true,
          },
        });

        await tx.auditLog.create({
          data: {
            action: "CREATED",
            taskId: newTask.id,
          },
        });

        return newTask;
      });

      res.status(201).json(task);
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /api/tasks/:id ───────────────────────────────────────────────────
// Updates task fields and upserts sub-tasks atomically with audit logging.
router.patch("/:id", async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: "Invalid task ID." });
    }

    const { title, description, status, priority, categoryId, subTasks } =
      req.body;

    // Validate enum values if provided
    if (status && !["PENDING", "COMPLETED"].includes(status)) {
      return res
        .status(400)
        .json({ error: "Status must be PENDING or COMPLETED." });
    }
    if (priority && !["LOW", "MEDIUM", "HIGH"].includes(priority)) {
      return res
        .status(400)
        .json({ error: "Priority must be LOW, MEDIUM, or HIGH." });
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status;
    if (priority !== undefined) updateData.priority = priority;
    if (categoryId !== undefined) updateData.categoryId = parseInt(categoryId);

    const task = await prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id: taskId },
        data: updateData,
        include: {
          category: true,
          subTasks: true,
        },
      });

      // Handle sub-tasks if provided
      if (subTasks && Array.isArray(subTasks)) {
        // Delete existing sub-tasks and re-create
        await tx.subTask.deleteMany({ where: { taskId } });
        if (subTasks.length > 0) {
          await tx.subTask.createMany({
            data: subTasks
              .filter((s) => s.title && s.title.trim())
              .map((s) => ({
                title: s.title.trim(),
                isCompleted: s.isCompleted || false,
                taskId,
              })),
          });
        }
      }

      await tx.auditLog.create({
        data: {
          action: "UPDATED",
          taskId: updated.id,
        },
      });

      // Re-fetch with updated sub-tasks
      return tx.task.findUnique({
        where: { id: taskId },
        include: { category: true, subTasks: true },
      });
    });

    res.json(task);
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Task not found." });
    }
    next(err);
  }
});

// ─── DELETE /api/tasks/:id ──────────────────────────────────────────────────
// Deletes task + related sub-tasks + writes audit log atomically.
router.delete("/:id", async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: "Invalid task ID." });
    }

    await prisma.$transaction(async (tx) => {
      // Verify task exists (will throw P2025 if not found)
      await tx.task.findUniqueOrThrow({ where: { id: taskId } });

      // Log before deleting (audit log references taskId as nullable)
      await tx.auditLog.create({
        data: {
          action: "DELETED",
          taskId: null, // Task is about to be deleted
        },
      });

      // Delete sub-tasks then task (cascade handles sub-tasks, but explicit is clearer)
      await tx.subTask.deleteMany({ where: { taskId } });
      await tx.task.delete({ where: { id: taskId } });
    });

    res.json({ message: "Task deleted successfully." });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Task not found." });
    }
    next(err);
  }
});

// ─── PATCH /api/tasks/subtasks/:subTaskId ───────────────────────────────────
// Toggles the isCompleted field of a subtask and returns the updated subtask.
router.patch("/subtasks/:subTaskId", async (req, res, next) => {
  try {
    const subTaskId = parseInt(req.params.subTaskId);
    if (isNaN(subTaskId)) {
      return res.status(400).json({ error: "Invalid subtask ID." });
    }

    // Find the subtask first
    const existing = await prisma.subTask.findUnique({
      where: { id: subTaskId },
    });
    if (!existing) {
      return res.status(404).json({ error: "Subtask not found." });
    }

    // Toggle isCompleted and log within a transaction
    const [updated] = await prisma.$transaction([
      prisma.subTask.update({
        where: { id: subTaskId },
        data: { isCompleted: !existing.isCompleted },
      }),
      prisma.auditLog.create({
        data: {
          action: "UPDATED",
          taskId: existing.taskId,
        },
      }),
    ]);

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/categories ────────────────────────────────────────────────────
router.get("/categories", async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
