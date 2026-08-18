import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata = {
  title: "NexBex Task Tracker — Advanced Task & Analytics Dashboard",
  description:
    "A premium task management and analytics dashboard built with Next.js, Express.js, and Prisma. Track tasks, manage sub-tasks, and view real-time analytics.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
