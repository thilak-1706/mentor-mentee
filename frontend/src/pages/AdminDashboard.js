import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, extractErrorMessage } from '../services/api';
import Loading from '../components/Loading';
import SearchInput from '../components/SearchInput';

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
      <div className="erp-card p-4 p-md-5 text-center">
        <div className="d-flex flex-column align-items-center gap-2 mx-auto" style={{ maxWidth: 680 }}>
          <span
            className="bit-pill mb-1"
            style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}
          >
            Admin
          </span>
          <h3 className="fw-bold text-dark mb-1">Admin Oversight Dashboard</h3>
          <p className="text-muted mb-2" style={{ fontSize: '1.02rem', lineHeight: 1.5 }}>
            Monitor mentee distribution per mentor, open arrear follow-ups, and low-attendance alerts across departments.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2 mt-1">
            <Link
              to="/admin/mappings"
              className="btn btn-bit-purple d-inline-flex align-items-center fw-semibold text-nowrap"
              style={{ borderRadius: '10px', padding: '0.52rem 1.2rem', fontSize: '0.95rem' }}
            >
              Manage Mappings
            </Link>
            <Link
              to="/mentor/mentees"
              className="btn-bit-view text-nowrap"
              style={{ fontSize: '0.95rem', padding: '0.5rem 1.15rem' }}
            >
              All Student Dossiers
            </Link>
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="erp-card p-3 p-md-4 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#ede9fe', color: '#5b21b6' }}
            >
              MENTORS
            </span>
            <div className="fs-2 fw-bold text-dark">{data.total_mentors}</div>
            <div className="text-muted" style={{ fontSize: '0.96rem' }}>Active faculty mentors</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="erp-card p-3 p-md-4 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#dbeafe', color: '#1d4ed8' }}
            >
              MENTEES COVERAGE
            </span>
            <div className="fs-2 fw-bold text-dark">
              {data.assigned_students}
              <span className="fs-5 fw-normal text-muted"> / {data.total_students}</span>
            </div>
            <div className="text-muted" style={{ fontSize: '0.96rem' }}>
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

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="erp-card p-3 p-md-4 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#fef3c7', color: '#92400e' }}
            >
              OPEN ARREARS
            </span>
            <div className="fs-2 fw-bold text-warning">{data.open_arrears_count}</div>
            <div className="text-muted" style={{ fontSize: '0.96rem' }}>Open &amp; in-progress arrear follow-ups</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="erp-card p-3 p-md-4 h-100">
            <span
              className="bit-pill mb-2"
              style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}
            >
              LOW ATTENDANCE (&lt;75%)
            </span>
            <div className="fs-2 fw-bold text-danger">{data.low_attendance_flags}</div>
            <div className="text-muted" style={{ fontSize: '0.96rem' }}>Flagged student{data.low_attendance_flags === 1 ? '' : 's'}</div>
          </div>
        </div>
      </div>

      {/* Mentees Per Mentor Breakdown */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-1" style={{ fontSize: '1.22rem' }}>
              Mentees per Mentor ({mentorSearch.trim() ? `${filteredMentors.length} of ${mentors.length}` : mentors.length})
            </h5>
            <div className="text-muted" style={{ fontSize: '0.96rem' }}>
              Mentor workload along with open arrears and low-attendance student counts
            </div>
          </div>
          <SearchInput
            size="sm"
            className="bit-search-responsive"
            placeholder="Search mentor, dept, email..."
            value={mentorSearch}
            onChange={(e) => setMentorSearch(e.target.value)}
          />
        </div>

        {filteredMentors.length === 0 ? (
          <p className="text-muted mb-0" style={{ fontSize: '0.96rem' }}>
            {mentors.length === 0 ? 'No active mentors found.' : `No mentors match "${mentorSearch.trim()}".`}
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Mentor</th>
                  <th>Dept</th>
                  <th className="text-center">Mentees Assigned</th>
                  <th className="text-center">Open Arrears</th>
                  <th className="text-center">Low-Attendance Flags</th>
                </tr>
              </thead>
              <tbody>
                {filteredMentors.map((m) => (
                  <tr key={m.user_id}>
                    <td className="fw-semibold text-dark">{m.name}</td>
                    <td>
                      <span className="bit-pill bg-light text-dark border">{m.dept}</span>
                    </td>
                    <td className="text-center">
                      <span
                        className="bit-pill d-inline-flex align-items-center justify-content-center"
                        style={{ backgroundColor: 'var(--bit-purple)', color: '#fff', minWidth: 38 }}
                      >
                        {m.mentee_count}
                      </span>
                    </td>
                    <td className="text-center">
                      <span
                        className="bit-pill d-inline-flex align-items-center justify-content-center"
                        style={
                          m.open_arrears_count > 0
                            ? { backgroundColor: '#fef3c7', color: '#92400e', minWidth: 38 }
                            : { backgroundColor: '#f1f5f9', color: '#64748b', minWidth: 38 }
                        }
                      >
                        {m.open_arrears_count}
                      </span>
                    </td>
                    <td className="text-center">
                      <span
                        className="bit-pill d-inline-flex align-items-center justify-content-center"
                        style={
                          m.low_attendance_flags > 0
                            ? { backgroundColor: '#fee2e2', color: '#b91c1c', minWidth: 38 }
                            : { backgroundColor: '#f1f5f9', color: '#64748b', minWidth: 38 }
                        }
                      >
                        {m.low_attendance_flags}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Flagged Students Watchlist */}
      <div className="erp-card p-3 p-md-4">
        <div className="border-bottom pb-3 mb-3">
          <div className="mb-3">
            <h5 className="fw-bold mb-1" style={{ fontSize: '1.22rem' }}>
              Risk Watchlist: Open Arrears &amp; Low Attendance ({filteredFlagged.length})
            </h5>
            <div className="text-muted" style={{ fontSize: '0.96rem' }}>
              Students with latest attendance below 75% or active open/in-progress arrear follow-ups
            </div>
          </div>

          <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2">
            <div className="d-flex flex-nowrap align-items-center gap-2 overflow-auto flex-shrink-0" role="group" aria-label="Filter watchlist">
              <button
                type="button"
                className={`btn btn-sm fw-semibold text-nowrap px-3 ${
                  flagFilter === 'all' ? 'btn-bit-purple' : 'btn-light border text-dark'
                }`}
                style={{ borderRadius: '10px', height: 36 }}
                onClick={() => setFlagFilter('all')}
              >
                All ({flaggedStudents.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm fw-semibold text-nowrap px-3 ${
                  flagFilter === 'attendance' ? 'btn-danger' : 'btn-light border text-dark'
                }`}
                style={{ borderRadius: '10px', height: 36 }}
                onClick={() => setFlagFilter('attendance')}
              >
                Low Att. ({data.low_attendance_flags})
              </button>
              <button
                type="button"
                className={`btn btn-sm fw-semibold text-nowrap px-3 ${
                  flagFilter === 'arrears' ? 'btn-warning text-dark' : 'btn-light border text-dark'
                }`}
                style={{ borderRadius: '10px', height: 36 }}
                onClick={() => setFlagFilter('arrears')}
              >
                Arrears ({arrearsStudentsCount})
              </button>
            </div>

            <SearchInput
              size="sm"
              className="bit-search-responsive"
              placeholder="Search reg no, student, mentor..."
              value={flagSearch}
              onChange={(e) => setFlagSearch(e.target.value)}
            />
          </div>
        </div>

        {filteredFlagged.length === 0 ? (
          <div className="text-center py-4 bg-light rounded border text-muted">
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
                    <td>
                      <span className="bit-pill bg-light text-dark border">{s.dept}</span>
                    </td>
                    <td>
                      {s.mentor_name === 'Unassigned' ? (
                        <span className="bit-pill bg-light text-muted border">Unassigned</span>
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
                        className="bit-pill d-inline-flex align-items-center justify-content-center"
                        style={
                          s.open_arrears_count > 0
                            ? { backgroundColor: '#fef3c7', color: '#92400e', minWidth: 34 }
                            : { backgroundColor: '#f1f5f9', color: '#64748b', minWidth: 34 }
                        }
                      >
                        {s.open_arrears_count}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        {s.low_attendance && (
                          <span
                            className="bit-pill"
                            style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}
                          >
                            Attendance &lt;75%
                          </span>
                        )}
                        {s.open_arrears_count > 0 && (
                          <span
                            className="bit-pill"
                            style={{ backgroundColor: '#fef3c7', color: '#92400e' }}
                          >
                            Open Arrear
                          </span>
                        )}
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

