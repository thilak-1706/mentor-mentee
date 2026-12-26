import React, { useEffect, useState } from 'react';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';
import { renderStatusBadge } from '../../components/statusBadge';

const StudentDevelopmentPlan = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadPlans = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getDevelopmentPlan();
        setPlans(res.data?.data || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load development plan.'));
      } finally {
        setLoading(false);
      }
    };
    loadPlans();
  }, []);

  if (loading) return <Loading message="Loading your development plan..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="erp-card p-3 p-md-4">
      <div className="border-bottom pb-3 mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <span className="badge text-bg-secondary mb-1">READ-ONLY</span>
          <h4 className="fw-bold mb-0 text-dark">My Development Plan</h4>
        </div>
        <span className="badge px-3 py-2" style={{ backgroundColor: '#0f294d' }}>
          {plans.length} Items
        </span>
      </div>

      {plans.length === 0 ? (
        <div className="text-center py-5 bg-light rounded border">
          <p className="text-muted mb-0">No development plan items assigned yet.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table bit-table table-hover align-middle">
            <thead>
              <tr>
                <th>Activity / Title</th>
                <th>Skill / Description</th>
                <th>Target Date</th>
                <th>Progress</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id}>
                  <td className="fw-semibold text-dark">{p.title}</td>
                  <td>{p.description || '—'}</td>
                  <td className="text-nowrap">{p.target_date || '—'}</td>
                  <td style={{ minWidth: 150 }}>
                    <div className="d-flex align-items-center gap-2">
                      <div className="progress flex-grow-1" style={{ height: 10 }}>
                        <div
                          className={`progress-bar ${p.progress_percent === 100 ? 'bg-success' : ''}`}
                          style={{
                            width: `${p.progress_percent}%`,
                            backgroundColor: p.progress_percent === 100 ? undefined : '#0f294d',
                          }}
                        />
                      </div>
                      <span className="small fw-bold">{p.progress_percent}%</span>
                    </div>
                  </td>
                  <td>{renderStatusBadge(p.plan_status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentDevelopmentPlan;

