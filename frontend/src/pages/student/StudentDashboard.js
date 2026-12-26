import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';

const ArrowRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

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
        setError(
          extractErrorMessage(err, 'Failed to load student dashboard.')
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return <Loading message="Loading your student dashboard..." />;
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!data) return null;

  const attendance = Number(data.attendance_percentage);
  const cgpa = Number(data.current_cgpa);
  const progress = Math.min(
    100,
    Math.max(0, Number(data.development_plan_progress) || 0)
  );
  const openArrears = Number(data.open_arrears_count) || 0;
  const hasMentor = Boolean(data.mentor_name && data.mentor_name.trim());

  const attendanceAvailable =
    data.attendance_percentage !== null &&
    data.attendance_percentage !== undefined;

  const cgpaAvailable =
    data.current_cgpa !== null &&
    data.current_cgpa !== undefined;

  const attendanceStatus = !attendanceAvailable
    ? 'Not Available'
    : attendance < 75
      ? 'Needs Improvement'
      : attendance >= 85
        ? 'Excellent'
        : 'Satisfactory';

  const attendanceColor = !attendanceAvailable
    ? 'secondary'
    : attendance < 75
      ? 'danger'
      : attendance >= 85
        ? 'success'
        : 'primary';

  const StatCard = ({ title, value, subtitle, icon, color }) => (
    <div className="col-sm-6 col-xl-3">
      <div
        className="student-kpi-card"
        style={{ borderTopColor: color }}
      >
        <div className="d-flex justify-content-between align-items-start gap-2">
          <div>
            <div
              className="text-muted fw-bold text-uppercase"
              style={{ fontSize: '0.78rem', letterSpacing: '0.04em' }}
            >
              {title}
            </div>

            <div className="fs-2 fw-bold mt-2 text-dark lh-sm">
              {value}
            </div>

            <div className="text-muted mt-1" style={{ fontSize: '0.88rem' }}>
              {subtitle}
            </div>
          </div>

          <div
            className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 44,
              height: 44,
              backgroundColor: `${color}15`,
              color: color,
            }}
          >
            {icon}
          </div>
        </div>
      </div>
    </div>
  );

  const QuickLink = ({ title, description, icon, iconBg, iconColor, to }) => (
    <div className="col-12 col-md-6">
      <Link to={to} className="d-block w-100 h-100 min-w-0 text-decoration-none">
        <div className="student-quick-card">
          <div
            className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 44,
              height: 44,
              backgroundColor: iconBg,
              color: iconColor,
            }}
          >
            {icon}
          </div>

          <div className="flex-grow-1 min-w-0">
            <div className="fw-bold text-dark" style={{ fontSize: '0.96rem' }}>
              {title}
            </div>
            <div
              className="text-muted"
              style={{ fontSize: '0.84rem', lineHeight: 1.4, overflowWrap: 'break-word' }}
            >
              {description}
            </div>
          </div>

          <span className="student-quick-arrow" aria-hidden="true">
            <ArrowRightIcon />
          </span>
        </div>
      </Link>
    </div>
  );

  return (
    <div className="d-flex flex-column gap-4">
      {/* 1. WELCOME BANNER */}
      <div
        className="erp-card p-3 p-md-4 text-white border-0"
        style={{
          background: 'linear-gradient(120deg, #0b1f3a 0%, #13315c 55%, #1d4ed8 100%)',
          borderRadius: '14px',
        }}
      >
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-start align-items-lg-center gap-3">
          <div>
            <span
              className="badge rounded-pill px-3 py-2 mb-3 fw-semibold"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                color: '#ffffff',
                letterSpacing: '0.04em',
                fontSize: '0.75rem',
              }}
            >
              MY MENTORING RECORD
            </span>

            <h3 className="fw-bold mb-2">
              Welcome, {data.name}
            </h3>

            <p className="mb-3" style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.95rem' }}>
              Track your academic performance, career milestones, and mentoring records.
            </p>

            <div className="d-flex flex-wrap gap-2" style={{ fontSize: '0.88rem' }}>
              <span
                className="px-3 py-1 rounded-pill"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                Register No: <strong>{data.register_no || 'N/A'}</strong>
              </span>
              <span
                className="px-3 py-1 rounded-pill"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                Department: <strong>{data.dept || 'N/A'}</strong>
              </span>
              <span
                className="px-3 py-1 rounded-pill"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                Year: <strong>{data.year ?? 'N/A'}</strong>
              </span>
              <span
                className="px-3 py-1 rounded-pill"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                Semester: <strong>{data.semester ?? 'N/A'}</strong>
              </span>
            </div>
          </div>

          <Link
            to="/student/profile"
            className="btn btn-light fw-semibold px-4 py-2 rounded-3 d-inline-flex align-items-center gap-2 flex-shrink-0"
            style={{ color: '#0f294d' }}
          >
            <span>View My Profile</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </div>

      {/* 2. KPI SUMMARY */}
      <div>
        <div className="mb-3">
          <h5 className="fw-bold text-dark mb-1">
            Academic &amp; Personal Overview
          </h5>
          <p className="text-muted mb-0" style={{ fontSize: '0.9rem' }}>
            A quick summary of your current mentoring records.
          </p>
        </div>

        <div className="row g-3">
          <StatCard
            title="Latest Attendance"
            value={attendanceAvailable ? `${attendance.toFixed(1)}%` : 'N/A'}
            subtitle={attendanceStatus}
            color="#1d4ed8"
            icon={(
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            )}
          />

          <StatCard
            title="Current CGPA"
            value={cgpaAvailable ? cgpa.toFixed(2) : 'N/A'}
            subtitle={`${openArrears} Open Arrear${openArrears === 1 ? '' : 's'}`}
            color="#0f294d"
            icon={(
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            )}
          />

          <StatCard
            title="Achievements"
            value={data.total_achievements ?? 0}
            subtitle="Recorded achievements"
            color="#16a34a"
            icon={(
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="6" />
                <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
              </svg>
            )}
          />

          <StatCard
            title="Career Goals"
            value={data.active_career_goals ?? 0}
            subtitle="Active career goals"
            color="#0284c7"
            icon={(
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="6" />
                <circle cx="12" cy="12" r="2" />
              </svg>
            )}
          />
        </div>
      </div>

      {/* 3. ACADEMIC PERFORMANCE & DEVELOPMENT PLAN */}
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="erp-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h5 className="fw-bold text-dark mb-1">
                Academic Performance
              </h5>
              <p className="text-muted mb-4" style={{ fontSize: '0.9rem' }}>
                Your latest academic performance indicators.
              </p>

              {/* Attendance */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fw-semibold text-dark">
                    Attendance Percentage
                  </span>
                  <span className={`fw-bold text-${attendanceColor}`}>
                    {attendanceAvailable ? `${attendance.toFixed(1)}%` : 'N/A'}
                  </span>
                </div>

                <div className="progress rounded-pill" style={{ height: 10 }}>
                  <div
                    className={`progress-bar rounded-pill bg-${attendanceColor}`}
                    role="progressbar"
                    style={{
                      width: `${attendanceAvailable
                        ? Math.min(100, Math.max(0, attendance))
                        : 0}%`,
                    }}
                  />
                </div>

                <div className="d-flex justify-content-between mt-2" style={{ fontSize: '0.82rem' }}>
                  <span className="text-muted">0%</span>
                  <span className="text-muted">75% minimum requirement</span>
                  <span className="text-muted">100%</span>
                </div>
              </div>

              {/* CGPA */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fw-semibold text-dark">
                    Current CGPA
                  </span>
                  <span className="fw-bold text-primary">
                    {cgpaAvailable ? `${cgpa.toFixed(2)} / 10` : 'N/A'}
                  </span>
                </div>

                <div className="progress rounded-pill" style={{ height: 10 }}>
                  <div
                    className="progress-bar rounded-pill bg-primary"
                    role="progressbar"
                    style={{
                      width: `${cgpaAvailable
                        ? Math.min(100, Math.max(0, cgpa * 10))
                        : 0}%`,
                    }}
                  />
                </div>
              </div>

              {/* Open Arrears */}
              <div
                className="rounded-3 p-3 d-flex justify-content-between align-items-center"
                style={{
                  backgroundColor: openArrears > 0 ? '#fff7ed' : '#f0fdf4',
                  border: `1px solid ${openArrears > 0 ? '#fed7aa' : '#bbf7d0'}`,
                }}
              >
                <div>
                  <div className="fw-bold text-dark">
                    Open Arrears
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                    {openArrears > 0
                      ? 'Subjects requiring follow-up attention'
                      : 'All cleared — no open arrears'}
                  </div>
                </div>

                <span
                  className={`fs-3 fw-bold ${openArrears > 0 ? 'text-danger' : 'text-success'}`}
                >
                  {openArrears}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-1">
              <Link
                to="/student/academic-progress"
                className="btn-student-outline"
              >
                <span>View Academic Details</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>

        {/* 4. DEVELOPMENT PLAN */}
        <div className="col-lg-5">
          <div className="erp-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h5 className="fw-bold text-dark mb-1">
                Development Plan
              </h5>
              <p className="text-muted mb-4" style={{ fontSize: '0.9rem' }}>
                Track your personal development activities.
              </p>

              <div
                className="rounded-3 p-4 text-center mb-3"
                style={{
                  backgroundColor: '#f0f5ff',
                  border: '1px solid #dbeafe',
                }}
              >
                <div className="display-5 fw-bold text-primary">
                  {progress}%
                </div>
                <div className="text-muted fw-semibold mt-1" style={{ fontSize: '0.9rem' }}>
                  Overall Completion
                </div>
              </div>

              <div className="progress rounded-pill mb-3" style={{ height: 12 }}>
                <div
                  className="progress-bar rounded-pill"
                  role="progressbar"
                  style={{
                    width: `${progress}%`,
                    backgroundColor: '#1d4ed8',
                  }}
                />
              </div>

              <div className="d-flex justify-content-between align-items-center py-2 px-3 rounded-3 bg-light border">
                <span className="text-muted fw-medium" style={{ fontSize: '0.9rem' }}>
                  Assigned Activities
                </span>
                <span className="fw-bold text-dark fs-6">
                  {data.development_plan_count ?? 0}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-1">
              <Link
                to="/student/development-plan"
                className="btn-student-navy w-100"
              >
                <span>View My Development Plan</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 5. MY ASSIGNED MENTOR */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-3 border-bottom">
          <div>
            <h5 className="fw-bold text-dark mb-1">
              My Assigned Mentor
            </h5>
            <p className="text-muted mb-0" style={{ fontSize: '0.9rem' }}>
              Your academic guidance and mentoring support.
            </p>
          </div>

          <span
            className={`badge rounded-pill px-3 py-2 fw-semibold ${
              hasMentor
                ? 'bg-success-subtle text-success border border-success-subtle'
                : 'bg-secondary-subtle text-secondary border border-secondary-subtle'
            }`}
            style={{ fontSize: '0.8rem' }}
          >
            {hasMentor ? 'Active Mentor' : 'Not Assigned'}
          </span>
        </div>

        <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
              style={{
                width: 58,
                height: 58,
                background: hasMentor
                  ? 'linear-gradient(135deg, #0b1f3a 0%, #1d4ed8 100%)'
                  : '#94a3b8',
                fontSize: '1.3rem',
                boxShadow: '0 3px 10px rgba(15, 41, 77, 0.14)',
              }}
            >
              {(hasMentor ? data.mentor_name : 'M').charAt(0).toUpperCase()}
            </div>

            <div>
              <h5 className="fw-bold text-dark mb-1">
                {hasMentor ? data.mentor_name : 'Not Assigned Yet'}
              </h5>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="text-muted" style={{ fontSize: '0.9rem' }}>
                  {hasMentor ? 'Assigned Academic Mentor' : 'Pending mentor assignment'}
                </span>
                {data.dept && (
                  <span
                    className="badge rounded-pill fw-semibold"
                    style={{
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      border: '1px solid #dbeafe',
                      fontSize: '0.78rem',
                    }}
                  >
                    {data.dept}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link to="/student/mentor" className="btn-student-outline flex-shrink-0">
            <span>View Mentor Details</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </div>

      {/* 6. QUICK ACCESS */}
      <div className="erp-card p-3 p-md-4">
        <div className="mb-3 pb-2 border-bottom">
          <h5 className="fw-bold text-dark mb-1">
            Quick Access
          </h5>
          <p className="text-muted mb-0" style={{ fontSize: '0.9rem' }}>
            Navigate directly to your mentoring records and academic sections.
          </p>
        </div>

        <div className="row g-3">
          <QuickLink
            title="My Profile"
            description="Personal and academic details"
            to="/student/profile"
            iconBg="#eef2ff"
            iconColor="#4338ca"
            icon={(
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
          />

          <QuickLink
            title="Academic Progress"
            description="Attendance, CIA marks, and semester results"
            to="/student/academic-progress"
            iconBg="#ecfdf5"
            iconColor="#059669"
            icon={(
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            )}
          />

          <QuickLink
            title="Achievements"
            description="Awards, certificates, and recognition"
            to="/student/achievements"
            iconBg="#fffbeb"
            iconColor="#d97706"
            icon={(
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="6" />
                <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
              </svg>
            )}
          />

          <QuickLink
            title="Career Goals"
            description="Career targets and mentor milestones"
            to="/student/career-goals"
            iconBg="#f0f9ff"
            iconColor="#0284c7"
            icon={(
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="6" />
                <circle cx="12" cy="12" r="2" />
              </svg>
            )}
          />

          <QuickLink
            title="Development Plan"
            description="Personal skill and competency activities"
            to="/student/development-plan"
            iconBg="#f5f3ff"
            iconColor="#6d28d9"
            icon={(
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            )}
          />

          <QuickLink
            title="My Mentor"
            description="Mentor profile and contact information"
            to="/student/mentor"
            iconBg="#eff6ff"
            iconColor="#1d4ed8"
            icon={(
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            )}
          />
        </div>
      </div>

      {/* 7. STUDENT GUIDANCE & REMINDERS */}
      <div className="erp-card p-3 p-md-4">
        <div className="mb-3 pb-2 border-bottom">
          <h5 className="fw-bold text-dark mb-1">
            Student Guidance &amp; Reminders
          </h5>
          <p className="text-muted mb-0" style={{ fontSize: '0.9rem' }}>
            Key checkpoints to stay on track across the semester.
          </p>
        </div>

        <div className="row g-3">
          <div className="col-md-4">
            <div className="student-guidance-tile">
              <div className="d-flex align-items-center gap-2 mb-2">
                <span
                  className="rounded-2 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 32, height: 32, backgroundColor: '#eff6ff', color: '#1d4ed8' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </span>
                <div className="fw-bold text-dark" style={{ fontSize: '0.94rem' }}>
                  Maintain Attendance
                </div>
              </div>
              <p className="text-muted mb-0" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
                Monitor your attendance regularly and aim to maintain at least 75%.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="student-guidance-tile">
              <div className="d-flex align-items-center gap-2 mb-2">
                <span
                  className="rounded-2 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 32, height: 32, backgroundColor: '#ecfdf5', color: '#059669' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </span>
                <div className="fw-bold text-dark" style={{ fontSize: '0.94rem' }}>
                  Focus on Academics
                </div>
              </div>
              <p className="text-muted mb-0" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
                Review your test marks, semester results, and arrear records regularly.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="student-guidance-tile">
              <div className="d-flex align-items-center gap-2 mb-2">
                <span
                  className="rounded-2 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 32, height: 32, backgroundColor: '#f0f9ff', color: '#0284c7' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </svg>
                </span>
                <div className="fw-bold text-dark" style={{ fontSize: '0.94rem' }}>
                  Build Your Career
                </div>
              </div>
              <p className="text-muted mb-0" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
                Work towards your career goals and review your development plan progress.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 8. FOOTER NOTE */}
      <div className="text-center text-muted pb-2" style={{ fontSize: '0.84rem' }}>
        Mentor–Mentee Follow-up Management System &bull; Student Portal
      </div>
    </div>
  );
};

export default StudentDashboard;
