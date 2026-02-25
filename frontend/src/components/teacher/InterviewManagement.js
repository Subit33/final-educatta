import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const InterviewManagement = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const response = await api.get('/admin/interviews/pending');
      setInterviews(response.data);
    } catch (error) {
      console.error('Error fetching interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (interviewId, isSecondInterview = false) => {
    try {
      await api.put(`/admin/interviews/${interviewId}/approve`, { isSecondInterview });
      fetchInterviews(); // Refresh the list
    } catch (error) {
      console.error('Error approving interview:', error);
    }
  };

  const handleReject = async (interviewId) => {
    try {
      await api.put(`/admin/interviews/${interviewId}/reject`);
      fetchInterviews(); // Refresh the list
    } catch (error) {
      console.error('Error rejecting interview:', error);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="interview-management">
      <h2>Pending Interviews</h2>
      {interviews.length === 0 ? (
        <p>No pending interviews</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Email</th>
              <th>Date</th>
              <th>Time</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {interviews.map((interview) => (
              <tr key={interview.id}>
                <td>{interview.first_name} {interview.last_name}</td>
                <td>{interview.email}</td>
                <td>{new Date(interview.start_time).toLocaleDateString()}</td>
                <td>{new Date(interview.start_time).toLocaleTimeString()}</td>
                <td>
                  <button 
                    onClick={() => handleApprove(interview.id, interview.second_interview)}
                  >
                    Approve
                  </button>
                  <button 
                    onClick={() => handleReject(interview.id)}
                    className="reject-btn"
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default InterviewManagement;