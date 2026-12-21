import { AlertTriangle, X } from "lucide-react";

export default function Banner({ message, onDismiss, onRetry }) {
  if (!message) return null;

  return (
    <div className="banner" role="alert">
      <AlertTriangle size={18} aria-hidden="true" />
      <p>{message}</p>
      <div className="banner-actions">
        {onRetry && (
          <button type="button" className="btn btn-small btn-secondary" onClick={onRetry}>
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            className="icon-btn"
            onClick={onDismiss}
            aria-label="Dismiss error message"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
