import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, mentorAPI } from '../services/api';
import Loading from '../components/Loading';
import SearchInput from '../components/SearchInput';

const MentorDashboard = () => {
  const [data, setData] = useState(null);
  const [mentees, setMentees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('all');

  // Fetch dashboard and mentee details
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

  // Search and filter mentees
  const filteredMentees = useMemo(() => {
    return mentees.filter((student) => {
      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        !searchValue ||
        (student.name || '').toLowerCase().includes(searchValue) ||
        (student.register_no || '').toLowerCase().includes(searchValue) ||
        (student.email || '').toLowerCase().includes(searchValue);

      const attendance =
        student.latest_attendance == null
          ? null
          : Number(student.latest_attendance);

      let matchesFilter = true;

      if (attendanceFilter === 'low') {
        matchesFilter = attendance !== null && attendance < 75;
      } else if (attendanceFilter === 'normal') {
        matchesFilter = attendance !== null && attendance >= 75;
      } else if (attendanceFilter === 'arrears') {
        matchesFilter = Number(student.open_arrears) > 0;
      }

      return matchesSearch && matchesFilter;
    });
  }, [mentees, search, attendanceFilter]);

  // Risk classification
  const getRisk = (student) => {
    const attendance =
      student.latest_attendance == null
        ? null
        : Number(student.latest_attendance);

    const arrears = Number(student.open_arrears) || 0;

    if ((attendance !== null && attendance < 65) || arrears >= 3) {
      return {
        label: 'Critical',
        className: 'bg-danger',
      };
    }

    if ((attendance !== null && attendance < 75) || arrears > 0) {
      return {
        label: 'Attention',
        className: 'bg-warning text-dark',
      };
    }

    return {
      label: 'Normal',
      className: 'bg-success',
    };
  };

  // Conditional returns AFTER all hooks
  if (loading) {
    return <Loading message="Loading mentor portal..." />;
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!data) return null;

  const {
    mentor,
    total_mentees,
    low_attendance_count,
    open_arrears_count,
    recent_activities = [],
  } = data;

  // Calculate average attendance
  const attendanceValues = mentees
    .map((m) => m.latest_attendance)
    .filter((value) => value !== null && value !== undefined)
    .map(Number)
    .filter((value) => Number.isFinite(value));

  const averageAttendance =
    attendanceValues.length > 0
      ? attendanceValues.reduce((sum, value) => sum + value, 0) /
      attendanceValues.length
      : null;

  // Calculate total arrears
  const totalArrears = mentees.reduce(
    (sum, student) => sum + (Number(student.open_arrears) || 0),
    0
  );

  // Calculate risk counts
  const criticalCount = mentees.filter(
    (student) => getRisk(student).label === 'Critical'
  ).length;

  const attentionCount = mentees.filter(
    (student) => getRisk(student).label === 'Attention'
  ).length;

  const normalCount = mentees.length - criticalCount - attentionCount;

  const alertMentees = mentees.filter(
    (student) => getRisk(student).label !== 'Normal'
  );

  // Mentor initials
  const initials = (mentor.name || 'M')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="container-fluid px-0">

      {/* PAGE HEADER */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Mentor Dashboard</h4>
          <p className="text-muted mb-0">
            Overview of your mentees and mentoring activities
          </p>
        </div>

        <Link
          to="/mentor/mentees"
          className="btn btn-bit-purple d-inline-flex align-items-center gap-2 fw-semibold text-nowrap"
          style={{
            borderRadius: '10px',
            padding: '0.48rem 1rem',
            fontSize: '0.88rem',
            boxShadow: '0 2px 6px rgba(116, 71, 245, 0.22)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>View All Mentees</span>
        </Link>
      </div>

      {/* MENTOR PROFILE */}
      <div className="erp-card p-3 p-md-4 mb-4">
        <div className="row g-3 align-items-center justify-content-between">
          <div className="col-lg-6 d-flex align-items-center gap-3 min-w-0">
            <div
              className="navbar-avatar-circle flex-shrink-0"
              style={{ width: 64, height: 64, fontSize: '1.25rem' }}
            >
              {initials}
            </div>

            <div className="min-w-0 flex-grow-1">
              <h5 className="fw-bold text-dark mb-1 text-break">{mentor.name}</h5>
              <div className="text-muted text-break" style={{ fontSize: '0.94rem' }}>
                {mentor.designation} &bull; {mentor.dept} Department
              </div>
              <div className="text-muted text-break mt-1" style={{ fontSize: '0.9rem' }}>
                {mentor.email}
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-lg-end gap-2 gap-md-3">
              <div className="d-flex flex-wrap gap-2 flex-grow-1 flex-lg-grow-0">
                <div className="bg-light border rounded-3 px-3 py-2 flex-fill" style={{ minWidth: 145 }}>
                  <div className="text-uppercase fw-bold text-muted" style={{ fontSize: '0.76rem', letterSpacing: '0.03em' }}>
                    Faculty Cabin
                  </div>
                  <div className="fw-semibold text-dark mt-1" style={{ fontSize: '0.95rem' }}>
                    {mentor.cabin || 'Not provided'}
                  </div>
                </div>

                <div className="bg-light border rounded-3 px-3 py-2 flex-fill" style={{ minWidth: 145 }}>
                  <div className="text-uppercase fw-bold text-muted" style={{ fontSize: '0.76rem', letterSpacing: '0.03em' }}>
                    Phone
                  </div>
                  <div className="fw-semibold text-dark mt-1" style={{ fontSize: '0.95rem' }}>
                    {mentor.phone || 'Not provided'}
                  </div>
                </div>
              </div>

              <Link
                to="/mentor/profile"
                className="btn-bit-view text-nowrap align-self-start align-self-sm-center"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>Edit Profile</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* PERFORMANCE OVERVIEW */}
      <div className="row g-3 mb-4">

        <div className="col-xl-3 col-md-6">
          <div className="erp-card p-3 p-md-4 h-100">
            <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '0.03em' }}>
              Total Mentees
            </div>
            <div className="fs-2 fw-bold text-dark mt-2">{total_mentees}</div>
            <div className="text-muted mt-1" style={{ fontSize: '0.9rem' }}>Active assigned students</div>
          </div>
        </div>

        <div className="col-xl-3 col-md-6">
          <div className="erp-card p-3 p-md-4 h-100">
            <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '0.03em' }}>
              Average Attendance
            </div>
            <div className="fs-2 fw-bold text-success mt-2">
              {averageAttendance !== null
                ? `${averageAttendance.toFixed(1)}%`
                : 'N/A'}
            </div>
            <div className="text-muted mt-1" style={{ fontSize: '0.9rem' }}>
              Latest attendance records
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-6">
          <div className="erp-card p-3 p-md-4 h-100">
            <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '0.03em' }}>
              Low Attendance
            </div>
            <div className="fs-2 fw-bold text-danger mt-2">
              {low_attendance_count}
            </div>
            <div className="text-muted mt-1" style={{ fontSize: '0.9rem' }}>Students below 75%</div>
          </div>
        </div>

        <div className="col-xl-3 col-md-6">
          <div className="erp-card p-3 p-md-4 h-100">
            <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.82rem', letterSpacing: '0.03em' }}>
              Open Arrears
            </div>
            <div className="fs-2 fw-bold text-warning mt-2">
              {totalArrears}
            </div>
            <div className="text-muted mt-1" style={{ fontSize: '0.9rem' }}>Total pending arrears</div>
          </div>
        </div>

      </div>

      {/* STUDENT RISK MONITORING */}
      <div className="erp-card p-3 p-md-4 mb-4">

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-1">Student Risk Monitoring</h5>
            <div className="text-muted" style={{ fontSize: '0.92rem' }}>
              Students requiring mentoring attention
            </div>
          </div>

          <span className="badge bg-danger rounded-pill px-3 py-2" style={{ fontSize: '0.82rem' }}>
            {alertMentees.length} Students Need Attention
          </span>
        </div>

        <div className="row g-3">

          <div className="col-md-4">
            <div className="bit-sub-card">
              <span className="badge bg-danger mb-2 px-2 py-1" style={{ fontSize: '0.78rem' }}>CRITICAL</span>
              <div className="fs-3 fw-bold text-danger">{criticalCount}</div>
              <div className="text-muted" style={{ fontSize: '0.9rem' }}>
                Immediate follow-up required
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="bit-sub-card">
              <span className="badge bg-warning text-dark mb-2 px-2 py-1" style={{ fontSize: '0.78rem' }}>
                ATTENTION
              </span>
              <div className="fs-3 fw-bold text-warning">{attentionCount}</div>
              <div className="text-muted" style={{ fontSize: '0.9rem' }}>
                Regular monitoring required
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="bit-sub-card">
              <span className="badge bg-success mb-2 px-2 py-1" style={{ fontSize: '0.78rem' }}>NORMAL</span>
              <div className="fs-3 fw-bold text-success">{normalCount}</div>
              <div className="text-muted" style={{ fontSize: '0.9rem' }}>
                Currently on track
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* MENTEE DIRECTORY */}
      <div className="erp-card p-3 p-md-4 mb-4">

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-1">My Mentee Directory</h5>
            <div className="text-muted" style={{ fontSize: '0.92rem' }}>
              Search and monitor your assigned students
            </div>
          </div>

          <Link
            to="/mentor/mentees"
            className="text-decoration-none fw-semibold"
            style={{ color: 'var(--bit-purple)', fontSize: '0.92rem' }}
          >
            View all &rarr;
          </Link>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="row g-2 mb-3">

          <div className="col-md-8">
            <SearchInput
              placeholder="Search by student name or register number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-4">
            <select
              className="form-select"
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value)}
            >
              <option value="all">All Students</option>
              <option value="low">Attendance Below 75%</option>
              <option value="normal">Attendance 75% or Above</option>
              <option value="arrears">Students With Arrears</option>
            </select>
          </div>

        </div>

        {/* STUDENT TABLE */}
        <div className="table-responsive">

          <table className="table bit-table table-hover align-middle">

            <thead>
              <tr>
                <th>Student</th>
                <th>Register Number</th>
                <th>Attendance</th>
                <th>Open Arrears</th>
                <th>Risk Status</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>

            <tbody>

              {filteredMentees.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    No students found.
                  </td>
                </tr>
              ) : (
                filteredMentees.map((student) => {
                  const risk = getRisk(student);

                  const attendance =
                    student.latest_attendance == null
                      ? null
                      : Number(student.latest_attendance);

                  return (
                    <tr key={student.student_id}>

                      <td>
                        <div className="fw-semibold">{student.name}</div>
                      </td>

                      <td className="text-muted">
                        {student.register_no || 'N/A'}
                      </td>

                      <td>
                        {attendance !== null && Number.isFinite(attendance) ? (
                          <span className={
                            attendance < 75
                              ? 'text-danger fw-bold'
                              : 'text-success fw-semibold'
                          }>
                            {attendance.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-muted">N/A</span>
                        )}
                      </td>

                      <td>
                        <span
                          className={`badge px-2 py-1 ${
                            Number(student.open_arrears) > 0
                              ? 'bg-warning text-dark'
                              : 'bg-success'
                          }`}
                          style={{ fontSize: '0.82rem' }}
                        >
                          {Number(student.open_arrears) || 0}
                        </span>
                      </td>

                      <td>
                        <span className={`badge px-2 py-1 ${risk.className}`} style={{ fontSize: '0.82rem' }}>
                          {risk.label}
                        </span>
                      </td>

                      <td className="text-end">
                        <Link
                          to={`/mentor/mentees/${student.student_id}`}
                          className="btn-bit-view text-decoration-none"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="8" y1="13" x2="16" y2="13" />
                            <line x1="8" y1="17" x2="13" y2="17" />
                          </svg>
                          <span>Open</span>
                        </Link>
                      </td>

                    </tr>
                  );
                })
              )}

            </tbody>

          </table>

        </div>

        <div className="text-muted mt-3" style={{ fontSize: '0.9rem' }}>
          Showing {filteredMentees.length} of {mentees.length} assigned students
        </div>

      </div>

      {/* RECENT ACTIVITIES */}
      <div className="erp-card p-3 p-md-4">

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-1">Recent Follow-up Activities</h5>
            <div className="text-muted" style={{ fontSize: '0.92rem' }}>
              Latest recorded mentoring activities
            </div>
          </div>

          <Link
            to="/mentor/mentees"
            className="text-decoration-none fw-semibold"
            style={{ color: 'var(--bit-purple)', fontSize: '0.92rem' }}
          >
            Open Mentees &rarr;
          </Link>
        </div>

        {!recent_activities || recent_activities.length === 0 ? (
          <p className="text-muted mb-0">
            No recent mentoring activities recorded yet.
          </p>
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
                      <span className="badge bg-primary px-2 py-1" style={{ fontSize: '0.8rem' }}>
                        {item.section}
                      </span>
                    </td>

                    <td>
                      <div className="fw-semibold">{item.student_name}</div>
                      <div className="text-muted" style={{ fontSize: '0.86rem' }}>{item.register_no}</div>
                    </td>

                    <td>{item.summary}</td>

                    <td className="text-end">
                      <Link
                        to={`/mentor/mentees/${item.student_id}`}
                        className="btn-bit-view text-decoration-none"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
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
  );
};

export default MentorDashboard;