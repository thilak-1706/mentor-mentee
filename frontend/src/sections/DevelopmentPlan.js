import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const DevelopmentPlan = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="development-plan"
    moduleNumber="21"
    title="Student Development Plan"
    subtitle="Actionable student roadmap items with target dates, completion %, and status tracking."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'title', label: 'Title' },
      { key: 'description', label: 'Description' },
      { key: 'target_date', label: 'Target Date' },
      {
        key: 'progress_percent',
        label: 'Progress',
        render: (r) => (
          <div style={{ minWidth: 110 }}>
            <div className="progress" style={{ height: 14 }}>
              <div
                className={`progress-bar ${r.progress_percent === 100 ? 'bg-success' : 'bg-info'}`}
                role="progressbar"
                style={{ width: `${r.progress_percent}%` }}
              >
                {r.progress_percent}%
              </div>
            </div>
          </div>
        ),
      },
      {
        key: 'plan_status',
        label: 'Status',
        render: (r) => renderStatusBadge(r.plan_status),
      },
    ]}
    fields={[
      { name: 'title', label: 'Plan Title', type: 'text', required: true },
      { name: 'target_date', label: 'Target Date', type: 'date' },
      {
        name: 'progress_percent',
        label: 'Progress (%)',
        type: 'number',
        required: true,
        min: 0,
        max: 100,
        defaultValue: 0,
      },
      {
        name: 'plan_status',
        label: 'Plan Status',
        type: 'select',
        required: true,
        defaultValue: 'planned',
        options: ['planned', 'in_progress', 'achieved', 'dropped'],
      },
      { name: 'description', label: 'Description', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default DevelopmentPlan;

