import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';

const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getDashboard();
        setData(res.data?.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load student dashboard.'));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) return <Loading message="Loading your student dashboard..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return null;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Welcome Banner */}
      <div
        className="erp-card p-4 text-white border-0"
        style={{ background: 'linear-gradient(135deg, #0f294d 0%, #1d4ed8 100%)' }}
      >
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
          <div>
            <span className="badge bg-light text-dark mb-2">MY MENTORING RECORD</span>
            <h3 className="fw-bold mb-1">Welcome, {data.name}</h3>
            <div className="small opacity-90 d-flex flex-wrap gap-3">
              <span>
                Reg. No: <strong>{data.register_no}</strong>
              </span>
              <span>
                Dept: <strong>{data.dept}</strong>
              </span>
              <span>
                Year {data.year} &bull; Semester {data.semester}
              </span>
              <span>
                Assigned Mentor: <strong>{data.mentor_name}</strong>
              </span>
            </div>
          </div>

          <Link to="/student/profile" className="btn btn-light btn-sm fw-semibold px-3">
            View My Profile
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <div className="student-kpi-card">
            <div className="small text-muted text-uppercase fw-bold">Latest Attendance</div>
            <div className="fs-2 fw-bold mt-1" style={{ color: '#0f294d' }}>
              {data.attendance_percentage !== null && data.attendance_percentage !== undefined
                ? `${Number(data.attendance_percentage).toFixed(1)}%`
                : 'N/A'}
            </div>
            <div className="small text-muted mt-1">
              {data.attendance_percentage !== null && data.attendance_percentage < 75 ? (
                <span className="text-danger fw-semibold">Below 75% threshold</span>
              ) : (
                'Regular attendance tracking'
              )}
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="student-kpi-card" style={{ borderTopColor: '#1d4ed8' }}>
            <div className="small text-muted text-uppercase fw-bold">Current CGPA</div>
            <div className="fs-2 fw-bold text-primary mt-1">
              {data.current_cgpa !== null && data.current_cgpa !== undefined
                ? Number(data.current_cgpa).toFixed(2)
                : 'N/A'}
            </div>
            <div className="small text-muted mt-1">
              Open Arrears: <strong>{data.open_arrears_count}</strong>
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="student-kpi-card" style={{ borderTopColor: '#16a34a' }}>
            <div className="small text-muted text-uppercase fw-bold">Achievements</div>
            <div className="fs-2 fw-bold text-success mt-1">{data.total_achievements}</div>
            <div className="small text-muted mt-1">Verified co-curricular records</div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="student-kpi-card" style={{ borderTopColor: '#0284c7' }}>
            <div className="small text-muted text-uppercase fw-bold">Active Career Goals</div>
            <div className="fs-2 fw-bold text-info mt-1">{data.active_career_goals}</div>
            <div className="small text-muted mt-1">Planned &amp; in-progress goals</div>
          </div>
        </div>
      </div>

      {/* Development Plan Progress & Quick Section Links */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="erp-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-bold mb-0 text-dark">Development Plan Overall Progress</h6>
              <span className="fw-bold" style={{ color: '#0f294d' }}>
                {data.development_plan_progress}%
              </span>
            </div>
            <div className="progress mb-3" style={{ height: 14 }}>
              <div
                className="progress-bar"
                role="progressbar"
                style={{
                  width: `${data.development_plan_progress}%`,
                  backgroundColor: '#0f294d',
                }}
              >
                {data.development_plan_progress}%
              </div>
            </div>
            <p className="small text-muted mb-3">
              Tracking <strong>{data.development_plan_count}</strong> assigned development plan items.
            </p>
            <Link to="/student/development-plan" className="btn btn-outline-dark btn-sm">
              View Development Plan &rarr;
            </Link>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="erp-card p-4 h-100">
            <h6 className="fw-bold mb-3 text-dark">Quick Access (Read-Only Sections)</h6>
            <div className="row g-2">
              <div className="col-6">
                <Link to="/student/academic-progress" className="btn btn-light border w-100 text-start py-2">
                  <div className="fw-semibold small text-dark">Academic Progress</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Attendance, CIA, Results
                  </div>
                </Link>
              </div>
              <div className="col-6">
                <Link to="/student/achievements" className="btn btn-light border w-100 text-start py-2">
                  <div className="fw-semibold small text-dark">My Achievements</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Awards &amp; Recognition
                  </div>
                </Link>
              </div>
              <div className="col-6">
                <Link to="/student/career-goals" className="btn btn-light border w-100 text-start py-2">
                  <div className="fw-semibold small text-dark">Career Goals</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Targets &amp; Milestones
                  </div>
                </Link>
              </div>
              <div className="col-6">
                <Link to="/student/mentor" className="btn btn-light border w-100 text-start py-2">
                  <div className="fw-semibold small text-dark">My Mentor</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {data.mentor_name}
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;

