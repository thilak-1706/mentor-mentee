import React, { useEffect, useState } from 'react';
import { extractErrorMessage, resolvePhotoUrl, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';

const ReadOnlyField = ({ label, value }) => (
  <div className="p-3 bg-light rounded-3 border h-100">
    <div className="small text-muted fw-semibold mb-1">{label}</div>
    <div className="fw-semibold text-dark text-break">{value || '—'}</div>
  </div>
);

const StudentProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getProfile();
        setProfile(res.data?.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load student profile.'));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  if (loading) return <Loading message="Loading your profile..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!profile) return null;

  return (
    <div className="erp-card p-3 p-md-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 border-bottom pb-3 mb-3">
        <div className="d-flex align-items-center gap-3">
          {profile.photo_url ? (
            <img
              src={resolvePhotoUrl(profile.photo_url)}
              alt={profile.name}
              className="rounded-circle object-fit-cover flex-shrink-0"
              style={{
                width: 96,
                height: 96,
                border: '3px solid #dbe4f3',
                boxShadow: '0 2px 10px rgba(15, 41, 77, 0.12)',
              }}
            />
          ) : (
            <div
              className="navbar-avatar-circle flex-shrink-0"
              style={{
                width: 96,
                height: 96,
                fontSize: '1.85rem',
                background: 'linear-gradient(135deg, #0f294d, #1d4ed8)',
                border: '3px solid #dbe4f3',
                boxShadow: '0 2px 10px rgba(15, 41, 77, 0.12)',
              }}
            >
              {(profile.name || 'S')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
          )}
          <div>
            <span className="badge text-bg-secondary mb-1">VIEW ONLY</span>
            <h4 className="fw-bold mb-0 text-dark">My Profile</h4>
          </div>
        </div>
        <span className="badge px-3 py-2" style={{ backgroundColor: '#0f294d' }}>
          {profile.register_no}
        </span>
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <ReadOnlyField label="Student Name" value={profile.name} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Register Number" value={profile.register_no} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Institutional Email" value={profile.email} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Department" value={profile.dept} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Programme" value={profile.programme} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField
            label="Batch & Section"
            value={`${profile.batch || '—'} (Section ${profile.section || '—'})`}
          />
        </div>
        <div className="col-md-6">
          <ReadOnlyField
            label="Year & Semester"
            value={`Year ${profile.year} · Semester ${profile.semester}`}
          />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Contact Number" value={profile.phone || 'Not provided'} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Blood Group" value={profile.blood_group || 'Not provided'} />
        </div>
        <div className="col-md-6">
          <ReadOnlyField
            label="Parent / Guardian Details"
            value={`${profile.parent_name || '—'} (${profile.parent_phone || '—'})`}
          />
        </div>
        <div className="col-md-6">
          <ReadOnlyField
            label="Assigned Mentor"
            value={`${profile.mentor_name || 'Not Assigned'}${
              profile.academic_year ? ` (${profile.academic_year})` : ''
            }`}
          />
        </div>
        <div className="col-md-6">
          <ReadOnlyField label="Residential Address" value={profile.address || 'Not provided'} />
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
