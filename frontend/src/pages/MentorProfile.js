import React, { useEffect, useState } from 'react';
import { extractErrorMessage, mentorAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import CenterNotification from '../components/CenterNotification';

const MentorProfile = () => {
  const { setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    dept: '',
    designation: '',
    cabin: '',
    phone: '',
    bio: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await mentorAPI.getProfile();
        const p = res.data.data;
        setProfile(p);
        setForm({
          name: p.name || '',
          dept: p.dept || '',
          designation: p.designation || '',
          cabin: p.cabin || '',
          phone: p.phone || '',
          bio: p.bio || '',
        });
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load mentor profile.'));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const res = await mentorAPI.updateProfile(form);
      const updated = res.data.data;
      setProfile(updated);
      setSuccess('Mentor profile updated successfully.');
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, name: updated.name, dept: updated.dept };
        localStorage.setItem('mm_user', JSON.stringify(next));
        return next;
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update mentor profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading message="Loading mentor profile..." />;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <div className="erp-card p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 border-bottom pb-3 mb-3">
            <div>
              <span
                className="bit-pill mb-1"
                style={{ backgroundColor: 'var(--bit-purple-soft)', color: 'var(--bit-purple)' }}
              >
                Module 01
              </span>
              <h4 className="fw-bold mb-0">Mentor Details &amp; Profile</h4>
            </div>
            {profile && (
              <div className="text-end">
                <div className="small text-muted">Active Mentees</div>
                <span className="bit-pill fs-6" style={{ backgroundColor: 'var(--bit-purple)', color: '#fff' }}>
                  {profile.mentee_count}
                </span>
              </div>
            )}
          </div>

          <CenterNotification message={success} onClose={() => setSuccess('')} />
          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Mentor ID</label>
                <input type="text" className="form-control" value={profile?.user_id || ''} disabled />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Email</label>
                <input type="text" className="form-control" value={profile?.email || ''} disabled />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Full Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Department *</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.dept}
                  onChange={(e) => setForm({ ...form, dept: e.target.value })}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Designation *</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Cabin Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.cabin}
                  onChange={(e) => setForm({ ...form, cabin: e.target.value })}
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Phone</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Faculty Bio / Mentoring Focus</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-4 d-flex justify-content-end">
              <button type="submit" className="btn btn-bit-purple px-4" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default MentorProfile;
