import React from 'react';

export const DOSSIER_SECTIONS = [
  { key: 'profile', num: '03', label: 'Student Profile' },
  { key: 'attendance', num: '04', label: 'Attendance Monitoring' },
  { key: 'ps-progress', num: '05', label: 'PS Skill Progress' },
  { key: 'rp-progress', num: '06', label: 'RP Reward Points' },
  { key: 'periodical-tests', num: '07', label: 'Periodical Test Marks' },
  { key: 'slow-learners', num: '08', label: 'Slow Learner Support' },
  { key: 'counselling', num: '09', label: 'Counselling Record' },
  { key: 'parent-communications', num: '10', label: 'Parent Communication' },
  { key: 'parental-visits', num: '11', label: 'Parental Visits' },
  { key: 'semester-results', num: '12', label: 'Semester Result Analysis' },
  { key: 'arrears', num: '13', label: 'Arrear Follow-up' },
  { key: 'achievements', num: '14', label: 'Achievements' },
  { key: 'internship-placement', num: '15', label: 'Internship & Placement' },
  { key: 'meeting-minutes', num: '16', label: 'Mentor Meeting Minutes' },
  { key: 'dress-code', num: '17', label: 'Dress Code Follow-up' },
  { key: 'discipline', num: '18', label: 'Discipline Monitoring' },
  { key: 'scholarships', num: '19', label: 'Scholarships & Aid' },
  { key: 'career-goals', num: '20', label: 'Career Goal Tracking' },
  { key: 'development-plan', num: '21', label: 'Development Plan' },
];

const Sidebar = ({ activeSection, onSelect }) => {
  return (
    <div className="erp-card p-3 dossier-sidebar">
      <div className="text-center pb-2 border-bottom mb-2">
        <span className="fw-bold small" style={{ color: 'var(--bit-purple)', letterSpacing: '0.02em' }}>
          Student Comprehensive Record
        </span>
      </div>

      <div className="d-flex flex-column" style={{ gap: '3px' }}>
        {DOSSIER_SECTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`dossier-nav-item ${activeSection === item.key ? 'active' : ''}`}
            onClick={() => onSelect(item.key)}
          >
            <span className="dossier-nav-num">{item.num}</span>
            <span className="text-truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
