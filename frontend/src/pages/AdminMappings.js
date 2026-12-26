import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, extractErrorMessage } from '../services/api';
import Loading from '../components/Loading';
import ConfirmModal from '../components/ConfirmModal';
import CenterNotification from '../components/CenterNotification';
import SearchInput from '../components/SearchInput';

const STUDENT_QUERY_LIMIT = 30;

const AdminMappings = () => {
  const [mappings, setMappings] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [cohortFilters, setCohortFilters] = useState({
    total_students: 0,
    unassigned_count: 0,
    depts: [],
    batches: [],
    sections: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Step 1: Server-side cohort search & filter state (scales to 8,000+ students)
  const [studentQuery, setStudentQuery] = useState('');
  const [studentDeptFilter, setStudentDeptFilter] = useState('ALL');
  const [studentBatchFilter, setStudentBatchFilter] = useState('ALL');
  const [studentSectionFilter, setStudentSectionFilter] = useState('ALL');
  const [unassignedOnly, setUnassignedOnly] = useState(true);
  const [studentResults, setStudentResults] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState([]);

  // Step 2: Mentor selection & assignment state
  const [mentorPickerSearch, setMentorPickerSearch] = useState('');
  const [mentorId, setMentorId] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [allowReassign, setAllowReassign] = useState(true);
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
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mapRes, mentorsRes, filtersRes] = await Promise.all([
        adminAPI.getMappings(),
        adminAPI.getMentors(),
        adminAPI.getStudentFilters(),
      ]);
      setMappings(mapRes.data?.data || []);
      setMentors(mentorsRes.data?.data || []);
      if (filtersRes.data?.data) {
        setCohortFilters(filtersRes.data.data);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin mapping data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMatchingStudents = useCallback(async () => {
    setStudentsLoading(true);
    try {
      const res = await adminAPI.getStudents({
        search: studentQuery.trim() || undefined,
        dept: studentDeptFilter !== 'ALL' ? studentDeptFilter : undefined,
        batch: studentBatchFilter !== 'ALL' ? studentBatchFilter : undefined,
        section: studentSectionFilter !== 'ALL' ? studentSectionFilter : undefined,
        unassigned: unassignedOnly ? 'true' : undefined,
        limit: STUDENT_QUERY_LIMIT,
      });
      setStudentResults(res.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to search students.'));
    } finally {
      setStudentsLoading(false);
    }
  }, [studentQuery, studentDeptFilter, studentBatchFilter, studentSectionFilter, unassignedOnly]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMatchingStudents();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchMatchingStudents]);

  // All hooks MUST stay above any early return
  const availableDepts = useMemo(() => {
    const set = new Set(['CSE', 'ECE', 'EEE', 'MECH', 'IT']);
    (cohortFilters.depts || []).forEach((d) => d && set.add(d));
    mentors.forEach((m) => m.dept && set.add(m.dept));
    mappings.forEach((row) => row.student_dept && set.add(row.student_dept));
    return Array.from(set).sort();
  }, [cohortFilters.depts, mentors, mappings]);

  const pickerMentors = useMemo(() => {
    const q = mentorPickerSearch.trim().toLowerCase();
    if (!q) return mentors;
    return mentors.filter((m) =>
      [m.name, m.dept, m.email].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [mentors, mentorPickerSearch]);

  const selectedIdSet = useMemo(() => new Set(selectedStudents.map((s) => s.id)), [selectedStudents]);
  const hasMappedSelected = useMemo(() => selectedStudents.some((s) => Boolean(s.mentor_name)), [selectedStudents]);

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

  const toggleStudentSelection = (student) => {
    setSelectedStudents((prev) => {
      if (prev.some((item) => item.id === student.id)) {
        return prev.filter((item) => item.id !== student.id);
      }
      return [...prev, student];
    });
  };

  const handleSelectAllVisible = () => {
    setSelectedStudents((prev) => {
      const byId = new Map(prev.map((s) => [s.id, s]));
      studentResults.forEach((s) => byId.set(s.id, s));
      return Array.from(byId.values());
    });
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!mentorId || selectedStudents.length === 0 || !academicYear.trim()) {
      setError('Please select at least one student, choose a mentor, and enter an academic year.');
      return;
    }
    setAssigning(true);
    setError('');

    try {
      const res = await adminAPI.createBulkMapping({
        mentor_user_id: Number(mentorId),
        student_user_ids: selectedStudents.map((s) => s.id),
        academic_year: academicYear.trim(),
        reassign: hasMappedSelected && allowReassign,
      });
      const assigned = res.data?.data?.assigned_count ?? selectedStudents.length;
      const skipped = res.data?.data?.skipped_count ?? 0;

      setSelectedStudents([]);
      showToast(
        skipped > 0
          ? `Assigned ${assigned} student(s) (${skipped} skipped).`
          : `Assigned ${assigned} student(s) to mentor successfully.`
      );
      await Promise.all([loadAll(), fetchMatchingStudents()]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to assign selected students.'));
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
      await Promise.all([loadAll(), fetchMatchingStudents()]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to remove mapping.'));
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <Loading message="Loading Admin Mapping Console..." />;

  const selectedMentorObj = mentors.find((m) => String(m.user_id) === String(mentorId));

  return (
    <div className="d-flex flex-column gap-4">
      <CenterNotification message={toast} onClose={() => setToast('')} />
      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {/* Scalable 2-Step Assigning Flow (Built for 8,000+ students) */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 border-bottom pb-3 mb-3">
          <div>
            <span className="bit-pill mb-1" style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}>
              Admin
            </span>
            <h5 className="fw-bold mb-1" style={{ fontSize: '1.2rem' }}>
              Assign Students to Mentor
            </h5>
            <div className="text-muted" style={{ fontSize: '0.92rem' }}>
              Step 1: Filter and pick one or multiple students &bull; Step 2: Select a mentor and confirm assignment
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <span className="bit-pill" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
              {cohortFilters.unassigned_count} Unassigned
            </span>
            <span className="bit-pill bg-light text-dark border">
              {cohortFilters.total_students} Total Students
            </span>
          </div>
        </div>

        <form onSubmit={handleAssign}>
          <div className="row g-4 align-items-start">
            {/* Step 1: Server-side Search & Multi-select Student Picker */}
            <div className="col-lg-7">
              <div
                className="p-3 p-md-4 rounded-3 border d-flex flex-column gap-3"
                style={{ backgroundColor: '#f8fafc' }}
              >
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-circle fw-bold text-white flex-shrink-0"
                      style={{ width: 28, height: 28, fontSize: '0.85rem', backgroundColor: 'var(--bit-purple)' }}
                    >
                      1
                    </span>
                    <span className="fw-bold text-dark" style={{ fontSize: '1.05rem' }}>
                      Find &amp; Pick Students
                    </span>
                  </div>

                  <div className="form-check form-switch mb-0">
                    <input
                      id="switchUnassignedOnly"
                      type="checkbox"
                      className="form-check-input"
                      role="switch"
                      checked={unassignedOnly}
                      onChange={(e) => setUnassignedOnly(e.target.checked)}
                    />
                    <label
                      className="form-check-label fw-semibold text-dark"
                      htmlFor="switchUnassignedOnly"
                      style={{ fontSize: '0.9rem' }}
                    >
                      Unassigned only
                    </label>
                  </div>
                </div>

                {/* Cohort Filter Controls */}
                <div className="row g-2">
                  <div className="col-12 col-md-5">
                    <SearchInput
                      size="sm"
                      placeholder="Reg. No, Name, or Email..."
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-sm-4 col-md-3">
                    <select
                      className="form-select bg-white"
                      style={{ height: 40, fontSize: '0.92rem', borderRadius: '10px' }}
                      value={studentDeptFilter}
                      onChange={(e) => setStudentDeptFilter(e.target.value)}
                    >
                      <option value="ALL">All Depts</option>
                      {availableDepts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6 col-sm-4 col-md-2">
                    <select
                      className="form-select bg-white"
                      style={{ height: 40, fontSize: '0.92rem', borderRadius: '10px' }}
                      value={studentBatchFilter}
                      onChange={(e) => setStudentBatchFilter(e.target.value)}
                    >
                      <option value="ALL">Batch</option>
                      {(cohortFilters.batches || []).map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6 col-sm-4 col-md-2">
                    <select
                      className="form-select bg-white"
                      style={{ height: 40, fontSize: '0.92rem', borderRadius: '10px' }}
                      value={studentSectionFilter}
                      onChange={(e) => setStudentSectionFilter(e.target.value)}
                    >
                      <option value="ALL">Sec</option>
                      {(cohortFilters.sections || []).map((sec) => (
                        <option key={sec} value={sec}>
                          Sec {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quick Batch Selection Bar */}
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-1" style={{ fontSize: '0.88rem' }}>
                  <span className="text-muted">
                    {studentsLoading
                      ? 'Searching students...'
                      : `Showing ${studentResults.length} matching (max ${STUDENT_QUERY_LIMIT} per search)`}
                  </span>
                  <div className="d-flex align-items-center gap-3">
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none fw-semibold"
                      style={{ color: 'var(--bit-purple)', fontSize: '0.88rem' }}
                      onClick={handleSelectAllVisible}
                      disabled={studentResults.length === 0}
                    >
                      Select Visible ({studentResults.length})
                    </button>
                    {selectedStudents.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-link p-0 text-decoration-none text-danger fw-semibold"
                        style={{ fontSize: '0.88rem' }}
                        onClick={() => setSelectedStudents([])}
                      >
                        Clear ({selectedStudents.length})
                      </button>
                    )}
                  </div>
                </div>

                {/* Student Checklist (Card-style rows, no empty filler box) */}
                {studentsLoading ? (
                  <div className="p-4 text-center bg-white border rounded-3 text-muted" style={{ fontSize: '0.94rem' }}>
                    Searching students...
                  </div>
                ) : studentResults.length === 0 ? (
                  <div className="p-4 text-center bg-white border rounded-3 text-muted" style={{ fontSize: '0.94rem' }}>
                    No students match the selected filters.
                    {unassignedOnly ? ' Try turning off "Unassigned only" or clearing filters.' : ''}
                  </div>
                ) : (
                  <div
                    className="d-flex flex-column gap-2 pe-1"
                    style={{ maxHeight: 280, overflowY: 'auto' }}
                  >
                    {studentResults.map((s) => {
                      const checked = selectedIdSet.has(s.id);
                      return (
                        <label
                          key={s.id}
                          className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 px-3 py-2 rounded-3 border bg-white"
                          style={{
                            cursor: 'pointer',
                            backgroundColor: checked ? '#f4f0ff' : '#ffffff',
                            borderColor: checked ? 'var(--bit-purple)' : '#e2e8f0',
                            boxShadow: checked ? '0 0 0 1px rgba(116, 71, 245, 0.2)' : 'none',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div className="d-flex align-items-center gap-3 min-w-0 w-100">
                            <input
                              type="checkbox"
                              className="form-check-input mt-0 flex-shrink-0"
                              style={{ width: '1.1rem', height: '1.1rem' }}
                              checked={checked}
                              onChange={() => toggleStudentSelection(s)}
                            />
                            <div className="min-w-0 flex-grow-1">
                              <div className="d-flex flex-wrap align-items-center gap-2">
                                <span className="fw-bold" style={{ color: 'var(--bit-purple)', fontSize: '0.95rem' }}>
                                  {s.register_no}
                                </span>
                                <span className="fw-semibold text-dark text-truncate" style={{ fontSize: '0.98rem' }}>
                                  {s.name}
                                </span>
                              </div>
                              <div className="text-muted mt-1" style={{ fontSize: '0.84rem' }}>
                                {s.dept}
                                {s.batch ? ` • ${s.batch}` : ''}
                                {s.section ? ` • Sec ${s.section}` : ''}
                              </div>
                            </div>
                          </div>

                          {s.mentor_name ? (
                            <span
                              className="bit-pill flex-shrink-0"
                              style={{ backgroundColor: '#f1f5f9', color: '#475569', fontSize: '0.82rem' }}
                            >
                              {s.mentor_name}
                            </span>
                          ) : (
                            <span
                              className="bit-pill flex-shrink-0"
                              style={{ backgroundColor: '#dcfce7', color: '#166534', fontSize: '0.82rem' }}
                            >
                              Unassigned
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Step 2: Selected Summary, Mentor Picker & Submit */}
            <div className="col-lg-5">
              <div
                className="p-3 p-md-4 rounded-3 border d-flex flex-column gap-3"
                style={{ backgroundColor: '#f8fafc' }}
              >
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-circle fw-bold text-white flex-shrink-0"
                    style={{ width: 28, height: 28, fontSize: '0.85rem', backgroundColor: 'var(--bit-purple)' }}
                  >
                    2
                  </span>
                  <span className="fw-bold text-dark" style={{ fontSize: '1.05rem' }}>
                    Choose Mentor &amp; Assign
                  </span>
                </div>

                {/* Selected Students Summary Box */}
                <div className="p-3 rounded-3 bg-white border">
                  <div className="fw-semibold text-dark mb-1" style={{ fontSize: '0.9rem' }}>
                    Selected Students ({selectedStudents.length})
                  </div>
                  {selectedStudents.length === 0 ? (
                    <div className="text-muted" style={{ fontSize: '0.88rem' }}>
                      Tick one or more students on the left to queue them.
                    </div>
                  ) : (
                    <div className="d-flex flex-wrap gap-2 mt-2" style={{ maxHeight: 110, overflowY: 'auto' }}>
                      {selectedStudents.map((s) => (
                        <span
                          key={s.id}
                          className="bit-pill d-inline-flex align-items-center gap-1"
                          style={{
                            backgroundColor: 'var(--bit-purple-soft)',
                            color: 'var(--bit-purple)',
                            fontSize: '0.84rem',
                            maxWidth: '100%',
                          }}
                        >
                          <span className="text-truncate">
                            {s.register_no} · {s.name}
                          </span>
                          <button
                            type="button"
                            className="btn-close"
                            style={{ fontSize: '0.52rem' }}
                            aria-label={`Remove ${s.name}`}
                            onClick={() => toggleStudentSelection(s)}
                          />
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Searchable Mentor Picker (no dropdown) */}
                <div className="d-flex flex-column gap-2">
                  <div className="d-flex justify-content-between align-items-center">
                    <label className="form-label fw-semibold mb-0" style={{ fontSize: '0.92rem' }}>
                      Target Faculty Mentor
                    </label>
                    {selectedMentorObj && (
                      <button
                        type="button"
                        className="btn btn-link p-0 text-decoration-none fw-semibold"
                        style={{ color: 'var(--bit-purple)', fontSize: '0.84rem' }}
                        onClick={() => {
                          setMentorId('');
                          setMentorPickerSearch('');
                        }}
                      >
                        Change Mentor
                      </button>
                    )}
                  </div>

                  {selectedMentorObj ? (
                    <div
                      className="p-3 rounded-3 border bg-white d-flex justify-content-between align-items-center gap-2"
                      style={{
                        borderColor: 'var(--bit-purple)',
                        backgroundColor: '#f4f0ff',
                        boxShadow: '0 0 0 1px rgba(116, 71, 245, 0.2)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="fw-bold text-dark text-truncate" style={{ fontSize: '0.96rem' }}>
                          {selectedMentorObj.name}
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                          {selectedMentorObj.dept} &bull; Currently mentoring{' '}
                          <strong>{selectedMentorObj.mentee_count}</strong> student(s)
                        </div>
                      </div>
                      <span
                        className="bit-pill flex-shrink-0"
                        style={{ backgroundColor: 'var(--bit-purple)', color: '#fff', fontSize: '0.8rem' }}
                      >
                        Selected
                      </span>
                    </div>
                  ) : (
                    <>
                      <SearchInput
                        size="sm"
                        placeholder="Search mentor by name, dept, or email..."
                        value={mentorPickerSearch}
                        onChange={(e) => setMentorPickerSearch(e.target.value)}
                      />

                      <div
                        className="d-flex flex-column gap-2 pe-1"
                        style={{ maxHeight: 195, overflowY: 'auto' }}
                      >
                        {pickerMentors.length === 0 ? (
                          <div className="p-3 text-center bg-white border rounded-3 text-muted" style={{ fontSize: '0.88rem' }}>
                            No mentors match &ldquo;{mentorPickerSearch.trim()}&rdquo;.
                          </div>
                        ) : (
                          pickerMentors.map((m) => (
                            <button
                              key={m.user_id}
                              type="button"
                              className="w-100 text-start px-3 py-2 rounded-3 border bg-white d-flex justify-content-between align-items-center gap-2"
                              style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                              onClick={() => {
                                setMentorId(String(m.user_id));
                                setMentorPickerSearch('');
                              }}
                            >
                              <div className="min-w-0 flex-grow-1">
                                <div className="fw-semibold text-dark text-truncate" style={{ fontSize: '0.94rem' }}>
                                  {m.name}
                                </div>
                                <div className="text-muted text-truncate" style={{ fontSize: '0.82rem' }}>
                                  {m.dept}
                                  {m.designation ? ` • ${m.designation}` : ''}
                                </div>
                              </div>
                              <span
                                className="bit-pill flex-shrink-0"
                                style={{ backgroundColor: 'var(--bit-purple-soft)', color: 'var(--bit-purple)', fontSize: '0.8rem' }}
                              >
                                {m.mentee_count} mentees
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Academic Year */}
                <div>
                  <label className="form-label fw-semibold mb-1" style={{ fontSize: '0.92rem' }}>
                    Academic Year
                  </label>
                  <input
                    type="text"
                    className="form-control bg-white"
                    style={{ height: 40, fontSize: '0.94rem', borderRadius: '10px' }}
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    required
                  />
                </div>

                {hasMappedSelected && (
                  <div className="form-check mb-0">
                    <input
                      id="chkReassignMapped"
                      type="checkbox"
                      className="form-check-input"
                      checked={allowReassign}
                      onChange={(e) => setAllowReassign(e.target.checked)}
                    />
                    <label
                      className="form-check-label text-warning-emphasis fw-semibold"
                      htmlFor="chkReassignMapped"
                      style={{ fontSize: '0.88rem' }}
                    >
                      Transfer already-assigned students to this mentor
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn w-100 fw-semibold py-2 mt-1"
                  style={{
                    borderRadius: '10px',
                    height: 44,
                    fontSize: '0.96rem',
                    backgroundColor:
                      assigning || selectedStudents.length === 0 || !mentorId ? '#d8cffc' : 'var(--bit-purple)',
                    color: assigning || selectedStudents.length === 0 || !mentorId ? '#4c1d95' : '#ffffff',
                    border: 'none',
                  }}
                  disabled={assigning || selectedStudents.length === 0 || !mentorId}
                >
                  {assigning
                    ? 'Assigning...'
                    : selectedStudents.length > 0
                    ? `Assign ${selectedStudents.length} Student${selectedStudents.length > 1 ? 's' : ''} to Mentor`
                    : 'Select Students & Mentor to Assign'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Mentor Workload Overview */}
      <div className="erp-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 mb-3">
          <h5 className="fw-bold mb-0">
            Faculty Mentors Overview ({mentorSearch.trim() ? `${filteredMentors.length} of ${mentors.length}` : mentors.length})
          </h5>
          <SearchInput
            size="sm"
            className="bit-search-responsive"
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

            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 mt-3 small text-muted">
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
                  <option value={5}>5</option>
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
          <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2">
            <select
              className="form-select form-select-sm flex-shrink-0"
              style={{ minWidth: 155 }}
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
            <SearchInput
              size="sm"
              className="bit-search-responsive"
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
                  <option value={5}>5</option>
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
                        <SearchInput
                          size="sm"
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
