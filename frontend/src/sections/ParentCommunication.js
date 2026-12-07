import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const ParentCommunication = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="parent-communications"
    moduleNumber="10"
    title="Parent Communication Record"
    subtitle="Log parent calls, SMS notifications, and meetings with outcomes."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'contact_date', label: 'Contact Date' },
      {
        key: 'mode',
        label: 'Mode',
        render: (r) => <span className="badge bg-primary-subtle text-primary border">{r.mode}</span>,
      },
      { key: 'summary', label: 'Summary' },
      { key: 'outcome', label: 'Outcome' },
    ]}
    fields={[
      { name: 'contact_date', label: 'Contact Date', type: 'date', required: true },
      {
        name: 'mode',
        label: 'Communication Mode',
        type: 'select',
        required: true,
        defaultValue: 'Call',
        options: ['Call', 'SMS', 'Meeting'],
      },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'outcome', label: 'Outcome', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default ParentCommunication;

