"use client";

export default function AnalyticsPanel({ analytics, loading }) {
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
      detail: `${analytics.totalTasks ? Math.round(((analytics.statusCounts?.COMPLETED || 0) / analytics.totalTasks) * 100) : 0}% completion rate`,
    },
    {
      label: "Pending",
      value: analytics.statusCounts?.PENDING || 0,
      accent: "accent-amber",
      detail: "Tasks awaiting action",
    },
    {
      label: "High Priority",
      value: analytics.priorityCounts?.HIGH || 0,
      accent: "accent-rose",
      detail: `${analytics.priorityCounts?.MEDIUM || 0} medium · ${analytics.priorityCounts?.LOW || 0} low`,
    },
    {
      label: "Sub-task Progress",
      value: `${analytics.subTaskMetrics?.completionRate || 0}%`,
      accent: "accent-sky",
      detail: `${analytics.subTaskMetrics?.completed || 0} / ${analytics.subTaskMetrics?.total || 0} completed`,
    },
  ];

  return (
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
  );
}
