import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const CareerGoals = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="career-goals"
    moduleNumber="20"
    title="Career Goal Tracking"
    subtitle="Set target career tracks (Job, Higher Studies, Government Job), milestones, and goal status."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      {
        key: 'goal_type',
        label: 'Goal Type',
        render: (r) => <span className="badge bg-primary-subtle text-primary border">{r.goal_type}</span>,
      },
      { key: 'description', label: 'Description' },
      { key: 'target_date', label: 'Target Date' },
      { key: 'milestone', label: 'Milestone' },
      {
        key: 'goal_status',
        label: 'Status',
        render: (r) => renderStatusBadge(r.goal_status),
      },
    ]}
    fields={[
      {
        name: 'goal_type',
        label: 'Goal Type',
        type: 'select',
        required: true,
        defaultValue: 'Job',
        options: ['Job', 'Higher Studies', 'Government Job'],
      },
      {
        name: 'goal_status',
        label: 'Goal Status',
        type: 'select',
        required: true,
        defaultValue: 'planned',
        options: ['planned', 'in_progress', 'achieved', 'dropped'],
      },
      { name: 'target_date', label: 'Target Date', type: 'date' },
      { name: 'description', label: 'Goal Description', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'milestone', label: 'Key Milestone', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default CareerGoals;

