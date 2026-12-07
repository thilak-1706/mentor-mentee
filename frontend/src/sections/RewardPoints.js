import React from 'react';
import DossierSectionShell from '../components/DossierSectionShell';

const RewardPoints = ({ studentId }) => (
  <DossierSectionShell
    studentId={studentId}
    sectionSlug="rp-progress"
    moduleNumber="06"
    title="Reward and Point (RP) Support Progress"
    subtitle="Semester-wise reward points earned, redeemed, and mentor follow-up notes."
    remarkOnlyField={{ sourceKey: 'mentor_note', label: 'Mentor Note' }}
    columns={[
      { key: 'period_label', label: 'Period' },
      {
        key: 'points_earned',
        label: 'Points Earned',
        render: (r) => <span className="badge bg-success-subtle text-success border">+{r.points_earned}</span>,
      },
      {
        key: 'points_redeemed',
        label: 'Points Redeemed',
        render: (r) => <span className="badge bg-secondary-subtle text-dark border">{r.points_redeemed}</span>,
      },
      {
        key: 'balance',
        label: 'Net Balance',
        render: (r) => <strong>{r.points_earned - r.points_redeemed}</strong>,
      },
      { key: 'mentor_note', label: 'Mentor Note' },
    ]}
  />
);

export default RewardPoints;

