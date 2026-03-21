import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import '../styles/Reports.css';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'enrollment', label: 'Enrollment' },
  { key: 'teacher', label: 'Teachers' },
  { key: 'course', label: 'Courses' },
  { key: 'student', label: 'Students' },
  { key: 'lifecycle', label: 'Lifecycle' }
];

const EMPTY_REPORTS = {
  enrollment: { summary: {}, status_breakdown: [], top_courses: [] },
  teacher: { teachers: [], summary: {}, status_breakdown: [] },
  course: { courses: [], summary: {}, level_breakdown: [] },
  student: { students: [], summary: {}, status_breakdown: [] },
  lifecycle: { summary: {}, status_breakdown: [] }
};

const ICONS = {
  enrollment: '📘',
  revenue: '💳',
  teacher: '👩‍🏫',
  course: '📚',
  active: '✅',
  completed: '🏁',
  average: '📈',
  student: '🎓',
  info: 'ℹ️',
  warning: '⏳'
};

const TAB_META = {
  overview: { icon: '📊', subtitle: 'Executive snapshot' },
  enrollment: { icon: '🧾', subtitle: 'Admissions & completions' },
  teacher: { icon: '🧑‍🏫', subtitle: 'Faculty impact' },
  course: { icon: '📚', subtitle: 'Program demand' },
  student: { icon: '🎯', subtitle: 'Learner outcomes' },
  lifecycle: { icon: '🔄', subtitle: 'Conversion lifecycle' }
};

const formatNumber = (value) => Number(value || 0).toLocaleString();
const formatDecimal = (value, decimals = 1) => Number(value || 0).toFixed(decimals);
const formatPercent = (value) => `${formatDecimal(value, 1)}%`;
const clampPercent = (value) => Math.max(0, Math.min(100, Number(value || 0)));

const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const downloadCsv = (filename, headers, rows) => {
  const csv = [
    headers.map((header) => csvEscape(header.label)).join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header.key])).join(','))
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.URL.revokeObjectURL(url);
};

const Reports = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState('month');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportData, setReportData] = useState(EMPTY_REPORTS);
  const [courses, setCourses] = useState([]);

  const showCourseFilter = activeTab === 'overview' || activeTab === 'enrollment';

  const fetchCourses = useCallback(async () => {
    try {
      const response = await api.get('/admin/courses');
      setCourses(response.data?.courses || []);
    } catch (fetchError) {
      console.error('Error fetching courses:', fetchError);
    }
  }, []);

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const enrollmentParams = { date_range: dateRange };
      if (selectedCourse !== 'all') {
        enrollmentParams.course_id = selectedCourse;
      }

      if (activeTab === 'overview') {
        const [enrollment, teacher, course, student, lifecycle] = await Promise.all([
          api.get('/admin/reports/enrollment-stats', { params: enrollmentParams }),
          api.get('/admin/reports/teacher-performance', { params: { date_range: dateRange } }),
          api.get('/admin/reports/course-popularity', { params: { date_range: dateRange } }),
          api.get('/admin/reports/student-progress', { params: { date_range: dateRange } }),
          api.get('/admin/reports/financial-summary', { params: { date_range: dateRange } })
        ]);

        setReportData({
          enrollment: enrollment.data || EMPTY_REPORTS.enrollment,
          teacher: teacher.data || EMPTY_REPORTS.teacher,
          course: course.data || EMPTY_REPORTS.course,
          student: student.data || EMPTY_REPORTS.student,
          lifecycle: lifecycle.data || EMPTY_REPORTS.lifecycle
        });
      } else if (activeTab === 'enrollment') {
        const response = await api.get('/admin/reports/enrollment-stats', { params: enrollmentParams });
        setReportData((prev) => ({ ...prev, enrollment: response.data || EMPTY_REPORTS.enrollment }));
      } else if (activeTab === 'teacher') {
        const response = await api.get('/admin/reports/teacher-performance', { params: { date_range: dateRange } });
        setReportData((prev) => ({ ...prev, teacher: response.data || EMPTY_REPORTS.teacher }));
      } else if (activeTab === 'course') {
        const response = await api.get('/admin/reports/course-popularity', { params: { date_range: dateRange } });
        setReportData((prev) => ({ ...prev, course: response.data || EMPTY_REPORTS.course }));
      } else if (activeTab === 'student') {
        const response = await api.get('/admin/reports/student-progress', { params: { date_range: dateRange } });
        setReportData((prev) => ({ ...prev, student: response.data || EMPTY_REPORTS.student }));
      } else if (activeTab === 'lifecycle') {
        const response = await api.get('/admin/reports/financial-summary', { params: { date_range: dateRange } });
        setReportData((prev) => ({ ...prev, lifecycle: response.data || EMPTY_REPORTS.lifecycle }));
      }
    } catch (fetchError) {
      console.error('Error fetching report data:', fetchError);
      setError(fetchError.response?.data?.message || 'Unable to load reports right now.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, dateRange, selectedCourse]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  const normalizedOverview = useMemo(() => ({
    enrollment: reportData.enrollment || EMPTY_REPORTS.enrollment,
    teacher: reportData.teacher || EMPTY_REPORTS.teacher,
    course: reportData.course || EMPTY_REPORTS.course,
    student: reportData.student || EMPTY_REPORTS.student,
    lifecycle: reportData.lifecycle || EMPTY_REPORTS.lifecycle
  }), [reportData]);

  const exportCurrentReport = () => {
    switch (activeTab) {
      case 'overview':
        downloadCsv(
          'reports-overview.csv',
          [
            { key: 'metric', label: 'Metric' },
            { key: 'value', label: 'Value' }
          ],
          [
            { metric: 'Total enrollments', value: formatNumber(normalizedOverview.enrollment.summary?.total_enrollments) },
            { metric: 'Completion rate', value: formatPercent(normalizedOverview.enrollment.summary?.completion_rate) },
            { metric: 'Active teachers', value: formatNumber(normalizedOverview.teacher.summary?.active_teachers) },
            { metric: 'Course catalog size', value: formatNumber(normalizedOverview.course.summary?.total_courses) },
            { metric: 'Paid students', value: formatNumber(normalizedOverview.lifecycle.summary?.paid_students) },
            { metric: 'Conversion rate', value: formatPercent(normalizedOverview.lifecycle.summary?.conversion_rate) }
          ]
        );
        break;
      case 'enrollment':
        downloadCsv(
          'enrollment-report.csv',
          [
            { key: 'course', label: 'Course' },
            { key: 'count', label: 'Enrollments' },
            { key: 'active', label: 'Active' },
            { key: 'completed', label: 'Completed' }
          ],
          (reportData.enrollment?.top_courses || []).map((item) => ({
            course: `${item.code} - ${item.title}`,
            count: item.count,
            active: item.active_count,
            completed: item.completed_count
          }))
        );
        break;
      case 'teacher':
        downloadCsv(
          'teacher-performance-report.csv',
          [
            { key: 'teacher', label: 'Teacher' },
            { key: 'status', label: 'Status' },
            { key: 'classes', label: 'Classes' },
            { key: 'students', label: 'Students' },
            { key: 'gpa', label: 'Avg GPA' },
            { key: 'rating', label: 'Rating' }
          ],
          (reportData.teacher?.teachers || []).map((item) => ({
            teacher: `${item.first_name} ${item.last_name}`,
            status: item.application_status,
            classes: item.classes_taught,
            students: item.total_students,
            gpa: item.avg_student_gpa,
            rating: item.avg_rating
          }))
        );
        break;
      case 'course':
        downloadCsv(
          'course-popularity-report.csv',
          [
            { key: 'course', label: 'Course' },
            { key: 'level', label: 'Level' },
            { key: 'classes', label: 'Classes' },
            { key: 'enrollments', label: 'Enrollments' },
            { key: 'fillRate', label: 'Fill Rate' }
          ],
          (reportData.course?.courses || []).map((item) => ({
            course: `${item.code} - ${item.title}`,
            level: item.level || '—',
            classes: item.total_classes,
            enrollments: item.total_enrollments,
            fillRate: `${formatDecimal(item.fill_rate, 1)}%`
          }))
        );
        break;
      case 'student':
        downloadCsv(
          'student-progress-report.csv',
          [
            { key: 'student', label: 'Student' },
            { key: 'status', label: 'Status' },
            { key: 'enrollments', label: 'Enrollments' },
            { key: 'gpa', label: 'Avg GPA' },
            { key: 'attendance', label: 'Attendance Days' }
          ],
          (reportData.student?.students || []).map((item) => ({
            student: `${item.first_name} ${item.last_name}`,
            status: item.sign_up_status,
            enrollments: item.total_enrollments,
            gpa: item.avg_gpa,
            attendance: item.attendance_days
          }))
        );
        break;
      case 'lifecycle':
        downloadCsv(
          'student-lifecycle-report.csv',
          [
            { key: 'metric', label: 'Metric' },
            { key: 'value', label: 'Value' }
          ],
          [
            { metric: 'Total students', value: formatNumber(reportData.lifecycle?.summary?.total_students) },
            { metric: 'Paid students', value: formatNumber(reportData.lifecycle?.summary?.paid_students) },
            { metric: 'Active trials', value: formatNumber(reportData.lifecycle?.summary?.active_trials) },
            { metric: 'Trial ending soon', value: formatNumber(reportData.lifecycle?.summary?.trial_ending_soon) },
            { metric: 'Pending approval', value: formatNumber(reportData.lifecycle?.summary?.pending_approval_students) },
            { metric: 'Conversion rate', value: formatPercent(reportData.lifecycle?.summary?.conversion_rate) }
          ]
        );
        break;
      default:
        break;
    }
  };

  const renderMetricCard = (title, value, subtitle, tone) => (
    <div className={`stat-card tone-${tone}`}>
      <div className={`stat-icon ${tone}`}>{ICONS[tone] || '•'}</div>
      <div className="stat-content">
        <h4>{value}</h4>
        <p>{title}</p>
        {subtitle ? <span className="stat-change neutral">{subtitle}</span> : null}
      </div>
    </div>
  );

  const renderDonutCard = ({ title, value, subtitle, tone = 'enrollment' }) => {
    const percentage = clampPercent(value);

    return (
      <div className={`viz-card tone-${tone}`}>
        <div className="viz-donut-wrap">
          <div
            className="viz-donut"
            style={{ '--donut-value': `${percentage}%` }}
            aria-label={`${title} ${percentage}%`}
          >
            <span>{formatPercent(percentage)}</span>
          </div>
        </div>
        <div className="viz-copy">
          <h4>{title}</h4>
          <p>{subtitle}</p>
        </div>
      </div>
    );
  };

  const renderLeaderboardCard = ({
    title,
    subtitle,
    items = [],
    labelKey,
    valueKey,
    valueFormatter = formatNumber
  }) => {
    const maxValue = Math.max(...items.map((item) => Number(item[valueKey] || 0)), 1);

    return (
      <div className="viz-card leaderboard-card">
        <div className="viz-copy">
          <h4>{title}</h4>
          <p>{subtitle}</p>
        </div>

        {items.length ? (
          <div className="leaderboard-list">
            {items.map((item, index) => {
              const rawValue = Number(item[valueKey] || 0);
              const width = (rawValue / maxValue) * 100;

              return (
                <div className="leaderboard-item" key={`${item[labelKey]}-${index}`}>
                  <div className="leaderboard-head">
                    <span className="leaderboard-label">{item[labelKey]}</span>
                    <strong>{valueFormatter(rawValue)}</strong>
                  </div>
                  <div className="leaderboard-track">
                    <div className="leaderboard-fill" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state compact-empty">No chart data for this range.</div>
        )}
      </div>
    );
  };

  const renderBreakdown = (title, items = []) => {
    const normalized = items.map((item) => ({
      label: item.label || item.status || 'Unknown',
      value: Number(item.count || 0)
    }));

    const maxValue = Math.max(...normalized.map((item) => item.value), 1);

    return (
      <div className="chart-card">
        <h4>{title}</h4>
        {normalized.length ? (
          <div className="mini-bars">
            {normalized.map((item) => (
              <div className="mini-bar-row" key={item.label}>
                <div className="mini-bar-labels">
                  <span>{item.label}</span>
                  <strong>{formatNumber(item.value)}</strong>
                </div>
                <div className="mini-bar-track">
                  <div className="mini-bar-fill" style={{ width: `${(item.value / maxValue) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="chart-placeholder"><p>No data available for this range.</p></div>
        )}
      </div>
    );
  };

  const renderEmptyTable = (message = 'No records found for the selected filters.') => (
    <div className="empty-state">{message}</div>
  );

  const renderOverviewTab = () => (
    <div className="report-section">
      <h3>Overview Snapshot</h3>
      <div className="stats-grid">
        {renderMetricCard(
          'Total Enrollments',
          formatNumber(normalizedOverview.enrollment.summary?.total_enrollments),
          `${formatNumber(normalizedOverview.enrollment.summary?.active_enrollments)} active`,
          'enrollment'
        )}
        {renderMetricCard(
          'Paid Students',
          formatNumber(normalizedOverview.lifecycle.summary?.paid_students),
          `${formatPercent(normalizedOverview.lifecycle.summary?.conversion_rate)} conversion`,
          'revenue'
        )}
        {renderMetricCard(
          'Active Teachers',
          formatNumber(normalizedOverview.teacher.summary?.active_teachers),
          `${formatDecimal(normalizedOverview.teacher.summary?.avg_rating, 1)} avg rating`,
          'teacher'
        )}
        {renderMetricCard(
          'Courses',
          formatNumber(normalizedOverview.course.summary?.total_courses),
          `${formatNumber(normalizedOverview.course.summary?.total_enrollments)} enrollments`,
          'course'
        )}
      </div>

      <div className="chart-container">
        {renderBreakdown('Enrollment status mix', normalizedOverview.enrollment.status_breakdown)}
        {renderBreakdown('Student lifecycle mix', normalizedOverview.lifecycle.status_breakdown)}
      </div>

      <div className="viz-grid">
        {renderDonutCard({
          title: 'Enrollment Completion',
          value: normalizedOverview.enrollment.summary?.completion_rate,
          subtitle: 'Completed enrollments from total admissions',
          tone: 'completed'
        })}

        {renderDonutCard({
          title: 'Student Conversion',
          value: normalizedOverview.lifecycle.summary?.conversion_rate,
          subtitle: 'Paid students from all active learners',
          tone: 'revenue'
        })}

        {renderLeaderboardCard({
          title: 'Top Enrollment Courses',
          subtitle: 'Highest volume classes in the selected window',
          items: (normalizedOverview.course.courses || []).slice(0, 6).map((item) => ({
            label: `${item.code}`,
            value: item.total_enrollments
          })),
          labelKey: 'label',
          valueKey: 'value'
        })}
      </div>

      <div className="reports-insights-grid">
        <div className="insight-card">
          <div className="insight-card-header">
            <h4>Top courses</h4>
            <span className="insight-pill">Most enrolled</span>
          </div>
          {(normalizedOverview.course.courses || []).length ? (
            <div className="table-container compact">
              <table className="modern-table compact-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Enrollments</th>
                    <th>Fill Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {normalizedOverview.course.courses.slice(0, 5).map((course) => (
                    <tr key={course.id}>
                      <td>{course.code} - {course.title}</td>
                      <td>{formatNumber(course.total_enrollments)}</td>
                      <td>{formatPercent(course.fill_rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : renderEmptyTable()}
        </div>

        <div className="insight-card">
          <div className="insight-card-header">
            <h4>Top teachers</h4>
            <span className="insight-pill">By student reach</span>
          </div>
          {(normalizedOverview.teacher.teachers || []).length ? (
            <div className="table-container compact">
              <table className="modern-table compact-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Students</th>
                    <th>Classes</th>
                  </tr>
                </thead>
                <tbody>
                  {normalizedOverview.teacher.teachers.slice(0, 5).map((teacher) => (
                    <tr key={teacher.id}>
                      <td>{teacher.first_name} {teacher.last_name}</td>
                      <td>{formatNumber(teacher.total_students)}</td>
                      <td>{formatNumber(teacher.classes_taught)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : renderEmptyTable()}
        </div>
      </div>
    </div>
  );

  const renderEnrollmentTab = () => {
    const enrollment = reportData.enrollment || EMPTY_REPORTS.enrollment;

    return (
      <div className="report-section">
        <h3>Enrollment Statistics</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Enrollments', formatNumber(enrollment.summary?.total_enrollments), null, 'enrollment')}
          {renderMetricCard('Active', formatNumber(enrollment.summary?.active_enrollments), null, 'active')}
          {renderMetricCard('Completed', formatNumber(enrollment.summary?.completed_enrollments), `${formatPercent(enrollment.summary?.completion_rate)} completion`, 'completed')}
          {renderMetricCard('Average GPA', formatDecimal(enrollment.summary?.avg_gpa, 2), null, 'average')}
        </div>

        <div className="chart-container single-chart">
          {renderBreakdown('Enrollment status breakdown', enrollment.status_breakdown)}
        </div>

        <div className="viz-grid single-viz-grid">
          {renderDonutCard({
            title: 'Completion Rate',
            value: enrollment.summary?.completion_rate,
            subtitle: 'Completed enrollments out of total',
            tone: 'completed'
          })}

          {renderLeaderboardCard({
            title: 'Courses by Enrollment',
            subtitle: 'Enrollment volume per course',
            items: (enrollment.top_courses || []).map((item) => ({
              label: item.code,
              value: item.count
            })),
            labelKey: 'label',
            valueKey: 'value'
          })}
        </div>

        {(enrollment.top_courses || []).length ? (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Enrollments</th>
                  <th>Active</th>
                  <th>Completed</th>
                </tr>
              </thead>
              <tbody>
                {enrollment.top_courses.map((course) => (
                  <tr key={course.id}>
                    <td>{course.code} - {course.title}</td>
                    <td>{formatNumber(course.count)}</td>
                    <td>{formatNumber(course.active_count)}</td>
                    <td>{formatNumber(course.completed_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : renderEmptyTable()}
      </div>
    );
  };

  const renderTeacherTab = () => {
    const teacher = reportData.teacher || EMPTY_REPORTS.teacher;

    return (
      <div className="report-section">
        <h3>Teacher Performance</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Teachers', formatNumber(teacher.summary?.total_teachers), null, 'teacher')}
          {renderMetricCard('Active Teachers', formatNumber(teacher.summary?.active_teachers), null, 'active')}
          {renderMetricCard('Student Reach', formatNumber(teacher.summary?.total_students), null, 'course')}
          {renderMetricCard('Average Rating', formatDecimal(teacher.summary?.avg_rating, 1), null, 'average')}
        </div>

        <div className="chart-container single-chart">
          {renderBreakdown('Teacher status distribution', teacher.status_breakdown)}
        </div>

        <div className="viz-grid single-viz-grid">
          {renderLeaderboardCard({
            title: 'Teacher Reach',
            subtitle: 'Students mentored by each teacher',
            items: (teacher.teachers || []).slice(0, 8).map((item) => ({
              label: `${item.first_name} ${item.last_name}`,
              value: item.total_students
            })),
            labelKey: 'label',
            valueKey: 'value'
          })}

          {renderDonutCard({
            title: 'Average Fill Rate',
            value:
              (teacher.teachers || []).length > 0
                ? (teacher.teachers.reduce((sum, item) => sum + Number(item.avg_fill_rate || 0), 0)
                  / teacher.teachers.length)
                : 0,
            subtitle: 'Average class seat utilization across teachers',
            tone: 'teacher'
          })}
        </div>

        {(teacher.teachers || []).length ? (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Teacher</th>
                  <th>Status</th>
                  <th>Classes</th>
                  <th>Total Students</th>
                  <th>Avg GPA</th>
                  <th>Fill Rate</th>
                  <th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {teacher.teachers.map((item) => (
                  <tr key={item.id}>
                    <td>{item.first_name} {item.last_name}</td>
                    <td><span className={`status-pill status-${item.application_status}`}>{item.application_status}</span></td>
                    <td>{formatNumber(item.classes_taught)}</td>
                    <td>{formatNumber(item.total_students)}</td>
                    <td>{formatDecimal(item.avg_student_gpa, 2)}</td>
                    <td>{formatPercent(item.avg_fill_rate)}</td>
                    <td>{formatDecimal(item.avg_rating, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : renderEmptyTable()}
      </div>
    );
  };

  const renderCourseTab = () => {
    const course = reportData.course || EMPTY_REPORTS.course;

    return (
      <div className="report-section">
        <h3>Course Popularity</h3>
        <div className="stats-grid">
          {renderMetricCard('Catalog Size', formatNumber(course.summary?.total_courses), null, 'course')}
          {renderMetricCard('Total Enrollments', formatNumber(course.summary?.total_enrollments), null, 'enrollment')}
          {renderMetricCard('Average Class Size', formatDecimal(course.summary?.avg_class_size, 1), null, 'average')}
        </div>

        <div className="chart-container single-chart">
          {renderBreakdown('Course level distribution', course.level_breakdown)}
        </div>

        <div className="viz-grid single-viz-grid">
          {renderLeaderboardCard({
            title: 'Top Fill Rate Courses',
            subtitle: 'Courses using the highest share of class capacity',
            items: (course.courses || [])
              .slice()
              .sort((a, b) => Number(b.fill_rate || 0) - Number(a.fill_rate || 0))
              .slice(0, 8)
              .map((item) => ({
                label: item.code,
                value: item.fill_rate
              })),
            labelKey: 'label',
            valueKey: 'value',
            valueFormatter: (value) => formatPercent(value)
          })}

          {renderDonutCard({
            title: 'Average Fill Rate',
            value:
              (course.courses || []).length > 0
                ? (course.courses.reduce((sum, item) => sum + Number(item.fill_rate || 0), 0)
                  / course.courses.length)
                : 0,
            subtitle: 'Average occupancy across all listed courses',
            tone: 'course'
          })}
        </div>

        {(course.courses || []).length ? (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Level</th>
                  <th>Classes</th>
                  <th>Enrollments</th>
                  <th>Avg GPA</th>
                  <th>Fill Rate</th>
                </tr>
              </thead>
              <tbody>
                {course.courses.map((item) => (
                  <tr key={item.id}>
                    <td>{item.code} - {item.title}</td>
                    <td>{item.level || '—'}</td>
                    <td>{formatNumber(item.total_classes)}</td>
                    <td>{formatNumber(item.total_enrollments)}</td>
                    <td>{formatDecimal(item.avg_gpa, 2)}</td>
                    <td>{formatPercent(item.fill_rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : renderEmptyTable()}
      </div>
    );
  };

  const renderStudentTab = () => {
    const student = reportData.student || EMPTY_REPORTS.student;

    return (
      <div className="report-section">
        <h3>Student Progress</h3>
        <div className="stats-grid">
          {renderMetricCard('Students', formatNumber(student.summary?.total_students), null, 'student')}
          {renderMetricCard('Paid Students', formatNumber(student.summary?.paid_students), null, 'revenue')}
          {renderMetricCard('Active Learners', formatNumber(student.summary?.active_students), null, 'active')}
          {renderMetricCard('Average GPA', formatDecimal(student.summary?.avg_gpa, 2), null, 'average')}
        </div>

        <div className="chart-container single-chart">
          {renderBreakdown('Student status distribution', student.status_breakdown)}
        </div>

        <div className="viz-grid single-viz-grid">
          {renderLeaderboardCard({
            title: 'Top Student GPA',
            subtitle: 'Highest performing students in this range',
            items: (student.students || [])
              .slice()
              .sort((a, b) => Number(b.avg_gpa || 0) - Number(a.avg_gpa || 0))
              .slice(0, 8)
              .map((item) => ({
                label: `${item.first_name} ${item.last_name}`,
                value: item.avg_gpa
              })),
            labelKey: 'label',
            valueKey: 'value',
            valueFormatter: (value) => formatDecimal(value, 2)
          })}

          {renderDonutCard({
            title: 'Paid Student Ratio',
            value:
              Number(student.summary?.total_students || 0) > 0
                ? (Number(student.summary?.paid_students || 0) / Number(student.summary?.total_students || 0)) * 100
                : 0,
            subtitle: 'Paid students out of total students',
            tone: 'revenue'
          })}
        </div>

        {(student.students || []).length ? (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Total Enrollments</th>
                  <th>Completed</th>
                  <th>Avg GPA</th>
                  <th>Attendance Days</th>
                </tr>
              </thead>
              <tbody>
                {student.students.map((item) => (
                  <tr key={item.id}>
                    <td>{item.first_name} {item.last_name}</td>
                    <td><span className={`status-pill status-${item.sign_up_status}`}>{item.sign_up_status}</span></td>
                    <td>{formatNumber(item.total_enrollments)}</td>
                    <td>{formatNumber(item.completed_enrollments)}</td>
                    <td>{formatDecimal(item.avg_gpa, 2)}</td>
                    <td>{formatNumber(item.attendance_days)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : renderEmptyTable()}
      </div>
    );
  };

  const renderLifecycleTab = () => {
    const lifecycle = reportData.lifecycle || EMPTY_REPORTS.lifecycle;

    return (
      <div className="report-section">
        <h3>Student Lifecycle Summary</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Students', formatNumber(lifecycle.summary?.total_students), null, 'student')}
          {renderMetricCard('Paid Students', formatNumber(lifecycle.summary?.paid_students), `${formatPercent(lifecycle.summary?.conversion_rate)} conversion`, 'revenue')}
          {renderMetricCard('Active Trials', formatNumber(lifecycle.summary?.active_trials), null, 'info')}
          {renderMetricCard('Trials Ending Soon', formatNumber(lifecycle.summary?.trial_ending_soon), null, 'warning')}
        </div>

        <div className="reports-insights-grid single-card-grid">
          {renderBreakdown('Lifecycle status distribution', lifecycle.status_breakdown)}
          <div className="insight-card metric-stack-card">
            <div className="insight-card-header">
              <h4>Operational focus</h4>
              <span className="insight-pill">Actionable now</span>
            </div>
            <div className="metric-stack">
              <div className="metric-stack-item">
                <span>Pending approval students</span>
                <strong>{formatNumber(lifecycle.summary?.pending_approval_students)}</strong>
              </div>
              <div className="metric-stack-item">
                <span>Paid students</span>
                <strong>{formatNumber(lifecycle.summary?.paid_students)}</strong>
              </div>
              <div className="metric-stack-item">
                <span>Conversion rate</span>
                <strong>{formatPercent(lifecycle.summary?.conversion_rate)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    if (activeTab === 'overview') return renderOverviewTab();
    if (activeTab === 'enrollment') return renderEnrollmentTab();
    if (activeTab === 'teacher') return renderTeacherTab();
    if (activeTab === 'course') return renderCourseTab();
    if (activeTab === 'student') return renderStudentTab();
    return renderLifecycleTab();
  };

  if (loading) {
    return <div className="loading-state">Loading reports...</div>;
  }

  return (
    <div className="reports">
      <div className="page-header">
        <div className="header-content">
          <h1>Reports</h1>
          <p>Review performance, enrollment, course activity, and student lifecycle insights.</p>
          <div className="header-kpi-strip">
            <div className="kpi-chip">
              <span className="kpi-label">Active View</span>
              <strong>{TAB_META[activeTab]?.icon} {TABS.find((tab) => tab.key === activeTab)?.label}</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">Focus</span>
              <strong>{TAB_META[activeTab]?.subtitle}</strong>
            </div>
            <div className="kpi-chip">
              <span className="kpi-label">Date Window</span>
              <strong>{dateRange === 'week' ? 'Last Week' : dateRange === 'month' ? 'Last Month' : dateRange === 'quarter' ? 'Last Quarter' : 'Last Year'}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="reports-container">
        <div className="reports-controls reports-toolbar">
          <div className="reports-filter-row">
            <div className="date-range-selector">
              <label htmlFor="reports-date-range">Date Range</label>
              <select
                id="reports-date-range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="filter-select"
              >
                <option value="week">Last Week</option>
                <option value="month">Last Month</option>
                <option value="quarter">Last Quarter</option>
                <option value="year">Last Year</option>
              </select>
            </div>

            {showCourseFilter ? (
              <div className="date-range-selector">
                <label htmlFor="reports-course-filter">Course</label>
                <select
                  id="reports-course-filter"
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Courses</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>{course.code} - {course.title}</option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          <div className="reports-actions">
            <button type="button" className="btn btn-secondary" onClick={fetchReportData}>Refresh</button>
            <button type="button" className="btn btn-primary" onClick={exportCurrentReport}>Export CSV</button>
          </div>
        </div>

        <div className="reports-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              className={`tab-button ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="reports-content">
          {error ? <div className="reports-error">{error}</div> : null}
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default Reports;