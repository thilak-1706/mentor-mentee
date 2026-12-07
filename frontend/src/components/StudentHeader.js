import React from 'react';
import { Link } from 'react-router-dom';
import { resolvePhotoUrl } from '../services/api';

const StudentHeader = ({ student }) => {
  if (!student) return null;

  const initials = (student.name || 'ST')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="erp-card dossier-header-card p-3 px-md-4 mb-3">
      <div className="row g-3 align-items-center">
        {/* Left: Back arrow + Avatar + Student Info */}
        <div className="col-lg-7 d-flex align-items-center gap-3 min-w-0">
          <Link
            to="/mentor/mentees"
            className="dossier-back-btn"
            title="Back to Mentee List"
            aria-label="Back to Mentee List"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </Link>

          {student.photo_url ? (
            <img
              src={resolvePhotoUrl(student.photo_url)}
              alt={student.name}
              className="rounded-circle object-fit-cover flex-shrink-0"
              style={{
                width: 76,
                height: 76,
                border: '3px solid #e2dcf9',
              }}
            />
          ) : (
            <div className="student-avatar" title="Student Photo Placeholder">
              {initials}
            </div>
          )}

          <div className="min-w-0">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <h5 className="mb-0 fw-bold text-dark">{student.name}</h5>
              <span className="bit-pill" style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}>
                {student.register_no}
              </span>
              <span className="bit-pill bg-light text-dark border">
                {student.dept} &bull; Batch {student.batch} &bull; Sec {student.section}
              </span>
              {student.blood_group && (
                <span className="bit-pill" style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}>
                  Blood: {student.blood_group}
                </span>
              )}
            </div>
            <div className="text-muted mt-1 d-flex flex-wrap gap-3" style={{ fontSize: '0.84rem' }}>
              <span>Email: {student.email}</span>
              {student.phone && <span>Phone: {student.phone}</span>}
              <span>
                Mentor: <strong className="text-dark">{student.mentor_name}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Parent / Guardian Contact filling the right column cleanly */}
        <div className="col-lg-5">
          <div className="bg-light border rounded-3 px-3 py-2">
            <div
              className="fw-bold text-uppercase mb-1"
              style={{ color: 'var(--bit-purple)', fontSize: '0.74rem', letterSpacing: '0.03em' }}
            >
              Parent / Guardian Contact
            </div>
            <div className="text-dark fw-semibold" style={{ fontSize: '0.94rem' }}>
              {student.parent_name || 'N/A'}{' '}
              <span className="text-muted fw-normal mx-1">&bull;</span>{' '}
              <span>{student.parent_phone || 'N/A'}</span>
            </div>
            {student.address && (
              <div className="text-muted text-truncate mt-1" style={{ fontSize: '0.83rem' }} title={student.address}>
                {student.address}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentHeader;
