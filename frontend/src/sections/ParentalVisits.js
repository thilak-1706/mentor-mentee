import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const ParentalVisits = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="parental-visits"
    moduleNumber="11"
    title="Parental Visit to College"
    subtitle="Record campus visits by parents or guardians, visit purpose, and mentor remarks."
    allowCreate
    allowEdit
    allowDelete
    columns={[
      { key: 'visit_date', label: 'Visit Date' },
      { key: 'visitor_name', label: 'Visitor Name' },
      { key: 'relation', label: 'Relationship' },
      { key: 'purpose', label: 'Purpose' },
      { key: 'remarks', label: 'Remarks' },
    ]}
    fields={[
      { name: 'visit_date', label: 'Visit Date', type: 'date', required: true },
      { name: 'visitor_name', label: 'Visitor Name', type: 'text', required: true },
      { name: 'relation', label: 'Relationship', type: 'text', required: true, placeholder: 'Father / Mother / Guardian' },
      { name: 'purpose', label: 'Purpose', type: 'textarea', required: true, colClass: 'col-12' },
      { name: 'remarks', label: 'Remarks', type: 'textarea', colClass: 'col-12' },
    ]}
  />
);

export default ParentalVisits;

