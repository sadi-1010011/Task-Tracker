"use client";

export default function AnalyticsPanel({ analytics, loading, expanded, onToggleExpanded, onCardClick }) {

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
      detail: "All tasks",
      filter: {},
    },
    {
      label: "Completed",
      value: analytics.statusCounts?.COMPLETED || 0,
      accent: "accent-emerald",
      detail: `${completionRate}% completion rate`,
      filter: { status: "COMPLETED" },
    },
    {
      label: "Pending",
      value: analytics.statusCounts?.PENDING || 0,
      accent: "accent-amber",
      detail: "Waiting action",
      filter: { status: "PENDING" },
    },
    {
      label: "Urgent",
      value: analytics.priorityCounts?.URGENT || 0,
      accent: "accent-rose",
      detail: `${analytics.priorityCounts?.HIGH || 0} high · ${analytics.priorityCounts?.MEDIUM || 0} medium`,
      filter: { priority: "URGENT" },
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
        onClick={onToggleExpanded}
        aria-expanded={expanded}
        aria-label="Toggle analytics details"
      >
        <div className="analytics-summary-content">
          <span className="analytics-summary-title">Todays Summary</span>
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
              onClick={card.filter && onCardClick ? () => onCardClick(card.filter) : undefined}
              style={{ cursor: card.filter ? 'pointer' : 'default' }}
              role={card.filter ? 'button' : undefined}
              tabIndex={card.filter ? 0 : undefined}
              onKeyDown={card.filter && onCardClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCardClick(card.filter); } } : undefined}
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
