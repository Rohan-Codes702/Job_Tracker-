import { useState } from 'react';

// Format "YYYY-MM-DD" strictly in UTC so displayed dates never shift by timezone
function formatDateOnly(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function ApplicationList({ applications, onEdit, onDelete, deletingId }) {
  const [confirmId, setConfirmId] = useState(null);
  const today = getLocalToday();

  return (
    <div className="applications-grid">
      {applications.map((app) => {
        const isConfirming = confirmId === app.id;
        const isDeleting = deletingId === app.id;
        const isFollowUpDue =
          Boolean(app.followUpDate) &&
          app.followUpDate <= today &&
          app.status !== 'Rejected' &&
          app.status !== 'Offer';

        return (
          <article key={app.id} className="app-card">
            <div className="app-card-header">
              <div>
                <h3 className="app-company">{app.company}</h3>
                <p className="app-role">{app.role}</p>
              </div>
              <span className={`badge badge-${app.status.toLowerCase()}`}>{app.status}</span>
            </div>

            <dl className="app-meta">
              <div>
                <dt>Date Applied</dt>
                <dd>{formatDateOnly(app.dateApplied)}</dd>
              </div>
              <div>
                <dt>Follow-up Date</dt>
                <dd className={isFollowUpDue ? 'due-text' : ''}>
                  {formatDateOnly(app.followUpDate)}
                  {isFollowUpDue && <span className="due-pill">Due</span>}
                </dd>
              </div>
            </dl>

            {app.notes && <p className="app-notes">{app.notes}</p>}

            <div className="app-card-actions">
              {isConfirming ? (
                <div className="confirm-group">
                  <span className="confirm-label">Delete this application?</span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={isDeleting}
                    onClick={async () => {
                      await onDelete(app.id);
                      setConfirmId(null);
                    }}
                  >
                    {isDeleting ? 'Deleting…' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={isDeleting}
                    onClick={() => setConfirmId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onEdit(app)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => setConfirmId(app.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
