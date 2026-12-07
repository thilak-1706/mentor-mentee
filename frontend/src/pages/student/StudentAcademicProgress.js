import React, { useEffect, useState } from 'react';
import { extractErrorMessage, studentAPI } from '../../services/api';
import Loading from '../../components/Loading';
import { renderStatusBadge } from '../../components/statusBadge';

const StudentAcademicProgress = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProgress = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await studentAPI.getAcademicProgress();
        setData(res.data?.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load academic progress.'));
      } finally {
        setLoading(false);
      }
    };
    loadProgress();
  }, []);

  if (loading) return <Loading message="Loading academic progress..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return null;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Top Academic Summary Bar */}
      <div className="row g-3">
        <div className="col-md-4">
          <div className="student-kpi-card">
            <div className="small text-muted fw-bold text-uppercase">Average Attendance</div>
            <div className="fs-3 fw-bold mt-1" style={{ color: '#0f294d' }}>
              {data.overall_attendance !== null && data.overall_attendance !== undefined
                ? `${Number(data.overall_attendance).toFixed(2)}%`
                : 'N/A'}
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="student-kpi-card" style={{ borderTopColor: '#1d4ed8' }}>
            <div className="small text-muted fw-bold text-uppercase">Current CGPA</div>
            <div className="fs-3 fw-bold text-primary mt-1">
              {data.current_cgpa !== null && data.current_cgpa !== undefined
                ? Number(data.current_cgpa).toFixed(2)
                : 'N/A'}
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="student-kpi-card" style={{ borderTopColor: '#f59e0b' }}>
            <div className="small text-muted fw-bold text-uppercase">Total Arrear Records</div>
            <div className="fs-3 fw-bold text-dark mt-1">{data.arrears.length}</div>
          </div>
        </div>
      </div>

      {/* 1. Attendance Monitoring */}
      <div className="erp-card p-3 p-md-4">
        <h5 className="fw-bold text-dark mb-3">Attendance Monitoring</h5>
        {data.attendance.length === 0 ? (
          <p className="text-muted small mb-0">No attendance records available.</p>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Month / Year</th>
                  <th>Classes Attended / Held</th>
                  <th>Percentage</th>
                  <th>Mentor Remark</th>
                </tr>
              </thead>
              <tbody>
                {data.attendance.map((row) => (
                  <tr key={row.id} className={row.is_low_attendance ? 'table-danger' : ''}>
                    <td className="fw-semibold">
                      {row.month} {row.year}
                    </td>
                    <td>
                      {row.classes_attended} / {row.classes_held}
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div className="d-flex align-items-center gap-2">
                        <div className="progress flex-grow-1" style={{ height: 10 }}>
                          <div
                            className={`progress-bar ${row.is_low_attendance ? 'bg-danger' : 'bg-success'}`}
                            style={{ width: `${Math.min(100, row.percentage)}%` }}
                          />
                        </div>
                        <span className={`fw-bold small ${row.is_low_attendance ? 'text-danger' : 'text-success'}`}>
                          {Number(row.percentage).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td>{row.remark || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Periodical Test Marks */}
      <div className="erp-card p-3 p-md-4">
        <h5 className="fw-bold text-dark mb-3">Periodical Test Marks</h5>
        {data.periodical_tests.length === 0 ? (
          <p className="text-muted small mb-0">No periodical test marks available.</p>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Subject</th>
                  <th>Marks</th>
                  <th>Score %</th>
                  <th>Mentor Remark</th>
                </tr>
              </thead>
              <tbody>
                {data.periodical_tests.map((row) => (
                  <tr key={row.id}>
                    <td className="fw-semibold">{row.test_name}</td>
                    <td>{row.subject}</td>
                    <td>
                      {row.marks_obtained} / {row.max_marks}
                    </td>
                    <td>
                      <span
                        className="bit-pill"
                        style={{
                          backgroundColor: row.percentage < 50 ? '#ef4444' : '#0f294d',
                          color: '#fff',
                        }}
                      >
                        {Number(row.percentage).toFixed(1)}%
                      </span>
                    </td>
                    <td>{row.mentor_remark || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Semester Results & CGPA */}
      <div className="erp-card p-3 p-md-4">
        <h5 className="fw-bold text-dark mb-3">Semester Result Analysis</h5>
        {data.semester_results.length === 0 ? (
          <p className="text-muted small mb-0">No semester results recorded yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Semester</th>
                  <th>GPA</th>
                  <th>CGPA</th>
                  <th>Failed Subjects</th>
                  <th>Mentor Analysis Note</th>
                </tr>
              </thead>
              <tbody>
                {data.semester_results.map((row) => (
                  <tr key={row.id}>
                    <td className="fw-bold">Semester {row.semester}</td>
                    <td>{Number(row.gpa).toFixed(2)}</td>
                    <td className="fw-bold text-primary">{Number(row.cgpa).toFixed(2)}</td>
                    <td>
                      <span
                        className="bit-pill"
                        style={{
                          backgroundColor: row.subjects_failed > 0 ? '#ef4444' : '#16a34a',
                          color: '#fff',
                        }}
                      >
                        {row.subjects_failed}
                      </span>
                    </td>
                    <td>{row.analysis_note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Arrear Summary */}
      <div className="erp-card p-3 p-md-4">
        <h5 className="fw-bold text-dark mb-3">Arrear Follow-up Summary</h5>
        {data.arrears.length === 0 ? (
          <p className="text-muted small mb-0">No arrear records found.</p>
        ) : (
          <div className="table-responsive">
            <table className="table bit-table table-hover align-middle">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th>Attempts</th>
                  <th>Coaching Plan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.arrears.map((row) => (
                  <tr key={row.id}>
                    <td className="fw-bold">{row.subject_code}</td>
                    <td>{row.subject_name}</td>
                    <td>{row.attempts}</td>
                    <td>{row.plan}</td>
                    <td>{renderStatusBadge(row.followup_status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. PS & RP Support Progress */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="erp-card p-3 p-md-4 h-100">
            <h5 className="fw-bold text-dark mb-3">PS Skill Support Progress</h5>
            {data.ps_progress.length === 0 ? (
              <p className="text-muted small mb-0">No PS skill progress records available.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {data.ps_progress.map((ps) => (
                  <div key={ps.id} className="border rounded-3 p-3 bg-light">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="text-dark">{ps.skill_area}</strong>
                      <span className="fw-bold text-primary">{ps.progress_percent}%</span>
                    </div>
                    <div className="small text-muted mb-2">{ps.target}</div>
                    <div className="progress mb-2" style={{ height: 10 }}>
                      <div
                        className="progress-bar"
                        style={{ width: `${ps.progress_percent}%`, backgroundColor: '#0f294d' }}
                      />
                    </div>
                    {ps.remark && <div className="small text-muted">Remark: {ps.remark}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="erp-card p-3 p-md-4 h-100">
            <h5 className="fw-bold text-dark mb-3">RP Reward Points Summary</h5>
            {data.rp_progress.length === 0 ? (
              <p className="text-muted small mb-0">No reward point records available.</p>
            ) : (
              <div className="table-responsive">
                <table className="table bit-table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Earned</th>
                      <th>Redeemed</th>
                      <th>Balance</th>
                      <th>Mentor Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rp_progress.map((rp) => (
                      <tr key={rp.id}>
                        <td className="fw-semibold">{rp.period_label}</td>
                        <td className="text-success fw-bold">+{rp.points_earned}</td>
                        <td>{rp.points_redeemed}</td>
                        <td className="fw-bold">{rp.points_earned - rp.points_redeemed}</td>
                        <td className="small">{rp.mentor_note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentAcademicProgress;

