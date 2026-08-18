const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.auditLog.deleteMany();
  await prisma.subTask.deleteMany();
  await prisma.task.deleteMany();
  await prisma.category.deleteMany();

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({
      data: { name: "Development", color: "#6366f1" },
    }),
    prisma.category.create({
      data: { name: "Design", color: "#f43f5e" },
    }),
    prisma.category.create({
      data: { name: "Marketing", color: "#10b981" },
    }),
  ]);

  const [dev, design, marketing] = categories;

  // Create tasks with sub-tasks
  const tasksData = [
    {
      title: "Set up CI/CD pipeline",
      description:
        "Configure GitHub Actions for automated testing and deployment to staging environment.",
      status: "COMPLETED",
      priority: "HIGH",
      categoryId: dev.id,
      subTasks: [
        { title: "Write GitHub Actions workflow", isCompleted: true },
        { title: "Add test stage", isCompleted: true },
        { title: "Configure deployment secrets", isCompleted: true },
      ],
    },
    {
      title: "Implement authentication module",
      description:
        "Build JWT-based authentication with refresh tokens and role-based access control.",
      status: "PENDING",
      priority: "HIGH",
      categoryId: dev.id,
      subTasks: [
        { title: "Design auth database schema", isCompleted: true },
        { title: "Build login/register endpoints", isCompleted: true },
        { title: "Add refresh token rotation", isCompleted: false },
        { title: "Write middleware for RBAC", isCompleted: false },
      ],
    },
    {
      title: "Design landing page mockup",
      description:
        "Create high-fidelity mockups for the new marketing landing page in Figma.",
      status: "PENDING",
      priority: "MEDIUM",
      categoryId: design.id,
      subTasks: [
        { title: "Research competitor designs", isCompleted: true },
        { title: "Create wireframes", isCompleted: true },
        { title: "Design hero section", isCompleted: false },
        { title: "Design pricing table", isCompleted: false },
      ],
    },
    {
      title: "Create brand style guide",
      description:
        "Document brand colors, typography, spacing, and component usage guidelines.",
      status: "COMPLETED",
      priority: "MEDIUM",
      categoryId: design.id,
      subTasks: [
        { title: "Define color palette", isCompleted: true },
        { title: "Select typography", isCompleted: true },
      ],
    },
    {
      title: "Write blog post on product launch",
      description:
        "Draft a 1500-word blog post announcing the v2.0 product launch with feature highlights.",
      status: "PENDING",
      priority: "LOW",
      categoryId: marketing.id,
      subTasks: [
        { title: "Outline key points", isCompleted: true },
        { title: "Write first draft", isCompleted: false },
        { title: "Add screenshots", isCompleted: false },
      ],
    },
    {
      title: "Set up email campaign",
      description:
        "Design and schedule a drip email campaign for new user onboarding flow.",
      status: "PENDING",
      priority: "HIGH",
      categoryId: marketing.id,
      subTasks: [
        { title: "Write email copy (5 emails)", isCompleted: false },
        { title: "Design email templates", isCompleted: false },
        { title: "Configure automation triggers", isCompleted: false },
      ],
    },
    {
      title: "Optimize database queries",
      description:
        "Profile and optimize slow SQL queries identified in the APM dashboard.",
      status: "PENDING",
      priority: "MEDIUM",
      categoryId: dev.id,
      subTasks: [
        { title: "Identify slow queries from logs", isCompleted: true },
        { title: "Add missing indexes", isCompleted: false },
        { title: "Rewrite N+1 queries", isCompleted: false },
      ],
    },
    {
      title: "Redesign settings page",
      description:
        "Modernize the user settings page with tabbed navigation and improved form layouts.",
      status: "COMPLETED",
      priority: "LOW",
      categoryId: design.id,
      subTasks: [
        { title: "Sketch layout options", isCompleted: true },
        { title: "Implement tabbed navigation", isCompleted: true },
      ],
    },
    {
      title: "Social media content calendar",
      description:
        "Plan and schedule 4 weeks of social media content across Twitter, LinkedIn, and Instagram.",
      status: "PENDING",
      priority: "MEDIUM",
      categoryId: marketing.id,
      subTasks: [
        { title: "Brainstorm content ideas", isCompleted: true },
        { title: "Create graphics for posts", isCompleted: false },
        { title: "Schedule posts in Buffer", isCompleted: false },
      ],
    },
    {
      title: "Write API documentation",
      description:
        "Create comprehensive REST API docs with request/response examples using Swagger/OpenAPI.",
      status: "PENDING",
      priority: "LOW",
      categoryId: dev.id,
      subTasks: [
        { title: "Set up Swagger config", isCompleted: true },
        { title: "Document all endpoints", isCompleted: false },
        { title: "Add example payloads", isCompleted: false },
      ],
    },
  ];

  for (const taskData of tasksData) {
    const { subTasks, ...rest } = taskData;
    const task = await prisma.task.create({
      data: {
        ...rest,
        subTasks: {
          create: subTasks,
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATED",
        taskId: task.id,
      },
    });
  }

  console.log("✅ Seed data inserted successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
