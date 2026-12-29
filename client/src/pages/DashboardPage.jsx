import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/api';
import Navbar from '../components/Navbar';
import StatusSummary from '../components/StatusSummary';
import FilterBar from '../components/FilterBar';
import ApplicationForm from '../components/ApplicationForm';
import ApplicationList from '../components/ApplicationList';

const EMPTY_STATS = { Applied: 0, Interview: 0, Offer: 0, Rejected: 0, total: 0 };

export default function DashboardPage() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('dateApplied_desc');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);

  // Small debounce so typing in search doesn't spam the API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchStats = useCallback(async () => {
    const data = await apiRequest('/applications/stats');
    setStats(data);
  }, []);

  const fetchApplications = useCallback(async () => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (status) params.set('status', status);
    if (sort) params.set('sort', sort);

    const query = params.toString();
    const data = await apiRequest(`/applications${query ? `?${query}` : ''}`);
    setApplications(data.applications);
  }, [debouncedSearch, status, sort]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([fetchApplications(), fetchStats()]);
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || 'Failed to load applications.');
      }
    } finally {
      setLoading(false);
    }
  }, [fetchApplications, fetchStats]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function openCreateForm() {
    setEditingApp(null);
    setFormOpen(true);
  }

  function openEditForm(app) {
    setEditingApp(app);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingApp(null);
  }

  async function handleFormSubmit(payload) {
    if (editingApp) {
      await apiRequest(`/applications/${editingApp.id}`, {
        method: 'PUT',
        body: payload,
      });
    } else {
      await apiRequest('/applications', {
        method: 'POST',
        body: payload,
      });
    }
    closeForm();
    await loadDashboard();
  }

  async function handleDelete(id) {
    setDeletingId(id);
    setError('');
    try {
      await apiRequest(`/applications/${id}`, { method: 'DELETE' });
      await loadDashboard();
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || 'Could not delete application.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  function handleClearFilters() {
    setSearch('');
    setDebouncedSearch('');
    setStatus('');
    setSort('dateApplied_desc');
  }

  const hasActiveFilters = Boolean(search.trim() || status || sort !== 'dateApplied_desc');

  return (
    <div className="app-shell">
      <Navbar onAddClick={openCreateForm} />

      <main className="container main-content">
        <div className="page-header">
          <div>
            <h1>Your Applications</h1>
            <p className="muted">Track where you applied, your progress, and upcoming follow-ups.</p>
          </div>
        </div>

        <StatusSummary
          stats={stats}
          activeStatus={status}
          onSelectStatus={(nextStatus) => setStatus(nextStatus)}
        />

        <FilterBar
          search={search}
          status={status}
          sort={sort}
          onSearchChange={setSearch}
          onStatusChange={setStatus}
          onSortChange={setSort}
          onClear={handleClearFilters}
        />

        {error && (
          <div className="alert alert-error alert-with-action" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={loadDashboard}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="state-box" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <p className="muted">Loading applications…</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="state-box empty-state">
            {stats.total === 0 && !hasActiveFilters ? (
              <>
                <h2>No applications yet</h2>
                <p className="muted">
                  Start tracking your job search by adding your first application.
                </p>
                <button type="button" className="btn btn-primary" onClick={openCreateForm}>
                  + Add Your First Application
                </button>
              </>
            ) : (
              <>
                <h2>No matching applications</h2>
                <p className="muted">Try adjusting your search or filter settings.</p>
                <button type="button" className="btn btn-ghost" onClick={handleClearFilters}>
                  Clear Filters
                </button>
              </>
            )}
          </div>
        ) : (
          <ApplicationList
            applications={applications}
            onEdit={openEditForm}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
        )}
      </main>

      {formOpen && (
        <ApplicationForm
          initialData={editingApp}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}
    </div>
  );
}
