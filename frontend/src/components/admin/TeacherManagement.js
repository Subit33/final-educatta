import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import '../styles/TeacherManagement.css';

const TeacherManagement = () => {
  // State for pending teachers
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(true);

  // State for all teachers
  const [allTeachers, setAllTeachers] = useState([]);
  const [allLoading, setAllLoading] = useState(true);

  // State for teacher details view
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teacherDetails, setTeacherDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // UI State
  const [activeTab, setActiveTab] = useState('pending');
  const [actionLoading, setActionLoading] = useState({});
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch pending teachers
  const fetchPendingTeachers = async () => {
    try {
      setPendingLoading(true);
      const response = await api.get('/admin/teachers/pending');
      setPendingTeachers(response.data);
    } catch (error) {
      console.error('Error fetching pending teachers:', error);
    } finally {
      setPendingLoading(false);
    }
  };

  // Fetch all teachers with pagination and filtering
  const fetchAllTeachers = async () => {
    try {
      setAllLoading(true);
      const response = await api.get('/admin/teachers/all', {
        params: {
          page: currentPage,
          limit: 10,
          search: searchTerm,
          status: statusFilter
        }
      });
      setAllTeachers(response.data.teachers);
      setTotalPages(response.data.pagination.pages);
    } catch (error) {
      console.error('Error fetching all teachers:', error);
    } finally {
      setAllLoading(false);
    }
  };

  // Fetch teacher details
  const fetchTeacherDetails = async (teacherId) => {
    try {
      setDetailsLoading(true);
      const response = await api.get(`/admin/teachers/${teacherId}`);
      setTeacherDetails(response.data);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Error fetching teacher details:', error);
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'pending') {
      fetchPendingTeachers();
    } else {
      fetchAllTeachers();
    }
  }, [activeTab, currentPage, searchTerm, statusFilter]);

  const handleApproveTeacher = async (teacherId) => {
    try {
      setActionLoading(prev => ({ ...prev, [teacherId]: true }));
      await api.put(`/admin/teachers/${teacherId}/approve`);
      fetchPendingTeachers();
    } catch (error) {
      console.error('Error approving teacher:', error);
      alert('Error approving teacher: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [teacherId]: false }));
    }
  };

  const handleRejectTeacher = async (teacherId) => {
    try {
      setActionLoading(prev => ({ ...prev, [teacherId]: true }));
      await api.put(`/admin/teachers/${teacherId}/reject`);
      fetchPendingTeachers();
    } catch (error) {
      console.error('Error rejecting teacher:', error);
      alert('Error rejecting teacher: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [teacherId]: false }));
    }
  };

  const handleEditTeacher = (teacher) => {
    setSelectedTeacher(teacher);
    setShowEditModal(true);
  };

  const handleUpdateTeacher = async () => {
    try {
      setActionLoading(prev => ({ ...prev, update: true }));
      await api.put(`/admin/teachers/${selectedTeacher.id}/details`, selectedTeacher);
      setShowEditModal(false);
      fetchAllTeachers();
      alert('Teacher details updated successfully');
    } catch (error) {
      console.error('Error updating teacher:', error);
      alert('Failed to update teacher details');
    } finally {
      setActionLoading(prev => ({ ...prev, update: false }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSelectedTeacher(prev => ({ ...prev, [name]: value }));
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page when searching
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const renderPendingTeachersTable = () => {
    if (pendingLoading) return <div className="loading-state">Loading pending applications...</div>;
    if (pendingTeachers.length === 0) return <p className="no-data">No pending teacher applications.</p>;

    return (
      <div className="table-container">
        <table className="modern-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Qualification</th>
              <th>Teaching Subjects</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pendingTeachers.map((teacher) => (
              <tr key={teacher.id}>
                <td>{teacher.first_name} {teacher.last_name}</td>
                <td>{teacher.email}</td>
                <td>{teacher.phone_number || 'N/A'}</td>
                <td>{teacher.qualification || 'N/A'}</td>
                <td>
                  {teacher.teaching_subjects && teacher.teaching_subjects.length > 0 
                    ? teacher.teaching_subjects.join(', ') 
                    : 'N/A'}
                </td>
                <td className="action-buttons">
                  <button 
                    className="btn btn-sm btn-primary" 
                    onClick={() => fetchTeacherDetails(teacher.id)}
                  >
                    View
                  </button>
                  <button 
                    className="btn btn-sm btn-success" 
                    onClick={() => handleApproveTeacher(teacher.id)} 
                    disabled={actionLoading[teacher.id]}
                  >
                    {actionLoading[teacher.id] ? 'Processing...' : 'Approve'}
                  </button>
                  <button 
                    className="btn btn-sm btn-error" 
                    onClick={() => handleRejectTeacher(teacher.id)} 
                    disabled={actionLoading[teacher.id]}
                  >
                    {actionLoading[teacher.id] ? 'Processing...' : 'Reject'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderAllTeachersTable = () => {
    if (allLoading) return <div className="loading-state">Loading all teachers...</div>;
    if (allTeachers.length === 0) return <p className="no-data">No teachers found.</p>;

    return (
      <>
        <div className="filter-controls">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search teachers..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="search-input"
            />
          </div>
          <div className="filter-box">
            <select
              value={statusFilter}
              onChange={handleStatusFilterChange}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="interview_scheduled">Interview Scheduled</option>
              <option value="interview_completed">Interview Completed</option>
              <option value="active">Active</option>
            </select>
          </div>
        </div>

        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Qualification</th>
                <th>Teaching Subjects</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {allTeachers.map((teacher) => (
                <tr key={teacher.id}>
                  <td>{teacher.first_name} {teacher.last_name}</td>
                  <td>{teacher.email}</td>
                  <td>
                    <span className={`badge badge-${teacher.application_status}`}>
                      {teacher.application_status}
                    </span>
                  </td>
                  <td>{teacher.qualification || 'N/A'}</td>
                  <td>
                    {teacher.teaching_subjects && teacher.teaching_subjects.length > 0 
                      ? teacher.teaching_subjects.join(', ') 
                      : 'N/A'}
                  </td>
                  <td className="action-buttons">
                    <button 
                      className="btn btn-sm btn-primary" 
                      onClick={() => fetchTeacherDetails(teacher.id)}
                    >
                      View
                    </button>
                    <button 
                      className="btn btn-sm btn-secondary" 
                      onClick={() => handleEditTeacher(teacher)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="pagination-btn"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Next
            </button>
          </div>
        )}
      </>
    );
  };

  const renderTeacherDetails = () => {
    if (!teacherDetails) return null;

    const {
      first_name,
      last_name,
      email,
      phone_number,
      date_of_birth,
      gender,
      qualification,
      atar_score,
      academic_awards,
      teaching_subjects,
      tutoring_experience,
      tutoring_details,
      currently_working,
      current_job,
      current_job_duration,
      current_job_hours,
      currently_studying,
      university_course,
      study_mode,
      study_year,
      description,
      how_hear_about_us,
      available_days,
      max_hours,
      application_status,
      milestones,
      interviews
    } = teacherDetails;

    return (
      <div className="teacher-details">
        <div className="details-section">
          <h3>Personal Information</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Full Name:</span>
              <span className="detail-value">{first_name} {last_name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Email:</span>
              <span className="detail-value">{email}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Phone:</span>
              <span className="detail-value">{phone_number || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date of Birth:</span>
              <span className="detail-value">{date_of_birth ? new Date(date_of_birth).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Gender:</span>
              <span className="detail-value">{gender || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h3>Academic Information</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Qualification:</span>
              <span className="detail-value">{qualification || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">ATAR Score:</span>
              <span className="detail-value">{atar_score || 'N/A'}</span>
            </div>
            <div className="detail-item full-width">
              <span className="detail-label">Academic Awards:</span>
              <span className="detail-value">{academic_awards || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h3>Teaching Information</h3>
          <div className="details-grid">
            <div className="detail-item full-width">
              <span className="detail-label">Teaching Subjects:</span>
              <span className="detail-value">
                {teaching_subjects && teaching_subjects.length > 0 
                  ? teaching_subjects.join(', ') 
                  : 'N/A'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Tutoring Experience:</span>
              <span className="detail-value">{tutoring_experience ? 'Yes' : 'No'}</span>
            </div>
            {tutoring_experience && (
              <div className="detail-item full-width">
                <span className="detail-label">Tutoring Details:</span>
                <span className="detail-value">{tutoring_details || 'N/A'}</span>
              </div>
            )}
            <div className="detail-item full-width">
              <span className="detail-label">Description:</span>
              <span className="detail-value">{description || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h3>Work Information</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Currently Working:</span>
              <span className="detail-value">{currently_working ? 'Yes' : 'No'}</span>
            </div>
            {currently_working && (
              <>
                <div className="detail-item">
                  <span className="detail-label">Current Job:</span>
                  <span className="detail-value">{current_job || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Job Duration:</span>
                  <span className="detail-value">{current_job_duration || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Hours per Week:</span>
                  <span className="detail-value">{current_job_hours || 'N/A'}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="details-section">
          <h3>Education Information</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Currently Studying:</span>
              <span className="detail-value">{currently_studying ? 'Yes' : 'No'}</span>
            </div>
            {currently_studying && (
              <>
                <div className="detail-item">
                  <span className="detail-label">University Course:</span>
                  <span className="detail-value">{university_course || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Study Mode:</span>
                  <span className="detail-value">{study_mode || 'N/A'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Study Year:</span>
                  <span className="detail-value">{study_year || 'N/A'}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="details-section">
          <h3>Availability</h3>
          <div className="details-grid">
            <div className="detail-item full-width">
              <span className="detail-label">Available Days:</span>
              <span className="detail-value">
                {available_days && available_days.length > 0 
                  ? available_days.join(', ') 
                  : 'N/A'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Maximum Hours:</span>
              <span className="detail-value">{max_hours || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">How Heard About Us:</span>
              <span className="detail-value">{how_hear_about_us || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h3>Application Status</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Status:</span>
              <span className="detail-value">
                <span className={`badge badge-${application_status}`}>
                  {application_status}
                </span>
              </span>
            </div>
          </div>
        </div>

        {milestones && milestones.length > 0 && (
          <div className="details-section">
            <h3>Milestone Progress</h3>
            <div className="milestone-list">
              {milestones.map((milestone) => (
                <div key={milestone.id} className={`milestone-item ${milestone.is_completed ? 'completed' : 'pending'}`}>
                  <div className="milestone-title">{milestone.title}</div>
                  <div className="milestone-description">{milestone.description}</div>
                  <div className="milestone-status">
                    {milestone.is_completed ? (
                      <span className="status-completed">Completed on {new Date(milestone.completed_at).toLocaleDateString()}</span>
                    ) : (
                      <span className="status-pending">Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {interviews && interviews.length > 0 && (
          <div className="details-section">
            <h3>Interview History</h3>
            <div className="interview-list">
              {interviews.map((interview) => (
                <div key={interview.id} className="interview-item">
                  <div className="interview-status">
                    <span className={`badge badge-${interview.status}`}>
                      {interview.status}
                    </span>
                  </div>
                  <div className="interview-time">
                    {new Date(interview.start_time).toLocaleString()} - {new Date(interview.end_time).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="teacher-management">
      <div className="page-header">
        <h1>Teacher Management</h1>
        <p>Manage teacher applications and profiles.</p>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending Applications ({pendingTeachers.length})
        </button>
        <button
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Teachers ({allTeachers.length})
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'pending' ? renderPendingTeachersTable() : renderAllTeachersTable()}
      </div>

      {/* Teacher Details Modal */}
      {showDetailsModal && (
        <div className="modal-overlay">
          <div className="modal teacher-details-modal">
            <div className="modal-header">
              <h3>Teacher Details</h3>
              <button className="modal-close" onClick={() => setShowDetailsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {detailsLoading ? (
                <div className="loading-state">Loading teacher details...</div>
              ) : (
                renderTeacherDetails()
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Teacher Modal */}
      {showEditModal && selectedTeacher && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Edit Teacher Details</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="department">Department</label>
                <input
                  type="text"
                  id="department"
                  name="department"
                  value={selectedTeacher.department || ''}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="specialization">Specialization</label>
                <input
                  type="text"
                  id="specialization"
                  name="specialization"
                  value={selectedTeacher.specialization || ''}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="qualification">Qualification</label>
                <input
                  type="text"
                  id="qualification"
                  name="qualification"
                  value={selectedTeacher.qualification || ''}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="experience_years">Years of Experience</label>
                <input
                  type="number"
                  id="experience_years"
                  name="experience_years"
                  value={selectedTeacher.experience_years || ''}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="application_status">Application Status</label>
                <select
                  id="application_status"
                  name="application_status"
                  value={selectedTeacher.application_status}
                  onChange={handleInputChange}
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="interview_scheduled">Interview Scheduled</option>
                  <option value="interview_completed">Interview Completed</option>
                  <option value="active">Active</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateTeacher} disabled={actionLoading.update}>
                {actionLoading.update ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherManagement;