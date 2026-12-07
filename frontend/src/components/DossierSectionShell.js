import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { dossierAPI, extractErrorMessage } from '../services/api';
import Loading from './Loading';
import ConfirmModal from './ConfirmModal';

/**
 * Reusable Dossier Section Component (Page 2 Clean Table + Pagination Format)
 * Handles list, search filter, pagination, add/edit modal, mentor remark modal, and soft-delete.
 */
const DossierSectionShell = ({
  studentId,
  sectionSlug,
  moduleNumber,
  title,
  subtitle,
  columns,
  fields = [],
  allowCreate = false,
  allowEdit = false,
  allowDelete = false,
  remarkOnlyField = null,
  getRowClassName,
  emptyMessage = 'No records found for this section yet.',
}) => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Search & pagination state (matches reference Page 2 table footer)
  const [searchTerm, setSearchTerm] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal state for Add / Edit / Remark
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Confirm soft-delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dossierAPI.list(studentId, sectionSlug);
      setRecords(res.data?.data || []);
      setCurrentPage(1);
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to load ${title}`));
    } finally {
      setLoading(false);
    }
  }, [studentId, sectionSlug, title]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return records;
    return records.filter((row) =>
      Object.values(row).some((val) => val !== null && val !== undefined && String(val).toLowerCase().includes(q))
    );
  }, [records, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paginatedRecords = filteredRecords.slice(startIdx, startIdx + pageSize);

  const showSuccessToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openCreateModal = () => {
    const initial = {};
    fields.forEach((f) => {
      initial[f.name] = f.defaultValue !== undefined ? f.defaultValue : '';
    });
    setEditingRecord(null);
    setFormData(initial);
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (row) => {
    if (remarkOnlyField) {
      setEditingRecord(row);
      setFormData({ remark: row[remarkOnlyField.sourceKey] || '' });
      setFormError('');
      setShowModal(true);
      return;
    }

    const initial = {};
    fields.forEach((f) => {
      initial[f.name] = row[f.name] !== null && row[f.name] !== undefined ? row[f.name] : '';
    });
    setEditingRecord(row);
    setFormData(initial);
    setFormError('');
    setShowModal(true);
  };

  const handleFieldChange = (name, type, rawValue) => {
    const val = type === 'number' ? (rawValue === '' ? '' : Number(rawValue)) : rawValue;
    setFormData((prev) => ({ ...prev, [name]: val }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    try {
      if (remarkOnlyField && editingRecord) {
        await dossierAPI.update(studentId, sectionSlug, editingRecord.id, {
          remark: formData.remark || '',
        });
        showSuccessToast('Mentor remark updated successfully.');
      } else if (editingRecord) {
        await dossierAPI.update(studentId, sectionSlug, editingRecord.id, formData);
        showSuccessToast(`${title} record updated.`);
      } else {
        await dossierAPI.create(studentId, sectionSlug, formData);
        showSuccessToast(`${title} record added.`);
      }
      setShowModal(false);
      await loadRecords();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to save changes.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dossierAPI.remove(studentId, sectionSlug, deleteTarget.id);
      setDeleteTarget(null);
      showSuccessToast(`${title} record removed.`);
      await loadRecords();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete record.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const showActionsColumn = allowEdit || allowDelete || Boolean(remarkOnlyField);

  return (
    <div className="erp-card p-3 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3 pb-3 border-bottom mb-3">
        <div className="min-w-0 flex-grow-1">
          <span
            className="bit-pill mb-1"
            style={{ backgroundColor: 'var(--bit-purple-soft)', color: 'var(--bit-purple)' }}
          >
            Module {moduleNumber}
          </span>
          <h5 className="mb-0 fw-bold text-dark">{title}</h5>
          {subtitle && <small className="text-muted d-block mt-1">{subtitle}</small>}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 flex-shrink-0 justify-content-md-end">
          <input
            type="text"
            className="form-control form-control-sm flex-grow-1 flex-md-grow-0"
            style={{ minWidth: 170, maxWidth: 230 }}
            placeholder="Filter records..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
          {allowCreate && (
            <button type="button" className="btn btn-bit-purple btn-sm text-nowrap" onClick={openCreateModal}>
              + Add Record
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="alert alert-success py-2 small d-flex justify-content-between align-items-center">
          <span>{toast}</span>
          <button type="button" className="btn-close btn-sm" onClick={() => setToast('')} />
        </div>
      )}

      {error && (
        <div className="alert alert-danger py-2 small d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={loadRecords}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <Loading message={`Loading ${title.toLowerCase()}...`} />
      ) : filteredRecords.length === 0 ? (
        <div className="text-center py-5 bg-light rounded border border-dashed">
          <p className="text-muted mb-2">{emptyMessage}</p>
          {allowCreate && (
            <button type="button" className="btn btn-outline-bit-purple btn-sm" onClick={openCreateModal}>
              + Add First Record
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                  {showActionsColumn && <th className="text-end">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.map((row) => (
                  <tr key={row.id} className={getRowClassName ? getRowClassName(row) : ''}>
                    {columns.map((col) => (
                      <td key={col.key}>
                        {col.render ? col.render(row) : row[col.key] || <span className="text-muted">—</span>}
                      </td>
                    ))}
                    {showActionsColumn && (
                      <td className="text-end text-nowrap">
                        {(allowEdit || remarkOnlyField) && (
                          <button
                            type="button"
                            className="btn-bit-view me-1"
                            onClick={() => openEditModal(row)}
                          >
                            {remarkOnlyField ? 'Edit Remark' : 'Edit'}
                          </button>
                        )}
                        {allowDelete && (
                          <button
                            type="button"
                            className="btn-bit-danger"
                            onClick={() => setDeleteTarget(row)}
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer matching Page 2 Reference */}
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-3 border-top mt-2 small text-muted">
            <div className="d-flex align-items-center gap-2">
              <span>Show</span>
              <select
                className="form-select form-select-sm"
                style={{ width: 70 }}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <span>entries</span>
            </div>

            <div>
              Showing <strong>{startIdx + 1}</strong> to{' '}
              <strong>{Math.min(startIdx + pageSize, filteredRecords.length)}</strong> of{' '}
              <strong>{filteredRecords.length}</strong> entries
            </div>

            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="bit-pagination-btn"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`bit-pagination-btn ${pageNum === safePage ? 'active' : ''}`}
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </button>
              ))}
              <button
                type="button"
                className="bit-pagination-btn"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Add / Edit / Remark Modal */}
      {showModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 1055 }}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '14px' }}>
              <form onSubmit={handleSave}>
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    {remarkOnlyField
                      ? `Update ${remarkOnlyField.label}`
                      : editingRecord
                      ? `Edit ${title}`
                      : `Add ${title}`}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                  />
                </div>

                <div className="modal-body">
                  {formError && <div className="alert alert-danger py-2 small">{formError}</div>}

                  {remarkOnlyField ? (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">{remarkOnlyField.label}</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={formData.remark || ''}
                        onChange={(e) => setFormData({ remark: e.target.value })}
                        placeholder="Enter mentor observation or follow-up note..."
                      />
                    </div>
                  ) : (
                    <div className="row g-3">
                      {fields.map((field) => (
                        <div className={field.colClass || 'col-md-6'} key={field.name}>
                          <label className="form-label fw-semibold">
                            {field.label} {field.required && <span className="text-danger">*</span>}
                          </label>

                          {field.type === 'select' ? (
                            <select
                              className="form-select"
                              value={formData[field.name] ?? ''}
                              required={field.required}
                              onChange={(e) => handleFieldChange(field.name, field.type, e.target.value)}
                            >
                              <option value="">Select {field.label}</option>
                              {field.options.map((opt) => (
                                <option key={opt.value ?? opt} value={opt.value ?? opt}>
                                  {opt.label ?? opt}
                                </option>
                              ))}
                            </select>
                          ) : field.type === 'textarea' ? (
                            <textarea
                              className="form-control"
                              rows={field.rows || 3}
                              value={formData[field.name] ?? ''}
                              required={field.required}
                              placeholder={field.placeholder || ''}
                              onChange={(e) => handleFieldChange(field.name, field.type, e.target.value)}
                            />
                          ) : (
                            <input
                              type={field.type || 'text'}
                              className="form-control"
                              value={formData[field.name] ?? ''}
                              required={field.required}
                              min={field.min}
                              max={field.max}
                              step={field.step}
                              placeholder={field.placeholder || ''}
                              onChange={(e) => handleFieldChange(field.name, field.type, e.target.value)}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-bit-purple btn-sm px-3" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Soft-delete Confirmation Modal */}
      <ConfirmModal
        show={Boolean(deleteTarget)}
        title={`Remove ${title} Record`}
        message="This record will be soft-deleted and hidden from the student dossier. Continue?"
        confirmLabel="Remove Record"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default DossierSectionShell;
