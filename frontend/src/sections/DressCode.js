import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const DressCode = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="dress-code"
    moduleNumber="17"
    title="Student Dress Code / Attire Follow-up"
    subtitle="Log attire/ID card observations, corrective guidance, and closure status."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'incident_date', label: 'Incident Date' },
      { key: 'observation', label: 'Observation' },
      { key: 'action_taken', label: 'Action Taken' },
      {
        key: 'followup_status',
        label: 'Status',
        render: (r) => renderStatusBadge(r.followup_status),
      },
    ]}
    fields={[
      { name: 'incident_date', label: 'Incident Date', type: 'date', required: true },
      {
        name: 'followup_status',
        label: 'Follow-up Status',
        type: 'select',
        required: true,
        defaultValue: 'open',
        options: ['open', 'in_progress', 'closed'],
      },
      { name: 'observation', label: 'Observation', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'action_taken', label: 'Action Taken', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default DressCode;

