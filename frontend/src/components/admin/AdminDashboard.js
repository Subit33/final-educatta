import React, { useState, useEffect } from 'react';
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import api from '../../services/api';
import SimpleBarChart from '../common/SimpleBarChart';
import '../styles/AdminDashboard.css';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
  Legend
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await api.get('/admin/dashboard/stats');
        if (!isMounted) return;
        setStats(response.data || {});
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        console.error('Error fetching dashboard stats:', err);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchStats();

    return () => {
      isMounted = false;
    };
  }, []);

  const safeNumber = (value) => Number(value || 0);

  const StatCard = ({ iconClass, title, value, color = 'var(--admin-primary)' }) => (
    <div className="stat-card" style={{ borderTop: `3px solid ${color}` }}>
      <div className="stat-icon" style={{ color }}>
        <i className={iconClass}></i>
      </div>
      <div className="stat-info">
        <h3 className="stat-value">{value.toLocaleString()}</h3>
        <p className="stat-title">{title}</p>
      </div>
    </div>
  );

  const studentDistribution = stats.studentStatusDistribution || [];
  const teacherDistribution = stats.teacherStatusDistribution || [];

  const studentLineData = {
    labels: studentDistribution.map((item) => item.sign_up_status || 'unknown'),
    datasets: [
      {
        label: 'Students by Status',
        data: studentDistribution.map((item) => safeNumber(item.count)),
        borderColor: '#4F46E5',
        backgroundColor: 'rgba(79, 70, 229, 0.16)',
        fill: true,
        tension: 0.38,
        pointRadius: 4,
        pointHoverRadius: 5
      }
    ]
  };

  const studentLineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#6B7280' }
      },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, color: '#6B7280' },
        grid: { color: 'rgba(148, 163, 184, 0.2)' }
      }
    }
  };

  const teacherDonutData = {
    labels: teacherDistribution.map((item) => item.application_status || 'unknown'),
    datasets: [
      {
        data: teacherDistribution.map((item) => safeNumber(item.count)),
        backgroundColor: ['#4F46E5', '#0EA5E9', '#22C55E', '#F59E0B', '#EF4444', '#6366F1'],
        borderColor: '#FFFFFF',
        borderWidth: 2,
        hoverOffset: 8
      }
    ]
  };

  const teacherDonutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          padding: 14,
          color: '#475569'
        }
      }
    }
  };

  const interviewData = {
    labels: ['Student Interviews', 'Teacher Interviews', 'Teacher Applications'],
    datasets: [
      {
        label: 'Pending',
        data: [
          safeNumber(stats.pendingStudentInterviews),
          safeNumber(stats.pendingTeacherInterviews),
          safeNumber(stats.pendingTeacherApplications)
        ],
        borderColor: '#F97316',
        backgroundColor: 'rgba(249, 115, 22, 0.2)',
        fill: true,
        tension: 0.35,
        pointRadius: 4
      }
    ]
  };

  const interviewOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#6B7280' }
      },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, color: '#6B7280' },
        grid: { color: 'rgba(148, 163, 184, 0.2)' }
      }
    }
  };

  const totalStudents = safeNumber(stats.totalStudents);
  const totalTeachers = safeNumber(stats.totalTeachers);
  const paidStudents = safeNumber(stats.paidStudents);
  const trialStudents = safeNumber(stats.trialStudents);
  const activeTeachers = safeNumber(stats.activeTeachers);
  const pendingStudentInterviews = safeNumber(stats.pendingStudentInterviews);
  const pendingTeacherInterviews = safeNumber(stats.pendingTeacherInterviews);
  const pendingTeacherApplications = safeNumber(stats.pendingTeacherApplications);
  const paidRatio = totalStudents > 0 ? Math.round((paidStudents / totalStudents) * 100) : 0;
  const trialRatio = totalStudents > 0 ? Math.round((trialStudents / totalStudents) * 100) : 0;

  const teacherActivationRate = totalTeachers > 0
    ? Math.round((activeTeachers / totalTeachers) * 100)
    : 0;
  const pendingWorkTotal = pendingStudentInterviews + pendingTeacherInterviews + pendingTeacherApplications;
  const onboardingPressure = totalTeachers > 0
    ? Math.round(((pendingTeacherInterviews + pendingTeacherApplications) / totalTeachers) * 100)
    : 0;

  const priorityQueue = [
    {
      label: 'Teacher applications awaiting decision',
      value: pendingTeacherApplications,
      level: pendingTeacherApplications >= 10 ? 'high' : pendingTeacherApplications >= 4 ? 'medium' : 'low',
      note: pendingTeacherApplications >= 10 ? 'Needs immediate review today' : 'Keep this queue near zero'
    },
    {
      label: 'Teacher interviews waiting follow-up',
      value: pendingTeacherInterviews,
      level: pendingTeacherInterviews >= 8 ? 'high' : pendingTeacherInterviews >= 3 ? 'medium' : 'low',
      note: pendingTeacherInterviews >= 8 ? 'Schedule approvals and close outcomes' : 'Follow-up backlog is manageable'
    },
    {
      label: 'Student interviews still pending',
      value: pendingStudentInterviews,
      level: pendingStudentInterviews >= 15 ? 'high' : pendingStudentInterviews >= 6 ? 'medium' : 'low',
      note: pendingStudentInterviews >= 15 ? 'Candidate response times may degrade' : 'Current response pace is healthy'
    }
  ];

  const operationSignals = [
    {
      title: 'Teacher Activation Rate',
      value: `${teacherActivationRate}%`,
      description: 'Share of active teachers out of all teacher accounts',
      tone: teacherActivationRate >= 60 ? 'good' : teacherActivationRate >= 35 ? 'watch' : 'risk'
    },
    {
      title: 'Onboarding Pressure',
      value: `${onboardingPressure}%`,
      description: 'Pending teacher interview + application load vs total teacher volume',
      tone: onboardingPressure <= 15 ? 'good' : onboardingPressure <= 30 ? 'watch' : 'risk'
    },
    {
      title: 'Current Pending Workload',
      value: pendingWorkTotal.toLocaleString(),
      description: 'Combined student interviews, teacher interviews, and teacher applications',
      tone: pendingWorkTotal <= 20 ? 'good' : pendingWorkTotal <= 40 ? 'watch' : 'risk'
    }
  ];

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error-state">
          <h3>Oops! Something went wrong.</h3>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="dashboard-subtitle">Everything you need to run Educatta today, from onboarding to classes and reporting.</p>
        </div>
      </header>

      <section className="stats-grid">
        <StatCard iconClass="fa-solid fa-user-graduate" title="Total Students" value={safeNumber(stats.totalStudents)} color="var(--admin-info)" />
        <StatCard iconClass="fa-solid fa-chalkboard-user" title="Total Teachers" value={safeNumber(stats.totalTeachers)} color="var(--admin-primary)" />
        <StatCard iconClass="fa-solid fa-circle-check" title="Active Teachers" value={safeNumber(stats.activeTeachers)} color="var(--admin-success)" />
        <StatCard iconClass="fa-solid fa-hourglass-half" title="Pending Teacher Applications" value={safeNumber(stats.pendingTeacherApplications)} color="var(--admin-warning)" />
        <StatCard iconClass="fa-solid fa-user-plus" title="New Students This Month" value={safeNumber(stats.newStudentsThisMonth)} color="#0EA5E9" />
        <StatCard iconClass="fa-solid fa-clipboard-check" title="Paid Students" value={safeNumber(stats.paidStudents)} color="#16A34A" />
      </section>

      <section className="charts-section">
        <div className="chart-grid-item stretch">
          <div className="chart-header">
            <h3>Student Status Trend</h3>
            <span>Live distribution snapshot</span>
          </div>
          <div className="chart-canvas-wrap">
            {studentDistribution.length > 0 ? (
              <Line data={studentLineData} options={studentLineOptions} />
            ) : (
              <p className="chart-no-data">No student status data available</p>
            )}
          </div>
        </div>

        <div className="chart-grid-item">
          <div className="chart-header">
            <h3>Teacher Application Mix</h3>
            <span>Approval funnel visibility</span>
          </div>
          <div className="chart-canvas-wrap donut">
            {teacherDistribution.length > 0 ? (
              <Doughnut data={teacherDonutData} options={teacherDonutOptions} />
            ) : (
              <p className="chart-no-data">No teacher status data available</p>
            )}
          </div>
        </div>

        <div className="chart-grid-item">
          <div className="chart-header">
            <h3>Interview Pipeline</h3>
            <span>Pending workload overview</span>
          </div>
          <div className="chart-canvas-wrap">
            <Line data={interviewData} options={interviewOptions} />
          </div>
        </div>

        <div className="chart-grid-item health">
          <div className="chart-header">
            <h3>Enrollment Health</h3>
            <span>Student journey checkpoints</span>
          </div>

          <div className="health-row">
            <div className="health-label-row">
              <span>Paid students ratio</span>
              <strong>{paidRatio}%</strong>
            </div>
            <div className="health-track">
              <span style={{ width: `${paidRatio}%`, background: '#16A34A' }}></span>
            </div>
          </div>

          <div className="health-row">
            <div className="health-label-row">
              <span>Trial students ratio</span>
              <strong>{trialRatio}%</strong>
            </div>
            <div className="health-track">
              <span style={{ width: `${trialRatio}%`, background: '#F59E0B' }}></span>
            </div>
          </div>

          <div className="health-row compact">
            <div>
              <small>Teacher interviews pending</small>
              <strong>{safeNumber(stats.pendingTeacherInterviews)}</strong>
            </div>
            <div>
              <small>Student interviews pending</small>
              <strong>{safeNumber(stats.pendingStudentInterviews)}</strong>
            </div>
          </div>
        </div>

        <div className="chart-grid-item">
          <SimpleBarChart 
            data={stats.studentStatusDistribution || []} 
            title="Student Status Distribution" 
            color="var(--admin-info)" 
          />
        </div>

        <div className="chart-grid-item">
          <SimpleBarChart 
            data={stats.teacherStatusDistribution || []} 
            title="Teacher Application Status" 
            color="var(--admin-primary)" 
          />
        </div>
      </section>

      <section className="management-section">
        <h2 className="section-title">Operational Focus</h2>
        <div className="ops-grid">
          <article className="ops-card ops-priority">
            <div className="ops-card-header">
              <h3>Priority Queue</h3>
              <span>Review first</span>
            </div>
            <div className="ops-priority-list">
              {priorityQueue.map((item) => (
                <div key={item.label} className={`ops-priority-item ${item.level}`}>
                  <div>
                    <strong>{item.label}</strong>
                    <p>{item.note}</p>
                  </div>
                  <span className="ops-priority-value">{item.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="ops-card ops-signals">
            <div className="ops-card-header">
              <h3>System Signals</h3>
              <span>Health indicators</span>
            </div>
            <div className="ops-signals-grid">
              {operationSignals.map((signal) => (
                <div key={signal.title} className={`ops-signal ${signal.tone}`}>
                  <span>{signal.title}</span>
                  <strong>{signal.value}</strong>
                  <p>{signal.description}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;