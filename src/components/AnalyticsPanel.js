"use client";

import { useState } from "react";

export default function AnalyticsPanel({ analytics, loading }) {
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <div className="analytics-grid">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton skeleton-analytics" />
        ))}
      </div>
    );
  }

  if (!analytics) return null;

  const completionRate = analytics.totalTasks
    ? Math.round(
        ((analytics.statusCounts?.COMPLETED || 0) / analytics.totalTasks) * 100
      )
    : 0;

  const cards = [
    {
      label: "Total Tasks",
      value: analytics.totalTasks,
      accent: "accent-indigo",
      detail: "All tasks in the system",
    },
    {
      label: "Completed",
      value: analytics.statusCounts?.COMPLETED || 0,
      accent: "accent-emerald",
      detail: `${completionRate}% completion rate`,
    },
    {
      label: "Pending",
      value: analytics.statusCounts?.PENDING || 0,
      accent: "accent-amber",
      detail: "Tasks awaiting action",
    },
    {
      label: "Urgent",
      value: analytics.priorityCounts?.URGENT || 0,
      accent: "accent-rose",
      detail: `${analytics.priorityCounts?.HIGH || 0} high · ${analytics.priorityCounts?.MEDIUM || 0} medium`,
    },
    {
      label: "Sub-task Progress",
      value: `${analytics.subTaskMetrics?.completionRate || 0}%`,
      accent: "accent-sky",
      detail: `${analytics.subTaskMetrics?.completed || 0} / ${analytics.subTaskMetrics?.total || 0} completed`,
    },
  ];

  const summaryText = `${analytics.totalTasks || 0} Total ∙ ${completionRate}% Completed ∙ ${analytics.statusCounts?.PENDING || 0} Pending ∙ ${analytics.priorityCounts?.URGENT || 0} Urgent`;

  return (
    <div className={`analytics-wrapper ${expanded ? "expanded" : "collapsed"}`}>
      {/* Mobile-only collapsible summary bar */}
      <button
        className="analytics-summary-toggle"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label="Toggle analytics details"
      >
        <div className="analytics-summary-content">
          <span className="analytics-summary-title">Analytics Summary</span>
          <span className="analytics-summary-stats">{summaryText}</span>
        </div>
        <span className={`analytics-chevron ${expanded ? "open" : ""}`}>
          ▾
        </span>
      </button>

      {/* Full analytics grid (always visible on desktop, toggleable on mobile) */}
      <div className="analytics-grid-container">
        <div className="analytics-grid">
          {cards.map((card) => (
            <div
              key={card.label}
              className={`glass-card analytics-card ${card.accent}`}
            >
              <div className="metric-label">{card.label}</div>
              <div className="metric-value">{card.value}</div>
              <div className="metric-detail">{card.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
