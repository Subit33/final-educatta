import React, { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherWorkspacePages.css';

const TeacherReports = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState({
    assigned_classes: 0,
    tracked_students: 0,
    attendance_average: null
  });
  const [reportRows, setReportRows] = useState([]);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/teachers/reports');
        setSummary(response.data?.summary || {
          assigned_classes: 0,
          tracked_students: 0,
          attendance_average: null
        });
        setReportRows(Array.isArray(response.data?.class_reports) ? response.data.class_reports : []);
      } catch (fetchError) {
        console.error('Error fetching teacher reports:', fetchError);
        setError(fetchError?.response?.data?.message || 'Unable to load reports right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const reportSummary = useMemo(() => ([
    { label: 'Assigned Classes', value: String(summary.assigned_classes ?? 0) },
    { label: 'Students Tracked', value: String(summary.tracked_students ?? 0) },
    { label: 'Attendance Avg (30d)', value: summary.attendance_average !== null ? `${summary.attendance_average}%` : 'No data' }
  ]), [summary]);

  const getPillTone = (value) => {
    const normalized = String(value || '').toLowerCase();
    if (normalized.includes('excellent') || normalized.includes('high') || normalized.includes('good')) {
      return 'good';
    }

    if (normalized.includes('developing') || normalized.includes('fair')) {
      return 'info';
    }

    return 'warn';
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="teacher-workspace-page">
      <header className="teacher-workspace-hero">
        <span className="teacher-workspace-eyebrow">Teacher Reports</span>
        <h1>Class Insights & Weekly Snapshot</h1>
        <p>Use this report space to review attendance trends, homework completion, and class behaviour summaries pulled from your weekly tracking records.</p>
      </header>

      <section className="teacher-workspace-metric-grid">
        {reportSummary.map((item) => (
          <article key={item.label} className="teacher-workspace-metric">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="teacher-workspace-section">
        <h2>Weekly Class Performance</h2>
        {error ? <p className="teacher-workspace-error">{error}</p> : null}
        <div className="teacher-workspace-table-wrap">
          <table className="teacher-workspace-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Attendance</th>
                <th>Homework</th>
                <th>Behaviour</th>
              </tr>
            </thead>
            <tbody>
              {reportRows.length === 0 ? (
                <tr>
                  <td colSpan={4}>No class tracking records yet. Start saving weekly records in My Classes to populate reports.</td>
                </tr>
              ) : (
                reportRows.map((row) => (
                  <tr key={row.class_id || row.class_name}>
                    <td>{row.class_name}</td>
                    <td>{row.attendance_percent !== null ? `${row.attendance_percent}%` : 'No data'}</td>
                    <td><span className={`teacher-workspace-pill ${getPillTone(row.homework_label)}`}>{row.homework_label}</span></td>
                    <td><span className={`teacher-workspace-pill ${getPillTone(row.behaviour_label)}`}>{row.behaviour_label}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default TeacherReports;
