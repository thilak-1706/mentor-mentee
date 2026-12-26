import React, { useEffect, useState } from 'react';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';

const MentorInfoBox = ({ label, value }) => (
  <div className="p-3 bg-light rounded-3 border h-100">
    <div className="small text-muted fw-semibold mb-1">{label}</div>
    <div className="fw-semibold text-dark text-break">{value || '—'}</div>
  </div>
);

const StudentMentor = () => {
  const [mentor, setMentor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadMentor = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getMentor();
        setMentor(res.data?.data || null);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load mentor details.'));
      } finally {
        setLoading(false);
      }
    };
    loadMentor();
  }, []);

  if (loading) return <Loading message="Loading your mentor details..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <div className="erp-card p-3 p-md-4">
          <div className="border-bottom pb-3 mb-4">
            <span className="badge text-bg-secondary mb-1">VIEW ONLY</span>
            <h4 className="fw-bold mb-0 text-dark">My Assigned Mentor</h4>
            <small className="text-muted">Official faculty mentor information</small>
          </div>

          {!mentor ? (
            <div className="text-center py-5 bg-light rounded border">
              <p className="text-muted mb-0">No mentor has been assigned to your account yet.</p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex align-items-center gap-3 p-3 bg-light rounded-3 border">
                <div
                  className="navbar-avatar-circle flex-shrink-0"
                  style={{
                    width: 56,
                    height: 56,
                    fontSize: '1.2rem',
                    background: 'linear-gradient(135deg, #0f294d, #1d4ed8)',
                  }}
                >
                  {(mentor.mentor_name || 'M')
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <h5 className="fw-bold text-dark mb-0">{mentor.mentor_name}</h5>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <MentorInfoBox label="Mentor Name" value={mentor.mentor_name} />
                </div>
                <div className="col-md-6">
                  <MentorInfoBox label="Department" value={mentor.dept} />
                </div>
                <div className="col-md-6">
                  <MentorInfoBox label="Designation" value={mentor.designation || 'Faculty Mentor'} />
                </div>
                <div className="col-md-6">
                  <MentorInfoBox label="Official Email" value={mentor.email} />
                </div>
                <div className="col-md-6">
                  <MentorInfoBox label="Phone Number" value={mentor.phone || 'Not provided'} />
                </div>
                <div className="col-md-6">
                  <MentorInfoBox label="Cabin / Office" value={mentor.cabin || '—'} />
                </div>
                <div className="col-12">
                  <MentorInfoBox label="Academic Year" value={mentor.academic_year || '—'} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentMentor;
