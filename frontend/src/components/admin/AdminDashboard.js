import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SimpleBarChart from '../common/SimpleBarChart';
import '../styles/AdminDashboard.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await api.get('/admin/dashboard/stats');
        setStats(response.data);
        setError(null);
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Stat Card Component for cleaner JSX
  const StatCard = ({ icon, title, value, color = 'var(--color-primary)' }) => (
    <div className="stat-card" style={{ borderTop: `3px solid ${color}` }}>
      <div className="stat-icon" style={{ color }}>{icon}</div>
      <div className="stat-info">
        <h3 className="stat-value">{value.toLocaleString()}</h3>
        <p className="stat-title">{title}</p>
      </div>
    </div>
  );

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
        <h1>Admin Dashboard</h1>
        <p className="dashboard-subtitle">Welcome back! Here's what's happening with your platform today.</p>
      </header>

      {/* Top Stats Cards */}
      <section className="stats-grid">
        <StatCard icon="👨‍🎓" title="Total Students" value={stats.totalStudents || 0} color="var(--color-accent)" />
        <StatCard icon="👨‍🏫" title="Total Teachers" value={stats.totalTeachers || 0} color="var(--color-primary)" />
        <StatCard icon="✅" title="Active Teachers" value={stats.activeTeachers || 0} color="var(--color-success)" />
        <StatCard icon="📅" title="Pending Interviews" value={(stats.pendingStudentInterviews || 0) + (stats.pendingTeacherInterviews || 0)} color="var(--color-warning)" />
      </section>

      {/* Charts Section */}
      <section className="charts-section">
        <div className="chart-grid-item">
          <SimpleBarChart 
            data={stats.studentStatusDistribution || []} 
            title="Student Status Distribution" 
            color="var(--color-accent)" 
          />
        </div>
        <div className="chart-grid-item">
          <SimpleBarChart 
            data={stats.teacherStatusDistribution || []} 
            title="Teacher Application Status" 
            color="var(--color-primary)" 
          />
        </div>
      </section>

      {/* Quick Actions / Management Links */}
      <section className="management-section">
        <h2 className="section-title">Quick Actions</h2>
        <div className="management-grid">
           <Link to="/admin/interviews" className="management-card">
            <div className="card-icon">🗓️</div>
            <div className="card-content">
              <h3>Student Interviews</h3>
              <p>Manage student interview schedules.</p>
            </div>
            <div className="card-footer">
              <span className="card-stat">{stats.pendingStudentInterviews || 0} pending</span>
              <span className="card-arrow">→</span>
            </div>
          </Link>
          <Link to="/admin/teacher-interviews" className="management-card">
            <div className="card-icon">👨‍🏫🗓️</div>
            <div className="card-content">
              <h3>Teacher Interviews</h3>
              <p>Manage teacher interview schedules.</p>
            </div>
            <div className="card-footer">
              <span className="card-stat">{stats.pendingTeacherInterviews || 0} pending</span>
              <span className="card-arrow">→</span>
            </div>
          </Link>
          <Link to="/admin/students" className="management-card">
            <div className="card-icon">👨‍🎓</div>
            <div className="card-content">
              <h3>Student Management</h3>
              <p>View and manage all student accounts and information.</p>
            </div>
            <div className="card-footer">
              <span className="card-stat">{stats.newStudentsThisMonth || 0} new this month</span>
              <span className="card-arrow">→</span>
            </div>
          </Link>
          <Link to="/admin/teachers" className="management-card">
            <div className="card-icon">👨‍🏫</div>
            <div className="card-content">
              <h3>Teacher Applications</h3>
              <p>Review and approve new teacher applications.</p>
            </div>
            <div className="card-footer">
              <span className="card-stat">{stats.pendingTeacherApplications || 0} pending</span>
              <span className="card-arrow">→</span>
            </div>
          </Link>
          <Link to="/admin/interviews" className="management-card">
            <div className="card-icon">🗓️</div>
            <div className="card-content">
              <h3>Interview Management</h3>
              <p>Manage student and teacher interview schedules.</p>
            </div>
            <div className="card-footer">
              <span className="card-stat">{stats.pendingStudentInterviews || 0} student, {stats.pendingTeacherInterviews || 0} teacher</span>
              <span className="card-arrow">→</span>
            </div>
          </Link>
          <Link to="/admin/milestones" className="management-card">
            <div className="card-icon">🏆</div>
            <div className="card-content">
              <h3>Milestone Management</h3>
              <p>Define and manage teacher onboarding milestones.</p>
            </div>
            <div className="card-footer">
              <span className="card-stat">Configure onboarding</span>
              <span className="card-arrow">→</span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;