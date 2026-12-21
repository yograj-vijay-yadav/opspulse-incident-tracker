import { Download, Loader2, Search, X } from "lucide-react";

const SEVERITY_OPTIONS = ["ALL", "P1", "P2", "P3", "P4"];
const STATUS_OPTIONS = ["ALL", "Open", "Investigating", "Resolved"];

export default function Toolbar({
  search,
  onSearchChange,
  severity,
  onSeverityChange,
  status,
  onStatusChange,
  onClearFilters,
  hasActiveFilters,
  exporting,
  onExport,
}) {
  return (
    <section className="toolbar" aria-label="Search and filters">
      <div className="search-field">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search title, service or assignee…"
          aria-label="Search incidents"
        />
      </div>

      <div className="toolbar-filters">
        <label className="select-field">
          <span>Severity</span>
          <select
            value={severity}
            onChange={(event) => onSeverityChange(event.target.value)}
            aria-label="Filter by severity"
          >
            {SEVERITY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "All severities" : option}
              </option>
            ))}
          </select>
        </label>

        <label className="select-field">
          <span>Status</span>
          <select
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "All statuses" : option}
              </option>
            ))}
          </select>
        </label>

        {hasActiveFilters ? (
          <button type="button" className="btn btn-ghost" onClick={onClearFilters}>
            <X size={15} aria-hidden="true" />
            Clear Filters
          </button>
        ) : null}

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onExport}
          disabled={exporting}
        >
          {exporting ? (
            <Loader2 size={15} className="spin" aria-hidden="true" />
          ) : (
            <Download size={15} aria-hidden="true" />
          )}
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>
    </section>
  );
}
