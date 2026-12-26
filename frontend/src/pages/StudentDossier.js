import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage, mentorAPI, resolvePhotoUrl } from '../services/api';
import StudentHeader from '../components/StudentHeader';
import Sidebar, { DOSSIER_SECTIONS } from '../components/Sidebar';
import CenterNotification from '../components/CenterNotification';
import Loading from '../components/Loading';

// All 18 student-level dossier sections (Modules 04 - 21)
import Attendance from '../sections/Attendance';
import SkillProgress from '../sections/SkillProgress';
import RewardPoints from '../sections/RewardPoints';
import PeriodicalTests from '../sections/PeriodicalTests';
import SlowLearners from '../sections/SlowLearners';
import Counselling from '../sections/Counselling';
import ParentCommunication from '../sections/ParentCommunication';
import ParentalVisits from '../sections/ParentalVisits';
import SemesterResults from '../sections/SemesterResults';
import ArrearFollowup from '../sections/ArrearFollowup';
import Achievements from '../sections/Achievements';
import InternshipPlacement from '../sections/InternshipPlacement';
import MeetingMinutes from '../sections/MeetingMinutes';
import DressCode from '../sections/DressCode';
import Discipline from '../sections/Discipline';
import Scholarship from '../sections/Scholarship';
import CareerGoals from '../sections/CareerGoals';
import DevelopmentPlan from '../sections/DevelopmentPlan';

const SECTION_COMPONENT_MAP = {
  attendance: Attendance,
  'ps-progress': SkillProgress,
  'rp-progress': RewardPoints,
  'periodical-tests': PeriodicalTests,
  'slow-learners': SlowLearners,
  counselling: Counselling,
  'parent-communications': ParentCommunication,
  'parental-visits': ParentalVisits,
  'semester-results': SemesterResults,
  arrears: ArrearFollowup,
  achievements: Achievements,
  'internship-placement': InternshipPlacement,
  'meeting-minutes': MeetingMinutes,
  'dress-code': DressCode,
  discipline: Discipline,
  scholarships: Scholarship,
  'career-goals': CareerGoals,
  'development-plan': DevelopmentPlan,
};

const StudentDossier = () => {
  const { studentId } = useParams();
  const fileInputRef = useRef(null);
  const [student, setStudent] = useState(null);
  const [activeSection, setActiveSection] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [photoErr, setPhotoErr] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      setErrorStatus(null);
      try {
        const res = await mentorAPI.getStudentProfile(studentId);
        setStudent(res.data.data);
      } catch (err) {
        setErrorStatus(err.response?.status || null);
        setError(extractErrorMessage(err, 'Unable to open student dossier.'));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [studentId]);

  if (loading) return <Loading message="Loading A–Z Student Dossier..." />;

  if (error) {
    return (
      <div className="erp-card p-4 text-center my-4">
        <span className={`badge ${errorStatus === 403 ? 'bg-danger' : 'bg-warning text-dark'} mb-2`}>
          {errorStatus ? `HTTP ${errorStatus}` : 'Error'}
        </span>
        <h4 className="fw-bold">{errorStatus === 403 ? 'Access Denied (IDOR Protected)' : 'Unable to Load Dossier'}</h4>
        <p className="text-muted">{error}</p>
        <Link to="/mentor/mentees" className="btn btn-bit-purple btn-sm">
          &larr; Back to Mentee List
        </Link>
      </div>
    );
  }

  const ActiveSectionComponent = SECTION_COMPONENT_MAP[activeSection];

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoMsg('');
    setPhotoErr('');
    try {
      const res = await mentorAPI.uploadStudentPhoto(studentId, file);
      const newUrl = res.data?.data?.photo_url || null;
      setStudent((prev) => (prev ? { ...prev, photo_url: newUrl } : prev));
      setPhotoMsg('Student photo updated successfully.');
    } catch (err) {
      setPhotoErr(extractErrorMessage(err, 'Failed to upload photo.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handlePhotoRemove = async () => {
    setPhotoBusy(true);
    setPhotoMsg('');
    setPhotoErr('');
    try {
      await mentorAPI.deleteStudentPhoto(studentId);
      setStudent((prev) => (prev ? { ...prev, photo_url: null } : prev));
      setPhotoMsg('Student photo removed.');
    } catch (err) {
      setPhotoErr(extractErrorMessage(err, 'Failed to remove photo.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const studentInitials = (student.name || 'ST')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      {/* Module 03: Student Profile Header with integrated Back arrow */}
      <StudentHeader student={student} />

      {/* Mobile & Tablet (< lg) Compact Module Switcher */}
      <div className="erp-card p-3 mb-3 d-lg-none">
        <label className="form-label fw-bold small mb-2" style={{ color: 'var(--bit-purple)' }}>
          Student Comprehensive Record
        </label>
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-light border btn-sm px-2"
            disabled={DOSSIER_SECTIONS.findIndex((s) => s.key === activeSection) <= 0}
            onClick={() => {
              const idx = DOSSIER_SECTIONS.findIndex((s) => s.key === activeSection);
              if (idx > 0) setActiveSection(DOSSIER_SECTIONS[idx - 1].key);
            }}
            aria-label="Previous Module"
          >
            &lsaquo;
          </button>
          <select
            className="form-select form-select-sm fw-semibold"
            value={activeSection}
            onChange={(e) => setActiveSection(e.target.value)}
          >
            {DOSSIER_SECTIONS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.num} — {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-light border btn-sm px-2"
            disabled={
              DOSSIER_SECTIONS.findIndex((s) => s.key === activeSection) >= DOSSIER_SECTIONS.length - 1
            }
            onClick={() => {
              const idx = DOSSIER_SECTIONS.findIndex((s) => s.key === activeSection);
              if (idx < DOSSIER_SECTIONS.length - 1) setActiveSection(DOSSIER_SECTIONS[idx + 1].key);
            }}
            aria-label="Next Module"
          >
            &rsaquo;
          </button>
        </div>
      </div>

      <div className="row g-3 align-items-start">
        {/* Desktop / Laptop Left Dossier Navigation (Modules 03 - 21) */}
        <div className="col-lg-3 d-none d-lg-block">
          <Sidebar activeSection={activeSection} onSelect={setActiveSection} />
        </div>

        {/* Active Module Content */}
        <div className="col-lg-9">
          {activeSection === 'profile' ? (
            <div className="erp-card p-3 p-md-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 border-bottom pb-3 mb-3">
                <div>
                  <span
                    className="bit-pill mb-1"
                    style={{ backgroundColor: 'var(--bit-purple-soft)', color: 'var(--bit-purple)' }}
                  >
                    Module 03
                  </span>
                  <h4 className="fw-bold mb-0">Complete Student Profile</h4>
                </div>
                {student.register_no && (
                  <div className="text-sm-end">
                    <div className="small text-muted">Register No</div>
                    <span className="bit-pill" style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}>
                      {student.register_no}
                    </span>
                  </div>
                )}
              </div>

              {/* Student Photo Management Box (Mentor / Admin only) */}
              <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3 p-3 bg-light rounded-3 border mb-4">
                <div className="d-flex align-items-center gap-3">
                  {student.photo_url ? (
                    <img
                      src={resolvePhotoUrl(student.photo_url)}
                      alt={student.name}
                      className="rounded-circle object-fit-cover"
                      style={{
                        width: 92,
                        height: 92,
                        border: '3px solid #e2dcf9',
                        boxShadow: '0 2px 10px rgba(111, 66, 255, 0.14)',
                      }}
                    />
                  ) : (
                    <div
                      className="student-avatar"
                      style={{
                        width: 92,
                        height: 92,
                        fontSize: '1.8rem',
                        border: '3px solid #e2dcf9',
                      }}
                    >
                      {studentInitials}
                    </div>
                  )}
                  <div>
                    <div className="fw-bold text-dark">Student Photograph</div>
                    <small className="text-muted">JPG, PNG, or WEBP up to 2 MB</small>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="d-none"
                    onChange={handlePhotoUpload}
                  />
                  <button
                    type="button"
                    className="btn-bit-view"
                    disabled={photoBusy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {photoBusy ? 'Uploading...' : student.photo_url ? 'Change Photo' : 'Upload Photo'}
                  </button>
                  {student.photo_url && (
                    <button
                      type="button"
                      className="btn-bit-danger"
                      disabled={photoBusy}
                      onClick={handlePhotoRemove}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <CenterNotification message={photoMsg} onClose={() => setPhotoMsg('')} />
              {photoErr && <div className="alert alert-danger py-2 small">{photoErr}</div>}

              <div className="row g-4">
                {/* Left Column: 7 Student Fields */}
                <div className="col-md-6 d-flex flex-column gap-3">
                  <div>
                    <label className="form-label fw-semibold">Student Name</label>
                    <input type="text" className="form-control bg-light" value={student.name || ''} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Register Number</label>
                    <input type="text" className="form-control bg-light" value={student.register_no || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Department</label>
                    <input type="text" className="form-control bg-light" value={student.dept || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Batch</label>
                    <input type="text" className="form-control bg-light" value={student.batch || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Section</label>
                    <input type="text" className="form-control bg-light" value={student.section || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Student Email</label>
                    <input type="text" className="form-control bg-light" value={student.email || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Student Phone</label>
                    <input type="text" className="form-control bg-light" value={student.phone || '—'} readOnly />
                  </div>
                </div>

                {/* Right Column: 6 Parent, Mentoring & Address Fields */}
                <div className="col-md-6 d-flex flex-column gap-3">
                  <div>
                    <label className="form-label fw-semibold">Parent / Guardian Name</label>
                    <input type="text" className="form-control bg-light" value={student.parent_name || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Parent Phone</label>
                    <input type="text" className="form-control bg-light" value={student.parent_phone || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Blood Group</label>
                    <input type="text" className="form-control bg-light" value={student.blood_group || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Assigned Mentor</label>
                    <input type="text" className="form-control bg-light" value={student.mentor_name || '—'} readOnly />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Academic Year</label>
                    <input type="text" className="form-control bg-light" value={student.academic_year || '—'} readOnly />
                  </div>
                  <div className="d-flex flex-column flex-grow-1">
                    <label className="form-label fw-semibold">Residential Address</label>
                    <textarea
                      className="form-control bg-light flex-grow-1"
                      rows="4"
                      value={student.address || '—'}
                      readOnly
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : ActiveSectionComponent ? (
            <ActiveSectionComponent studentId={studentId} />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default StudentDossier;

