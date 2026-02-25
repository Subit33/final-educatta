import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import '../styles/Reports.css';

const Reports = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState('month');
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState({});
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    fetchCourses();
    fetchReportData();
  }, [activeTab, dateRange]);

  const fetchCourses = async () => {
    try {
      const response = await api.get('/admin/courses');
      setCourses(response.data.courses);
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const fetchReportData = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      switch (activeTab) {
        case 'overview':
          // Fetch multiple reports for overview
          const [enrollment, revenue, teacher, course, student, financial] = await Promise.all([
            api.get('/admin/reports/enrollment-stats', { params: { date_range: dateRange } }),
            api.get('/admin/reports/revenue-stats', { params: { date_range: dateRange } }),
            api.get('/admin/reports/teacher-performance', { params: { date_range: dateRange } }),
            api.get('/admin/reports/course-popularity', { params: { date_range: dateRange } }),
            api.get('/admin/reports/student-progress', { params: { date_range: dateRange } }),
            api.get('/admin/reports/financial-summary', { params: { date_range: dateRange } })
          ]);
          setReportData({
            enrollment: enrollment.data,
            revenue: revenue.data,
            teacher: teacher.data,
            course: course.data,
            student: student.data,
            financial: financial.data
          });
          break;
        case 'enrollment':
          const enrollmentResponse = await api.get('/admin/reports/enrollment-stats', { params: { date_range: dateRange } });
          setReportData({ enrollment: enrollmentResponse.data });
          break;
        case 'revenue':
          const revenueResponse = await api.get('/admin/reports/revenue-stats', { params: { date_range: dateRange } });
          setReportData({ revenue: revenueResponse.data });
          break;
        case 'teacher':
          const teacherResponse = await api.get('/admin/reports/teacher-performance', { params: { date_range: dateRange } });
          setReportData({ teacher: teacherResponse.data });
          break;
        case 'course':
          const courseResponse = await api.get('/admin/reports/course-popularity', { params: { date_range: dateRange } });
          setReportData({ course: courseResponse.data });
          break;
        case 'student':
          const studentResponse = await api.get('/admin/reports/student-progress', { params: { date_range: dateRange } });
          setReportData({ student: studentResponse.data });
          break;
        case 'financial':
          const financialResponse = await api.get('/admin/reports/financial-summary', { params: { date_range: dateRange } });
          setReportData({ financial: financialResponse.data });
          break;
      }
    } catch (error) {
      console.error('Error fetching report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async (reportType) => {
    try {
      // Create CSV content based on report type
      let csvContent = '';
      let filename = '';
      
      switch (reportType) {
        case 'enrollment':
          csvContent = generateEnrollmentCSV();
          filename = 'enrollment-report.csv';
          break;
        case 'teacher':
          csvContent = generateTeacherCSV();
          filename = 'teacher-performance-report.csv';
          break;
        case 'course':
          csvContent = generateCourseCSV();
          filename = 'course-popularity-report.csv';
          break;
        case 'student':
          csvContent = generateStudentCSV();
          filename = 'student-progress-report.csv';
          break;
        case 'financial':
          csvContent = generateFinancialCSV();
          filename = 'financial-summary-report.csv';
          break;
      }
      
      // Create download link
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting report:', error);
    }
  };

  const generateEnrollmentCSV = () => {
    const data = reportData.enrollment;
    return `Total Enrollments,Active Enrollments,Completed Enrollments,Dropped Enrollments,Average GPA\n${data.total_enrollments},${data.active_enrollments},${data.completed_enrollments},${data.dropped_enrollments},${data.avg_gpa || 0}`;
  };

  const generateTeacherCSV = () => {
    const data = reportData.teacher || [];
    let csv = 'Teacher ID,First Name,Last Name,Classes Taught,Total Students,Active Students,Completed Students,Average Student GPA,Average Rating\n';
    data.forEach(teacher => {
      csv += `${teacher.teacher_id},${teacher.first_name},${teacher.last_name},${teacher.classes_taught},${teacher.total_students},${teacher.active_students},${teacher.completed_students},${teacher.avg_student_gpa || 0},${teacher.avg_rating || 0}\n`;
    });
    return csv;
  };

  const generateCourseCSV = () => {
    const data = reportData.course || [];
    let csv = 'Course Code,Title,Level,Total Classes,Total Enrollments,Active Enrollments,Completed Enrollments,Average GPA,Average Class Size\n';
    data.forEach(course => {
      csv += `${course.code},${course.title},${course.level},${course.total_classes},${course.total_enrollments},${course.active_enrollments},${course.completed_enrollments},${course.avg_gpa || 0},${course.avg_class_size || 0}\n`;
    });
    return csv;
  };

  const generateStudentCSV = () => {
    const data = reportData.student || [];
    let csv = 'Student ID,First Name,Last Name,Total Enrollments,Active Enrollments,Completed Enrollments,Average GPA,Attendance Days\n';
    data.forEach(student => {
      csv += `${student.student_id},${student.first_name},${student.last_name},${student.total_enrollments},${student.active_enrollments},${student.completed_enrollments},${student.avg_gpa || 0},${student.attendance_days || 0}\n`;
    });
    return csv;
  };

  const generateFinancialCSV = () => {
    const data = reportData.financial;
    return `Total Transactions,Net Revenue,Total Income,Total Refunds,Average Payment,Paying Students\n${data.total_transactions},${data.net_revenue},${data.total_income},${data.total_refunds},${data.avg_payment || 0},${data.paying_students}`;
  };

  const renderOverviewTab = () => (
    <div className="report-section">
      <h3>Dashboard Overview</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon enrollment">
            <i className="material-icons">school</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.enrollment?.total_enrollments || 0}</h4>
            <p>Total Enrollments</p>
            <span className="stat-change positive">
              +{reportData.enrollment?.active_enrollments || 0} active
            </span>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon revenue">
            <i className="material-icons">attach_money</i>
          </div>
          <div className="stat-content">
            <h4>${(reportData.revenue?.total_revenue || 0).toLocaleString()}</h4>
            <p>Total Revenue</p>
            <span className="stat-change positive">
              +${(reportData.revenue?.avg_payment || 0).toFixed(0)} avg
            </span>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon teacher">
            <i className="material-icons">person</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.teacher?.length || 0}</h4>
            <p>Active Teachers</p>
            <span className="stat-change neutral">
              {reportData.teacher?.reduce((acc, t) => acc + (t.avg_rating || 0), 0) / (reportData.teacher?.length || 1) || 0} avg rating
            </span>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon course">
            <i className="material-icons">book</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.course?.length || 0}</h4>
            <p>Active Courses</p>
            <span className="stat-change positive">
              {reportData.course?.reduce((acc, c) => acc + (c.active_enrollments || 0), 0)} students
            </span>
          </div>
        </div>
      </div>
      
      <div className="chart-container">
        <div className="chart-card">
          <h4>Enrollment Trends</h4>
          <div className="chart-placeholder">
            <i className="material-icons">trending_up</i>
            <p>Chart visualization would go here</p>
          </div>
        </div>
        
        <div className="chart-card">
          <h4>Revenue Trends</h4>
          <div className="chart-placeholder">
            <i className="material-icons">show_chart</i>
            <p>Chart visualization would go here</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEnrollmentTab = () => (
    <div className="report-section">
      <h3>Enrollment Statistics</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon enrollment">
            <i className="material-icons">people</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.enrollment?.total_enrollments || 0}</h4>
            <p>Total Enrollments</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon active">
            <i className="material-icons">check_circle</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.enrollment?.active_enrollments || 0}</h4>
            <p>Active Enrollments</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon completed">
            <i className="material-icons">done_all</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.enrollment?.completed_enrollments || 0}</h4>
            <p>Completed Enrollments</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon dropped">
            <i className="material-icons">cancel</i>
          </div>
          <div className="stat-content">
            <h4>{reportData.enrollment?.dropped_enrollments || 0}</h4>
            <p>Dropped Enrollments</p>
          </div>
        </div>
      </div>
      
      <div className="export-section">
        <button 
          className="btn btn-primary"
          onClick={() => handleExportReport('enrollment')}
        >
          <i className="material-icons">download</i>
          Export CSV
        </button>
      </div>
    </div>
  );

  const renderTeacherTab = () => (
    <div className="report-section">
      <h3>Teacher Performance</h3>
      <div className="table-container">
        <table className="modern-table">
          <thead>
            <tr>
              <th>Teacher</th>
              <th>Classes Taught</th>
              <th>Total Students</th>
              <th>Active Students</th>
              <th>Completed Students</th>
              <th>Avg Student GPA</th>
              <th>Avg Rating</th>
            </tr>
          </thead>
          <tbody>
            {(reportData.teacher || []).map((teacher, index) => (
              <tr key={index}>
                <td>{teacher.first_name} {teacher.last_name}</td>
                <td>{teacher.classes_taught}</td>
                <td>{teacher.total_students}</td>
                <td>{teacher.active_students}</td>
                <td>{teacher.completed_students}</td>
                <td>{(teacher.avg_student_gpa || 0).toFixed(2)}</td>
                <td>
                  <div className="rating-display">
                    <i className="material-icons">star</i>
                    {(teacher.avg_rating || 0).toFixed(1)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="export-section">
        <button 
          className="btn btn-primary"
          onClick={() => handleExportReport('teacher')}
        >
          <i className="material-icons">download</i>
          Export CSV
        </button>
      </div>
    </div>
  );

  const renderCourseTab = () => (
    <div className="report-section">
      <h3>Course Popularity</h3>
      <div className="table-container">
        <table className="modern-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Level</th>
              <th>Total Classes</th>
              <th>Total Enrollments</th>
              <th>Active Enrollments</th>
              <th>Completed Enrollments</th>
              <th>Avg GPA</th>
              <th>Avg Class Size</th>
            </tr>
          </thead>
          <tbody>
            {(reportData.course || []).map((course, index) => (
              <tr key={index}>
                <td>{course.code} - {course.title}</td>
                <td>{course.level}</td>
                <td>{course.total_classes}</td>
                <td>{course.total_enrollments}</td>
                <td>{course.active_enrollments}</td>
                <td>{course.completed_enrollments}</td>
                <td>{(course.avg_gpa || 0).toFixed(2)}</td>
                <td>{(course.avg_class_size || 0).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="export-section">
        <button 
          className="btn btn-primary"
          onClick={() => handleExportReport('course')}
        >
          <i className="material-icons">download</i>
          Export CSV
        </button>
      </div>
    </div>
  );

  const renderStudentTab = () => (
    <div className="report-section">
      <h3>Student Progress</h3>
      <div className="table-container">
        <table className="modern-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Total Enrollments</th>
              <th>Active Enrollments</th>
              <th>Completed Enrollments</th>
              <th>Average GPA</th>
              <th>Attendance Days</th>
            </tr>
          </thead>
          <tbody>
            {(reportData.student || []).map((student, index) => (
              <tr key={index}>
                <td>{student.first_name} {student.last_name}</td>
                <td>{student.total_enrollments}</td>
                <td>{student.active_enrollments}</td>
                <td>{student.completed_enrollments}</td>
                <td>{(student.avg_gpa || 0).toFixed(2)}</td>
                <td>{student.attendance_days}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="export-section">
        <button 
          className="btn btn-primary"
          onClick={() => handleExportReport('student')}
        >
          <i className="material-icons">download</i>
          Export CSV
        </button>
      </div>
    </div>
  );

  const renderFinancialTab = () => (
    <div className="report-section">
      <h3>Financial Summary</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon revenue">
            <i className="material-icons">account_balance</i>
          </div>
          <div className="stat-content">
            <h4>${(reportData.financial?.net_revenue || 0).toLocaleString()}</h4>
            <p>Net Revenue</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon income">
            <i className="material-icons">trending_up</i>
          </div>
          <div className="stat-content">
            <h4>${(reportData.financial?.total_income || 0).toLocaleString()}</h4>
            <p>Total Income</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon refund">
            <i className="material-icons">trending_down</i>
          </div>
          <div className="stat-content">
            <h4>${(reportData.financial?.total_refunds || 0).toLocaleString()}</h4>
            <p>Total Refunds</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon average">
            <i className="material-icons">calculate</i>
          </div>
          <div className="stat-content">
            <h4>${(reportData.financial?.avg_payment || 0).toFixed(0)}</h4>
            <p>Average Payment</p>
          </div>
        </div>
      </div>
      
      <div className="export-section">
        <button 
          className="btn btn-primary"
          onClick={() => handleExportReport('financial')}
        >
          <i className="material-icons">download</i>
          Export CSV
        </button>
      </div>
    </div>
  );

  if (loading) {
    return <div className="loading-state">Loading reports...</div>;
  }

  return (
    <div className="reports">
      <div className="page-header">
        <div className="header-content">
          <h1>Reports</h1>
          <p>View and export various reports and analytics</p>
        </div>
      </div>

      <div className="reports-container">
        <div className="reports-controls">
          <div className="date-range-selector">
            <label>Date Range:</label>
            <select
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
        </div>

        <div className="reports-tabs">
          <button
            className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`tab-button ${activeTab === 'enrollment' ? 'active' : ''}`}
            onClick={() => setActiveTab('enrollment')}
          >
            Enrollment
          </button>
          <button
            className={`tab-button ${activeTab === 'teacher' ? 'active' : ''}`}
            onClick={() => setActiveTab('teacher')}
          >
            Teachers
          </button>
          <button
            className={`tab-button ${activeTab === 'course' ? 'active' : ''}`}
            onClick={() => setActiveTab('course')}
          >
            Courses
          </button>
          <button
            className={`tab-button ${activeTab === 'student' ? 'active' : ''}`}
            onClick={() => setActiveTab('student')}
          >
            Students
          </button>
          <button
            className={`tab-button ${activeTab === 'financial' ? 'active' : ''}`}
            onClick={() => setActiveTab('financial')}
          >
            Financial
          </button>
        </div>

        <div className="reports-content">
          {activeTab === 'overview' && renderOverviewTab()}
          {activeTab === 'enrollment' && renderEnrollmentTab()}
          {activeTab === 'teacher' && renderTeacherTab()}
          {activeTab === 'course' && renderCourseTab()}
          {activeTab === 'student' && renderStudentTab()}
          {activeTab === 'financial' && renderFinancialTab()}
        </div>
      </div>
    </div>
  );
};

export default Reports;