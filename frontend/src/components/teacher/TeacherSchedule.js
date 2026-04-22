import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherWorkspacePages.css';

const TeacherSchedule = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scheduleRows, setScheduleRows] = useState([]);

  useEffect(() => {
    const fetchSchedule = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/teachers/schedule');
        setScheduleRows(Array.isArray(response.data?.schedule) ? response.data.schedule : []);
      } catch (fetchError) {
        console.error('Error fetching teacher schedule:', fetchError);
        setError(fetchError?.response?.data?.message || 'Unable to load schedule right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchSchedule();
  }, []);

  const formatDay = (dayValue) => {
    const value = String(dayValue || '').trim();
    if (!value) return 'TBA';
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const formatTime = (timeValue) => {
    const value = String(timeValue || '').trim();
    if (!value) return 'TBA';

    const [hoursRaw, minutesRaw] = value.split(':');
    const hours = Number(hoursRaw);
    const minutes = Number(minutesRaw);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
      return value;
    }

    const period = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    const minutesPadded = String(minutes).padStart(2, '0');
    return `${hour12}:${minutesPadded} ${period}`;
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="teacher-workspace-page">
      <header className="teacher-workspace-hero">
        <span className="teacher-workspace-eyebrow">Schedule</span>
        <h1>Teaching Schedule</h1>
        <p>View your teaching timetable, upcoming sessions, and class timing blocks in a single schedule hub.</p>
      </header>

      <section className="teacher-workspace-section">
        <h2>Upcoming Sessions</h2>
        {error ? <p className="teacher-workspace-error">{error}</p> : null}
        <div className="teacher-workspace-table-wrap">
          <table className="teacher-workspace-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Class</th>
                <th>Time</th>
                <th>Location</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {scheduleRows.length === 0 ? (
                <tr>
                  <td colSpan={5}>No schedule has been published for your classes yet.</td>
                </tr>
              ) : (
                scheduleRows.map((session) => (
                  <tr key={session.schedule_id}>
                    <td>{formatDay(session.day)}</td>
                    <td>{session.class_name}</td>
                    <td>{formatTime(session.start_time)} - {formatTime(session.end_time)}</td>
                    <td>{session.room || session.campus || 'TBA'}</td>
                    <td>
                      <span className={`teacher-workspace-pill ${session.status === 'confirmed' ? 'good' : 'info'}`}>
                        {session.status === 'confirmed' ? 'Confirmed' : 'Scheduled'}
                      </span>
                    </td>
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

export default TeacherSchedule;
