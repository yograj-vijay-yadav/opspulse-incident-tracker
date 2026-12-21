import {
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { SeverityBadge, SlaBadge, StatusBadge } from "../common/Badges.jsx";
import { formatDateTime, getInitials } from "../../utils/format.js";

const QUICK_ACTIONS = {
  Open: {
    label: "Investigate",
    nextStatus: "Investigating",
    icon: Play,
    className: "quick-investigate",
  },
  Investigating: {
    label: "Resolve",
    nextStatus: "Resolved",
    icon: CheckCircle2,
    className: "quick-resolve",
  },
  Resolved: {
    label: "Reopen",
    nextStatus: "Open",
    icon: RotateCcw,
    className: "quick-reopen",
  },
};

const COLUMN_COUNT = 9;
const SKELETON_ROWS = 6;

export default function IncidentTable({
  incidents,
  loading,
  updatingId,
  onOpen,
  onQuickStatus,
  onDelete,
}) {
  const showSkeleton = loading && incidents.length === 0;

  return (
    <div className={`table-card ${loading ? "is-loading" : ""}`} aria-busy={loading}>
      <div className="table-scroll">
        <table className="incident-table">
          <thead>
            <tr>
              <th>Incident</th>
              <th>Service</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Assignee</th>
              <th>SLA</th>
              <th>Created</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {showSkeleton
              ? Array.from({ length: SKELETON_ROWS }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`}>
                    {Array.from({ length: COLUMN_COUNT }).map((__, columnIndex) => (
                      <td key={`skeleton-cell-${columnIndex}`}>
                        <span
                          className={`skeleton skeleton-cell ${
                            columnIndex % 3 === 0 ? "" : "short"
                          }`}
                          aria-hidden="true"
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : incidents.map((incident) => {
                  const action = QUICK_ACTIONS[incident.status] || QUICK_ACTIONS.Open;
                  const ActionIcon = action.icon;
                  const isUpdating = updatingId === incident._id;
                  const assignee = incident.assignee || "Unassigned";
                  const isUnassigned = assignee === "Unassigned";

                  return (
                    <tr
                      key={incident._id}
                      className="clickable"
                      onClick={() => onOpen?.(incident)}
                    >
                      <td data-label="Incident">
                        <button
                          type="button"
                          className="incident-title-btn"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpen?.(incident);
                          }}
                        >
                          {incident.title}
                        </button>
                      </td>
                      <td data-label="Service">
                        <span className="service-chip">{incident.service}</span>
                      </td>
                      <td data-label="Severity">
                        <SeverityBadge severity={incident.severity} />
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={incident.status} />
                      </td>
                      <td data-label="Assignee">
                        <div className="assignee-cell">
                          <span
                            className={`avatar ${isUnassigned ? "avatar-muted" : ""}`}
                            aria-hidden="true"
                          >
                            {isUnassigned ? "—" : getInitials(assignee)}
                          </span>
                          <span
                            className={`assignee-name ${isUnassigned ? "unassigned" : ""}`}
                          >
                            {assignee}
                          </span>
                        </div>
                      </td>
                      <td data-label="SLA">
                        <SlaBadge incident={incident} />
                      </td>
                      <td data-label="Created">
                        <span className="time-cell">{formatDateTime(incident.createdAt)}</span>
                      </td>
                      <td data-label="Updated">
                        <span className="time-cell">{formatDateTime(incident.updatedAt)}</span>
                      </td>
                      <td data-label="Actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className={`quick-btn ${action.className}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onQuickStatus?.(incident, action.nextStatus);
                            }}
                            disabled={isUpdating}
                            title={`${action.label} incident`}
                            aria-label={`${action.label} incident: ${incident.title}`}
                          >
                            {isUpdating ? (
                              <Loader2 size={13} className="spin" aria-hidden="true" />
                            ) : (
                              <ActionIcon size={13} aria-hidden="true" />
                            )}
                            {isUpdating ? "Updating…" : action.label}
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            onClick={(event) => {
                              event.stopPropagation();
                              onDelete?.(incident);
                            }}
                            aria-label={`Delete incident: ${incident.title}`}
                            title="Delete incident"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
