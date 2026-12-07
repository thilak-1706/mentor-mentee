import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const ArrearFollowup = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="arrears"
    moduleNumber="13"
    title="Student Arrear Follow-up Record"
    subtitle="Track backlog subjects, attempt counts, coaching plans, and closure status."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'subject_code', label: 'Subject Code' },
      { key: 'subject_name', label: 'Subject Name' },
      { key: 'attempts', label: 'Attempts' },
      { key: 'plan', label: 'Coaching Plan' },
      {
        key: 'followup_status',
        label: 'Status',
        render: (r) => renderStatusBadge(r.followup_status),
      },
    ]}
    fields={[
      { name: 'subject_code', label: 'Subject Code', type: 'text', required: true, placeholder: 'e.g. MA3354' },
      { name: 'subject_name', label: 'Subject Name', type: 'text', required: true },
      { name: 'attempts', label: 'Number of Attempts', type: 'number', required: true, min: 1, defaultValue: 1 },
      {
        name: 'followup_status',
        label: 'Follow-up Status',
        type: 'select',
        required: true,
        defaultValue: 'open',
        options: ['open', 'in_progress', 'closed'],
      },
      { name: 'plan', label: 'Coaching Plan', type: 'textarea', required: true, colClass: 'col-12' },
    ]}
  />
);

export default ArrearFollowup;

