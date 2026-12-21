import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ pagination, loading, onPageChange }) {
  if (!pagination || pagination.total === 0) return null;

  const { page, limit, total, totalPages } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const safeTotalPages = Math.max(totalPages, 1);

  return (
    <nav className="pagination" aria-label="Incident pagination">
      <p>
        Showing <strong>{start}–{end}</strong> of <strong>{total}</strong> matching incidents
      </p>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-secondary btn-small"
          onClick={() => onPageChange(page - 1)}
          disabled={loading || page <= 1}
        >
          <ChevronLeft size={15} aria-hidden="true" />
          Previous
        </button>
        <span className="page-indicator">
          Page {page} of {safeTotalPages}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-small"
          onClick={() => onPageChange(page + 1)}
          disabled={loading || page >= totalPages}
        >
          Next
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
