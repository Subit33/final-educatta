import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const TeacherMilestones = () => {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    fetchMilestones();
  }, []);

  const fetchMilestones = async () => {
    try {
      const response = await api.get('/teachers/milestones');
      setMilestones(response.data);
      setCompletedCount(response.data.filter(m => m.is_completed).length);
    } catch (error) {
      console.error('Error fetching milestones:', error);
    }
  };

  const handleCompleteMilestone = async (milestoneId) => {
    setLoading(true);
    try {
      console.log('Completing milestone with ID:', milestoneId);
      console.log('Type of milestoneId:', typeof milestoneId);
      
      // Make sure milestoneId is a number
      const id = parseInt(milestoneId);
      if (isNaN(id)) {
        console.error('Invalid milestone ID:', milestoneId);
        return;
      }
      
      const response = await api.post(`/teachers/milestones/${id}/complete`);
      
      // Update local state
      const updatedMilestones = milestones.map(milestone => {
        if (milestone.id === id) {
          return { ...milestone, is_completed: true };
        }
        return milestone;
      });
      setMilestones(updatedMilestones);
      setCompletedCount(response.data.milestones_completed);
    } catch (error) {
      console.error('Error completing milestone:', error);
      alert('Error completing milestone: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  // Update the handleCompleteAllMilestones function
  const handleCompleteAllMilestones = async () => {
    if (window.confirm('This is a test function to complete all milestones. Continue?')) {
      setLoading(true);
      try {
        // Complete each milestone one by one
        for (const milestone of milestones) {
          if (!milestone.is_completed) {
            console.log('Completing milestone:', milestone.id, milestone.title);
            
            // Make sure milestone.id is a valid number
            const id = parseInt(milestone.id);
            if (!isNaN(id)) {
              await api.post(`/teachers/milestones/${id}/complete`);
            } else {
              console.error('Invalid milestone ID:', milestone.id);
            }
          }
        }
        
        // Refresh milestones data
        const response = await api.get('/teachers/milestones');
        setMilestones(response.data);
        setCompletedCount(response.data.filter(m => m.is_completed).length);
        
        alert('All milestones completed for testing!');
      } catch (error) {
        console.error('Error completing all milestones:', error);
        alert('Error completing milestones: ' + (error.response?.data?.message || error.message));
      } finally {
        setLoading(false);
      }
    }
  };

  const allCompleted = milestones.every(m => m.is_completed);

  return (
    <div className="teacher-milestones">
      <h1>Teacher Milestones</h1>
      <p>Complete all milestones to gain full access to the dashboard.</p>
      <p>Progress: {completedCount}/{milestones.length} milestones completed</p>
      
      {/* TEMPORARY: Test button for completing all milestones */}
      {!allCompleted && (
        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={handleCompleteAllMilestones}
            disabled={loading}
            style={{
              backgroundColor: '#ff5722',
              color: 'white',
              border: 'none',
              padding: '10px 15px',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Processing...' : '⚠️ TEST: Complete All Milestones'}
          </button>
        </div>
      )}
      
      <div className="milestone-list">
        {milestones.map((milestone) => (
          <div key={milestone.id} className={`milestone ${milestone.is_completed ? 'completed' : ''}`}>
            <h3>{milestone.title}</h3>
            <p>{milestone.description}</p>
            {milestone.is_completed && (
              <p className="completed-date">
                Completed on: {new Date(milestone.completed_at).toLocaleDateString()}
              </p>
            )}
            {!milestone.is_completed && (
              <button 
                onClick={() => handleCompleteMilestone(milestone.id)}
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Mark as Complete'}
              </button>
            )}
          </div>
        ))}
      </div>
      
      {allCompleted && (
        <div className="success-message">
          <h2>Congratulations!</h2>
          <p>You have completed all milestones. You now have full access to the dashboard.</p>
          <button 
            onClick={() => window.location.href = '/teacher/dashboard'}
            style={{
              backgroundColor: '#4caf50',
              color: 'white',
              border: 'none',
              padding: '10px 15px',
              borderRadius: '4px',
              cursor: 'pointer',
              marginTop: '15px'
            }}
          >
            Go to Dashboard
          </button>
        </div>
      )}
    </div>
  );
};

export default TeacherMilestones;