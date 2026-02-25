import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherCourses.css';

const TeacherCourses = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();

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

  const confirmLogout = () => {
    logout();
    navigate('/login');
    setShowLogoutModal(false);
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const handleCreateCourse = () => {
    navigate('/teacher/courses/create');
  };

  const handleEditCourse = (courseId) => {
    navigate(`/teacher/courses/${courseId}/edit`);
  };

  const handleViewCourse = (courseId) => {
    navigate(`/teacher/courses/${courseId}`);
  };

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
          <h1>My Courses</h1>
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
        <h1>My Courses</h1>
        <button className="logout-button" onClick={handleLogoutClick}>
          <span className="logout-icon">🚪</span>
          Logout
        </button>
        <button className="back-button" onClick={handleBackToDashboard}>
          <span className="back-icon">←</span>
          Back to Dashboard
        </button>
      </div>
      
      <div className="courses-actions">
        <button onClick={handleCreateCourse} className="create-course-btn">
          <span className="btn-icon">+</span>
          Create New Course
        </button>
      </div>
      
      <div className="courses-container">
        {courses.length === 0 ? (
          <div className="empty-state">
            <h2>No Courses Yet</h2>
            <p>You haven't created any courses yet. Click "Create New Course" to get started.</p>
            <button onClick={handleCreateCourse} className="create-course-btn">
              <span className="btn-icon">+</span>
              Create Your First Course
            </button>
          </div>
        ) : (
          <div className="courses-grid">
            {courses.map((course) => (
              <div key={course.id} className="course-card">
                <div className="course-header">
                  <h3>{course.title}</h3>
                  <span className={`course-status ${course.status}`}>
                    {course.status}
                  </span>
                </div>
                
                <div className="course-content">
                  <p className="course-description">{course.description}</p>
                  
                  <div className="course-meta">
                    <div className="meta-item">
                      <span className="meta-label">Course Code:</span>
                      <span className="meta-value">{course.code}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Level:</span>
                      <span className="meta-value">{course.level || 'N/A'}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Students:</span>
                      <span className="meta-value">{course.student_count || 0}</span>
                    </div>
                  </div>
                </div>
                
                <div className="course-actions">
                  <button 
                    onClick={() => handleViewCourse(course.id)}
                    className="view-btn"
                  >
                    View Details
                  </button>
                  <button 
                    onClick={() => handleEditCourse(course.id)}
                    className="edit-btn"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="logout-modal">
          <div className="logout-modal-content">
            <h3>Confirm Logout</h3>
            <p>Are you sure you want to logout?</p>
            <div className="logout-modal-actions">
              <button className="cancel-logout" onClick={cancelLogout}>Cancel</button>
              <button className="confirm-logout" onClick={confirmLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherCourses;