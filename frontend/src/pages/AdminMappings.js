import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, extractErrorMessage } from '../services/api';
import Loading from '../components/Loading';
import ConfirmModal from '../components/ConfirmModal';

const AdminMappings = () => {
  const [mappings, setMappings] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Assign form state
  const [mentorId, setMentorId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [assigning, setAssigning] = useState(false);

  // Confirm soft-delete mapping state
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  // Selected mentor modal state to inspect assigned mentees list
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [modalSearch, setModalSearch] = useState('');

  // Table search, dept filter, and pagination state
  const [mentorSearch, setMentorSearch] = useState('');
  const [mentorPageSize, setMentorPageSize] = useState(10);
  const [mentorPage, setMentorPage] = useState(1);

  const [mappingSearch, setMappingSearch] = useState('');
  const [mappingDeptFilter, setMappingDeptFilter] = useState('ALL');
  const [mappingPageSize, setMappingPageSize] = useState(10);
  const [mappingPage, setMappingPage] = useState(1);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mapRes, mentorsRes, studentsRes] = await Promise.all([
        adminAPI.getMappings(),
        adminAPI.getMentors(),
        adminAPI.getStudents(),
      ]);
      setMappings(mapRes.data?.data || []);
      setMentors(mentorsRes.data?.data || []);
      setStudents(studentsRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin mapping data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // All hooks MUST stay above any early return
  const availableDepts = useMemo(() => {
    const set = new Set(['CSE', 'ECE', 'EEE', 'MECH', 'IT']);
    mentors.forEach((m) => m.dept && set.add(m.dept));
    mappings.forEach((row) => row.student_dept && set.add(row.student_dept));
    return Array.from(set).sort();
  }, [mentors, mappings]);

  const filteredMentors = useMemo(() => {
    const q = mentorSearch.trim().toLowerCase();
    if (!q) return mentors;
    return mentors.filter((m) =>
      [m.name, m.dept, m.designation, m.cabin, m.email]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [mentors, mentorSearch]);

  const mentorTotalPages = Math.max(1, Math.ceil(filteredMentors.length / mentorPageSize));
  const safeMentorPage = Math.min(mentorPage, mentorTotalPages);
  const mentorStartIdx = (safeMentorPage - 1) * mentorPageSize;
  const paginatedMentors = filteredMentors.slice(mentorStartIdx, mentorStartIdx + mentorPageSize);

  const filteredMappings = useMemo(() => {
    const q = mappingSearch.trim().toLowerCase();
    return mappings.filter((row) => {
      if (mappingDeptFilter !== 'ALL' && row.student_dept !== mappingDeptFilter) return false;
      if (!q) return true;
      return [row.register_no, row.student_name, row.student_dept, row.mentor_name, row.mentor_dept, row.academic_year]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [mappings, mappingSearch, mappingDeptFilter]);

  const mappingTotalPages = Math.max(1, Math.ceil(filteredMappings.length / mappingPageSize));
  const safeMappingPage = Math.min(mappingPage, mappingTotalPages);
  const mappingStartIdx = (safeMappingPage - 1) * mappingPageSize;
  const paginatedMappings = filteredMappings.slice(mappingStartIdx, mappingStartIdx + mappingPageSize);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!mentorId || !studentId || !academicYear.trim()) {
      setError('Please select a mentor, a student, and an academic year.');
      return;
    }
    setAssigning(true);
    setError('');

    try {
      await adminAPI.createMapping({
        mentor_user_id: Number(mentorId),
        student_user_id: Number(studentId),
        academic_year: academicYear.trim(),
      });
      setMentorId('');
      setStudentId('');
      showToast('Student assigned to mentor successfully.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create mapping.'));
    } finally {
      setAssigning(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await adminAPI.deleteMapping(removeTarget.id);
      setRemoveTarget(null);
      showToast('Mapping soft-deleted successfully.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to remove mapping.'));
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <Loading message="Loading Admin Mapping Console..." />;

  const unassignedStudents = students.filter((s) => !s.mentor_name);

  return (
    <div className="d-flex flex-column gap-4">
      {toast && <div className="alert alert-success py-2 small mb-0">{toast}</div>}
      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {/* Assign Student to Mentor Form */}
      <div className="erp-card p-4">
        <div className="border-bottom pb-2 mb-3">
          <span className="bit-pill mb-1" style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}>
            Admin
          </span>
          <h5 className="fw-bold mb-0">Assign Student to Mentor</h5>
        </div>

        <form className="row g-3 align-items-end" onSubmit={handleAssign}>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Mentor</label>
            <select
              className="form-select"
              value={mentorId}
              onChange={(e) => setMentorId(e.target.value)}
              required
            >
              <option value="">Select Mentor...</option>
              {mentors.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name} ({m.dept}) — {m.mentee_count} mentees
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-4">
            <label className="form-label fw-semibold">
              Student {unassignedStudents.length > 0 && `(${unassignedStudents.length} unassigned)`}
            </label>
            <select
              className="form-select"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              required
            >
              <option value="">Select Student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.register_no} - {s.name} ({s.mentor_name ? `Mapped: ${s.mentor_name}` : 'Unassigned'})
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-2">
            <label className="form-label fw-semibold">Academic Year</label>
            <input
              type="text"
              className="form-control"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              required
            />
          </div>

          <div className="col-md-2">
            <button type="submit" className="btn btn-bit-purple w-100" disabled={assigning}>
              {assigning ? 'Assigning...' : 'Assign'}
            </button>
          </div>
        </form>
      </div>

      {/* Mentor Workload Overview */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 mb-3">
          <h5 className="fw-bold mb-0">
            Faculty Mentors Overview ({mentorSearch.trim() ? `${filteredMentors.length} of ${mentors.length}` : mentors.length})
          </h5>
          <input
            type="search"
            className="form-control form-control-sm flex-grow-1 flex-md-grow-0"
            style={{ minWidth: 220, maxWidth: 300 }}
            placeholder="Search mentor, dept, email..."
            value={mentorSearch}
            onChange={(e) => {
              setMentorSearch(e.target.value);
              setMentorPage(1);
            }}
          />
        </div>
        {filteredMentors.length === 0 ? (
          <p className="text-muted mb-0 small">No mentors match &ldquo;{mentorSearch.trim()}&rdquo;.</p>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table bit-table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Mentor Name</th>
                    <th>Dept</th>
                    <th>Designation</th>
                    <th>Cabin</th>
                    <th>Email</th>
                    <th>Assigned Mentees</th>
                    <th className="text-end">View Mentees List</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedMentors.map((m) => (
                    <tr key={m.user_id}>
                      <td className="fw-semibold">{m.name}</td>
                      <td>{m.dept}</td>
                      <td>{m.designation}</td>
                      <td>{m.cabin || '—'}</td>
                      <td>{m.email}</td>
                      <td>
                        <span className="bit-pill" style={{ backgroundColor: '#6f42ff', color: '#fff' }}>
                          {m.mentee_count}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn-bit-view"
                          onClick={() => {
                            setSelectedMentor(m);
                            setModalSearch('');
                          }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="8" y1="13" x2="16" y2="13" />
                            <line x1="8" y1="17" x2="13" y2="17" />
                          </svg>
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredMentors.length > 10 && (
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 mt-2 small text-muted">
                <div>
                  Showing {mentorStartIdx + 1}–{Math.min(mentorStartIdx + mentorPageSize, filteredMentors.length)} of {filteredMentors.length} mentors
                </div>
                <div className="d-flex align-items-center gap-2">
                  <select
                    className="form-select form-select-sm"
                    style={{ width: 80 }}
                    value={mentorPageSize}
                    onChange={(e) => {
                      setMentorPageSize(Number(e.target.value));
                      setMentorPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    disabled={safeMentorPage <= 1}
                    onClick={() => setMentorPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </button>
                  <span>
                    {safeMentorPage} / {mentorTotalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    disabled={safeMentorPage >= mentorTotalPages}
                    onClick={() => setMentorPage((p) => Math.min(mentorTotalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Active Mappings Table (Paginated for 5,000+ records) */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center gap-2 mb-3">
          <h5 className="fw-bold mb-0">
            Active Mentor–Mentee Mappings (
            {mappingSearch.trim() || mappingDeptFilter !== 'ALL'
              ? `${filteredMappings.length} of ${mappings.length}`
              : mappings.length}
            )
          </h5>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: 150 }}
              value={mappingDeptFilter}
              onChange={(e) => {
                setMappingDeptFilter(e.target.value);
                setMappingPage(1);
              }}
            >
              <option value="ALL">All Departments</option>
              {availableDepts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="search"
              className="form-control form-control-sm"
              style={{ minWidth: 230, maxWidth: 320 }}
              placeholder="Search reg no, student, mentor, dept..."
              value={mappingSearch}
              onChange={(e) => {
                setMappingSearch(e.target.value);
                setMappingPage(1);
              }}
            />
          </div>
        </div>

        {mappings.length === 0 ? (
          <p className="text-muted mb-0">No active mentor-student mappings found.</p>
        ) : filteredMappings.length === 0 ? (
          <p className="text-muted mb-0 small">
            No active mentor-mentee mappings match your filter.
          </p>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table bit-table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Reg. No</th>
                    <th>Student</th>
                    <th>Student Dept</th>
                    <th>Assigned Mentor</th>
                    <th>Academic Year</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedMappings.map((row) => (
                    <tr key={row.id}>
                      <td className="fw-bold" style={{ color: 'var(--bit-purple)' }}>
                        {row.register_no}
                      </td>
                      <td>{row.student_name}</td>
                      <td>{row.student_dept}</td>
                      <td>
                        <strong>{row.mentor_name}</strong> ({row.mentor_dept})
                      </td>
                      <td>{row.academic_year}</td>
                      <td className="text-end text-nowrap">
                        <Link to={`/mentor/mentees/${row.student_user_id}`} className="btn-bit-view me-1">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="8" y1="13" x2="16" y2="13" />
                            <line x1="8" y1="17" x2="13" y2="17" />
                          </svg>
                          <span>View</span>
                        </Link>
                        <button
                          type="button"
                          className="btn-bit-danger"
                          onClick={() => setRemoveTarget(row)}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18" />
                            <path d="M6 6l12 12" />
                          </svg>
                          <span>Unassign</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 mt-3 small text-muted">
              <div>
                Showing {mappingStartIdx + 1}–{Math.min(mappingStartIdx + mappingPageSize, filteredMappings.length)} of{' '}
                {filteredMappings.length} mappings
              </div>
              <div className="d-flex align-items-center gap-2">
                <select
                  className="form-select form-select-sm"
                  style={{ width: 80 }}
                  value={mappingPageSize}
                  onChange={(e) => {
                    setMappingPageSize(Number(e.target.value));
                    setMappingPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={safeMappingPage <= 1}
                  onClick={() => setMappingPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <span>
                  Page {safeMappingPage} of {mappingTotalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={safeMappingPage >= mappingTotalPages}
                  onClick={() => setMappingPage((p) => Math.min(mappingTotalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        show={Boolean(removeTarget)}
        title="Remove Mentor–Mentee Mapping"
        message={
          removeTarget
            ? `Unassign ${removeTarget.student_name} (${removeTarget.register_no}) from ${removeTarget.mentor_name}?`
            : ''
        }
        confirmLabel="Unassign"
        busy={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />

      {/* Selected Mentor's Mentees List Modal */}
      {selectedMentor && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 1060 }}
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMentor(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '14px' }}>
              <div className="modal-header border-0 pb-0 px-4 pt-4">
                <div>
                  <h5 className="modal-title fw-bold text-dark mb-0">
                    {selectedMentor.name} — Assigned Mentees
                  </h5>
                  <small className="text-muted">
                    {selectedMentor.designation} &bull; {selectedMentor.dept}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedMentor(null)}
                  aria-label="Close"
                />
              </div>

              <div className="modal-body px-4 py-3">
                {(() => {
                  const q = modalSearch.trim().toLowerCase();
                  const mentorMentees = mappings.filter((row) => {
                    if (row.mentor_user_id !== selectedMentor.user_id) return false;
                    if (!q) return true;
                    return [row.register_no, row.student_name, row.student_dept, row.student_email]
                      .filter(Boolean)
                      .some((v) => String(v).toLowerCase().includes(q));
                  });
                  return (
                    <>
                      <div className="mb-2">
                        <input
                          type="search"
                          className="form-control form-control-sm"
                          placeholder="Search assigned mentees by Reg. No or Name..."
                          value={modalSearch}
                          onChange={(e) => setModalSearch(e.target.value)}
                        />
                      </div>
                      {mentorMentees.length === 0 ? (
                        <div className="text-center py-4 bg-light rounded border text-muted small">
                          No mentees matched in this mentor&apos;s list.
                        </div>
                      ) : (
                        <div className="table-responsive" style={{ maxHeight: 340, overflowY: 'auto' }}>
                          <table className="table bit-table table-hover align-middle">
                            <thead>
                              <tr>
                                <th>Reg. No</th>
                                <th>Student Name</th>
                                <th>Dept</th>
                                <th>Email</th>
                                <th>Academic Year</th>
                              </tr>
                            </thead>
                            <tbody>
                              {mentorMentees.map((row) => (
                                <tr key={row.id}>
                                  <td className="fw-bold" style={{ color: 'var(--bit-purple)' }}>
                                    {row.register_no}
                                  </td>
                                  <td className="fw-semibold text-dark">{row.student_name}</td>
                                  <td>{row.student_dept}</td>
                                  <td className="text-muted">{row.student_email}</td>
                                  <td>{row.academic_year}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="modal-footer border-0 px-4 pb-4 pt-0">
                <button
                  type="button"
                  className="btn btn-bit-purple px-4"
                  onClick={() => setSelectedMentor(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMappings;
