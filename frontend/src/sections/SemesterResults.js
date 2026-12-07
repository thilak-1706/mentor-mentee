import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const SemesterResults = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="semester-results"
    moduleNumber="12"
    title="Semester Result Analysis"
    subtitle="Semester GPA, CGPA, failed subject counts, and mentor academic analysis notes."
    remarkOnlyField={{ sourceKey: 'analysis_note', label: 'Mentor Analysis Note' }}
    columns={[
      {
        key: 'semester',
        label: 'Semester',
        render: (r) => <strong>Sem {r.semester}</strong>,
      },
      {
        key: 'gpa',
        label: 'GPA',
        render: (r) => Number(r.gpa).toFixed(2),
      },
      {
        key: 'cgpa',
        label: 'CGPA',
        render: (r) => <strong>{Number(r.cgpa).toFixed(2)}</strong>,
      },
      {
        key: 'subjects_failed',
        label: 'Failed Subjects',
        render: (r) => (
          <span className={`badge ${r.subjects_failed > 0 ? 'bg-danger' : 'bg-success'}`}>
            {r.subjects_failed}
          </span>
        ),
      },
      { key: 'analysis_note', label: 'Analysis Note' },
    ]}
  />
);

export default SemesterResults;

