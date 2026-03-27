import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  RadialLinearScale,
  Tooltip
} from 'chart.js';
import { Bar, Doughnut, Line, PolarArea, Radar, Scatter } from 'react-chartjs-2';
import api from '../../services/api';
import '../styles/Reports.css';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Filler,
  Tooltip,
  Legend
);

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

const TAB_META = {
  overview: { icon: 'Command View', subtitle: 'Executive snapshot across every report feed' },
  enrollment: { icon: 'Enrollment', subtitle: 'Admissions, completions, and course demand' },
  teacher: { icon: 'Teachers', subtitle: 'Performance, fill rate, and student reach' },
  course: { icon: 'Courses', subtitle: 'Popularity, class size, and catalog health' },
  student: { icon: 'Students', subtitle: 'Performance, attendance, and progress' },
  lifecycle: { icon: 'Lifecycle', subtitle: 'Conversion pipeline and operational priorities' }
};

const ICONS = {
  enrollment: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 4h10l1.4 2H21v14H3V6h2.6L7 4z" />
      <path d="M8 10h8M8 14h8M8 18h5" />
    </svg>
  ),
  revenue: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 7h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
      <path d="M3 9h18" />
      <path d="M12 12.5c1.1 0 2 .67 2 1.5s-.9 1.5-2 1.5-2 .67-2 1.5.9 1.5 2 1.5" />
      <path d="M12 11v8" />
    </svg>
  ),
  teacher: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 6l9-4 9 4-9 4-9-4z" />
      <path d="M7 8v5c0 2.2 2.2 4 5 4s5-1.8 5-4V8" />
      <path d="M21 10v5" />
    </svg>
  ),
  course: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="8" height="16" rx="2" />
      <rect x="13" y="4" width="8" height="16" rx="2" />
      <path d="M7 8h2M7 12h2M17 8h2M17 12h2" />
    </svg>
  ),
  active: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.2 2.2 4.8-5" />
    </svg>
  ),
  completed: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 3v18" />
      <path d="M6 4h11l-1.6 3L17 10H6" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  ),
  average: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 19h16" />
      <path d="M6 15l4-4 3 3 5-6" />
      <path d="m16 8 2-.2-.2 2" />
    </svg>
  ),
  student: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 8l9-4 9 4-9 4-9-4z" />
      <path d="M7 10v4c0 2.2 2.2 4 5 4s5-1.8 5-4v-4" />
      <path d="M21 9v5" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 10v6" />
      <path d="M12 7h.01" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 4 3.5 19h17L12 4z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </svg>
  )
};

const CHART_COLORS = ['#0f172a', '#2563eb', '#06b6d4', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6'];
const GRID_COLOR = 'rgba(148, 163, 184, 0.18)';
const TICK_COLOR = '#64748b';
const BORDER_COLOR = '#e2e8f0';

const formatNumber = (value) => Number(value || 0).toLocaleString();
const formatDecimal = (value, decimals = 1) => Number(value || 0).toFixed(decimals);
const formatPercent = (value) => `${formatDecimal(value, 1)}%`;
const clampPercent = (value) => Math.max(0, Math.min(100, Number(value || 0)));
const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
const toTitleCase = (value) => String(value || '')
  .replace(/_/g, ' ')
  .split(' ')
  .filter(Boolean)
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(' ');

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

const createLegend = () => ({
  position: 'bottom',
  labels: {
    usePointStyle: true,
    boxWidth: 10,
    padding: 16,
    color: '#475569',
    font: { size: 12, weight: '600' }
  }
});

const createBarOptions = ({ horizontal = false, stacked = false, percent = false } = {}) => ({
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: horizontal ? 'y' : 'x',
  plugins: {
    legend: createLegend(),
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 12,
      callbacks: percent
        ? { label: (context) => `${context.dataset.label}: ${formatPercent(context.raw)}` }
        : undefined
    }
  },
  scales: {
    x: {
      stacked,
      grid: { display: horizontal, color: GRID_COLOR },
      ticks: {
        color: TICK_COLOR,
        callback: percent ? (value) => `${value}%` : undefined
      },
      border: { color: BORDER_COLOR }
    },
    y: {
      stacked,
      beginAtZero: true,
      grid: { color: GRID_COLOR },
      ticks: {
        color: TICK_COLOR,
        precision: percent ? undefined : 0,
        callback: percent ? (value) => `${value}%` : undefined
      },
      border: { color: BORDER_COLOR }
    }
  }
});

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '66%',
  plugins: {
    legend: createLegend(),
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 12
    }
  }
};

const polarOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: createLegend(),
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 12
    }
  },
  scales: {
    r: {
      angleLines: { color: GRID_COLOR },
      grid: { color: GRID_COLOR },
      pointLabels: { color: '#475569', font: { size: 12, weight: '600' } },
      ticks: { backdropColor: 'transparent', color: TICK_COLOR }
    }
  }
};

const radarOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 12,
      callbacks: {
        label: (context) => `${context.label}: ${formatPercent(context.raw)}`
      }
    }
  },
  scales: {
    r: {
      suggestedMin: 0,
      suggestedMax: 100,
      angleLines: { color: GRID_COLOR },
      grid: { color: GRID_COLOR },
      pointLabels: { color: '#475569', font: { size: 12, weight: '600' } },
      ticks: {
        display: true,
        stepSize: 20,
        backdropColor: 'transparent',
        color: TICK_COLOR,
        callback: (value) => `${value}%`
      }
    }
  }
};

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: createLegend(),
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 12
    }
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: TICK_COLOR },
      border: { color: BORDER_COLOR }
    },
    y: {
      beginAtZero: true,
      ticks: { color: TICK_COLOR, precision: 0 },
      grid: { color: GRID_COLOR },
      border: { color: BORDER_COLOR }
    }
  }
};

const scatterOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#e2e8f0',
      padding: 12,
      cornerRadius: 12,
      callbacks: {
        label: (context) => `${context.raw.label}: x ${formatDecimal(context.raw.x, 1)}, y ${formatDecimal(context.raw.y, 1)}`
      }
    }
  },
  scales: {
    x: {
      beginAtZero: true,
      ticks: { color: TICK_COLOR },
      grid: { color: GRID_COLOR },
      border: { color: BORDER_COLOR }
    },
    y: {
      beginAtZero: true,
      ticks: { color: TICK_COLOR },
      grid: { color: GRID_COLOR },
      border: { color: BORDER_COLOR }
    }
  }
};

const normalizeBreakdown = (items = []) => items.map((item) => ({
  label: toTitleCase(item.label || item.status || item.sign_up_status || 'Unknown'),
  value: Number(item.count || 0)
}));

const buildDoughnutData = (items = []) => ({
  labels: items.map((item) => item.label),
  datasets: [
    {
      data: items.map((item) => item.value),
      backgroundColor: CHART_COLORS.slice(0, items.length),
      borderColor: '#ffffff',
      borderWidth: 2,
      hoverOffset: 8
    }
  ]
});

const buildSingleBarData = (items = [], label, color = '#2563eb') => ({
  labels: items.map((item) => item.label),
  datasets: [
    {
      label,
      data: items.map((item) => item.value),
      borderRadius: 10,
      backgroundColor: color,
      borderSkipped: false,
      maxBarThickness: 34
    }
  ]
});

const ChartCard = ({ title, subtitle, children, wide = false, tall = false }) => (
  <div className={`reports-chart-card${wide ? ' wide' : ''}${tall ? ' tall' : ''}`}>
    <div className="reports-chart-head">
      <div>
        <h4>{title}</h4>
        <p>{subtitle}</p>
      </div>
    </div>
    <div className="reports-chart-canvas">{children}</div>
  </div>
);

const EmptyPanel = ({ message = 'No chart data available for the current filters.' }) => (
  <div className="reports-empty-panel">{message}</div>
);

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

  const enrollmentBreakdown = useMemo(() => normalizeBreakdown((reportData.enrollment || EMPTY_REPORTS.enrollment).status_breakdown), [reportData.enrollment]);
  const teacherBreakdown = useMemo(() => normalizeBreakdown((reportData.teacher || EMPTY_REPORTS.teacher).status_breakdown), [reportData.teacher]);
  const courseBreakdown = useMemo(() => normalizeBreakdown((reportData.course || EMPTY_REPORTS.course).level_breakdown), [reportData.course]);
  const studentBreakdown = useMemo(() => normalizeBreakdown((reportData.student || EMPTY_REPORTS.student).status_breakdown), [reportData.student]);
  const lifecycleBreakdown = useMemo(() => normalizeBreakdown((reportData.lifecycle || EMPTY_REPORTS.lifecycle).status_breakdown), [reportData.lifecycle]);

  const overviewCourseVolume = useMemo(() => (normalizedOverview.enrollment.top_courses || []).map((item) => ({
    label: item.code,
    total: Number(item.count || 0),
    active: Number(item.active_count || 0),
    completed: Number(item.completed_count || 0)
  })), [normalizedOverview.enrollment.top_courses]);

  const overviewHealthValues = useMemo(() => {
    const avgCourseFillRate = (normalizedOverview.course.courses || []).length
      ? normalizedOverview.course.courses.reduce((sum, item) => sum + Number(item.fill_rate || 0), 0) / normalizedOverview.course.courses.length
      : 0;
    const paidRatio = Number(normalizedOverview.student.summary?.total_students || 0) > 0
      ? (Number(normalizedOverview.student.summary?.paid_students || 0) / Number(normalizedOverview.student.summary?.total_students || 0)) * 100
      : 0;

    return [
      clampPercent(normalizedOverview.enrollment.summary?.completion_rate),
      clampPercent(normalizedOverview.lifecycle.summary?.conversion_rate),
      clampPercent(avgCourseFillRate),
      clampPercent(paidRatio),
      clampPercent(Number(normalizedOverview.teacher.summary?.avg_rating || 0) * 20)
    ];
  }, [normalizedOverview]);

  const exportCurrentReport = () => {
    switch (activeTab) {
      case 'overview':
        downloadCsv('reports-overview.csv', [{ key: 'metric', label: 'Metric' }, { key: 'value', label: 'Value' }], [
          { metric: 'Total enrollments', value: formatNumber(normalizedOverview.enrollment.summary?.total_enrollments) },
          { metric: 'Completion rate', value: formatPercent(normalizedOverview.enrollment.summary?.completion_rate) },
          { metric: 'Active teachers', value: formatNumber(normalizedOverview.teacher.summary?.active_teachers) },
          { metric: 'Course catalog size', value: formatNumber(normalizedOverview.course.summary?.total_courses) },
          { metric: 'Paid students', value: formatNumber(normalizedOverview.lifecycle.summary?.paid_students) },
          { metric: 'Conversion rate', value: formatPercent(normalizedOverview.lifecycle.summary?.conversion_rate) }
        ]);
        break;
      case 'enrollment':
        downloadCsv('enrollment-report.csv', [{ key: 'course', label: 'Course' }, { key: 'count', label: 'Enrollments' }, { key: 'active', label: 'Active' }, { key: 'completed', label: 'Completed' }], (reportData.enrollment?.top_courses || []).map((item) => ({ course: `${item.code} - ${item.title}`, count: item.count, active: item.active_count, completed: item.completed_count })));
        break;
      case 'teacher':
        downloadCsv('teacher-performance-report.csv', [{ key: 'teacher', label: 'Teacher' }, { key: 'status', label: 'Status' }, { key: 'classes', label: 'Classes' }, { key: 'students', label: 'Students' }, { key: 'gpa', label: 'Avg GPA' }, { key: 'rating', label: 'Rating' }], (reportData.teacher?.teachers || []).map((item) => ({ teacher: `${item.first_name} ${item.last_name}`, status: item.application_status, classes: item.classes_taught, students: item.total_students, gpa: item.avg_student_gpa, rating: item.avg_rating })));
        break;
      case 'course':
        downloadCsv('course-popularity-report.csv', [{ key: 'course', label: 'Course' }, { key: 'level', label: 'Level' }, { key: 'classes', label: 'Classes' }, { key: 'enrollments', label: 'Enrollments' }, { key: 'fillRate', label: 'Fill Rate' }], (reportData.course?.courses || []).map((item) => ({ course: `${item.code} - ${item.title}`, level: item.level || '—', classes: item.total_classes, enrollments: item.total_enrollments, fillRate: `${formatDecimal(item.fill_rate, 1)}%` })));
        break;
      case 'student':
        downloadCsv('student-progress-report.csv', [{ key: 'student', label: 'Student' }, { key: 'status', label: 'Status' }, { key: 'enrollments', label: 'Enrollments' }, { key: 'gpa', label: 'Avg GPA' }, { key: 'attendance', label: 'Attendance Days' }], (reportData.student?.students || []).map((item) => ({ student: `${item.first_name} ${item.last_name}`, status: item.sign_up_status, enrollments: item.total_enrollments, gpa: item.avg_gpa, attendance: item.attendance_days })));
        break;
      case 'lifecycle':
        downloadCsv('student-lifecycle-report.csv', [{ key: 'metric', label: 'Metric' }, { key: 'value', label: 'Value' }], [
          { metric: 'Total students', value: formatNumber(reportData.lifecycle?.summary?.total_students) },
          { metric: 'Paid students', value: formatNumber(reportData.lifecycle?.summary?.paid_students) },
          { metric: 'Active trials', value: formatNumber(reportData.lifecycle?.summary?.active_trials) },
          { metric: 'Trial ending soon', value: formatNumber(reportData.lifecycle?.summary?.trial_ending_soon) },
          { metric: 'Pending approval', value: formatNumber(reportData.lifecycle?.summary?.pending_approval_students) },
          { metric: 'Conversion rate', value: formatPercent(reportData.lifecycle?.summary?.conversion_rate) }
        ]);
        break;
      default:
        break;
    }
  };

  const renderMetricCard = (title, value, subtitle, tone) => (
    <div className={`stat-card tone-${tone}`}>
      <div className={`stat-icon ${tone}`}>{ICONS[tone] || 'MET'}</div>
      <div className="stat-content">
        <h4>{value}</h4>
        <p>{title}</p>
        {subtitle ? <span className="stat-change neutral">{subtitle}</span> : null}
      </div>
    </div>
  );

  const renderStatusTable = (rows, columns) => {
    if (!rows.length) {
      return <div className="empty-state">No records found for the selected filters.</div>;
    }

    return (
      <div className="table-container">
        <table className="modern-table">
          <thead>
            <tr>
              {columns.map((column) => <th key={column.key}>{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id || row.code || row.student_id || row.teacher_id || index}>
                {columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderOverviewTab = () => {
    const topTeacher = (normalizedOverview.teacher.teachers || [])[0];
    const topCourse = (normalizedOverview.course.courses || [])[0];
    const topStudent = (normalizedOverview.student.students || []).slice().sort((a, b) => Number(b.avg_gpa || 0) - Number(a.avg_gpa || 0))[0];

    const courseMixData = {
      labels: overviewCourseVolume.map((item) => item.label),
      datasets: [
        { label: 'Active', data: overviewCourseVolume.map((item) => item.active), backgroundColor: '#2563eb', borderRadius: 10, borderSkipped: false },
        { label: 'Completed', data: overviewCourseVolume.map((item) => item.completed), backgroundColor: '#16a34a', borderRadius: 10, borderSkipped: false }
      ]
    };

    const healthRadarData = {
      labels: ['Completion', 'Conversion', 'Fill Rate', 'Paid Ratio', 'Teacher Rating'],
      datasets: [{ label: 'Platform Health', data: overviewHealthValues, borderColor: '#0f172a', backgroundColor: 'rgba(15, 23, 42, 0.12)', pointBackgroundColor: '#2563eb', pointBorderColor: '#ffffff', pointHoverBackgroundColor: '#ffffff', pointHoverBorderColor: '#2563eb' }]
    };

    const lifecycleData = buildSingleBarData(lifecycleBreakdown, 'Students', '#0f172a');
    const teacherMixData = buildDoughnutData(teacherBreakdown);
    const courseLevelData = buildDoughnutData(courseBreakdown);
    const enrollmentMixData = buildSingleBarData(enrollmentBreakdown, 'Enrollments', '#2563eb');

    return (
      <div className="report-section">
        <h3>Executive Dashboard</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Enrollments', formatNumber(normalizedOverview.enrollment.summary?.total_enrollments), `${formatPercent(normalizedOverview.enrollment.summary?.completion_rate)} completion`, 'enrollment')}
          {renderMetricCard('Paid Students', formatNumber(normalizedOverview.lifecycle.summary?.paid_students), `${formatPercent(normalizedOverview.lifecycle.summary?.conversion_rate)} conversion`, 'revenue')}
          {renderMetricCard('Active Teachers', formatNumber(normalizedOverview.teacher.summary?.active_teachers), `${formatDecimal(normalizedOverview.teacher.summary?.avg_rating, 1)} avg rating`, 'teacher')}
          {renderMetricCard('Catalog Size', formatNumber(normalizedOverview.course.summary?.total_courses), `${formatNumber(normalizedOverview.course.summary?.total_enrollments)} enrollments`, 'course')}
        </div>

        <div className="reports-visual-grid overview-grid">
          <ChartCard title="Enrollment Status" subtitle="Current mix across active, completed, and dropped enrollments" wide>
            {enrollmentBreakdown.length ? <Bar data={enrollmentMixData} options={createBarOptions()} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Teacher Application Mix" subtitle="Distribution of teacher pipeline states">
            {teacherBreakdown.length ? <Doughnut data={teacherMixData} options={doughnutOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Course Level Spread" subtitle="Catalog distribution by level">
            {courseBreakdown.length ? <PolarArea data={courseLevelData} options={polarOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Top Course Activity" subtitle="Where active and completed enrollments are concentrated" wide>
            {overviewCourseVolume.length ? <Bar data={courseMixData} options={createBarOptions({ stacked: true })} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Lifecycle Statuses" subtitle="Operational student states that need attention">
            {lifecycleBreakdown.length ? <Bar data={lifecycleData} options={createBarOptions({ horizontal: true })} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Platform Health Radar" subtitle="Normalized performance signals across the business">
            <Radar data={healthRadarData} options={radarOptions} />
          </ChartCard>
        </div>

        <div className="reports-spotlight-grid">
          <div className="spotlight-card">
            <span className="spotlight-label">Top teacher</span>
            {topTeacher ? <><strong>{topTeacher.first_name} {topTeacher.last_name}</strong><p>{formatNumber(topTeacher.total_students)} students across {formatNumber(topTeacher.classes_taught)} classes</p></> : <p>No teacher performance data in this range.</p>}
          </div>
          <div className="spotlight-card">
            <span className="spotlight-label">Top course</span>
            {topCourse ? <><strong>{topCourse.code} - {topCourse.title}</strong><p>{formatNumber(topCourse.total_enrollments)} enrollments at {formatPercent(topCourse.fill_rate)} fill</p></> : <p>No course demand data in this range.</p>}
          </div>
          <div className="spotlight-card">
            <span className="spotlight-label">Top student</span>
            {topStudent ? <><strong>{topStudent.first_name} {topStudent.last_name}</strong><p>{formatDecimal(topStudent.avg_gpa, 2)} GPA with {formatNumber(topStudent.attendance_days)} attendance days</p></> : <p>No student performance data in this range.</p>}
          </div>
        </div>
      </div>
    );
  };

  const renderEnrollmentTab = () => {
    const enrollment = reportData.enrollment || EMPTY_REPORTS.enrollment;
    const topCourses = (enrollment.top_courses || []).map((item) => ({ label: item.code, count: Number(item.count || 0), active: Number(item.active_count || 0), completed: Number(item.completed_count || 0) }));
    const volumeData = { labels: topCourses.map((item) => item.label), datasets: [{ label: 'Enrollments', data: topCourses.map((item) => item.count), backgroundColor: '#2563eb', borderRadius: 10, borderSkipped: false }] };
    const statusData = buildDoughnutData(enrollmentBreakdown);
    const activityMixData = { labels: topCourses.map((item) => item.label), datasets: [{ label: 'Active', data: topCourses.map((item) => item.active), backgroundColor: '#0f172a', borderRadius: 10, borderSkipped: false }, { label: 'Completed', data: topCourses.map((item) => item.completed), backgroundColor: '#16a34a', borderRadius: 10, borderSkipped: false }] };

    return (
      <div className="report-section">
        <h3>Enrollment Statistics</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Enrollments', formatNumber(enrollment.summary?.total_enrollments), null, 'enrollment')}
          {renderMetricCard('Active', formatNumber(enrollment.summary?.active_enrollments), null, 'active')}
          {renderMetricCard('Completed', formatNumber(enrollment.summary?.completed_enrollments), `${formatPercent(enrollment.summary?.completion_rate)} completion`, 'completed')}
          {renderMetricCard('Average GPA', formatDecimal(enrollment.summary?.avg_gpa, 2), null, 'average')}
        </div>

        <div className="reports-visual-grid two-up-grid">
          <ChartCard title="Enrollment Status Mix" subtitle="Distribution across the enrollment funnel">
            {enrollmentBreakdown.length ? <Doughnut data={statusData} options={doughnutOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Enrollments by Course" subtitle="Highest volume courses in the selected range" wide>
            {topCourses.length ? <Bar data={volumeData} options={createBarOptions()} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Active vs Completed" subtitle="How each top course is progressing" wide>
            {topCourses.length ? <Bar data={activityMixData} options={createBarOptions({ stacked: true })} /> : <EmptyPanel />}
          </ChartCard>
        </div>

        {renderStatusTable(enrollment.top_courses || [], [{ key: 'course', label: 'Course', render: (row) => `${row.code} - ${row.title}` }, { key: 'count', label: 'Enrollments', render: (row) => formatNumber(row.count) }, { key: 'active_count', label: 'Active', render: (row) => formatNumber(row.active_count) }, { key: 'completed_count', label: 'Completed', render: (row) => formatNumber(row.completed_count) }])}
      </div>
    );
  };

  const renderTeacherTab = () => {
    const teacher = reportData.teacher || EMPTY_REPORTS.teacher;
    const teachers = (teacher.teachers || []).slice(0, 8);
    const reachData = { labels: teachers.map((item) => `${item.first_name} ${item.last_name}`), datasets: [{ label: 'Students', data: teachers.map((item) => Number(item.total_students || 0)), backgroundColor: '#2563eb', borderRadius: 10, borderSkipped: false }, { label: 'Classes', data: teachers.map((item) => Number(item.classes_taught || 0)), backgroundColor: '#0f172a', borderRadius: 10, borderSkipped: false }] };
    const fillRateData = { labels: teachers.map((item) => `${item.first_name.split('')[0]}. ${item.last_name}`), datasets: [{ label: 'Fill Rate', data: teachers.map((item) => Number(item.avg_fill_rate || 0)), borderColor: '#16a34a', backgroundColor: 'rgba(22, 163, 74, 0.16)', fill: true, tension: 0.35, pointRadius: 4, pointHoverRadius: 5 }] };
    const statusData = buildDoughnutData(teacherBreakdown);

    return (
      <div className="report-section">
        <h3>Teacher Performance</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Teachers', formatNumber(teacher.summary?.total_teachers), null, 'teacher')}
          {renderMetricCard('Active Teachers', formatNumber(teacher.summary?.active_teachers), null, 'active')}
          {renderMetricCard('Student Reach', formatNumber(teacher.summary?.total_students), null, 'course')}
          {renderMetricCard('Average Rating', formatDecimal(teacher.summary?.avg_rating, 1), null, 'average')}
        </div>

        <div className="reports-visual-grid two-up-grid">
          <ChartCard title="Teacher Status Mix" subtitle="Pipeline and activation distribution">
            {teacherBreakdown.length ? <Doughnut data={statusData} options={doughnutOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Teacher Reach" subtitle="Students and classes delivered by top teachers" wide>
            {teachers.length ? <Bar data={reachData} options={createBarOptions()} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Average Fill Rate Trend" subtitle="Seat utilization among the strongest teachers" wide>
            {teachers.length ? <Line data={fillRateData} options={lineOptions} /> : <EmptyPanel />}
          </ChartCard>
        </div>

        {renderStatusTable(teacher.teachers || [], [{ key: 'teacher', label: 'Teacher', render: (row) => `${row.first_name} ${row.last_name}` }, { key: 'application_status', label: 'Status', render: (row) => <span className={`status-pill status-${row.application_status}`}>{toTitleCase(row.application_status)}</span> }, { key: 'classes_taught', label: 'Classes', render: (row) => formatNumber(row.classes_taught) }, { key: 'total_students', label: 'Total Students', render: (row) => formatNumber(row.total_students) }, { key: 'avg_student_gpa', label: 'Avg GPA', render: (row) => formatDecimal(row.avg_student_gpa, 2) }, { key: 'avg_fill_rate', label: 'Fill Rate', render: (row) => formatPercent(row.avg_fill_rate) }, { key: 'avg_rating', label: 'Rating', render: (row) => formatDecimal(row.avg_rating, 1) }])}
      </div>
    );
  };

  const renderCourseTab = () => {
    const course = reportData.course || EMPTY_REPORTS.course;
    const topCourses = (course.courses || []).slice(0, 8);
    const levelData = buildDoughnutData(courseBreakdown);
    const enrollmentData = buildSingleBarData(topCourses.map((item) => ({ label: item.code, value: Number(item.total_enrollments || 0) })), 'Enrollments', '#2563eb');
    const fillRateData = buildSingleBarData(topCourses.map((item) => ({ label: item.code, value: Number(item.fill_rate || 0) })), 'Fill Rate', '#16a34a');
    const scatterData = { datasets: [{ label: 'Courses', data: (course.courses || []).slice(0, 16).map((item) => ({ x: Number(item.avg_class_size || 0), y: Number(item.avg_gpa || 0), label: item.code })), backgroundColor: 'rgba(37, 99, 235, 0.6)', borderColor: '#0f172a' }] };

    return (
      <div className="report-section">
        <h3>Course Popularity</h3>
        <div className="stats-grid">
          {renderMetricCard('Catalog Size', formatNumber(course.summary?.total_courses), null, 'course')}
          {renderMetricCard('Total Enrollments', formatNumber(course.summary?.total_enrollments), null, 'enrollment')}
          {renderMetricCard('Average Class Size', formatDecimal(course.summary?.avg_class_size, 1), null, 'average')}
        </div>

        <div className="reports-visual-grid two-up-grid">
          <ChartCard title="Course Level Mix" subtitle="How the catalog is distributed">
            {courseBreakdown.length ? <PolarArea data={levelData} options={polarOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Enrollment by Course" subtitle="Most demanded courses in the period" wide>
            {topCourses.length ? <Bar data={enrollmentData} options={createBarOptions()} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Fill Rate by Course" subtitle="Best occupied classes in the catalog" wide>
            {topCourses.length ? <Bar data={fillRateData} options={createBarOptions({ percent: true })} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Class Size vs GPA" subtitle="Course quality and demand relationship">
            {(course.courses || []).length ? <Scatter data={scatterData} options={scatterOptions} /> : <EmptyPanel />}
          </ChartCard>
        </div>

        {renderStatusTable(course.courses || [], [{ key: 'course', label: 'Course', render: (row) => `${row.code} - ${row.title}` }, { key: 'level', label: 'Level', render: (row) => row.level || '—' }, { key: 'total_classes', label: 'Classes', render: (row) => formatNumber(row.total_classes) }, { key: 'total_enrollments', label: 'Enrollments', render: (row) => formatNumber(row.total_enrollments) }, { key: 'avg_gpa', label: 'Avg GPA', render: (row) => formatDecimal(row.avg_gpa, 2) }, { key: 'fill_rate', label: 'Fill Rate', render: (row) => formatPercent(row.fill_rate) }])}
      </div>
    );
  };

  const renderStudentTab = () => {
    const student = reportData.student || EMPTY_REPORTS.student;
    const topStudents = (student.students || []).slice(0, 8);
    const statusData = buildDoughnutData(studentBreakdown);
    const gpaBarData = buildSingleBarData(topStudents.map((item) => ({ label: `${item.first_name} ${item.last_name}`, value: Number(item.avg_gpa || 0) })), 'Average GPA', '#0f172a');
    const performanceScatterData = { datasets: [{ label: 'Students', data: (student.students || []).slice(0, 18).map((item) => ({ x: Number(item.attendance_days || 0), y: Number(item.avg_gpa || 0), label: `${item.first_name} ${item.last_name}` })), backgroundColor: 'rgba(22, 163, 74, 0.55)', borderColor: '#0f172a' }] };
    const completionData = { labels: topStudents.map((item) => `${item.first_name.split('')[0]}. ${item.last_name}`), datasets: [{ label: 'Total Enrollments', data: topStudents.map((item) => Number(item.total_enrollments || 0)), backgroundColor: '#2563eb', borderRadius: 10, borderSkipped: false }, { label: 'Completed', data: topStudents.map((item) => Number(item.completed_enrollments || 0)), backgroundColor: '#16a34a', borderRadius: 10, borderSkipped: false }] };

    return (
      <div className="report-section">
        <h3>Student Progress</h3>
        <div className="stats-grid">
          {renderMetricCard('Students', formatNumber(student.summary?.total_students), null, 'student')}
          {renderMetricCard('Paid Students', formatNumber(student.summary?.paid_students), null, 'revenue')}
          {renderMetricCard('Active Learners', formatNumber(student.summary?.active_students), null, 'active')}
          {renderMetricCard('Average GPA', formatDecimal(student.summary?.avg_gpa, 2), null, 'average')}
        </div>

        <div className="reports-visual-grid two-up-grid">
          <ChartCard title="Student Status Mix" subtitle="Active lifecycle states among students">
            {studentBreakdown.length ? <Doughnut data={statusData} options={doughnutOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Enrollment Completion" subtitle="Top learners by total versus completed enrollments" wide>
            {topStudents.length ? <Bar data={completionData} options={createBarOptions()} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Top GPA Students" subtitle="Highest performers in the selected range" wide>
            {topStudents.length ? <Bar data={gpaBarData} options={createBarOptions()} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Attendance vs GPA" subtitle="Identify strong consistency and academic outcomes">
            {(student.students || []).length ? <Scatter data={performanceScatterData} options={scatterOptions} /> : <EmptyPanel />}
          </ChartCard>
        </div>

        {renderStatusTable(student.students || [], [{ key: 'student', label: 'Student', render: (row) => `${row.first_name} ${row.last_name}` }, { key: 'sign_up_status', label: 'Status', render: (row) => <span className={`status-pill status-${row.sign_up_status}`}>{toTitleCase(row.sign_up_status)}</span> }, { key: 'total_enrollments', label: 'Total Enrollments', render: (row) => formatNumber(row.total_enrollments) }, { key: 'completed_enrollments', label: 'Completed', render: (row) => formatNumber(row.completed_enrollments) }, { key: 'avg_gpa', label: 'Avg GPA', render: (row) => formatDecimal(row.avg_gpa, 2) }, { key: 'attendance_days', label: 'Attendance Days', render: (row) => formatNumber(row.attendance_days) }])}
      </div>
    );
  };

  const renderLifecycleTab = () => {
    const lifecycle = reportData.lifecycle || EMPTY_REPORTS.lifecycle;
    const statusData = buildDoughnutData(lifecycleBreakdown);
    const pipelineData = { labels: ['Total Students', 'Pending Approval', 'Active Trials', 'Paid Students'], datasets: [{ label: 'Students', data: [Number(lifecycle.summary?.total_students || 0), Number(lifecycle.summary?.pending_approval_students || 0), Number(lifecycle.summary?.active_trials || 0), Number(lifecycle.summary?.paid_students || 0)], backgroundColor: ['#cbd5e1', '#f59e0b', '#2563eb', '#16a34a'], borderRadius: 10, borderSkipped: false }] };
    const actionData = { labels: ['Conversion', 'Trials Ending Soon', 'Pending Approval'], datasets: [{ label: 'Operational Pressure', data: [Number(lifecycle.summary?.conversion_rate || 0), Number(lifecycle.summary?.trial_ending_soon || 0), Number(lifecycle.summary?.pending_approval_students || 0)], backgroundColor: ['#0f172a', '#ef4444', '#f59e0b'], borderRadius: 10, borderSkipped: false }] };

    return (
      <div className="report-section">
        <h3>Student Lifecycle Summary</h3>
        <div className="stats-grid">
          {renderMetricCard('Total Students', formatNumber(lifecycle.summary?.total_students), null, 'student')}
          {renderMetricCard('Paid Students', formatNumber(lifecycle.summary?.paid_students), `${formatPercent(lifecycle.summary?.conversion_rate)} conversion`, 'revenue')}
          {renderMetricCard('Active Trials', formatNumber(lifecycle.summary?.active_trials), null, 'info')}
          {renderMetricCard('Trials Ending Soon', formatNumber(lifecycle.summary?.trial_ending_soon), null, 'warning')}
        </div>

        <div className="reports-visual-grid two-up-grid">
          <ChartCard title="Lifecycle Status Mix" subtitle="Where students are sitting in the pipeline">
            {lifecycleBreakdown.length ? <Doughnut data={statusData} options={doughnutOptions} /> : <EmptyPanel />}
          </ChartCard>
          <ChartCard title="Pipeline Funnel View" subtitle="The main lifecycle counts that drive conversion" wide>
            <Bar data={pipelineData} options={createBarOptions()} />
          </ChartCard>
          <ChartCard title="Operational Pressure" subtitle="Immediate issues that need follow-up" wide>
            <Bar data={actionData} options={createBarOptions({ horizontal: true })} />
          </ChartCard>
        </div>

        <div className="reports-spotlight-grid lifecycle-callouts">
          <div className="spotlight-card tone-warning">
            <span className="spotlight-label">Pending approvals</span>
            <strong>{formatNumber(lifecycle.summary?.pending_approval_students)}</strong>
            <p>Students waiting on manual action before moving forward.</p>
          </div>
          <div className="spotlight-card tone-revenue">
            <span className="spotlight-label">Conversion rate</span>
            <strong>{formatPercent(lifecycle.summary?.conversion_rate)}</strong>
            <p>Paid students divided by the total student base in the selected window.</p>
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
          <p>Use the reporting workspace to spot demand, compare outcomes, and act on bottlenecks instead of reading flat tables.</p>
          <div className="header-kpi-strip">
            <div className="kpi-chip">
              <span className="kpi-label">Active View</span>
              <strong>{TAB_META[activeTab]?.icon}</strong>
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
              <select id="reports-date-range" value={dateRange} onChange={(e) => setDateRange(e.target.value)} className="filter-select">
                <option value="week">Last Week</option>
                <option value="month">Last Month</option>
                <option value="quarter">Last Quarter</option>
                <option value="year">Last Year</option>
              </select>
            </div>

            {showCourseFilter ? (
              <div className="date-range-selector">
                <label htmlFor="reports-course-filter">Course</label>
                <select id="reports-course-filter" value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)} className="filter-select">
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
            <button key={tab.key} className={`tab-button ${activeTab === tab.key ? 'active' : ''}`} onClick={() => setActiveTab(tab.key)}>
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