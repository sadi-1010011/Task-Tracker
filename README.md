# Task Tracker

A modern, fast, and responsive Task Tracker application built with Next.js and React. This application helps you stay organized by managing your daily tasks efficiently. It also includes Progressive Web App (PWA) features for offline capabilities.

### Recent Updates
- Added task editing support.
- Grouped completed tasks in a beautiful, collapsible section.
- Optimized task card buttons for mobile screens.
- Improved UX for navigation (auto-expand completed section, scroll to filter bar).

## Features

- **Task Management**: Create, view, update, and delete tasks easily. Subtasks now support smart auto-completion cascading logic.
- **Task Reminders (Experimental)**: Set offline browser notifications for tasks with daily, weekly, or monthly repeat options via the built-in Service Worker.
- **Interactive Analytics**: Monitor your progress with an interactive dashboard panel that acts as quick filters for your task list.
- **Advanced Filtering**: Filter tasks by status, priority, category, and search text. 
- **Dark/Light Mode**: Seamlessly toggle between beautiful dark and light themes with preference persistence.
- **Smooth Animations**: Enjoy a polished UI with smooth CSS transitions and task card fade-in effects.
- **PWA Support**: Built-in Service Worker (`sw.js`) for offline support and installability.
- **Responsive Design**: Works seamlessly across desktops, tablets, and mobile devices with optimized mobile UX.
- **Modern Tech Stack**: Powered by the latest features in Next.js and React.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (v16+)
- **Library**: [React](https://react.dev/) (v19+)
- **Styling**: Standard CSS/CSS Modules

## Getting Started

### Prerequisites

Make sure you have Node.js installed on your machine. We recommend using the latest LTS version.

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/sadi-1010011/Task-Tracker.git
   cd Task-Tracker
   ```

2. Install the dependencies:
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Project Structure

- `src/app/` - Next.js App Router pages and layouts.
- `src/components/` - Reusable UI components like `TaskCard`, `ServiceWorkerRegistrar`, etc.
- `public/` - Static assets and the Service Worker (`sw.js`).

## Learn More

To learn more about Next.js, take a look at the following resources:
- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

## Contributing

Contributions are always welcome! Feel free to open an issue or submit a pull request.
