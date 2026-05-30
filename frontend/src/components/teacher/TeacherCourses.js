import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherCourses.css';

const TeacherCourses = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [expandedCourses, setExpandedCourses] = useState({});
  const [sessionDates, setSessionDates] = useState({});
  const [classRecords, setClassRecords] = useState({});
  const [loadingClassRecords, setLoadingClassRecords] = useState({});
  const [savingClassRecords, setSavingClassRecords] = useState({});
  const navigate = useNavigate();
  const { logout } = useAuth();

  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await api.get('/teachers/courses');
      setCourses(response.data);
    } catch (error) {
      console.error('Error fetching courses:', error);
      setError('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/login', { replace: true });
    } finally {
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const toggleCourse = (courseId) => {
    setExpandedCourses((current) => ({
      ...current,
      [courseId]: !current[courseId]
    }));
  };

  const getSessionDateForClass = (classId) => sessionDates[classId] || today;

  const buildDefaultRecords = (students = []) => students.map((student) => ({
    student_id: student.student_id,
    enrollment_id: student.enrollment_id,
    student_code: student.student_code,
    first_name: student.first_name,
    last_name: student.last_name,
    email: student.email,
    enrollment_status: student.enrollment_status,
    attendance_status: 'present',
    homework_status: 'not_set',
    behaviour_status: 'good',
    notes: ''
  }));

  const loadClassRecords = async (classItem, targetDate = getSessionDateForClass(classItem.id)) => {
    setLoadingClassRecords((current) => ({ ...current, [classItem.id]: true }));

    try {
      const response = await api.get(`/teachers/classes/${classItem.id}/session-records`, {
        params: { date: targetDate }
      });

      setClassRecords((current) => ({
        ...current,
        [classItem.id]: response.data.records || buildDefaultRecords(classItem.students)
      }));
      setSessionDates((current) => ({ ...current, [classItem.id]: targetDate }));
    } catch (loadError) {
      console.error('Error loading class records:', loadError);
      const fallback = buildDefaultRecords(classItem.students);
      setClassRecords((current) => ({ ...current, [classItem.id]: fallback }));
      setSessionDates((current) => ({ ...current, [classItem.id]: targetDate }));
      toast.error(loadError?.response?.data?.message || 'Unable to load session records.');
    } finally {
      setLoadingClassRecords((current) => ({ ...current, [classItem.id]: false }));
    }
  };

  const toggleCourseWithLoad = async (course) => {
    const nextExpanded = !expandedCourses[course.id];
    toggleCourse(course.id);

    if (!nextExpanded) {
      return;
    }

    for (const classItem of course.classes || []) {
      if (!classRecords[classItem.id]) {
        await loadClassRecords(classItem, getSessionDateForClass(classItem.id));
      }
    }
  };

  const handleSessionDateChange = async (classItem, nextDate) => {
    setSessionDates((current) => ({ ...current, [classItem.id]: nextDate }));
    await loadClassRecords(classItem, nextDate);
  };

  const updateStudentRecord = (classId, studentId, field, value) => {
    setClassRecords((current) => ({
      ...current,
      [classId]: (current[classId] || []).map((record) => (
        Number(record.student_id) === Number(studentId)
          ? { ...record, [field]: value }
          : record
      ))
    }));
  };

  const saveClassRecords = async (classId) => {
    const date = getSessionDateForClass(classId);
    const records = classRecords[classId] || [];

    setSavingClassRecords((current) => ({ ...current, [classId]: true }));

    try {
      await api.post(`/teachers/classes/${classId}/session-records`, {
        date,
        records: records.map((record) => ({
          student_id: record.student_id,
          attendance_status: record.attendance_status,
          homework_status: record.homework_status,
          behaviour_status: record.behaviour_status,
          notes: record.notes
        }))
      });

      toast.success('Weekly class records saved.');
    } catch (saveError) {
      console.error('Error saving class records:', saveError);
      toast.error(saveError?.response?.data?.message || 'Unable to save class records.');
    } finally {
      setSavingClassRecords((current) => ({ ...current, [classId]: false }));
    }
  };

  const formatDate = (value) => {
    if (!value) return 'TBA';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return 'TBA';
    return parsed.toLocaleDateString('en-AU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (value) => {
    if (!value) return 'TBA';
    const [hours = '00', minutes = '00'] = String(value).split(':');
    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);
    return date.toLocaleTimeString('en-AU', {
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const formatDay = (value) => {
    if (!value) return 'Day TBA';
    return String(value)
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ');
  };

  const formatLevel = (value) => {
    if (!value) return 'Level TBA';

    const normalized = String(value).trim().replace(/[_-]+/g, ' ');
    if (/^\d{1,2}$/.test(normalized)) {
      return `Year ${normalized}`;
    }

    const yearMatch = normalized.match(/^year\s*(\d{1,2})$/i);
    if (yearMatch) {
      return `Year ${yearMatch[1]}`;
    }

    return normalized
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ');
  };

  const renderLogoutModal = () => (
    showLogoutModal ? (
      <div className="logout-modal" onClick={cancelLogout}>
        <div className="logout-modal-content" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="logout-modal-close" onClick={cancelLogout} aria-label="Close logout modal">
            ×
          </button>
          <div className="logout-modal-icon-shell">
            <span className="logout-modal-icon">↗</span>
          </div>
          <div className="logout-modal-badge">Teacher Portal</div>
          <h3>Ready to sign out?</h3>
          <p>We will keep your milestones, interview progress, and account updates exactly where you left them.</p>
          <div className="logout-modal-note">
            <strong>Your progress is safe</strong>
            <span>You can come back later and continue without losing your place.</span>
          </div>
          <div className="logout-modal-actions">
            <button className="cancel-logout" onClick={cancelLogout}>Stay here</button>
            <button className="confirm-logout" onClick={confirmLogout}>Logout</button>
          </div>
        </div>
      </div>
    ) : null
  );

  const handleBackToDashboard = () => {
    navigate('/teacher/dashboard');
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="teacher-courses">
        <div className="page-header">
          <h1>Assigned Courses & Classes</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
          <button className="back-button" onClick={handleBackToDashboard}>
            <span className="back-icon">←</span>
            Back to Dashboard
          </button>
        </div>
        
        <div className="error-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={fetchCourses}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="teacher-courses">
      <div className="page-header">
        <h1>Assigned Courses & Classes</h1>
        <div className="page-header-actions">
          <button className="back-button" onClick={handleBackToDashboard}>
            <span className="back-icon">←</span>
            Back to Dashboard
          </button>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
      </div>

      <div className="teacher-courses-intro">
        <div>
          <span className="teacher-courses-eyebrow">Admin managed</span>
          <h2>Your classes are assigned by admin</h2>
          <p>Teachers do not create courses or manage a separate student list. Open any assigned course to see its class groups and the students enrolled in each class.</p>
        </div>
        <div className="teacher-courses-intro-stats">
          <div className="intro-stat">
            <span className="intro-stat-label">Assigned courses</span>
            <strong>{courses.length}</strong>
          </div>
          <div className="intro-stat">
            <span className="intro-stat-label">Assigned classes</span>
            <strong>{courses.reduce((sum, course) => sum + Number(course.class_count || 0), 0)}</strong>
          </div>
          <div className="intro-stat">
            <span className="intro-stat-label">Students</span>
            <strong>{courses.reduce((sum, course) => sum + Number(course.student_count || 0), 0)}</strong>
          </div>
        </div>
      </div>
      
      <div className="courses-container">
        {courses.length === 0 ? (
          <div className="empty-state">
            <h2>No Classes Assigned Yet</h2>
            <p>Admin has not assigned any courses or class groups to you yet. Once assigned, each class will appear here with its enrolled students.</p>
          </div>
        ) : (
          <div className="courses-grid">
            {courses.map((course) => (
              <div key={course.id} className="course-card">
                <div className="course-header">
                  <div className="course-header-main">
                    <div className="course-title-row">
                      <h3>{course.title}</h3>
                      <span className="course-level-pill">{formatLevel(course.level)}</span>
                    </div>
                    <p className="course-code-line">{course.code || 'Course code pending'}</p>
                  </div>
                  <span className="course-status active">Assigned</span>
                </div>
                
                <div className="course-content">
                  <p className="course-description">{course.description}</p>
                  
                  <div className="course-meta">
                    <div className="meta-item">
                      <span className="meta-label">Subject</span>
                      <span className="meta-value">{course.title}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Level</span>
                      <span className="meta-value">{formatLevel(course.level)}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Students</span>
                      <span className="meta-value">{course.student_count || 0}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Classes</span>
                      <span className="meta-value">{course.class_count || 0}</span>
                    </div>
                  </div>
                </div>
                
                <div className="course-actions">
                  <button 
                    onClick={() => toggleCourseWithLoad(course)}
                    className="view-btn"
                  >
                    {expandedCourses[course.id] ? 'Hide Class Details' : 'View Class Details'}
                  </button>
                </div>

                {expandedCourses[course.id] && (
                  <div className="course-detail-panel">
                    {course.classes?.length ? (
                      <div className="class-list">
                        {course.classes.map((classItem) => (
                          <div key={classItem.id} className="class-card">
                            <div className="class-card-head">
                              <div className="class-card-title-wrap">
                                <div className="class-card-title-row">
                                  <h4>{course.code || 'Course'} • {formatLevel(classItem.academic_year)}</h4>
                                  <span className="class-term-pill">Term {classItem.term || 'TBA'}</span>
                                </div>
                                <p>
                                  {formatDate(classItem.start_date)} to {formatDate(classItem.end_date)}
                                </p>
                              </div>
                              <span className={`class-status class-status-${String(classItem.class_status || 'active').toLowerCase()}`}>
                                {classItem.class_status || 'active'}
                              </span>
                            </div>

                            <div className="class-meta-grid">
                              <div className="class-meta-item">
                                <span>Campus</span>
                                <strong>{classItem.campus || 'TBA'}</strong>
                              </div>
                              <div className="class-meta-item">
                                <span>Room</span>
                                <strong>{classItem.room_number || 'TBA'}</strong>
                              </div>
                              <div className="class-meta-item">
                                <span>Capacity</span>
                                <strong>{classItem.current_enrollment || 0}/{classItem.max_capacity || 0}</strong>
                              </div>
                              <div className="class-meta-item">
                                <span>Students</span>
                                <strong>{classItem.student_count || 0}</strong>
                              </div>
                            </div>

                            <div className="class-section">
                              <h5>Schedule</h5>
                              {classItem.schedules?.length ? (
                                <div className="schedule-list">
                                  {classItem.schedules.map((schedule, index) => (
                                    <span key={`${classItem.id}-schedule-${index}`} className="schedule-pill">
                                      {formatDay(schedule.day_of_week)} • {formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="class-empty-note">No schedule has been assigned yet.</p>
                              )}
                            </div>

                            <div className="class-section">
                              <h5>Students In This Class</h5>
                              {classItem.students?.length ? (
                                <>
                                  <div className="tracking-toolbar">
                                    <label className="tracking-date-field">
                                      <span>Session date</span>
                                      <input
                                        type="date"
                                        value={getSessionDateForClass(classItem.id)}
                                        onChange={(event) => handleSessionDateChange(classItem, event.target.value)}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      className="save-tracking-btn"
                                      onClick={() => saveClassRecords(classItem.id)}
                                      disabled={savingClassRecords[classItem.id] || loadingClassRecords[classItem.id]}
                                    >
                                      {savingClassRecords[classItem.id] ? 'Saving...' : 'Save Weekly Tracking'}
                                    </button>
                                  </div>

                                  {loadingClassRecords[classItem.id] ? (
                                    <p className="class-empty-note">Loading session records...</p>
                                  ) : (
                                    <div className="student-roster student-roster-tracking">
                                      {(classRecords[classItem.id] || buildDefaultRecords(classItem.students)).map((student) => (
                                        <div key={student.enrollment_id || student.student_id} className="student-row student-row-tracking">
                                      <div className="student-identity-block">
                                        <strong>{student.first_name} {student.last_name}</strong>
                                        <p>{student.email}</p>
                                      </div>
                                      <div className="student-row-side">
                                        <span className="student-code">{student.student_code || 'Student'}</span>
                                        <span className={`student-status student-status-${String(student.enrollment_status || 'active').toLowerCase()}`}>
                                          {student.enrollment_status || 'active'}
                                        </span>
                                      </div>

                                      <div className="student-tracking-controls">
                                        <label>
                                          <span>Attendance</span>
                                          <select
                                            value={student.attendance_status || 'present'}
                                            onChange={(event) => updateStudentRecord(classItem.id, student.student_id, 'attendance_status', event.target.value)}
                                          >
                                            <option value="present">Present</option>
                                            <option value="absent">Absent</option>
                                            <option value="late">Late</option>
                                            <option value="excused">Excused</option>
                                          </select>
                                        </label>

                                        <label>
                                          <span>Homework</span>
                                          <select
                                            value={student.homework_status || 'not_set'}
                                            onChange={(event) => updateStudentRecord(classItem.id, student.student_id, 'homework_status', event.target.value)}
                                          >
                                            <option value="not_set">Not set</option>
                                            <option value="complete">Complete</option>
                                            <option value="partial">Partial</option>
                                            <option value="incomplete">Incomplete</option>
                                          </select>
                                        </label>

                                        <label>
                                          <span>Behaviour</span>
                                          <select
                                            value={student.behaviour_status || 'good'}
                                            onChange={(event) => updateStudentRecord(classItem.id, student.student_id, 'behaviour_status', event.target.value)}
                                          >
                                            <option value="excellent">Excellent</option>
                                            <option value="good">Good</option>
                                            <option value="fair">Fair</option>
                                            <option value="needs_attention">Needs attention</option>
                                          </select>
                                        </label>

                                        <label className="student-notes-field">
                                          <span>Notes</span>
                                          <textarea
                                            rows="2"
                                            value={student.notes || ''}
                                            onChange={(event) => updateStudentRecord(classItem.id, student.student_id, 'notes', event.target.value)}
                                            placeholder="Attendance, engagement, or class notes"
                                          />
                                        </label>
                                      </div>
                                    </div>
                                      ))}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <p className="class-empty-note">No students are enrolled in this class yet.</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="class-empty-note">This course has no class groups assigned to you yet.</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {renderLogoutModal()}
    </div>
  );
};

export default TeacherCourses;