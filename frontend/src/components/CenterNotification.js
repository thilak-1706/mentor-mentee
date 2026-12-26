import React, { useEffect } from 'react';

const CenterNotification = ({
  message,
  title = 'Success',
  type = 'success',
  duration = 3500,
  onClose,
}) => {
  useEffect(() => {
    if (!message || !duration || !onClose) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  useEffect(() => {
    if (!message || !onClose) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [message, onClose]);

  if (!message) return null;

  const isError = type === 'error';
  const accentColor = isError ? '#dc2626' : '#16a34a';
  const iconBg = isError ? '#fef2f2' : '#ecfdf5';

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 1080 }}
      role="status"
      aria-live="polite"
      onClick={onClose}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-content border-0 shadow-lg center-notify-card"
          style={{ borderRadius: '14px' }}
        >
          <div className="modal-body p-4">
            <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '12px',
                    backgroundColor: iconBg,
                    color: accentColor,
                  }}
                >
                  {isError ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
                <div>
                  <h6 className="fw-bold text-dark mb-0" style={{ fontSize: '1rem' }}>
                    {title}
                  </h6>
                </div>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Close notification"
              />
            </div>

            <p className="text-dark fw-semibold text-center mb-4" style={{ fontSize: '0.96rem', lineHeight: 1.5 }}>
              {message}
            </p>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className={isError ? 'btn-bit-danger px-3' : 'btn-bit-success px-3'}
                onClick={onClose}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CenterNotification;
