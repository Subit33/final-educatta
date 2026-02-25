import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import '../styles/StudentInterviewManagement.css';

const InterviewManagement = () => {
  const [studentInterviews, setStudentInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const response = await api.get('/admin/interviews/students');
      setStudentInterviews(response.data);
      console.log('Fetched interviews:', response.data);
    } catch (error) {
      console.error('Error fetching interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveInterview = async (interviewId, isSecondInterview = false) => {
    try {
      setActionLoading(prev => ({ ...prev, [interviewId]: true }));
      
      const response = await api.put(`/admin/interviews/students/${interviewId}/approve`, { isSecondInterview });
      console.log('Approve response:', response.data);
      
      // Refresh list after a short delay to ensure database is updated
      setTimeout(() => {
        fetchInterviews();
      }, 500);
    } catch (error) {
      console.error('Error approving interview:', error);
      alert('Error approving interview: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [interviewId]: false }));
    }
  };

  const handleRejectInterview = async (interviewId) => {
    try {
      setActionLoading(prev => ({ ...prev, [interviewId]: true }));
      
      const response = await api.put(`/admin/interviews/${interviewId}/reject`, { userType: 'student' });
      console.log('Reject response:', response.data);
      
      // Refresh list after a short delay to ensure database is updated
      setTimeout(() => {
        fetchInterviews();
      }, 500);
    } catch (error) {
      console.error('Error rejecting interview:', error);
      alert('Error rejecting interview: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [interviewId]: false }));
    }
  };

  if (loading) return <div className="loading-container"><div className="loading-spinner"></div>Loading interviews...</div>;

  return (
    <div className="interview-management">
      <div className="page-header">
        <h1>Student Interview Management</h1>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={fetchInterviews}>
            <i className="material-icons">refresh</i>
            Refresh
          </button>
        </div>
      </div>
      
      <div className="interview-container">
        <h2 className="section-title">Pending Student Interviews</h2>
        {studentInterviews.length === 0 ? (
          <div className="empty-state">
            <i className="material-icons">event_busy</i>
            <p>No pending student interviews</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="interview-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {studentInterviews.map((interview) => (
                  <tr key={interview.id}>
                    <td>{interview.id}</td>
                    <td>{interview.first_name} {interview.last_name}</td>
                    <td>{interview.email}</td>
                    <td>{interview.start_time ? new Date(interview.start_time).toLocaleDateString() : 'N/A'}</td>
                    <td>{interview.start_time ? new Date(interview.start_time).toLocaleTimeString() : 'N/A'}</td>
                    <td>
                      <span className={`interview-type ${interview.is_second_interview ? 'second' : 'first'}`}>
                        {interview.is_second_interview ? 'Second' : 'First'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${interview.status}`}>
                        {interview.status}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          onClick={() => handleApproveInterview(interview.id, interview.is_second_interview)}
                          className="btn btn-success"
                          disabled={actionLoading[interview.id]}
                        >
                          {actionLoading[interview.id] ? (
                            <i className="material-icons spinner"></i>
                          ) : (
                            <i className="material-icons">check_circle</i>
                          )}
                          {actionLoading[interview.id] ? 'Approving...' : 'Approve'}
                        </button>
                        <button 
                          onClick={() => handleRejectInterview(interview.id)}
                          className="btn btn-danger"
                          disabled={actionLoading[interview.id]}
                        >
                          {actionLoading[interview.id] ? (
                            <i className="material-icons spinner"></i>
                          ) : (
                            <i className="material-icons">cancel</i>
                          )}
                          {actionLoading[interview.id] ? 'Rejecting...' : 'Reject'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewManagement;