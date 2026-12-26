import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, mentorAPI, resolvePhotoUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import SearchInput from '../components/SearchInput';

const MenteeList = () => {
  const { user } = useAuth();
  const [mentees, setMentees] = useState([]);
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pagination matching Page 2 table footer
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const loadMentees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mentorAPI.getMentees();
      setMentees(res.data?.data || []);
      setCurrentPage(1);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch mentees.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMentees();
  }, [loadMentees]);

  // Live on-spot filtering as the user types, backspaces, or changes department
  const filteredMentees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mentees.filter((student) => {
      const matchesDept = dept === 'ALL' || student.dept === dept;
      if (!matchesDept) return false;
      if (!q) return true;
      return (
        (student.name && student.name.toLowerCase().includes(q)) ||
        (student.register_no && student.register_no.toLowerCase().includes(q)) ||
        (student.email && student.email.toLowerCase().includes(q))
      );
    });
  }, [mentees, search, dept]);

  const totalPages = Math.max(1, Math.ceil(filteredMentees.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paginatedMentees = filteredMentees.slice(startIdx, startIdx + pageSize);

  return (
    <div className="erp-card p-3 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 border-bottom pb-3 mb-3">
        <div>
          <span
            className="bit-pill mb-1"
            style={{ backgroundColor: 'var(--bit-purple-soft)', color: 'var(--bit-purple)' }}
          >
            Module 02
          </span>
          <h4 className="fw-bold mb-0">
            {user?.role === 'admin' ? 'All Student Dossiers' : 'My Assigned Mentees'}
          </h4>
          <small className="text-muted">
            {user?.role === 'admin'
              ? 'Admin view: access any student dossier across departments.'
              : 'Showing only students actively mapped to you.'}
          </small>
        </div>
        <span className="bit-pill fs-6" style={{ backgroundColor: '#6f42ff', color: '#fff' }}>
          {filteredMentees.length} Students
        </span>
      </div>

      {/* Live Search & Department Filter (no Search/Reset buttons) */}
      <div className="row g-2 mb-3">
        <div className="col-md-8">
          <SearchInput
            placeholder="Search by student name or register number..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <div className="col-md-4">
          <select
            className="form-select"
            value={dept}
            onChange={(e) => {
              setDept(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="ALL">All Departments</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="EEE">EEE</option>
            <option value="MECH">MECH</option>
            <option value="IT">IT</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      {loading ? (
        <Loading message="Loading mentees..." />
      ) : filteredMentees.length === 0 ? (
        <div className="text-center py-5 bg-light rounded border">
          <p className="text-muted mb-0">No mentees matched your search criteria.</p>
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Reg. No</th>
                  <th>Student Name</th>
                  <th>Dept / Batch</th>
                  <th>Attendance</th>
                  <th>Arrears</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedMentees.map((student) => (
                  <tr key={student.student_id}>
                    <td className="fw-bold" style={{ color: 'var(--bit-purple)' }}>
                      {student.register_no}
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {student.photo_url ? (
                          <img
                            src={resolvePhotoUrl(student.photo_url)}
                            alt={student.name}
                            className="rounded-circle object-fit-cover border flex-shrink-0"
                            style={{ width: 34, height: 34 }}
                          />
                        ) : (
                          <div
                            className="navbar-avatar-circle flex-shrink-0"
                            style={{ width: 34, height: 34, fontSize: '0.72rem' }}
                          >
                            {(student.name || 'S')
                              .split(' ')
                              .map((p) => p[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="fw-semibold text-dark">{student.name}</div>
                          <small className="text-muted">{student.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {student.dept} &bull; {student.batch} (Sec {student.section})
                    </td>
                    <td>
                      {student.latest_attendance !== null && student.latest_attendance !== undefined ? (
                        <span
                          className="bit-pill"
                          style={{
                            backgroundColor: student.latest_attendance < 75 ? '#ef4444' : '#16a34a',
                            color: '#ffffff',
                          }}
                        >
                          {Number(student.latest_attendance).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-muted small">No data</span>
                      )}
                    </td>
                    <td>
                      {student.open_arrears > 0 ? (
                        <span className="bit-pill" style={{ backgroundColor: '#f59e0b', color: '#ffffff' }}>
                          {student.open_arrears} Open
                        </span>
                      ) : (
                        <span className="bit-pill" style={{ backgroundColor: '#16a34a', color: '#ffffff' }}>
                          Clear
                        </span>
                      )}
                    </td>
                    <td className="text-end">
                      <Link to={`/mentor/mentees/${student.student_id}`} className="btn-bit-view">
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

          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-3 border-top mt-2 small text-muted">
            <div className="d-flex align-items-center gap-2">
              <span>Show</span>
              <select
                className="form-select form-select-sm"
                style={{ width: 70 }}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <span>entries</span>
            </div>

            <div>
              Showing <strong>{startIdx + 1}</strong> to{' '}
              <strong>{Math.min(startIdx + pageSize, filteredMentees.length)}</strong> of{' '}
              <strong>{filteredMentees.length}</strong> entries
            </div>

            <div className="d-flex flex-wrap justify-content-center align-items-center gap-1">
              <button
                type="button"
                className="bit-pagination-btn"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`bit-pagination-btn ${pageNum === safePage ? 'active' : ''}`}
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </button>
              ))}
              <button
                type="button"
                className="bit-pagination-btn"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MenteeList;
