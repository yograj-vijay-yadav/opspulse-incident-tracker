export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = "default",
}) {
  return (
    <div className={`empty-state ${tone === "danger" ? "empty-danger" : ""}`}>
      <span className="empty-icon">
        {Icon ? <Icon size={24} aria-hidden="true" /> : null}
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action ? <div className="empty-actions">{action}</div> : null}
    </div>
  );
}
