import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const SkillProgress = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="ps-progress"
    moduleNumber="05"
    title="Personalized Skill (PS) Support Progress"
    subtitle="Tracks technical/aptitude skill goals, support provided, and mentor remarks."
    remarkOnlyField={{ sourceKey: 'remark', label: 'Mentor Remark' }}
    columns={[
      { key: 'skill_area', label: 'Skill Area' },
      { key: 'target', label: 'Target' },
      {
        key: 'progress_percent',
        label: 'Progress',
        render: (r) => (
          <div style={{ minWidth: 120 }}>
            <div className="progress" style={{ height: 14 }}>
              <div
                className="progress-bar bg-primary"
                role="progressbar"
                style={{ width: `${r.progress_percent}%` }}
              >
                {r.progress_percent}%
              </div>
            </div>
          </div>
        ),
      },
      { key: 'support_given', label: 'Support Given' },
      { key: 'remark', label: 'Mentor Remark' },
    ]}
  />
);

export default SkillProgress;

