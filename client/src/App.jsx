import { useCallback, useEffect, useState } from "react";
import { Inbox, Plus, RefreshCw, Search, WifiOff } from "lucide-react";
import Header from "./components/layout/Header.jsx";
import StatCards from "./components/dashboard/StatCards.jsx";
import Toolbar from "./components/incidents/Toolbar.jsx";
import IncidentTable from "./components/incidents/IncidentTable.jsx";
import Pagination from "./components/incidents/Pagination.jsx";
import IncidentDrawer from "./components/incidents/IncidentDrawer.jsx";
import IncidentFormModal from "./components/incidents/IncidentFormModal.jsx";
import Banner from "./components/common/Banner.jsx";
import EmptyState from "./components/common/EmptyState.jsx";
import ConfirmDialog from "./components/common/ConfirmDialog.jsx";
import useDebouncedValue from "./hooks/useDebouncedValue.js";
import {
  deleteIncident,
  fetchAllIncidents,
  fetchIncidents,
  getErrorMessage,
  updateIncident,
} from "./services/api.js";
import { downloadIncidentsCsv } from "./utils/csv.js";

const PAGE_SIZE = 20;

export default function App() {
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [severity, setSeverity] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [formState, setFormState] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadIncidents = async () => {
      setLoading(true);
      try {
        const params = { page, limit: PAGE_SIZE };
        const trimmedSearch = debouncedSearch.trim();
        if (trimmedSearch) params.search = trimmedSearch;
        if (severity !== "ALL") params.severity = severity;
        if (status !== "ALL") params.status = status;

        const result = await fetchIncidents(params, controller.signal);
        if (!active) return;

        setIncidents(result.data);
        setStats(result.stats);
        setPagination(result.pagination);
        setError("");

        // If the current page became empty after a delete, move to the last valid page.
        if (result.data.length === 0 && page > 1) {
          const lastPage = Math.max(1, result.pagination.totalPages);
          if (lastPage !== page) setPage(lastPage);
        }
      } catch (err) {
        if (!active || err.code === "ERR_CANCELED" || err.name === "CanceledError") {
          return;
        }
        setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadIncidents();

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedSearch, severity, status, page, refreshTick]);

  const refreshIncidents = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  const handleIncidentChanged = useCallback(
    (updatedIncident) => {
      setSelectedIncident((current) =>
        current && current._id === updatedIncident._id ? updatedIncident : current
      );
      refreshIncidents();
    },
    [refreshIncidents]
  );

  const handleRetry = () => {
    setError("");
    refreshIncidents();
  };

  const handleSearchChange = (value) => {
    setSearchInput(value);
    setPage(1);
  };

  const handleSeverityChange = (value) => {
    setSeverity(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSeverity("ALL");
    setStatus("ALL");
    setPage(1);
  };

  const handleQuickStatus = async (incident, nextStatus) => {
    if (updatingId) return;
    setUpdatingId(incident._id);
    setError("");
    try {
      const updatedIncident = await updateIncident(incident._id, { status: nextStatus });
      handleIncidentChanged(updatedIncident);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      const filters = {};
      const trimmedSearch = debouncedSearch.trim();
      if (trimmedSearch) filters.search = trimmedSearch;
      if (severity !== "ALL") filters.severity = severity;
      if (status !== "ALL") filters.status = status;

      const allMatchingIncidents = await fetchAllIncidents(filters);
      downloadIncidentsCsv(allMatchingIncidents);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const openCreateModal = () => setFormState({ incident: null });

  const closeFormModal = useCallback(() => setFormState(null), []);

  const handleIncidentSaved = (savedIncident) => {
    setFormState(null);
    handleIncidentChanged(savedIncident);
  };

  const handleRequestDelete = (incident) => {
    setDeleteTarget(incident);
    setDeleteError("");
  };

  const closeDeleteDialog = useCallback(() => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError("");
  }, [deleting]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteIncident(deleteTarget._id);
      setSelectedIncident((current) =>
        current && current._id === deleteTarget._id ? null : current
      );
      setDeleteTarget(null);
      if (incidents.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        refreshIncidents();
      }
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = searchInput.trim() !== "" || severity !== "ALL" || status !== "ALL";
  const hasAppliedFilters = debouncedSearch.trim() !== "" || severity !== "ALL" || status !== "ALL";

  const renderIncidentArea = () => {
    if (loading && incidents.length === 0) {
      return <IncidentTable incidents={[]} loading updatingId={null} />;
    }

    if (!loading && pagination.total === 0) {
      if (stats.total === 0) {
        return (
          <EmptyState
            icon={Inbox}
            title="No incidents yet"
            description={
              <>
                Create your first incident, or run <code>npm run seed</code> in the{" "}
                <code>server</code> folder to load six realistic sample incidents.
              </>
            }
            action={
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={16} aria-hidden="true" />
                Create Incident
              </button>
            }
          />
        );
      }

      if (hasAppliedFilters) {
        return (
          <EmptyState
            icon={Search}
            title="No incidents match these filters"
            description="Try a different search term, adjust the severity or status filter, or clear the filters to see all incidents."
            action={
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                Clear Filters
              </button>
            }
          />
        );
      }

      return (
        <EmptyState
          icon={Inbox}
          title="No incidents found"
          description="Create a new incident to start tracking it."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} aria-hidden="true" />
              Create Incident
            </button>
          }
        />
      );
    }

    return (
      <>
        <IncidentTable
          incidents={incidents}
          loading={loading}
          updatingId={updatingId}
          onOpen={setSelectedIncident}
          onQuickStatus={handleQuickStatus}
          onDelete={handleRequestDelete}
        />
        <Pagination pagination={pagination} loading={loading} onPageChange={setPage} />
      </>
    );
  };

  return (
    <div className="app-shell">
      <Header onCreate={openCreateModal} />

      <main className="app-main">
        <Banner
          message={error}
          onDismiss={() => setError("")}
          onRetry={handleRetry}
        />

        <StatCards stats={stats} loading={loading} />

        {stats ? (
          <>
            <Toolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              severity={severity}
              onSeverityChange={handleSeverityChange}
              status={status}
              onStatusChange={handleStatusChange}
              onClearFilters={handleClearFilters}
              hasActiveFilters={hasActiveFilters}
              exporting={exporting}
              onExport={handleExport}
            />
            {renderIncidentArea()}
          </>
        ) : loading ? (
          <IncidentTable incidents={[]} loading updatingId={null} />
        ) : (
          <EmptyState
            icon={WifiOff}
            tone="danger"
            title="Could not load incidents"
            description={
              error ||
              "The OpsPulse API is not reachable. Start the backend server and MongoDB, then retry."
            }
            action={
              <button type="button" className="btn btn-secondary" onClick={handleRetry}>
                <RefreshCw size={15} aria-hidden="true" />
                Retry
              </button>
            }
          />
        )}
      </main>

      {selectedIncident ? (
        <IncidentDrawer
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onEdit={(incident) => setFormState({ incident })}
          onDelete={handleRequestDelete}
          onIncidentUpdated={handleIncidentChanged}
        />
      ) : null}

      {formState ? (
        <IncidentFormModal
          key={formState.incident?._id || "new-incident"}
          incident={formState.incident}
          onClose={closeFormModal}
          onSaved={handleIncidentSaved}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete incident"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? This action cannot be undone. All notes and audit history for this incident will be removed.`
            : ""
        }
        confirmLabel="Delete Incident"
        loading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={closeDeleteDialog}
      />
    </div>
  );
}
