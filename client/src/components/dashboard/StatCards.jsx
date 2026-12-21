import {
  Activity,
  CheckCircle2,
  Flame,
  Layers,
  Radar,
  Timer,
} from "lucide-react";
import { formatDuration } from "../../utils/format.js";

const CARDS = [
  {
    key: "total",
    label: "Total Incidents",
    icon: Layers,
    tone: "neutral",
    hint: "All tracked incidents",
  },
  {
    key: "open",
    label: "Open",
    icon: Activity,
    tone: "info",
    hint: "Waiting for triage",
  },
  {
    key: "investigating",
    label: "Investigating",
    icon: Radar,
    tone: "warning",
    hint: "Active investigation",
  },
  {
    key: "resolved",
    label: "Resolved",
    icon: CheckCircle2,
    tone: "success",
    hint: "Closed incidents",
  },
  {
    key: "critical",
    label: "Active P1 Critical",
    icon: Flame,
    tone: "danger",
    hint: "Unresolved P1 incidents",
  },
  {
    key: "avgMttrMinutes",
    label: "Average MTTR",
    icon: Timer,
    tone: "accent",
    hint: "Mean time to resolution",
  },
];

const formatValue = (key, stats) => {
  if (!stats) return "—";
  if (key === "avgMttrMinutes") return formatDuration(stats.avgMttrMinutes);
  return String(stats[key] ?? 0);
};

export default function StatCards({ stats, loading }) {
  return (
    <section className="stat-grid" aria-label="Incident summary">
      {CARDS.map(({ key, label, icon: Icon, tone, hint }) => (
        <article key={key} className={`stat-card stat-${tone}`}>
          <div className="stat-card-top">
            <span className="stat-label">{label}</span>
            <span className="stat-icon">
              <Icon size={17} aria-hidden="true" />
            </span>
          </div>
          {loading && !stats ? (
            <span className="skeleton skeleton-value" aria-hidden="true" />
          ) : (
            <p className="stat-value">{formatValue(key, stats)}</p>
          )}
          <p className="stat-hint">{hint}</p>
        </article>
      ))}
    </section>
  );
}
