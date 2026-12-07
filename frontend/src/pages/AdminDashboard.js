import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, extractErrorMessage } from '../services/api';
import Loading from '../components/Loading';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mentorSearch, setMentorSearch] = useState('');
  const [flagSearch, setFlagSearch] = useState('');
  const [flagFilter, setFlagFilter] = useState('all'); // 'all' | 'attendance' | 'arrears'

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminAPI.getDashboard();
      setData(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load Admin dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const mentors = useMemo(() => data?.mentors || [], [data]);
  const flaggedStudents = useMemo(() => data?.flagged_students || [], [data]);

  const maxMenteesPerMentor = useMemo(() => {
    if (mentors.length === 0) return 1;
    return Math.max(1, ...mentors.map((m) => m.mentee_count || 0));
  }, [mentors]);

  const filteredMentors = useMemo(() => {
    const q = mentorSearch.trim().toLowerCase();
    if (!q) return mentors;
    return mentors.filter((m) =>
      [m.name, m.dept, m.designation, m.cabin, m.email]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [mentors, mentorSearch]);

  const arrearsStudentsCount = useMemo(
    () => flaggedStudents.filter((s) => (s.open_arrears_count || 0) > 0).length,
    [flaggedStudents]
  );

  const filteredFlagged = useMemo(() => {
    const q = flagSearch.trim().toLowerCase();
    return flaggedStudents.filter((s) => {
      if (flagFilter === 'attendance' && !s.low_attendance) return false;
      if (flagFilter === 'arrears' && (s.open_arrears_count || 0) === 0) return false;
      if (!q) return true;
      return [s.register_no, s.name, s.dept, s.mentor_name, s.batch, s.section]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [flaggedStudents, flagFilter, flagSearch]);

  if (loading) return <Loading message="Loading Admin Dashboard..." />;
  if (error) {
    return (
      <div className="alert alert-danger d-flex justify-content-between align-items-center">
        <span>{error}</span>
        <button type="button" className="btn btn-outline-danger btn-sm" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header Banner */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
          <div>
            <span
              className="bit-pill mb-1"
              style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}
            >
              Admin
            </span>
            <h4 className="fw-bold text-dark mb-1">Admin Oversight Dashboard</h4>
            <p className="text-muted small mb-0">
              Monitor mentee distribution per mentor, open arrear follow-ups, and low-attendance alerts across departments.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/admin/mappings" className="btn btn-bit-purple btn-sm fw-semibold">
              Manage Mappings
            </Link>
            <Link to="/mentor/mentees" className="btn btn-outline-bit-purple btn-sm fw-semibold">
              All Student Dossiers
            </Link>
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="row g-3">
        <div className="col-6 col-xl-3">
          <div className="erp-card p-3 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#ede9fe', color: '#5b21b6' }}
            >
              MENTORS
            </span>
            <div className="fs-3 fw-bold text-dark">{data.total_mentors}</div>
            <div className="small text-muted">Active faculty mentors</div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="erp-card p-3 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#dbeafe', color: '#1d4ed8' }}
            >
              MENTEES COVERAGE
            </span>
            <div className="fs-3 fw-bold text-dark">
              {data.assigned_students}
              <span className="fs-6 fw-normal text-muted"> / {data.total_students}</span>
            </div>
            <div className="small text-muted">
              {data.unassigned_students > 0 ? (
                <span className="text-warning-emphasis fw-semibold">
                  {data.unassigned_students} unassigned student{data.unassigned_students > 1 ? 's' : ''}
                </span>
              ) : (
                'All students assigned'
              )}
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="erp-card p-3 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#fef3c7', color: '#92400e' }}
            >
              OPEN ARREARS
            </span>
            <div className="fs-3 fw-bold text-warning">{data.open_arrears_count}</div>
            <div className="small text-muted">Open &amp; in-progress arrear follow-ups</div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="erp-card p-3 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}
            >
              LOW ATTENDANCE (&lt;75%)
            </span>
            <div className="fs-3 fw-bold text-danger">{data.low_attendance_flags}</div>
            <div className="small text-muted">Flagged student{data.low_attendance_flags === 1 ? '' : 's'}</div>
          </div>
        </div>
      </div>

      {/* Mentees Per Mentor Breakdown */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-0">
              Mentees per Mentor ({mentorSearch.trim() ? `${filteredMentors.length} of ${mentors.length}` : mentors.length})
            </h5>
            <small className="text-muted">Mentor workload along with open arrears and low-attendance student counts</small>
          </div>
          <input
            type="search"
            className="form-control form-control-sm flex-grow-1 flex-md-grow-0"
            style={{ minWidth: 210, maxWidth: 280 }}
            placeholder="Search mentor, dept, email..."
            value={mentorSearch}
            onChange={(e) => setMentorSearch(e.target.value)}
          />
        </div>

        {filteredMentors.length === 0 ? (
          <p className="text-muted small mb-0">
            {mentors.length === 0 ? 'No active mentors found.' : `No mentors match "${mentorSearch.trim()}".`}
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Mentor</th>
                  <th>Dept</th>
                  <th style={{ minWidth: 190 }}>Mentees Assigned</th>
                  <th className="text-center">Open Arrears</th>
                  <th className="text-center">Low-Attendance Flags</th>
                </tr>
              </thead>
              <tbody>
                {filteredMentors.map((m) => {
                  const barPct = Math.round(((m.mentee_count || 0) / maxMenteesPerMentor) * 100);
                  return (
                    <tr key={m.user_id}>
                      <td className="fw-semibold text-dark">{m.name}</td>
                      <td>
                        <span className="bit-pill bg-light text-dark border">{m.dept}</span>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="bit-pill"
                            style={{ backgroundColor: 'var(--bit-purple)', color: '#fff', minWidth: 34, justifyContent: 'center' }}
                          >
                            {m.mentee_count}
                          </span>
                          <div className="progress flex-grow-1" style={{ height: 8, backgroundColor: '#ede9fe' }}>
                            <div
                              className="progress-bar"
                              role="progressbar"
                              style={{ width: `${barPct}%`, backgroundColor: 'var(--bit-purple)' }}
                              aria-valuenow={m.mentee_count}
                              aria-valuemin={0}
                              aria-valuemax={maxMenteesPerMentor}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge rounded-pill px-3 py-1 ${
                            m.open_arrears_count > 0 ? 'text-bg-warning' : 'text-bg-light border text-muted'
                          }`}
                        >
                          {m.open_arrears_count}
                        </span>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge rounded-pill px-3 py-1 ${
                            m.low_attendance_flags > 0 ? 'text-bg-danger' : 'text-bg-light border text-muted'
                          }`}
                        >
                          {m.low_attendance_flags}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Flagged Students Watchlist */}
      <div className="erp-card p-3 p-md-4">
        <div className="border-bottom pb-3 mb-3">
          <div className="mb-3">
            <h5 className="fw-bold mb-0">
              Risk Watchlist: Open Arrears &amp; Low Attendance ({filteredFlagged.length})
            </h5>
            <small className="text-muted">
              Students with latest attendance below 75% or active open/in-progress arrear follow-ups
            </small>
          </div>

          <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2" role="group" aria-label="Filter watchlist">
              <button
                type="button"
                className={`btn btn-sm fw-semibold text-nowrap px-3 ${
                  flagFilter === 'all' ? 'btn-bit-purple' : 'btn-outline-secondary'
                }`}
                onClick={() => setFlagFilter('all')}
              >
                All ({flaggedStudents.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm fw-semibold text-nowrap px-3 ${
                  flagFilter === 'attendance' ? 'btn-danger' : 'btn-outline-secondary'
                }`}
                onClick={() => setFlagFilter('attendance')}
              >
                Low Att. ({data.low_attendance_flags})
              </button>
              <button
                type="button"
                className={`btn btn-sm fw-semibold text-nowrap px-3 ${
                  flagFilter === 'arrears' ? 'btn-warning' : 'btn-outline-secondary'
                }`}
                onClick={() => setFlagFilter('arrears')}
              >
                Arrears ({arrearsStudentsCount})
              </button>
            </div>

            <input
              type="search"
              className="form-control form-control-sm flex-grow-1 flex-md-grow-0"
              style={{ minWidth: 220, maxWidth: 300 }}
              placeholder="Search reg no, student, mentor..."
              value={flagSearch}
              onChange={(e) => setFlagSearch(e.target.value)}
            />
          </div>
        </div>

        {filteredFlagged.length === 0 ? (
          <div className="text-center py-4 bg-light rounded border text-muted small">
            {flaggedStudents.length === 0
              ? 'No students currently flagged for low attendance or open arrears.'
              : 'No flagged students match the active filter.'}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Reg. No</th>
                  <th>Student</th>
                  <th>Dept</th>
                  <th>Assigned Mentor</th>
                  <th>Latest Attendance</th>
                  <th className="text-center">Open Arrears</th>
                  <th>Flags</th>
                  <th className="text-end">Dossier</th>
                </tr>
              </thead>
              <tbody>
                {filteredFlagged.map((s) => (
                  <tr key={s.student_id}>
                    <td className="fw-bold" style={{ color: 'var(--bit-purple)' }}>
                      {s.register_no}
                    </td>
                    <td className="fw-semibold text-dark">{s.name}</td>
                    <td>{s.dept}</td>
                    <td>
                      {s.mentor_name === 'Unassigned' ? (
                        <span className="badge text-bg-secondary">Unassigned</span>
                      ) : (
                        s.mentor_name
                      )}
                    </td>
                    <td>
                      {s.latest_attendance !== null && s.latest_attendance !== undefined ? (
                        <span className={s.low_attendance ? 'fw-bold text-danger' : 'fw-semibold text-success'}>
                          {Number(s.latest_attendance).toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-muted">No data</span>
                      )}
                    </td>
                    <td className="text-center">
                      <span
                        className={`badge rounded-pill px-3 py-1 ${
                          s.open_arrears_count > 0 ? 'text-bg-warning' : 'text-bg-light border text-muted'
                        }`}
                      >
                        {s.open_arrears_count}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {s.low_attendance && <span className="badge text-bg-danger">Attendance &lt;75%</span>}
                        {s.open_arrears_count > 0 && <span className="badge text-bg-warning">Open Arrear</span>}
                      </div>
                    </td>
                    <td className="text-end">
                      <Link to={`/mentor/mentees/${s.student_id}`} className="btn-bit-view">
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
  );
};

export default AdminDashboard;

