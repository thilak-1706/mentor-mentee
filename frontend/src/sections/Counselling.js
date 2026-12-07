import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const Counselling = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="counselling"
    moduleNumber="09"
    title="Counselling Record"
    subtitle="Maintain confidential 1-on-1 mentoring discussions and follow-up actions."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'counsel_date', label: 'Date' },
      {
        key: 'category',
        label: 'Category',
        render: (r) => <span className="badge bg-info-subtle text-dark border">{r.category}</span>,
      },
      { key: 'notes', label: 'Discussion Notes' },
      { key: 'followup_action', label: 'Follow-up Action' },
    ]}
    fields={[
      { name: 'counsel_date', label: 'Counselling Date', type: 'date', required: true },
      {
        name: 'category',
        label: 'Category',
        type: 'text',
        required: true,
        placeholder: 'e.g. Academic Planning, Attendance Warning, Career Guidance',
      },
      { name: 'notes', label: 'Discussion Notes', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'followup_action', label: 'Follow-up Action', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default Counselling;

