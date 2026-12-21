import { History, MessageSquare } from "lucide-react";
import { formatDateTime } from "../../utils/format.js";

export default function Timeline({ notes = [] }) {
  const ordered = [...notes].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  if (ordered.length === 0) {
    return <p className="muted-text">No activity yet. Add the first note below.</p>;
  }

  return (
    <ol className="timeline">
      {ordered.map((note, index) => (
        <li
          key={note._id || `${note.createdAt}-${index}`}
          className={`timeline-item ${
            note.isSystemEvent ? "timeline-system" : "timeline-manual"
          }`}
        >
          <span className="timeline-icon" aria-hidden="true">
            {note.isSystemEvent ? <History size={14} /> : <MessageSquare size={14} />}
          </span>
          <div className="timeline-content">
            <div className="timeline-meta">
              <span className="timeline-kind">
                {note.isSystemEvent ? "System event" : "Manual note"}
              </span>
              <span className="timeline-author">
                {note.isSystemEvent ? "OpsPulse Audit" : note.author || "On-Call Engineer"}
              </span>
              <time dateTime={note.createdAt}>{formatDateTime(note.createdAt)}</time>
            </div>
            <p className="timeline-text">{note.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
