import { Activity, Plus } from "lucide-react";

export default function Header({ onCreate }) {
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-mark">
          <Activity size={20} aria-hidden="true" />
        </span>
        <div>
          <h1>OpsPulse</h1>
          <p>Cloud &amp; DevOps Incident Response</p>
        </div>
      </div>

      <div className="header-actions">
        <span className="env-pill">
          <span className="pulse-dot" aria-hidden="true" />
          SRE Console
        </span>
        <button type="button" className="btn btn-primary" onClick={onCreate}>
          <Plus size={16} aria-hidden="true" />
          New Incident
        </button>
      </div>
    </header>
  );
}
