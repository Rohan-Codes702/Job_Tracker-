const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function FilterBar({
  search,
  status,
  sort,
  onSearchChange,
  onStatusChange,
  onSortChange,
  onClear,
}) {
  const hasFilters = Boolean(search.trim() || status || sort !== 'dateApplied_desc');

  return (
    <section className="filter-bar" aria-label="Search, filter, and sort applications">
      <div className="filter-field filter-search">
        <label htmlFor="search-input" className="sr-only">
          Search by company or role
        </label>
        <input
          id="search-input"
          type="search"
          placeholder="Search company or role…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-field">
        <label htmlFor="status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="status-filter"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="sort-select" className="sr-only">
          Sort applications
        </label>
        <select id="sort-select" value={sort} onChange={(e) => onSortChange(e.target.value)}>
          <option value="dateApplied_desc">Date applied: newest first</option>
          <option value="dateApplied_asc">Date applied: oldest first</option>
          <option value="followUpDate_asc">Follow-up: soonest first</option>
          <option value="followUpDate_desc">Follow-up: latest first</option>
        </select>
      </div>

      {hasFilters && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
          Clear
        </button>
      )}
    </section>
  );
}
