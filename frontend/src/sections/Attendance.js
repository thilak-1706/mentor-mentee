import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const Attendance = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="attendance"
    moduleNumber="04"
    title="Attendance Monitoring Record"
    subtitle="Monthly attendance summary. Records below 75% are highlighted automatically; mentors can update remarks."
    remarkOnlyField={{ sourceKey: 'remark', label: 'Mentor Remark' }}
    getRowClassName={(row) => (row.percentage < 75 ? 'table-danger' : '')}
    columns={[
      {
        key: 'period',
        label: 'Month / Year',
        render: (r) => `${r.month} ${r.year}`,
      },
      {
        key: 'classes',
        label: 'Classes Attended / Held',
        render: (r) => `${r.classes_attended} / ${r.classes_held}`,
      },
      {
        key: 'percentage',
        label: 'Attendance %',
        render: (r) => (
          <span className={`badge ${r.percentage < 75 ? 'bg-danger' : 'bg-success'}`}>
            {Number(r.percentage).toFixed(2)}% {r.percentage < 75 ? '(Low)' : ''}
          </span>
        ),
      },
      { key: 'remark', label: 'Mentor Remark' },
    ]}
  />
);

export default Attendance;

