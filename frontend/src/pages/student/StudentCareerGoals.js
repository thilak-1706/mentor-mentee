import React, { useEffect, useState } from 'react';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';
import { renderStatusBadge } from '../../components/statusBadge';

const StudentCareerGoals = () => {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadGoals = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getCareerGoals();
        setGoals(res.data?.data || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load career goals.'));
      } finally {
        setLoading(false);
      }
    };
    loadGoals();
  }, []);

  if (loading) return <Loading message="Loading your career goals..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="erp-card p-3 p-md-4">
      <div className="border-bottom pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <span className="badge text-bg-secondary mb-1">READ-ONLY</span>
          <h4 className="fw-bold mb-0 text-dark">My Career Goals</h4>
        </div>
        <span className="badge px-3 py-2" style={{ backgroundColor: '#0f294d' }}>
          {goals.length} Goals
        </span>
      </div>

      {goals.length === 0 ? (
        <div className="text-center py-5 bg-light rounded border">
          <p className="text-muted mb-0">No career goals set by your mentor yet.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table bit-table table-hover align-middle">
            <thead>
              <tr>
                <th>Goal Track</th>
                <th>Description / Target Role</th>
                <th>Milestones &amp; Skills</th>
                <th>Target Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {goals.map((g) => (
                <tr key={g.id}>
                  <td>
                    <span className="bit-pill" style={{ backgroundColor: '#0f294d', color: '#fff' }}>
                      {g.goal_type}
                    </span>
                  </td>
                  <td className="fw-semibold text-dark">{g.description}</td>
                  <td>{g.milestone || '—'}</td>
                  <td className="text-nowrap">{g.target_date || '—'}</td>
                  <td>{renderStatusBadge(g.goal_status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentCareerGoals;

