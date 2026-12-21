import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";

export const SeverityBadge = ({ severity }) => (
  <span className={`badge severity-${severity}`}>{severity}</span>
);

export const StatusBadge = ({ status }) => (
  <span className={`badge status-${status.toLowerCase()}`}>
    <span className="badge-dot" aria-hidden="true" />
    {status}
  </span>
);

export const SlaBadge = ({ incident }) => {
  if (incident.status === "Resolved") {
    return (
      <span className="badge sla-closed">
        <CheckCircle2 size={12} aria-hidden="true" /> Closed
      </span>
    );
  }

  if (incident.isSlaAtRisk) {
    return (
      <span className="badge sla-risk">
        <AlertTriangle size={12} aria-hidden="true" /> At Risk
      </span>
    );
  }

  return (
    <span className="badge sla-ok">
      <ShieldAlert size={12} aria-hidden="true" /> On Track
    </span>
  );
};
