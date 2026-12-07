import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { mentorAPI } from '../services/api';

const UserProfileModal = ({ show, user, onClose }) => {
  const [mentorDetails, setMentorDetails] = useState(null);

  useEffect(() => {
    if (!show || !user || user.role !== 'mentor') return;
    let active = true;
    mentorAPI
      .getProfile()
      .then((res) => {
        if (active) setMentorDetails(res.data?.data || null);
      })
      .catch(() => {
        if (active) setMentorDetails(null);
      });
    return () => {
      active = false;
    };
  }, [show, user]);

  if (!show || !user) return null;

  const initials = (user.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const userCode = user.register_no || `ID-${String(user.id).padStart(4, '0')}`;

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 1060 }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '14px' }}>
          <div className="modal-header border-0 pb-0 px-4 pt-4">
            <h5 className="modal-title fw-bold text-dark">User Profile</h5>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>

          <div className="modal-body px-4 pt-3 pb-4">
            {/* Centered Circular Avatar */}
            <div className="d-flex justify-content-center my-3">
              <div className="profile-modal-avatar">{initials}</div>
            </div>

            {/* Clean Key-Value Rows matching reference Page 3 */}
            <div className="profile-kv-list mt-3">
              <div className="profile-kv-row">
                <span className="profile-kv-label">Id</span>
                <span className="profile-kv-value">{userCode}</span>
              </div>
              <div className="profile-kv-row">
                <span className="profile-kv-label">User Id</span>
                <span className="profile-kv-value">{user.email}</span>
              </div>
              <div className="profile-kv-row">
                <span className="profile-kv-label">Name</span>
                <span className="profile-kv-value text-uppercase">{user.name}</span>
              </div>
              <div className="profile-kv-row">
                <span className="profile-kv-label">Role &amp; Dept</span>
                <span className="profile-kv-value text-uppercase">
                  {user.role} &bull; {user.dept}
                </span>
              </div>
              {mentorDetails && (
                <>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Designation</span>
                    <span className="profile-kv-value">{mentorDetails.designation}</span>
                  </div>
                  <div className="profile-kv-row">
                    <span className="profile-kv-label">Cabin / Mentees</span>
                    <span className="profile-kv-value">
                      {mentorDetails.cabin || 'N/A'} &bull; {mentorDetails.mentee_count} Mentees
                    </span>
                  </div>
                </>
              )}
            </div>

            {user.role === 'mentor' && (
              <div className="mt-3 text-end">
                <Link
                  to="/mentor/profile"
                  className="small text-decoration-none fw-semibold"
                  style={{ color: 'var(--bit-purple)' }}
                  onClick={onClose}
                >
                  Edit Full Mentor Profile &rarr;
                </Link>
              </div>
            )}

            <button
              type="button"
              className="btn btn-bit-purple w-100 mt-3 py-2 fw-semibold"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;

