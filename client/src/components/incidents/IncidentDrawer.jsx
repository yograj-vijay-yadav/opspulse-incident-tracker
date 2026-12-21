import { useEffect } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { SeverityBadge, SlaBadge, StatusBadge } from "../common/Badges.jsx";
import NoteForm from "./NoteForm.jsx";
import Timeline from "./Timeline.jsx";
import { formatDateTime, formatDuration } from "../../utils/format.js";
import { getSlaDetails } from "../../utils/sla.js";

export default function IncidentDrawer({
  incident,
  onClose,
  onEdit,
  onDelete,
  onIncidentUpdated,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!incident) return null;

  const sla = getSlaDetails(incident);
  const slaTone = sla.isResolved
    ? ""
    : sla.isAtRisk
      ? "sla-panel-risk"
      : "sla-panel-ok";
  const SlaIcon = sla.isResolved
    ? CheckCircle2
    : sla.isAtRisk
      ? AlertTriangle
      : ShieldAlert;

  const slaHeadline = sla.isResolved
    ? "Closed"
    : sla.isAtRisk
      ? "At Risk"
      : "On Track";
  const slaTiming = sla.isResolved
    ? `Resolved in ${formatDuration(sla.ageMinutes)}`
    : sla.isAtRisk
      ? `Exceeded target by ${formatDuration(Math.abs(sla.remainingMinutes))}`
      : `Due in ${formatDuration(sla.remainingMinutes)}`;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={handleBackdropClick}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="incident-drawer-title"
      >
        <div className="drawer-header">
          <div className="drawer-topline">
            <span className="drawer-eyebrow">Incident details</span>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close incident details"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <h2 id="incident-drawer-title" className="drawer-title">
            {incident.title}
          </h2>

          <div className="drawer-badges">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <SlaBadge incident={incident} />
          </div>

          <div className="drawer-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => onEdit(incident)}
            >
              <Pencil size={14} aria-hidden="true" />
              Edit Incident
            </button>
            <button
              type="button"
              className="btn btn-danger btn-small"
              onClick={() => onDelete(incident)}
            >
              <Trash2 size={14} aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>

        <div className="drawer-body">
          <section>
            <h3 className="section-title">Description</h3>
            <p className="detail-description">{incident.description}</p>
          </section>

          <section>
            <h3 className="section-title">Incident details</h3>
            <dl className="detail-grid">
              <div className="detail-item">
                <dt className="detail-label">Service</dt>
                <dd className="detail-value">
                  <span className="service-chip">{incident.service}</span>
                </dd>
              </div>
              <div className="detail-item">
                <dt className="detail-label">Assignee</dt>
                <dd className="detail-value">
                  {incident.assignee || "Unassigned"}
                </dd>
              </div>
              <div className="detail-item">
                <dt className="detail-label">Severity</dt>
                <dd className="detail-value">
                  {incident.severity}
                </dd>
              </div>
              <div className="detail-item">
                <dt className="detail-label">Status</dt>
                <dd className="detail-value">
                  {incident.status}
                </dd>
              </div>
              <div className="detail-item">
                <dt className="detail-label">Created</dt>
                <dd className="detail-value mono">
                  {formatDateTime(incident.createdAt)}
                </dd>
              </div>
              <div className="detail-item">
                <dt className="detail-label">Updated</dt>
                <dd className="detail-value mono">
                  {formatDateTime(incident.updatedAt)}
                </dd>
              </div>
              {incident.resolvedAt ? (
                <div className="detail-item">
                  <dt className="detail-label">Resolved</dt>
                  <dd className="detail-value mono">
                    {formatDateTime(incident.resolvedAt)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section>
            <h3 className="section-title">SLA</h3>
            <div className={`sla-panel ${slaTone}`}>
              <div className="sla-panel-head">
                <SlaIcon size={16} aria-hidden="true" />
                {slaHeadline}
              </div>
              <div className="sla-panel-grid">
                <p>
                  <strong>{formatDuration(sla.thresholdHours * 60)}</strong>
                  Response target for {incident.severity}
                </p>
                <p>
                  <strong>{formatDateTime(sla.deadline)}</strong>
                  Target deadline
                </p>
                <p>
                  <strong>{slaTiming}</strong>
                  {sla.isResolved ? "Resolution time" : "Current status"}
                </p>
                <p>
                  <strong>{formatDuration(sla.ageMinutes)}</strong>
                  {sla.isResolved ? "Total elapsed" : "Incident age"}
                </p>
              </div>
            </div>
          </section>

          <section>
            <h3 className="section-title">
              Activity timeline ({incident.notes?.length || 0})
            </h3>
            <Timeline notes={incident.notes} />
          </section>

          <section>
            <h3 className="section-title">Add a note</h3>
            <NoteForm incidentId={incident._id} onNoteAdded={onIncidentUpdated} />
          </section>
        </div>
      </aside>
    </div>
  );
}
