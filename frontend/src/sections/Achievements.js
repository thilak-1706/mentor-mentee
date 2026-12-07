import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';
import { renderStatusBadge } from '../components/statusBadge';

const Achievements = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="achievements"
    moduleNumber="14"
    title="Student Achievement Record"
    subtitle="Co-curricular and extra-curricular awards across Department, College, and National levels."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'achievement_date', label: 'Date' },
      { key: 'title', label: 'Achievement Title' },
      {
        key: 'level',
        label: 'Level',
        render: (r) => renderStatusBadge(r.level),
      },
      { key: 'description', label: 'Description' },
    ]}
    fields={[
      { name: 'title', label: 'Achievement Title', type: 'text', required: true },
      { name: 'achievement_date', label: 'Achievement Date', type: 'date', required: true },
      {
        name: 'level',
        label: 'Level',
        type: 'select',
        required: true,
        defaultValue: 'Department',
        options: ['Department', 'College', 'National'],
      },
      { name: 'description', label: 'Description / Proof Note', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default Achievements;

