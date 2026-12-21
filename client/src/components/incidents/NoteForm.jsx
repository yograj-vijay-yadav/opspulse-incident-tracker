import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { addIncidentNote, getErrorMessage } from "../../services/api.js";

export default function NoteForm({ incidentId, onNoteAdded }) {
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedText = text.trim();
    if (!trimmedText) {
      setError("Note text is required.");
      return;
    }
    if (trimmedText.length > 500) {
      setError("Note must be 500 characters or fewer.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const updatedIncident = await addIncidentNote(incidentId, {
        text: trimmedText,
        author: author.trim() || undefined,
      });
      setText("");
      onNoteAdded(updatedIncident);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="note-form" onSubmit={handleSubmit} noValidate>
      <div className="note-form-row">
        <label htmlFor="note-author">
          Your name <span className="field-hint">(optional)</span>
        </label>
        <input
          id="note-author"
          type="text"
          value={author}
          onChange={(event) => setAuthor(event.target.value)}
          maxLength={60}
          placeholder="On-Call Engineer"
          disabled={submitting}
        />
      </div>

      <div className="note-form-row">
        <label htmlFor="note-text">Add a note</label>
        <textarea
          id="note-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={500}
          placeholder="Share investigation findings, mitigation steps or handover notes…"
          disabled={submitting}
        />
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="note-footer">
        <span className="char-count">{text.length}/500</span>
        <button type="submit" className="btn btn-primary btn-small" disabled={submitting}>
          {submitting ? (
            <Loader2 size={14} className="spin" aria-hidden="true" />
          ) : (
            <Send size={14} aria-hidden="true" />
          )}
          {submitting ? "Adding…" : "Add Note"}
        </button>
      </div>
    </form>
  );
}
