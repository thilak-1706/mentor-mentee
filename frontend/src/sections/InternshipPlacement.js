import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const InternshipPlacement = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="internship-placement"
    moduleNumber="15"
    title="Internship / Placement Details"
    subtitle="Track company applications, ongoing internships, and completed offers."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'company', label: 'Company' },
      { key: 'role_title', label: 'Role Title' },
      { key: 'start_date', label: 'Start Date' },
      { key: 'end_date', label: 'End Date' },
      {
        key: 'placement_status',
        label: 'Status',
        render: (r) => renderStatusBadge(r.placement_status),
      },
    ]}
    fields={[
      { name: 'company', label: 'Company', type: 'text', required: true },
      { name: 'role_title', label: 'Role Title', type: 'text', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'end_date', label: 'End Date', type: 'date' },
      {
        name: 'placement_status',
        label: 'Placement Status',
        type: 'select',
        required: true,
        defaultValue: 'Applied',
        options: ['Applied', 'Joined', 'Completed'],
      },
    ]}
  />
);

export default InternshipPlacement;

