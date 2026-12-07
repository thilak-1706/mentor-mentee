import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const MeetingMinutes = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="meeting-minutes"
    moduleNumber="16"
    title="Mentor Meeting Minutes Record"
    subtitle="Record structured meeting agendas, minutes, and next action items."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'meeting_date', label: 'Meeting Date' },
      { key: 'agenda', label: 'Agenda' },
      { key: 'minutes', label: 'Minutes' },
      { key: 'next_action', label: 'Next Action' },
    ]}
    fields={[
      { name: 'meeting_date', label: 'Meeting Date', type: 'date', required: true },
      { name: 'agenda', label: 'Agenda', type: 'text', required: true },
      { name: 'minutes', label: 'Minutes', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'next_action', label: 'Next Action', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default MeetingMinutes;

