import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const PeriodicalTests = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="periodical-tests"
    moduleNumber="07"
    title="Periodical Test Mark Report"
    subtitle="Internal CIA / periodical test marks with calculated percentages and mentor remarks."
    remarkOnlyField={{ sourceKey: 'mentor_remark', label: 'Mentor Remark' }}
    columns={[
      { key: 'test_name', label: 'Test Name' },
      { key: 'subject', label: 'Subject' },
      {
        key: 'marks',
        label: 'Marks',
        render: (r) => `${r.marks_obtained} / ${r.max_marks}`,
      },
      {
        key: 'percentage',
        label: 'Score %',
        render: (r) => (
          <span className={`badge ${r.percentage < 50 ? 'bg-danger' : 'bg-primary'}`}>
            {Number(r.percentage).toFixed(1)}%
          </span>
        ),
      },
      { key: 'mentor_remark', label: 'Mentor Remark' },
    ]}
  />
);

export default PeriodicalTests;

