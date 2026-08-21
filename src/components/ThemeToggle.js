"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by waiting until mounted
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <button className="btn btn-ghost btn-icon" style={{ width: 34, height: 34 }} disabled aria-hidden="true" />;
  }

  return (
    <button
      className="btn btn-ghost btn-icon"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle theme"
      title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
      style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      {resolvedTheme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
