const CARDS = [
  { key: 'total', label: 'Total', filterValue: '' },
  { key: 'Applied', label: 'Applied', filterValue: 'Applied' },
  { key: 'Interview', label: 'Interview', filterValue: 'Interview' },
  { key: 'Offer', label: 'Offer', filterValue: 'Offer' },
  { key: 'Rejected', label: 'Rejected', filterValue: 'Rejected' },
];

export default function StatusSummary({ stats, activeStatus, onSelectStatus }) {
  return (
    <section className="stats-grid" aria-label="Application status counts">
      {CARDS.map((card) => {
        const isActive = activeStatus === card.filterValue;
        const count = stats?.[card.key] ?? 0;

        return (
          <button
            key={card.key}
            type="button"
            className={`stat-card stat-${card.key.toLowerCase()} ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectStatus(card.filterValue)}
            aria-pressed={isActive}
          >
            <span className="stat-label">{card.label}</span>
            <span className="stat-count">{count}</span>
          </button>
        );
      })}
    </section>
  );
}
