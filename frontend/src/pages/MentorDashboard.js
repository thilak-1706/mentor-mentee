import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, mentorAPI } from '../services/api';
import Loading from '../components/Loading';

const MentorDashboard = () => {
  const [data, setData] = useState(null);
  const [mentees, setMentees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashRes, menteeRes] = await Promise.all([
          mentorAPI.getDashboard(),
          mentorAPI.getMentees(),
        ]);
        setData(dashRes.data.data);
        setMentees(menteeRes.data?.data || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <Loading message="Loading mentor portal..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return null;

  const { mentor, total_mentees, low_attendance_count, open_arrears_count, recent_activities } = data;

  const initials = (mentor.name || 'M')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const alertMentees = mentees.filter(
    (m) => (m.latest_attendance !== null && m.latest_attendance < 75) || m.open_arrears > 0
  );

  return (
    <div className="row g-3 align-items-stretch">
      {/* Left Column: Mentor Summary + Follow-up Alerts (balanced height, no gaps) */}
      <div className="col-xl-4 d-flex flex-column gap-3">
        <div className="erp-card p-3 p-md-4">
          <div className="d-flex align-items-center gap-3 pb-3 border-bottom">
            <div className="navbar-avatar-circle" style={{ width: 48, height: 48, fontSize: '1rem' }}>
              {initials}
            </div>
            <div className="min-w-0 flex-grow-1">
              <div className="fw-bold text-dark text-truncate">{mentor.name}</div>
              <div className="small text-muted text-truncate">
                {mentor.designation} &bull; {mentor.dept}
              </div>
            </div>
          </div>

          <div className="text-center py-3 border-bottom">
            <div className="fs-2 fw-bold text-dark">{total_mentees}</div>
            <div className="small text-muted mb-3">Assigned Mentees</div>
            <div className="d-flex justify-content-center flex-wrap gap-2">
              <Link
                to="/mentor/mentees"
                className="btn btn-bit-purple btn-sm fw-semibold"
              >
                View Mentee Dossiers
              </Link>
              <Link
                to="/mentor/profile"
                className="btn btn-outline-bit-purple btn-sm fw-semibold"
              >
                Edit Profile
              </Link>
            </div>
          </div>

          <div className="pt-3 small">
            <div className="text-muted text-uppercase fw-bold mb-2" style={{ fontSize: '0.68rem' }}>
              Faculty Details
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-muted">Cabin</span>
              <span className="fw-semibold">{mentor.cabin || 'N/A'}</span>
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-muted">Phone</span>
              <span className="fw-semibold">{mentor.phone || 'N/A'}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Email</span>
              <span className="fw-semibold text-truncate ms-2">{mentor.email}</span>
            </div>
          </div>
        </div>

        {/* Follow-up Alerts Card */}
        <div className="erp-card p-3 p-md-4 flex-grow-1">
          <div className="d-flex justify-content-between align-items-center pb-2 border-bottom mb-3">
            <div>
              <h6 className="fw-bold mb-0">Follow-up Alerts</h6>
              <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                PRIORITY MENTEE WATCHLIST
              </small>
            </div>
            <span className="badge rounded-pill bg-danger">{alertMentees.length}</span>
          </div>

          {alertMentees.length === 0 ? (
            <div className="text-center py-4 text-muted small">
              All assigned mentees are currently on track.
            </div>
          ) : (
            <div className="d-flex flex-column gap-2">
              {alertMentees.map((student) => (
                <div key={student.student_id} className="bit-sub-card p-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="bit-pill" style={{ backgroundColor: '#ef4444', color: '#fff' }}>
                      ATTENTION
                    </span>
                    <small className="text-muted fw-semibold">{student.register_no}</small>
                  </div>
                  <div className="fw-bold text-dark mt-2">{student.name}</div>
                  <div className="small text-muted mb-2">
                    {student.latest_attendance !== null && student.latest_attendance < 75 && (
                      <div>Attendance: {Number(student.latest_attendance).toFixed(1)}% (&lt;75%)</div>
                    )}
                    {student.open_arrears > 0 && <div>Open Arrears: {student.open_arrears}</div>}
                  </div>
                  <Link
                    to={`/mentor/mentees/${student.student_id}`}
                    className="btn btn-bit-purple btn-sm fw-semibold"
                  >
                    Open Dossier
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Indicators + Recent Activities */}
      <div className="col-xl-8 d-flex flex-column gap-3">
        <div className="erp-card p-3 p-md-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Mentoring Indicators &amp; Overview</h6>
            <Link
              to="/mentor/mentees"
              className="small text-decoration-none fw-semibold"
              style={{ color: 'var(--bit-purple)' }}
            >
              View all &rsaquo;
            </Link>
          </div>

          <div className="row g-3">
            <div className="col-md-4">
              <div className="bit-sub-card">
                <span className="bit-pill mb-2" style={{ backgroundColor: '#ede9fe', color: '#5b21b6' }}>
                  MENTEES
                </span>
                <div className="fs-4 fw-bold text-dark">{total_mentees}</div>
                <div className="small text-muted">Active assigned students</div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="bit-sub-card">
                <span className="bit-pill mb-2" style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}>
                  ATTENDANCE &lt; 75%
                </span>
                <div className="fs-4 fw-bold text-danger">{low_attendance_count}</div>
                <div className="small text-muted">Needs immediate follow-up</div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="bit-sub-card">
                <span className="bit-pill mb-2" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
                  OPEN ARREARS
                </span>
                <div className="fs-4 fw-bold text-warning">{open_arrears_count}</div>
                <div className="small text-muted">Active coaching plans</div>
              </div>
            </div>
          </div>
        </div>

        <div className="erp-card p-3 p-md-4 flex-grow-1">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Recent Follow-up Activities</h6>
            <Link
              to="/mentor/mentees"
              className="small text-decoration-none fw-semibold"
              style={{ color: 'var(--bit-purple)' }}
            >
              Open Mentees &rsaquo;
            </Link>
          </div>

          {recent_activities.length === 0 ? (
            <p className="text-muted mb-0 small">No recent mentoring activities recorded yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table bit-table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Module</th>
                    <th>Student</th>
                    <th>Summary</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recent_activities.map((item, idx) => (
                    <tr key={`${item.section}-${item.student_id}-${idx}`}>
                      <td className="text-nowrap">{item.activity_at}</td>
                      <td>
                        <span className="bit-pill" style={{ backgroundColor: '#2563eb', color: '#fff' }}>
                          {item.section}
                        </span>
                      </td>
                      <td className="text-nowrap">
                        <div className="fw-semibold">{item.student_name}</div>
                        <div className="small text-muted">{item.register_no}</div>
                      </td>
                      <td>{item.summary}</td>
                      <td className="text-end">
                        <Link to={`/mentor/mentees/${item.student_id}`} className="btn-bit-view">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="8" y1="13" x2="16" y2="13" />
                            <line x1="8" y1="17" x2="13" y2="17" />
                          </svg>
                          <span>View</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MentorDashboard;
