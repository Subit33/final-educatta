import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import '../styles/TeacherInterviewManagement.css';

const TeacherInterviewManagement = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [teacherDetails, setTeacherDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');

  useEffect(() => {
    fetchScheduledInterviews();
  }, []);

  useEffect(() => {
    if (showDetailsModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [showDetailsModal]);

  const fetchScheduledInterviews = async () => {
    try {
      const response = await api.get('/admin/interviews/teachers');
      // For each interview, fetch the teacher details
      const interviewsWithDetails = await Promise.all(
        response.data.map(async (interview) => {
          try {
            const teacherResponse = await api.get(`/admin/teachers/${interview.teacher_id}`);
            return { 
              ...interview, 
              interview_id: interview.id,
              // Store the original teacher_id separately
              original_teacher_id: interview.teacher_id,
              // Merge teacher data with interview data
              ...teacherResponse.data 
            };
          } catch (error) {
            console.error(`Error fetching details for teacher ${interview.teacher_id}:`, error);
            return interview; // Return the original interview if teacher details fetch fails
          }
        })
      );
      setInterviews(interviewsWithDetails);
      console.log('Fetched teacher interviews with details:', interviewsWithDetails);
    } catch (error) {
      console.error('Error fetching teacher interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeacherDetails = async (teacherId) => {
    if (!teacherId) {
      console.error('No teacher ID provided');
      return;
    }
    
    try {
      setDetailsLoading(true);
      const response = await api.get(`/admin/teachers/${teacherId}`);
      setTeacherDetails(response.data);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Error fetching teacher details:', error);
      alert('Failed to fetch teacher details: ' + (error.response?.data?.message || error.message));
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleApproveInterview = async (interviewId) => {
    try {
      setActionLoading(prev => ({ ...prev, [interviewId]: true }));
      const response = await api.put(`/admin/interviews/teachers/${interviewId}/approve`);
      console.log('Interview approved:', response.data);
      
      // Refresh list
      fetchScheduledInterviews();
    } catch (error) {
      console.error('Error approving interview:', error);
      alert('Error approving interview: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [interviewId]: false }));
    }
  };

  const handleRejectInterview = async (interviewId) => {
    const reasonInput = window.prompt('Enter the cancellation reason to send to the teacher:');
    if (reasonInput === null) {
      return;
    }

    const cancellationReason = reasonInput.trim();
    if (!cancellationReason) {
      alert('A cancellation reason is required.');
      return;
    }

    try {
      setActionLoading(prev => ({ ...prev, [interviewId]: true }));
      const response = await api.put(`/admin/interviews/${interviewId}/reject`, {
        userType: 'teacher',
        cancellationReason
      });
      console.log('Interview rejected:', response.data);
      
      // Refresh list
      fetchScheduledInterviews();
    } catch (error) {
      console.error('Error rejecting interview:', error);
      alert('Error rejecting interview: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [interviewId]: false }));
    }
  };

  // Calculate teacher acceptance score based on various factors
  const calculateAcceptanceScore = (teacher) => {
    // Check if teacher data is valid
    if (!teacher) {
      return {
        score: 0,
        maxScore: 120,
        percentage: 0,
        recommendation: 'Not Recommended',
        recommendationColor: '#f44336',
        factors: []
      };
    }
    
    let score = 0;
    let factors = [];
    
    // Education factor (max 30 points)
    if (teacher.qualification) {
      score += 15;
      factors.push({ name: 'Has Qualification', points: 15, achieved: true });
    }
    
    if (teacher.atar_score && teacher.atar_score !== 'N/A') {
      const atar = parseFloat(teacher.atar_score);
      if (atar >= 95) {
        score += 15;
        factors.push({ name: 'High ATAR Score (95+)', points: 15, achieved: true });
      } else if (atar >= 90) {
        score += 10;
        factors.push({ name: 'Good ATAR Score (90-94)', points: 10, achieved: true });
      } else if (atar >= 80) {
        score += 5;
        factors.push({ name: 'Average ATAR Score (80-89)', points: 5, achieved: true });
      } else {
        factors.push({ name: 'Low ATAR Score (<80)', points: 0, achieved: false });
      }
    }
    
    // Experience factor (max 25 points)
    if (teacher.tutoring_experience) {
      score += 15;
      factors.push({ name: 'Has Tutoring Experience', points: 15, achieved: true });
    }
    
    if (teacher.currently_working) {
      score += 10;
      factors.push({ name: 'Currently Employed', points: 10, achieved: true });
    }
    
    // Education factor (max 20 points)
    if (teacher.currently_studying) {
      score += 10;
      factors.push({ name: 'Currently Studying', points: 10, achieved: true });
      
      if (teacher.study_mode === 'full-time') {
        score += 5;
        factors.push({ name: 'Full-time Study', points: 5, achieved: true });
      }
    }
    
    // Teaching subjects factor (max 15 points)
    if (teacher.teaching_subjects && teacher.teaching_subjects.length > 0) {
      score += 10;
      factors.push({ name: 'Has Teaching Subjects', points: 10, achieved: true });
      
      if (teacher.teaching_subjects.length >= 3) {
        score += 5;
        factors.push({ name: 'Multiple Teaching Subjects', points: 5, achieved: true });
      }
    }
    
    // Availability factor (max 10 points)
    if (teacher.available_days && teacher.available_days.length > 0) {
      score += 5;
      factors.push({ name: 'Has Available Days', points: 5, achieved: true });
      
      if (teacher.available_days.length >= 3) {
        score += 5;
        factors.push({ name: 'Multiple Available Days', points: 5, achieved: true });
      }
    }
    
    // Max hours factor (max 10 points)
    if (teacher.max_hours && parseInt(teacher.max_hours) >= 10) {
      score += 10;
      factors.push({ name: 'Available 10+ Hours', points: 10, achieved: true });
    } else if (teacher.max_hours && parseInt(teacher.max_hours) >= 5) {
      score += 5;
      factors.push({ name: 'Available 5-9 Hours', points: 5, achieved: true });
    }
    
    // Description factor (max 10 points)
    if (teacher.description && teacher.description.length > 100) {
      score += 10;
      factors.push({ name: 'Detailed Description', points: 10, achieved: true });
    } else if (teacher.description && teacher.description.length > 0) {
      score += 5;
      factors.push({ name: 'Has Description', points: 5, achieved: true });
    }
    
    // Academic awards factor (max 10 points)
    if (teacher.academic_awards && teacher.academic_awards.length > 0) {
      score += 10;
      factors.push({ name: 'Has Academic Awards', points: 10, achieved: true });
    }
    
    // Determine recommendation based on score
    let recommendation;
    let recommendationColor;
    
    if (score >= 80) {
      recommendation = 'Highly Recommended';
      recommendationColor = '#4caf50';
    } else if (score >= 60) {
      recommendation = 'Recommended';
      recommendationColor = '#2196f3';
    } else if (score >= 40) {
      recommendation = 'Consider';
      recommendationColor = '#ff9800';
    } else {
      recommendation = 'Not Recommended';
      recommendationColor = '#f44336';
    }
    
    return {
      score,
      maxScore: 120,
      percentage: Math.round((score / 120) * 100),
      recommendation,
      recommendationColor,
      factors
    };
  };

  const renderPersonalInfo = () => {
    if (!teacherDetails) return null;

    const {
      email,
      phone_number,
      date_of_birth,
      gender,
    } = teacherDetails;

    return (
      <div className="info-grid">
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">email</i>
          </div>
          <div className="info-details">
            <div className="info-label">Email</div>
            <div className="info-value">{email}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">phone</i>
          </div>
          <div className="info-details">
            <div className="info-label">Phone</div>
            <div className="info-value">{phone_number || 'N/A'}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">cake</i>
          </div>
          <div className="info-details">
            <div className="info-label">Date of Birth</div>
            <div className="info-value">{date_of_birth ? new Date(date_of_birth).toLocaleDateString() : 'N/A'}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">wc</i>
          </div>
          <div className="info-details">
            <div className="info-label">Gender</div>
            <div className="info-value">{gender || 'N/A'}</div>
          </div>
        </div>
      </div>
    );
  };

  const renderAcademicInfo = () => {
    if (!teacherDetails) return null;

    const {
      qualification,
      atar_score,
      academic_awards,
      currently_studying,
      university_course,
      study_mode,
      study_year,
    } = teacherDetails;

    return (
      <div className="info-grid">
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">school</i>
          </div>
          <div className="info-details">
            <div className="info-label">Qualification</div>
            <div className="info-value">{qualification || 'N/A'}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">grade</i>
          </div>
          <div className="info-details">
            <div className="info-label">ATAR Score</div>
            <div className="info-value">{atar_score || 'N/A'}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">emoji_events</i>
          </div>
          <div className="info-details">
            <div className="info-label">Academic Awards</div>
            <div className="info-value">{academic_awards || 'N/A'}</div>
          </div>
        </div>
        {currently_studying && (
          <>
            <div className="info-item">
              <div className="info-icon">
                <i className="material-icons">account_balance</i>
              </div>
              <div className="info-details">
                <div className="info-label">University Course</div>
                <div className="info-value">{university_course || 'N/A'}</div>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon">
                <i className="material-icons">schedule</i>
              </div>
              <div className="info-details">
                <div className="info-label">Study Mode</div>
                <div className="info-value">{study_mode || 'N/A'}</div>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon">
                <i className="material-icons">bookmark</i>
              </div>
              <div className="info-details">
                <div className="info-label">Study Year</div>
                <div className="info-value">{study_year || 'N/A'}</div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderTeachingInfo = () => {
    if (!teacherDetails) return null;

    const {
      teaching_subjects,
      tutoring_experience,
      tutoring_details,
      description,
    } = teacherDetails;

    return (
      <div className="info-grid">
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">menu_book</i>
          </div>
          <div className="info-details">
            <div className="info-label">Teaching Subjects</div>
            <div className="info-value">
              {teaching_subjects && teaching_subjects.length > 0 
                ? teaching_subjects.join(', ') 
                : 'N/A'}
            </div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">history_edu</i>
          </div>
          <div className="info-details">
            <div className="info-label">Tutoring Experience</div>
            <div className="info-value">{tutoring_experience ? 'Yes' : 'No'}</div>
          </div>
        </div>
        {tutoring_experience && (
          <div className="info-item">
            <div className="info-icon">
              <i className="material-icons">description</i>
            </div>
            <div className="info-details">
              <div className="info-label">Tutoring Details</div>
              <div className="info-value">{tutoring_details || 'N/A'}</div>
            </div>
          </div>
        )}
        <div className="info-item full-width">
          <div className="info-icon">
            <i className="material-icons">person</i>
          </div>
          <div className="info-details">
            <div className="info-label">About</div>
            <div className="info-value">{description || 'N/A'}</div>
          </div>
        </div>
      </div>
    );
  };

  const renderWorkInfo = () => {
    if (!teacherDetails) return null;

    const {
      currently_working,
      current_job,
      current_job_duration,
      current_job_hours,
      available_days,
      max_hours,
      how_hear_about_us,
    } = teacherDetails;

    return (
      <div className="info-grid">
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">work</i>
          </div>
          <div className="info-details">
            <div className="info-label">Currently Working</div>
            <div className="info-value">{currently_working ? 'Yes' : 'No'}</div>
          </div>
        </div>
        {currently_working && (
          <>
            <div className="info-item">
              <div className="info-icon">
                <i className="material-icons">business_center</i>
              </div>
              <div className="info-details">
                <div className="info-label">Current Job</div>
                <div className="info-value">{current_job || 'N/A'}</div>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon">
                <i className="material-icons">date_range</i>
              </div>
              <div className="info-details">
                <div className="info-label">Job Duration</div>
                <div className="info-value">{current_job_duration || 'N/A'}</div>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon">
                <i className="material-icons">access_time</i>
              </div>
              <div className="info-details">
                <div className="info-label">Hours per Week</div>
                <div className="info-value">{current_job_hours || 'N/A'}</div>
              </div>
            </div>
          </>
        )}
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">event_available</i>
          </div>
          <div className="info-details">
            <div className="info-label">Available Days</div>
            <div className="info-value">
              {available_days && available_days.length > 0 
                ? available_days.join(', ') 
                : 'N/A'}
            </div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">schedule</i>
          </div>
          <div className="info-details">
            <div className="info-label">Maximum Hours</div>
            <div className="info-value">{max_hours || 'N/A'}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">help_outline</i>
          </div>
          <div className="info-details">
            <div className="info-label">How Heard About Us</div>
            <div className="info-value">{how_hear_about_us || 'N/A'}</div>
          </div>
        </div>
      </div>
    );
  };

  const renderScoreBreakdown = () => {
    if (!teacherDetails) return null;

    const acceptanceScore = calculateAcceptanceScore(teacherDetails);

    return (
      <div className="score-section">
        <div className="score-overview">
          <div className="score-circular">
            <svg viewBox="0 0 36 36" className="circular-chart">
              <path
                className="circle-bg"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="circle"
                stroke={acceptanceScore.recommendationColor}
                strokeDasharray={`${acceptanceScore.percentage}, 100`}
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <text x="18" y="20.35" className="percentage">
                {acceptanceScore.percentage}%
              </text>
            </svg>
          </div>
          <div className="score-details">
            <div className="score-text" style={{ color: acceptanceScore.recommendationColor }}>
              {acceptanceScore.recommendation}
            </div>
            <div className="score-subtext">
              {acceptanceScore.score} / {acceptanceScore.maxScore} points
            </div>
          </div>
        </div>
        <div className="factors-container">
          <h5>Scoring Factors</h5>
          <div className="factors-list">
            {acceptanceScore.factors.map((factor, index) => (
              <div key={index} className="factor-item">
                <div className="factor-info">
                  <div className="factor-name">{factor.name}</div>
                  <div className="factor-points">
                    <span className={`points ${factor.achieved ? 'achieved' : 'not-achieved'}`}>
                      {factor.achieved ? '+' : ''}{factor.points}
                    </span>
                  </div>
                </div>
                <div className="factor-progress">
                  <div 
                    className={`factor-progress-fill ${factor.achieved ? 'achieved' : 'not-achieved'}`}
                    style={{ width: `${factor.points}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderTeacherDetails = () => {
    if (!teacherDetails) return null;

    const {
      first_name,
      last_name,
    } = teacherDetails;

    const acceptanceScore = calculateAcceptanceScore(teacherDetails);

    return (
      <div className="teacher-details">
        <div className="teacher-header">
          <div className="teacher-avatar">
            <div className="avatar-circle" style={{ backgroundColor: acceptanceScore.recommendationColor }}>
              {first_name ? first_name.charAt(0).toUpperCase() : ''}
              {last_name ? last_name.charAt(0).toUpperCase() : ''}
            </div>
          </div>
          <div className="teacher-info">
            <h3>{first_name} {last_name}</h3>
            <div className="teacher-score">
              <div className="score-badge" style={{ backgroundColor: acceptanceScore.recommendationColor }}>
                <span className="score-value">{acceptanceScore.percentage}%</span>
                <span className="score-label">{acceptanceScore.recommendation}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="teacher-tabs">
          <button 
            className={`tab-button ${activeTab === 'personal' ? 'active' : ''}`}
            onClick={() => setActiveTab('personal')}
          >
            Personal
          </button>
          <button 
            className={`tab-button ${activeTab === 'academic' ? 'active' : ''}`}
            onClick={() => setActiveTab('academic')}
          >
            Academic
          </button>
          <button 
            className={`tab-button ${activeTab === 'teaching' ? 'active' : ''}`}
            onClick={() => setActiveTab('teaching')}
          >
            Teaching
          </button>
          <button 
            className={`tab-button ${activeTab === 'work' ? 'active' : ''}`}
            onClick={() => setActiveTab('work')}
          >
            Work
          </button>
          <button 
            className={`tab-button ${activeTab === 'score' ? 'active' : ''}`}
            onClick={() => setActiveTab('score')}
          >
            Score
          </button>
        </div>

        <div className="teacher-tab-content">
          {activeTab === 'personal' && renderPersonalInfo()}
          {activeTab === 'academic' && renderAcademicInfo()}
          {activeTab === 'teaching' && renderTeachingInfo()}
          {activeTab === 'work' && renderWorkInfo()}
          {activeTab === 'score' && renderScoreBreakdown()}
        </div>
      </div>
    );
  };

  if (loading) return <div className="loading">Loading interviews...</div>;

  return (
    <div className="teacher-interview-management">
      <div className="page-header">
        <div>
          <h2>Teacher Interview Management</h2>
          <p className="page-subtitle">Review scheduled teacher interviews and make approval decisions.</p>
        </div>
      </div>
      
      <div className="interview-list-card">
        <h3>Scheduled Teacher Interviews</h3>
        {interviews.length === 0 ? (
          <p>No scheduled teacher interviews</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Teacher Name</th>
                  <th>Email</th>
                  <th>Score</th>
                  <th>Recommendation</th>
                  <th>Interview Date &amp; Time</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((interview) => {
                  // Calculate acceptance score with the merged data
                  const acceptanceScore = calculateAcceptanceScore(interview);
                  
                  return (
                    <tr key={interview.id}>
                      <td>{interview.first_name} {interview.last_name}</td>
                      <td>{interview.email}</td>
                      <td>
                        <div className="score-cell">
                          <div className="mini-score-circle" style={{ borderColor: acceptanceScore.recommendationColor }}>
                            <span>{acceptanceScore.percentage}%</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span 
                          className="recommendation-badge" 
                          style={{ backgroundColor: acceptanceScore.recommendationColor }}
                        >
                          {acceptanceScore.recommendation}
                        </span>
                      </td>
                      <td>
                        {interview.start_time
                          ? new Date(interview.start_time).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : 'N/A'}
                      </td>
                      <td>
                        <span className={`status-badge ${interview.status}`}>
                          {interview.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="action-btn view"
                            onClick={() => {
                              if (interview.original_teacher_id) {
                                fetchTeacherDetails(interview.original_teacher_id);
                              } else {
                                alert('Invalid teacher ID');
                              }
                            }}
                          >
                            <i className="fa-solid fa-eye" />
                            <span>View</span>
                          </button>
                          <button
                            className="action-btn approve"
                            onClick={() => handleApproveInterview(interview.interview_id)}
                            disabled={actionLoading[interview.interview_id] || interview.status !== 'scheduled'}
                          >
                            {actionLoading[interview.interview_id]
                              ? <i className="fa-solid fa-spinner fa-spin" />
                              : <><i className="fa-solid fa-check" /><span>Approve</span></>}
                          </button>
                          <button
                            className="action-btn reject"
                            onClick={() => handleRejectInterview(interview.interview_id)}
                            disabled={actionLoading[interview.interview_id] || interview.status !== 'scheduled'}
                          >
                            {actionLoading[interview.interview_id]
                              ? <i className="fa-solid fa-spinner fa-spin" />
                                : <><i className="fa-solid fa-xmark" /><span>Cancel</span></>}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Teacher Details Modal */}
      {showDetailsModal && createPortal(
        <div className="teacher-modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="teacher-modal teacher-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="teacher-modal-header">
              <h3>Teacher Details</h3>
              <button className="teacher-modal-close" onClick={() => setShowDetailsModal(false)}>
                <i className="material-icons">close</i>
              </button>
            </div>
            <div className="teacher-modal-body">
              {detailsLoading ? (
                <div className="loading-state">Loading teacher details...</div>
              ) : (
                renderTeacherDetails()
              )}
            </div>
            <div className="teacher-modal-footer">
              <button
                style={{
                  padding: '0.5rem 1.25rem',
                  background: '#fff',
                  border: '1px solid rgba(226,232,240,0.9)',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontFamily: 'inherit',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  color: '#374151',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.07)'
                }}
                onClick={() => setShowDetailsModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default TeacherInterviewManagement;