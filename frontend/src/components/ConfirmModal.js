import React from 'react';

const ConfirmModal = ({ show, title, message, confirmLabel = 'Delete', onConfirm, onCancel, busy }) => {
  if (!show) return null;

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 1060 }}
      role="dialog"
      aria-modal="true"
      onClick={() => !busy && onCancel()}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '14px' }}>
          <div className="modal-body p-4">
            <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '12px',
                    backgroundColor: '#fef2f2',
                    color: '#dc2626',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <div>
                  <h6 className="fw-bold text-dark mb-0" style={{ fontSize: '1rem' }}>
                    {title || 'Confirm Removal'}
                  </h6>
                </div>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={onCancel}
                disabled={busy}
                aria-label="Close"
              />
            </div>

            <p className="text-secondary mb-4" style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>
              {message || 'Are you sure you want to remove this record?'}
            </p>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-light border px-3"
                style={{ borderRadius: '10px', fontSize: '0.84rem', fontWeight: 600 }}
                onClick={onCancel}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-bit-danger px-3"
                onClick={onConfirm}
                disabled={busy}
              >
                {busy ? 'Removing...' : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
