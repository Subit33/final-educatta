import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import '../styles/StudentManagement.css';

const StudentManagement = () => {
  // State for student data and UI
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState({});
  
  // State for modals
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [detailsTab, setDetailsTab] = useState('personal');
  
  // State for pagination and filtering
  const [pagination, setPagination] = useState({ page: 1, limit: 10, pages: 0, total: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Fetch students from API
  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        status: statusFilter
      };
      
      const response = await api.get('/admin/students', { params });
      setStudents(response.data.students);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error fetching students:', error);
      setError('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, searchTerm, statusFilter]);

  // Effect to fetch students whenever dependencies change
  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    const hasOpenModal = showDetailsModal || showStatusModal || showDeleteModal;
    document.body.style.overflow = hasOpenModal ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [showDetailsModal, showStatusModal, showDeleteModal]);

  // Event Handlers
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page on search
  };

  const handleFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page on filter
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.pages || newPage === pagination.page) return;
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const getVisiblePageItems = (total, current, siblingCount = 1) => {
    const totalPageNumbers = siblingCount * 2 + 5;

    if (total <= totalPageNumbers) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    const leftSibling = Math.max(current - siblingCount, 1);
    const rightSibling = Math.min(current + siblingCount, total);

    const shouldShowLeftEllipsis = leftSibling > 2;
    const shouldShowRightEllipsis = rightSibling < total - 1;

    const firstPage = 1;
    const lastPage = total;

    if (!shouldShowLeftEllipsis && shouldShowRightEllipsis) {
      const leftRange = Array.from({ length: 3 + siblingCount * 2 }, (_, index) => index + 1);
      return [...leftRange, 'ellipsis-right', lastPage];
    }

    if (shouldShowLeftEllipsis && !shouldShowRightEllipsis) {
      const rightRangeStart = total - (3 + siblingCount * 2) + 1;
      const rightRange = Array.from({ length: 3 + siblingCount * 2 }, (_, index) => rightRangeStart + index);
      return [firstPage, 'ellipsis-left', ...rightRange];
    }

    const middleRange = Array.from(
      { length: rightSibling - leftSibling + 1 },
      (_, index) => leftSibling + index
    );

    return [firstPage, 'ellipsis-left', ...middleRange, 'ellipsis-right', lastPage];
  };

  const handleViewDetails = async (studentId) => {
    console.log('Frontend: Attempting to view details for student ID:', studentId);
    
    // Add a check to ensure we have a valid ID
    if (!studentId) {
      console.error('Error: No student ID provided to handleViewDetails');
      toast.error('Error: Invalid student ID.');
      return;
    }

    try {
      const response = await api.get(`/admin/students/${studentId}`);
      console.log('API Response for student details:', response.data); // Log the successful response
      setSelectedStudent(response.data);
      setDetailsTab('personal');
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Error fetching student details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error';
      toast.error(`Failed to load student details: ${errorMessage}`);
    }
  };

  const handleUpdateStatus = () => {
    setShowStatusModal(true);
  };

  const handleStatusUpdate = async () => {
    try {
      setActionLoading(prev => ({ ...prev, status: true }));
      await api.put(`/admin/students/${selectedStudent.id}/status`, {
        sign_up_status: selectedStudent.sign_up_status,
        is_paid: selectedStudent.is_paid,
        trial_start_date: selectedStudent.trial_start_date,
        trial_end_date: selectedStudent.trial_end_date
      });
      
      setShowStatusModal(false);
      fetchStudents();
      toast.success('Student status updated successfully.');
    } catch (error) {
      console.error('Error updating student status:', error);
      toast.error('Failed to update student status.');
    } finally {
      setActionLoading(prev => ({ ...prev, status: false }));
    }
  };

  const handleDeleteStudent = async () => {
    try {
      setActionLoading(prev => ({ ...prev, delete: true }));
      await api.delete(`/admin/students/${selectedStudent.id}`);
      
      setShowDeleteModal(false);
      setSelectedStudent(null);
      fetchStudents();
      toast.success('Student deleted successfully.');
    } catch (error) {
      console.error('Error deleting student:', error);
      toast.error('Failed to delete student.');
    } finally {
      setActionLoading(prev => ({ ...prev, delete: false }));
    }
  };

  const openDeleteModal = (student) => {
    setSelectedStudent(student);
    setShowDeleteModal(true);
  };

  // Helper function to format dates
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  // Render student details modal content
  const renderPersonalInfo = () => {
    if (!selectedStudent) return null;

    const {
      first_name,
      last_name,
      email,
      phone_number,
      student_id,
      high_school_name,
      sign_up_status,
      is_paid,
      created_at
    } = selectedStudent;

    return (
      <div className="info-grid">
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">person</i>
          </div>
          <div className="info-details">
            <div className="info-label">Full Name</div>
            <div className="info-value">{first_name} {last_name}</div>
          </div>
        </div>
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
            <i className="material-icons">badge</i>
          </div>
          <div className="info-details">
            <div className="info-label">Student ID</div>
            <div className="info-value">{student_id}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">school</i>
          </div>
          <div className="info-details">
            <div className="info-label">High School</div>
            <div className="info-value">{high_school_name || 'N/A'}</div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">verified</i>
          </div>
          <div className="info-details">
            <div className="info-label">Status</div>
            <div className="info-value">
              <span className={`status-badge ${sign_up_status}`}>
                {sign_up_status}
              </span>
            </div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">payments</i>
          </div>
          <div className="info-details">
            <div className="info-label">Payment Status</div>
            <div className="info-value">
              <span className={`payment-badge ${is_paid ? 'paid' : 'unpaid'}`}>
                {is_paid ? 'Paid' : 'Unpaid'}
              </span>
            </div>
          </div>
        </div>
        <div className="info-item">
          <div className="info-icon">
            <i className="material-icons">event</i>
          </div>
          <div className="info-details">
            <div className="info-label">Join Date</div>
            <div className="info-value">{formatDate(created_at)}</div>
          </div>
        </div>
      </div>
    );
  };

  const renderParentInfo = () => {
    if (!selectedStudent || !selectedStudent.parent_details) return null;

    const {
      full_name,
      phone_number,
      email_address
    } = selectedStudent.parent_details;

    return (
      <div className="details-panel">
        <div className="details-section-heading">
          <h4>Parent / Guardian</h4>
          <p>Primary family contact details associated with this student.</p>
        </div>
        <div className="highlight-card">
          <div className="highlight-card-icon">
            <i className="material-icons">family_restroom</i>
          </div>
          <div className="highlight-card-content">
            <span className="highlight-card-label">Primary Contact</span>
            <h5>{full_name || 'N/A'}</h5>
            <div className="highlight-card-meta">
              <span>{phone_number || 'No phone listed'}</span>
              <span>{email_address || 'No email listed'}</span>
            </div>
          </div>
        </div>
        <div className="info-grid">
          <div className="info-item">
            <div className="info-icon">
              <i className="material-icons">family_restroom</i>
            </div>
            <div className="info-details">
              <div className="info-label">Parent/Guardian Name</div>
              <div className="info-value">{full_name || 'N/A'}</div>
            </div>
          </div>
          <div className="info-item">
            <div className="info-icon">
              <i className="material-icons">phone</i>
            </div>
            <div className="info-details">
              <div className="info-label">Parent Phone</div>
              <div className="info-value">{phone_number || 'N/A'}</div>
            </div>
          </div>
          <div className="info-item">
            <div className="info-icon">
              <i className="material-icons">email</i>
            </div>
            <div className="info-details">
              <div className="info-label">Parent Email</div>
              <div className="info-value">{email_address || 'N/A'}</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSubjects = () => {
    if (!selectedStudent) return null;

    return (
      <div className="subjects-container">
        {selectedStudent.subjects && selectedStudent.subjects.length > 0 ? (
          <div className="subject-list">
            {selectedStudent.subjects.map((subject, index) => (
              <div key={index} className="subject-chip">
                {subject}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <i className="material-icons">menu_book</i>
            <p>No subjects listed</p>
          </div>
        )}
      </div>
    );
  };

  const renderInterviews = () => {
    if (!selectedStudent) return null;

    return (
      <div className="interviews-container">
        {selectedStudent.interviews && selectedStudent.interviews.length > 0 ? (
          <div className="interview-timeline">
            {selectedStudent.interviews.map((interview, index) => (
              <div key={index} className="interview-card timeline-card">
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <div className="interview-date">
                    <i className="material-icons">event</i>
                    {formatDate(interview.start_time)}
                  </div>
                  <div className="timeline-subtext">
                    {interview.start_time ? new Date(interview.start_time).toLocaleTimeString() : 'Time unavailable'}
                  </div>
                </div>
                <div className="interview-status">
                  <span className={`status-badge ${interview.status}`}>
                    {interview.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <i className="material-icons">calendar_today</i>
            <p>No interviews scheduled</p>
          </div>
        )}
      </div>
    );
  };

  const renderEnrollments = () => {
    if (!selectedStudent) return null;

    return (
      <div className="enrollments-container">
        {selectedStudent.enrollments && selectedStudent.enrollments.length > 0 ? (
          <div className="enrollment-list enrollment-grid">
            {selectedStudent.enrollments.map((enrollment, index) => (
              <div key={index} className="enrollment-card">
                <div className="enrollment-card-top">
                  <div className="enrollment-title">
                    <i className="material-icons">school</i>
                    {enrollment.course_title}
                  </div>
                  <span className="course-code-pill">{enrollment.course_code}</span>
                </div>
                <div className="enrollment-grade">
                  <span>Grade</span>
                  <strong>{enrollment.grade || 'N/A'}</strong>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <i className="material-icons">class</i>
            <p>No course enrollments</p>
          </div>
        )}
      </div>
    );
  };

  const renderDetailsTabContent = () => {
    switch (detailsTab) {
      case 'personal':
        return (
          <div className="details-panel">
            <div className="details-section-heading">
              <h4>Personal Information</h4>
              <p>Core student identity and account details.</p>
            </div>
            {renderPersonalInfo()}
          </div>
        );
      case 'parent':
        return selectedStudent?.parent_details ? renderParentInfo() : (
          <div className="details-panel">
            <div className="details-section-heading">
              <h4>Parent / Guardian</h4>
              <p>Family contact information for communication and support.</p>
            </div>
            <div className="empty-state">
              <i className="material-icons">family_restroom</i>
              <p>No parent details available</p>
            </div>
          </div>
        );
      case 'subjects':
        return (
          <div className="details-panel">
            <div className="details-section-heading">
              <h4>Subjects</h4>
              <p>Subjects the student is currently interested in or enrolled for.</p>
            </div>
            {renderSubjects()}
          </div>
        );
      case 'interviews':
        return (
          <div className="details-panel">
            <div className="details-section-heading">
              <h4>Interview History</h4>
              <p>Scheduled and completed interview activity.</p>
            </div>
            {renderInterviews()}
          </div>
        );
      case 'enrollments':
        return (
          <div className="details-panel">
            <div className="details-section-heading">
              <h4>Course Enrollments</h4>
              <p>Courses and grade information linked to this student.</p>
            </div>
            {renderEnrollments()}
          </div>
        );
      default:
        return renderPersonalInfo();
    }
  };

  const renderStudentOverview = () => {
    if (!selectedStudent) return null;

    const subjectCount = selectedStudent.subjects?.length || 0;
    const interviewCount = selectedStudent.interviews?.length || 0;
    const enrollmentCount = selectedStudent.enrollments?.length || 0;

    return (
      <div className="student-overview-grid">
        <div className="overview-card">
          <span className="overview-label">Student ID</span>
          <span className="overview-value">{selectedStudent.student_id || 'N/A'}</span>
        </div>
        <div className="overview-card">
          <span className="overview-label">Subjects</span>
          <span className="overview-value">{subjectCount}</span>
        </div>
        <div className="overview-card">
          <span className="overview-label">Interviews</span>
          <span className="overview-value">{interviewCount}</span>
        </div>
        <div className="overview-card">
          <span className="overview-label">Enrollments</span>
          <span className="overview-value">{enrollmentCount}</span>
        </div>
      </div>
    );
  };

  // Loading and Error States
  if (loading) return <div className="loading">Loading students...</div>;

  if (error) {
    return (
      <div className="error-container">
        <h1>Error</h1>
        <p>{error}</p>
        <button onClick={fetchStudents}>Try Again</button>
      </div>
    );
  }

  // Main JSX
  return (
    <div className="student-management">
      <h2>Student Management</h2>
      
      {/* Search and Filter Bar */}
      <div className="filter-bar">
        <div className="search-box">
          <i className="material-icons">search</i>
          <input
            type="text"
            placeholder="Search by name, email, or student ID..."
            value={searchTerm}
            onChange={handleSearch}
          />
        </div>
        
        <div className="filter-group">
          <i className="material-icons">filter_list</i>
          <select
            value={statusFilter}
            onChange={handleFilterChange}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="interview_scheduled">Interview Scheduled</option>
            <option value="interview_completed">Interview Completed</option>
            <option value="trial">Trial</option>
            <option value="paid">Paid</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>
      
      {/* Student List Table */}
      <div className="student-list">
        {students.length === 0 ? (
          <div className="empty-state">
            <i className="material-icons">person_search</i>
            <p>No students found</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Student ID</th>
                <th>High School</th>
                <th>Status</th>
                <th>Join Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>{student.id}</td>
                  <td>{student.first_name} {student.last_name}</td>
                  <td>{student.email}</td>
                  <td>{student.student_id}</td>
                  <td>{student.high_school_name || 'N/A'}</td>
                  <td>
                    <span className={`status-badge ${student.sign_up_status}`}>
                      {student.sign_up_status}
                    </span>
                  </td>
                  <td>{formatDate(student.created_at)}</td>
                  <td className="actions">
                    <button 
                      onClick={() => handleViewDetails(student.id)}
                      className="view-btn"
                    >
                      <i className="material-icons">visibility</i>
                    </button>
                    <button 
                      onClick={() => openDeleteModal(student)}
                      className="delete-btn"
                    >
                      <i className="material-icons">delete</i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="pagination">
          <div className="pagination-pages">
            {getVisiblePageItems(pagination.pages, pagination.page).map((item, index) => {
              if (typeof item !== 'number') {
                return (
                  <span key={`${item}-${index}`} className="pagination-ellipsis" aria-hidden="true">
                    ...
                  </span>
                );
              }

              return (
                <button
                  key={item}
                  onClick={() => handlePageChange(item)}
                  className={`pagination-btn pagination-number ${item === pagination.page ? 'active' : ''}`}
                  aria-current={item === pagination.page ? 'page' : undefined}
                >
                  {item}
                </button>
              );
            })}
          </div>
          
          <div className="pagination-info">
            <span>Page {pagination.page} of {pagination.pages}</span>
            <span>{pagination.total} total</span>
          </div>
        </div>
      )}

      {/* Student Details Modal */}
      {showDetailsModal && selectedStudent && createPortal(
        <div className="student-modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="student-modal-content student-details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="student-modal-header">
              <h3>Student Details</h3>
              <button className="student-modal-close" onClick={() => setShowDetailsModal(false)}>
                <i className="material-icons">close</i>
              </button>
            </div>
            
            <div className="student-modal-body">
              <div className="student-header">
                <div className="student-avatar">
                  <div className="avatar-circle">
                    {selectedStudent.first_name ? selectedStudent.first_name.charAt(0).toUpperCase() : ''}
                    {selectedStudent.last_name ? selectedStudent.last_name.charAt(0).toUpperCase() : ''}
                  </div>
                </div>
                <div className="student-info">
                  <h3>{selectedStudent.first_name} {selectedStudent.last_name}</h3>
                  <p className="student-subtitle">{selectedStudent.email}</p>
                  <div className="student-meta">
                    <span className={`status-badge ${selectedStudent.sign_up_status}`}>
                      {selectedStudent.sign_up_status}
                    </span>
                    <span className={`payment-badge ${selectedStudent.is_paid ? 'paid' : 'unpaid'}`}>
                      {selectedStudent.is_paid ? 'Paid' : 'Unpaid'}
                    </span>
                  </div>
                </div>
              </div>

              {renderStudentOverview()}

              <div className="student-tabs">
                <button 
                  className={`tab-button ${detailsTab === 'personal' ? 'active' : ''}`}
                  onClick={() => setDetailsTab('personal')}
                >
                  Personal
                </button>
                <button 
                  className={`tab-button ${detailsTab === 'parent' ? 'active' : ''}`}
                  onClick={() => setDetailsTab('parent')}
                >
                  Parent
                </button>
                <button 
                  className={`tab-button ${detailsTab === 'subjects' ? 'active' : ''}`}
                  onClick={() => setDetailsTab('subjects')}
                >
                  Subjects
                </button>
                <button 
                  className={`tab-button ${detailsTab === 'interviews' ? 'active' : ''}`}
                  onClick={() => setDetailsTab('interviews')}
                >
                  Interviews
                </button>
                <button 
                  className={`tab-button ${detailsTab === 'enrollments' ? 'active' : ''}`}
                  onClick={() => setDetailsTab('enrollments')}
                >
                  Enrollments
                </button>
              </div>

              <div className="student-tab-content">
                {renderDetailsTabContent()}
              </div>
            </div>
            
            <div className="student-modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
              <button className="btn btn-primary" onClick={handleUpdateStatus}>Update Status</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Update Status Modal */}
      {showStatusModal && selectedStudent && createPortal(
        <div className="student-modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="student-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="student-modal-header">
              <h3>Update Student Status</h3>
              <button className="student-modal-close" onClick={() => setShowStatusModal(false)}>
                <i className="material-icons">close</i>
              </button>
            </div>
            
            <div className="student-modal-body">
              <div className="form-group">
                <label htmlFor="sign_up_status">Sign-up Status</label>
                <select
                  id="sign_up_status"
                  value={selectedStudent.sign_up_status}
                  onChange={(e) => setSelectedStudent({...selectedStudent, sign_up_status: e.target.value})}
                >
                  <option value="pending">Pending</option>
                  <option value="interview_scheduled">Interview Scheduled</option>
                  <option value="interview_completed">Interview Completed</option>
                  <option value="trial">Trial</option>
                  <option value="paid">Paid</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={selectedStudent.is_paid}
                    onChange={(e) => setSelectedStudent({...selectedStudent, is_paid: e.target.checked})}
                  />
                  <span>Paid</span>
                </label>
              </div>
              
              <div className="form-group">
                <label htmlFor="trial_start_date">Trial Start Date</label>
                <input
                  type="date"
                  id="trial_start_date"
                  value={selectedStudent.trial_start_date ? new Date(selectedStudent.trial_start_date).toISOString().split('T')[0] : ''}
                  onChange={(e) => setSelectedStudent({...selectedStudent, trial_start_date: e.target.value})}
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="trial_end_date">Trial End Date</label>
                <input
                  type="date"
                  id="trial_end_date"
                  value={selectedStudent.trial_end_date ? new Date(selectedStudent.trial_end_date).toISOString().split('T')[0] : ''}
                  onChange={(e) => setSelectedStudent({...selectedStudent, trial_end_date: e.target.value})}
                />
              </div>
            </div>
            
            <div className="student-modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={handleStatusUpdate}
                disabled={actionLoading.status}
              >
                {actionLoading.status ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedStudent && createPortal(
        <div className="student-modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="student-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="student-modal-header">
              <h3>Confirm Delete</h3>
              <button className="student-modal-close" onClick={() => setShowDeleteModal(false)}>
                <i className="material-icons">close</i>
              </button>
            </div>
            
            <div className="student-modal-body">
              <div className="delete-confirmation">
                <i className="material-icons">warning</i>
                <p>Are you sure you want to delete {selectedStudent.first_name} {selectedStudent.last_name}?</p>
                <p>This action cannot be undone.</p>
              </div>
            </div>
            
            <div className="student-modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
              <button 
                className="btn btn-danger" 
                onClick={handleDeleteStudent}
                disabled={actionLoading.delete}
              >
                {actionLoading.delete ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default StudentManagement;