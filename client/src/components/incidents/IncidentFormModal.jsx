import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import {
  createIncident,
  getErrorMessage,
  updateIncident,
} from "../../services/api.js";

const SEVERITY_OPTIONS = ["P1", "P2", "P3", "P4"];
const STATUS_OPTIONS = ["Open", "Investigating", "Resolved"];

const buildInitialValues = (incident) => ({
  title: incident?.title || "",
  service: incident?.service || "",
  severity: incident?.severity || "P3",
  status: incident?.status || "Open",
  assignee:
    incident?.assignee && incident.assignee !== "Unassigned"
      ? incident.assignee
      : "",
  description: incident?.description || "",
});

const validateForm = (values) => {
  const errors = {};
  const title = values.title.trim();
  const service = values.service.trim();
  const description = values.description.trim();
  const assignee = values.assignee.trim();

  if (!title) errors.title = "Title is required.";
  else if (title.length < 3) errors.title = "Title must be at least 3 characters.";
  else if (title.length > 120) errors.title = "Title must be 120 characters or fewer.";

  if (!service) errors.service = "Service is required.";
  else if (service.length < 2) errors.service = "Service must be at least 2 characters.";
  else if (service.length > 60) errors.service = "Service must be 60 characters or fewer.";

  if (!description) errors.description = "Description is required.";
  else if (description.length > 1000) {
    errors.description = "Description must be 1000 characters or fewer.";
  }

  if (!SEVERITY_OPTIONS.includes(values.severity)) {
    errors.severity = "Select a valid severity.";
  }
  if (!STATUS_OPTIONS.includes(values.status)) {
    errors.status = "Select a valid status.";
  }
  if (assignee.length > 60) {
    errors.assignee = "Assignee must be 60 characters or fewer.";
  }

  return errors;
};

export default function IncidentFormModal({ incident, onClose, onSaved }) {
  const isEdit = Boolean(incident);
  const [values, setValues] = useState(() => buildInitialValues(incident));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    if (apiError) setApiError("");
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !submitting) onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setApiError("");

    const payload = {
      title: values.title.trim(),
      service: values.service.trim(),
      severity: values.severity,
      status: values.status,
      assignee: values.assignee.trim(),
      description: values.description.trim(),
    };

    let savedIncident;
    try {
      savedIncident = isEdit
        ? await updateIncident(incident._id, payload)
        : await createIncident(payload);
    } catch (err) {
      setApiError(getErrorMessage(err));
      const serverErrors = err.response?.data?.errors;
      if (Array.isArray(serverErrors)) {
        const mappedErrors = {};
        for (const item of serverErrors) {
          if (item?.field && Object.prototype.hasOwnProperty.call(values, item.field)) {
            mappedErrors[item.field] = item.message;
          }
        }
        if (Object.keys(mappedErrors).length > 0) {
          setErrors((current) => ({ ...current, ...mappedErrors }));
        }
      }
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onSaved(savedIncident);
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={handleBackdropClick}>
      <div
        className="modal form-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="incident-form-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">{isEdit ? "Update incident" : "New incident"}</p>
            <h2 id="incident-form-title">
              {isEdit ? "Edit Incident" : "Create Incident"}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close incident form"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {apiError ? (
          <div className="form-error-banner" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className={`field field-full ${errors.title ? "invalid" : ""}`}>
              <label htmlFor="incident-title">Title</label>
              <input
                id="incident-title"
                type="text"
                value={values.title}
                onChange={handleChange("title")}
                maxLength={120}
                placeholder="Example: Payment API returning 500 errors in EU region"
                disabled={submitting}
                autoFocus
              />
              {errors.title ? (
                <p className="field-error" role="alert">
                  {errors.title}
                </p>
              ) : null}
            </div>

            <div className={`field ${errors.service ? "invalid" : ""}`}>
              <label htmlFor="incident-service">Service</label>
              <input
                id="incident-service"
                type="text"
                value={values.service}
                onChange={handleChange("service")}
                maxLength={60}
                placeholder="Example: payment-gateway"
                disabled={submitting}
              />
              {errors.service ? (
                <p className="field-error" role="alert">
                  {errors.service}
                </p>
              ) : null}
            </div>

            <div className={`field ${errors.assignee ? "invalid" : ""}`}>
              <label htmlFor="incident-assignee">
                Assignee <span className="field-hint">(optional)</span>
              </label>
              <input
                id="incident-assignee"
                type="text"
                value={values.assignee}
                onChange={handleChange("assignee")}
                maxLength={60}
                placeholder="Unassigned"
                disabled={submitting}
              />
              {errors.assignee ? (
                <p className="field-error" role="alert">
                  {errors.assignee}
                </p>
              ) : null}
            </div>

            <div className={`field ${errors.severity ? "invalid" : ""}`}>
              <label htmlFor="incident-severity">Severity</label>
              <select
                id="incident-severity"
                value={values.severity}
                onChange={handleChange("severity")}
                disabled={submitting}
              >
                {SEVERITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.severity ? (
                <p className="field-error" role="alert">
                  {errors.severity}
                </p>
              ) : null}
            </div>

            <div className={`field ${errors.status ? "invalid" : ""}`}>
              <label htmlFor="incident-status">Status</label>
              <select
                id="incident-status"
                value={values.status}
                onChange={handleChange("status")}
                disabled={submitting}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {errors.status ? (
                <p className="field-error" role="alert">
                  {errors.status}
                </p>
              ) : null}
            </div>

            <div className={`field field-full ${errors.description ? "invalid" : ""}`}>
              <label htmlFor="incident-description">Description</label>
              <textarea
                id="incident-description"
                value={values.description}
                onChange={handleChange("description")}
                maxLength={1000}
                rows={4}
                placeholder="What is happening, which users or regions are affected, and what has been checked so far?"
                disabled={submitting}
              />
              {errors.description ? (
                <p className="field-error" role="alert">
                  {errors.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <Loader2 size={15} className="spin" aria-hidden="true" />
              ) : null}
              {submitting
                ? isEdit
                  ? "Saving…"
                  : "Creating…"
                : isEdit
                  ? "Save Changes"
                  : "Create Incident"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
