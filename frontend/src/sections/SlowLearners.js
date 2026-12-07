import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const SlowLearners = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="slow-learners"
    moduleNumber="08"
    title="Slow Learner Identification"
    subtitle="Identify academic support needs, maintain coaching plans, and track review status."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'identification_date', label: 'Identified On' },
      { key: 'reason', label: 'Reason' },
      { key: 'support_plan', label: 'Support Plan' },
      { key: 'review_date', label: 'Review Date' },
      {
        key: 'record_status',
        label: 'Status',
        render: (r) => renderStatusBadge(r.record_status),
      },
    ]}
    fields={[
      { name: 'identification_date', label: 'Identification Date', type: 'date', required: true },
      { name: 'review_date', label: 'Review Date', type: 'date' },
      {
        name: 'record_status',
        label: 'Record Status',
        type: 'select',
        required: true,
        defaultValue: 'open',
        options: ['open', 'in_progress', 'closed'],
      },
      { name: 'reason', label: 'Reason', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'support_plan', label: 'Support Plan', type: 'textarea', required: true, colClass: 'col-12' },
    ]}
  />
);

export default SlowLearners;

