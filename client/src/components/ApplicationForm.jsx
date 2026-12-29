import { useEffect, useState } from 'react';

const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDateString(value) {
  if (!DATE_ONLY_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export default function ApplicationForm({ initialData, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  const [form, setForm] = useState({
    company: initialData?.company || '',
    role: initialData?.role || '',
    status: initialData?.status || 'Applied',
    dateApplied: initialData?.dateApplied || getLocalToday(),
    followUpDate: initialData?.followUpDate || '',
    notes: initialData?.notes || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        onCancel();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, submitting]);

  function validateForm() {
    const errors = {};
    const company = form.company.trim();
    const role = form.role.trim();

    if (!company) {
      errors.company = 'Company name is required.';
    } else if (company.length > 100) {
      errors.company = 'Company name cannot exceed 100 characters.';
    }

    if (!role) {
      errors.role = 'Role title is required.';
    } else if (role.length > 100) {
      errors.role = 'Role title cannot exceed 100 characters.';
    }

    if (!STATUS_OPTIONS.includes(form.status)) {
      errors.status = 'Please choose a valid status.';
    }

    if (!form.dateApplied || !isValidDateString(form.dateApplied)) {
      errors.dateApplied = 'Please enter a valid date applied.';
    }

    if (form.followUpDate && !isValidDateString(form.followUpDate)) {
      errors.followUpDate = 'Please enter a valid follow-up date.';
    }

    if (form.notes.length > 1000) {
      errors.notes = 'Notes cannot exceed 1000 characters.';
    }

    return errors;
  }

  function handleChange(field) {
    return (e) => {
      const value = e.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
      if (fieldErrors[field]) {
        setFieldErrors((prev) => ({ ...prev, [field]: '' }));
      }
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        dateApplied: form.dateApplied,
        followUpDate: form.followUpDate ? form.followUpDate : null,
        notes: form.notes.trim(),
      });
    } catch (err) {
      setSubmitError(err.message || 'Could not save application.');
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        for (const item of err.errors) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onCancel();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="app-form-title">{isEditing ? 'Edit Application' : 'Add Application'}</h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close form"
          >
            ✕
          </button>
        </div>

        {submitError && (
          <div className="alert alert-error" role="alert">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="company">Company *</label>
              <input
                id="company"
                type="text"
                maxLength={100}
                value={form.company}
                onChange={handleChange('company')}
                placeholder="e.g. Acme Corp"
                aria-invalid={Boolean(fieldErrors.company)}
              />
              {fieldErrors.company && <span className="field-error">{fieldErrors.company}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="role">Role *</label>
              <input
                id="role"
                type="text"
                maxLength={100}
                value={form.role}
                onChange={handleChange('role')}
                placeholder="e.g. Full Stack Developer"
                aria-invalid={Boolean(fieldErrors.role)}
              />
              {fieldErrors.role && <span className="field-error">{fieldErrors.role}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="status">Status *</label>
              <select
                id="status"
                value={form.status}
                onChange={handleChange('status')}
                aria-invalid={Boolean(fieldErrors.status)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.status && <span className="field-error">{fieldErrors.status}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="dateApplied">Date Applied *</label>
              <input
                id="dateApplied"
                type="date"
                value={form.dateApplied}
                onChange={handleChange('dateApplied')}
                aria-invalid={Boolean(fieldErrors.dateApplied)}
              />
              {fieldErrors.dateApplied && (
                <span className="field-error">{fieldErrors.dateApplied}</span>
              )}
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="followUpDate">Follow-up Date (optional)</label>
              <div className="inline-date-row">
                <input
                  id="followUpDate"
                  type="date"
                  value={form.followUpDate}
                  onChange={handleChange('followUpDate')}
                  aria-invalid={Boolean(fieldErrors.followUpDate)}
                />
                {form.followUpDate && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setForm((prev) => ({ ...prev, followUpDate: '' }))}
                  >
                    Clear date
                  </button>
                )}
              </div>
              {fieldErrors.followUpDate && (
                <span className="field-error">{fieldErrors.followUpDate}</span>
              )}
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="notes">Notes (optional)</label>
              <textarea
                id="notes"
                rows={4}
                maxLength={1000}
                value={form.notes}
                onChange={handleChange('notes')}
                placeholder="Recruiter contact, interview prep, salary range…"
                aria-invalid={Boolean(fieldErrors.notes)}
              />
              <div className="field-footer">
                {fieldErrors.notes ? (
                  <span className="field-error">{fieldErrors.notes}</span>
                ) : (
                  <span />
                )}
                <span className="char-count">{form.notes.length}/1000</span>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
