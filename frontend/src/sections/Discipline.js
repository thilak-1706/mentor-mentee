import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const Discipline = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="discipline"
    moduleNumber="18"
    title="Student Discipline Monitoring Record"
    subtitle="Monitor conduct incidents, severity levels, corrective actions, and closure."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'incident_date', label: 'Incident Date' },
      {
        key: 'severity',
        label: 'Severity',
        render: (r) => renderStatusBadge(r.severity),
      },
      { key: 'description', label: 'Description' },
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
        name: 'severity',
        label: 'Severity',
        type: 'select',
        required: true,
        defaultValue: 'Low',
        options: ['Low', 'Medium', 'High'],
      },
      {
        name: 'followup_status',
        label: 'Follow-up Status',
        type: 'select',
        required: true,
        defaultValue: 'open',
        options: ['open', 'in_progress', 'closed'],
      },
      { name: 'description', label: 'Description', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'action_taken', label: 'Action Taken', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default Discipline;

