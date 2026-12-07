import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const Scholarship = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="scholarships"
    moduleNumber="19"
    title="Scholarship / Financial Support Monitoring"
    subtitle="Track scholarship schemes, amounts, document verification status, and mentor notes."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'scheme_name', label: 'Scheme Name' },
      {
        key: 'amount',
        label: 'Amount',
        render: (r) => `₹${Number(r.amount).toLocaleString('en-IN')}`,
      },
      { key: 'period_label', label: 'Period' },
      {
        key: 'docs_status',
        label: 'Documents Status',
        render: (r) => renderStatusBadge(r.docs_status),
      },
      { key: 'mentor_note', label: 'Mentor Note' },
    ]}
    fields={[
      { name: 'scheme_name', label: 'Scheme Name', type: 'text', required: true },
      { name: 'amount', label: 'Amount (INR)', type: 'number', required: true, min: 0, step: '0.01', defaultValue: 0 },
      { name: 'period_label', label: 'Period Label', type: 'text', required: true, placeholder: 'e.g. 2025-2026' },
      {
        name: 'docs_status',
        label: 'Documents Status',
        type: 'select',
        required: true,
        defaultValue: 'Pending',
        options: ['Pending', 'Submitted', 'Verified'],
      },
      { name: 'mentor_note', label: 'Mentor Note', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default Scholarship;

