# NexBex Task Tracker

An advanced **Task Management & Analytics** system built with **Express.js**, **Prisma ORM** (MySQL), and **Next.js**.

![Stack](https://img.shields.io/badge/Express.js-4.x-green) ![Stack](https://img.shields.io/badge/Prisma-6.x-blue) ![Stack](https://img.shields.io/badge/Next.js-15.x-black) ![Stack](https://img.shields.io/badge/MySQL-8.x-orange)

---

## Features

- **Relational Database** — Category, Task, SubTask, AuditLog models with Prisma ORM
- **RESTful API** — Full CRUD with pagination, filtering, search, and analytics aggregations
- **Rate Limiting** — Custom middleware (5 POST requests/IP/minute)
- **Prisma Transactions** — Atomic create/update/delete with audit logging
- **Dashboard** — Real-time analytics, task cards, filters, and pagination
- **URL Sync** — All filters, search, and pagination sync with browser URL search params
- **Optimistic UI** — Instant status toggles and deletions with error rollback
- **Debounced Search** — 300ms debounce on title search
- **Dynamic Sub-tasks** — Add/remove sub-task rows in the task creation form
- **Premium Dark UI** — Glassmorphism cards, shimmer skeletons, toast notifications, micro-animations

---

## Prerequisites

- **Node.js** ≥ 18
- **MySQL** ≥ 8.0
- **npm** ≥ 9

---

## Setup

### 1. Clone & Install

```bash
git clone <repo-url>
cd nexbex-task-tracker

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Environment Variables

Copy the example env and update credentials:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/nexbex_db"
PORT=4000
```

> Make sure the MySQL database `nexbex_db` exists before running migrations.

### 3. Database Setup

```bash
cd server

# Run Prisma migrations
npx prisma migrate dev

# Seed sample data (3 categories, 10 tasks with sub-tasks)
npx prisma db seed
```
 
### 4. Run the Application

**Terminal 1 — Backend (port 4000):**

```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (port 3000):**

```bash
cd client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## API Endpoints

| Method   | Endpoint               | Description                                           |
| -------- | ---------------------- | ----------------------------------------------------- |
| `GET`    | `/api/tasks`           | List tasks (pagination, filter, search)               |
| `GET`    | `/api/tasks/analytics` | Aggregate metrics by status/priority                  |
| `GET`    | `/api/tasks/categories`| List all categories                                   |
| `POST`   | `/api/tasks`           | Create task + sub-tasks + audit log (rate limited)    |
| `PATCH`  | `/api/tasks/:id`       | Update task + sub-tasks + audit log                   |
| `DELETE` | `/api/tasks/:id`       | Delete task atomically + audit log                    |

### Query Parameters (GET /api/tasks)

| Param        | Type   | Description                    |
| ------------ | ------ | ------------------------------ |
| `page`       | number | Page number (default: 1)       |
| `limit`      | number | Items per page (default: 10)   |
| `status`     | string | `PENDING` or `COMPLETED`       |
| `categoryId` | number | Filter by category ID          |
| `q`          | string | Search by title (contains)     |

---

## Project Structure

```
nexbex-task-tracker/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma      # Database models & enums
│   │   ├── seed.js             # Sample data seeder
│   │   └── migrations/         # Auto-generated migrations
│   ├── src/
│   │   ├── index.js            # Express server entry point
│   │   ├── routes/tasks.js     # All API routes
│   │   ├── middleware/rateLimiter.js
│   │   └── lib/prisma.js       # Prisma client singleton
│   ├── .env / .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.js       # Root layout with ToastProvider
│   │   │   ├── page.js         # Dashboard page
│   │   │   └── globals.css     # Design system (dark theme)
│   │   ├── components/
│   │   │   ├── Dashboard.js    # Main dashboard with URL sync
│   │   │   ├── AnalyticsPanel.js
│   │   │   ├── FilterBar.js    # Debounced search + filters
│   │   │   ├── TaskCard.js     # Optimistic toggle & delete
│   │   │   ├── TaskForm.js     # Modal with dynamic sub-tasks
│   │   │   ├── Pagination.js
│   │   │   └── ToastProvider.js
│   │   └── lib/api.js          # API client utilities
│   └── package.json
└── README.md
```
