import React, { useEffect, useMemo, useState } from 'react';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';
import SearchInput from '../../components/SearchInput';
import { renderStatusBadge } from '../../components/statusBadge';

const StudentAchievements = () => {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAchievements = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getAchievements();
        setItems(res.data?.data || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load achievements.'));
      } finally {
        setLoading(false);
      }
    };
    loadAchievements();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.description || '').toLowerCase().includes(q) ||
        (a.achievement_date || '').toLowerCase().includes(q) ||
        (a.verification_status || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  if (loading) return <Loading message="Loading your achievements..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="erp-card p-3 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 border-bottom pb-3 mb-3">
        <div>
          <span className="badge text-bg-secondary mb-1">READ-ONLY</span>
          <h4 className="fw-bold mb-0 text-dark">My Achievements</h4>
        </div>
        <SearchInput
          size="sm"
          className="bit-search-responsive"
          placeholder="Search achievements..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-5 bg-light rounded border">
          <p className="text-muted mb-0">
            {items.length === 0
              ? 'No achievements recorded yet.'
              : 'No achievements matched your search.'}
          </p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table bit-table table-hover align-middle">
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Category / Level</th>
                <th>Description</th>
                <th>Verification</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="text-nowrap">{item.achievement_date}</td>
                  <td className="fw-semibold text-dark">{item.title}</td>
                  <td>{renderStatusBadge(item.category)}</td>
                  <td>{item.description || '—'}</td>
                  <td>{renderStatusBadge(item.verification_status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentAchievements;

