import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import '../styles/ClassManagement.css';

const SUPPORTED_CURRENCIES = ['AUD', 'USD', 'EUR', 'GBP', 'NZD', 'CAD'];

const ClassManagement = () => {
  // State for classes
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // State for filters
  const [searchTerm, setSearchTerm] = useState('');
  const [campusFilter, setCampusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');

  // State for class form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);

  // State for form error messages
  const [formError, setFormError] = useState('');

  // State for reference data
  const [teachers, setTeachers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [courses, setCourses] = useState([]);

  // State for form data
  const [formData, setFormData] = useState({
    course_id: '',
    teacher_id: '',
    academic_year: new Date().getFullYear(),
    term: 'term1',
    start_date: '',
    end_date: '',
    campus: 'Bentley',
    max_capacity: 12,
    enrollment_fee: '',
    currency: 'AUD',
    schedules: [
      {
        day_of_week: 'monday',
        start_time: '09:00',
        end_time: '10:00',
        room_number: 'Room 101'
      }
    ]
  });

  // Function to convert 24-hour time format to 12-hour format with AM/PM
  const formatTimeTo12Hour = (timeString) => {
    if (!timeString) return '';
    
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12; // Convert 0 to 12 for 12 AM
    
    return `${displayHour}:${minutes} ${ampm}`;
  };

  // Fetch classes
  const fetchClasses = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/classes', {
        params: {
          page: currentPage,
          limit: 10,
          search: searchTerm,
          campus: campusFilter,
          course: courseFilter
        }
      });
      
      setClasses(response.data.classes);
      setTotalPages(response.data.pagination.pages);
    } catch (err) {
      console.error('Error fetching classes:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, campusFilter, courseFilter]);

  // Fetch reference data
  const fetchReferenceData = useCallback(async () => {
    try {
      const [teachersRes, roomsRes, coursesRes] = await Promise.all([
        api.get('/admin/classes/reference/teachers'),
        api.get('/admin/classes/reference/rooms'),
        api.get('/admin/classes/reference/courses')
      ]);
      
      setTeachers(teachersRes.data);
      setRooms(roomsRes.data);
      setCourses(coursesRes.data);
    } catch (err) {
      console.error('Error fetching reference data:', err);
    }
  }, []);

  useEffect(() => {
    fetchClasses();
    fetchReferenceData();
  }, [fetchClasses, fetchReferenceData]);

  const handleCreateClass = async () => {
    // Clear any previous errors
    setFormError('');
    
    // Validate form data before submission
    if (!formData.course_id || !formData.teacher_id || !formData.start_date || !formData.end_date) {
      setFormError('Please fill in all required fields');
      return;
    }
    
    try {
      await api.post('/admin/classes', formData);
      setShowCreateForm(false);
      resetForm();
      fetchClasses();
      // Show success message
      setFormError('Class created successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error creating class:', error);
      // Show more detailed error message
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error creating class: ' + errorMessage);
    }
  };

  const handleUpdateClass = async () => {
    // Clear any previous errors
    setFormError('');
    
    // Validate form data before submission
    if (!formData.course_id || !formData.teacher_id || !formData.start_date || !formData.end_date) {
      setFormError('Please fill in all required fields');
      return;
    }
    
    try {
      await api.put(`/admin/classes/${selectedClass.id}`, formData);
      setShowEditForm(false);
      resetForm();
      fetchClasses();
      // Show success message
      setFormError('Class updated successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error updating class:', error);
      // Show more detailed error message
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error updating class: ' + errorMessage);
    }
  };

  const handleDeleteClass = async (classId) => {
    if (window.confirm('Are you sure you want to delete this class?')) {
      try {
        await api.delete(`/admin/classes/${classId}`);
        setShowEditForm(false);
        fetchClasses();
        // Show success message
        setFormError('Class deleted successfully');
        setTimeout(() => setFormError(''), 3000);
      } catch (error) {
        console.error('Error deleting class:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
        setFormError('Error deleting class: ' + errorMessage);
      }
    }
  };

  const handleEditClass = async (classItem) => {
    try {
      // Clear any previous errors
      setFormError('');
      
      // Fetch full class details
      const response = await api.get(`/admin/classes/${classItem.id}`);
      const fullClass = response.data;
      
      setSelectedClass(fullClass);
      setFormData({
        course_id: fullClass.course_id,
        teacher_id: fullClass.teacher_id,
        academic_year: fullClass.academic_year,
        term: fullClass.term,
        start_date: fullClass.start_date,
        end_date: fullClass.end_date,
        campus: fullClass.campus,
        max_capacity: fullClass.max_capacity,
        enrollment_fee: fullClass.enrollment_fee === null || fullClass.enrollment_fee === undefined ? '' : fullClass.enrollment_fee,
        currency: (fullClass.currency || 'AUD').toUpperCase(),
        schedules: fullClass.schedules || []
      });
      setShowEditForm(true);
    } catch (error) {
      console.error('Error fetching class details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error fetching class details: ' + errorMessage);
    }
  };

  const handleViewClass = async (classItem) => {
    try {
      // Clear any previous errors
      setFormError('');
      
      // Fetch full class details
      const response = await api.get(`/admin/classes/${classItem.id}`);
      const fullClass = response.data;
      
      setSelectedClass(fullClass);
      setShowViewModal(true);
    } catch (error) {
      console.error('Error fetching class details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error fetching class details: ' + errorMessage);
    }
  };

  const resetForm = () => {
    setFormData({
      course_id: '',
      teacher_id: '',
      academic_year: new Date().getFullYear(),
      term: 'term1',
      start_date: '',
      end_date: '',
      campus: 'Bentley',
      max_capacity: 12,
      enrollment_fee: '',
      currency: 'AUD',
      schedules: [
        {
          day_of_week: 'monday',
          start_time: '09:00',
          end_time: '10:00',
          room_number: 'Room 101'
        }
      ]
    });
    setSelectedClass(null);
    // Clear any errors when resetting form
    setFormError('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (formError) setFormError('');
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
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

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleCampusFilterChange = (e) => {
    setCampusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleCourseFilterChange = (e) => {
    setCourseFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleRemoveSchedule = (index) => {
    setFormData(prev => ({
      ...prev,
      schedules: prev.schedules.filter((_, i) => i !== index)
    }));
  };

  const handleScheduleChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      schedules: prev.schedules.map((schedule, i) => 
        i === index ? { ...schedule, [field]: value } : schedule
      )
    }));
  };

  // Helper function to format all schedules for display
  const getScheduleDisplay = (classItem) => {
    if (classItem.schedules && classItem.schedules.length > 0) {
      const scheduleStrings = classItem.schedules.map(schedule => {
        const day = schedule.day_of_week.charAt(0).toUpperCase() + schedule.day_of_week.slice(1, 3);
        const startTime = formatTimeTo12Hour(schedule.start_time);
        const endTime = formatTimeTo12Hour(schedule.end_time);
        return `${day} ${startTime}-${endTime}`;
      });
      return scheduleStrings.join(', ');
    }
    return 'N/A';
  };

  const renderClassesTable = () => {
    if (loading) return <div className="loading-state">Loading classes...</div>;
    if (classes.length === 0) return <div className="no-data">No classes found.</div>;

    return (
      <div className="table-container">
        <table className="modern-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Schedule</th>
              <th>Campus</th>
              <th>Teacher</th>
              <th>Students</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {classes.map((classItem) => (
              <tr key={classItem.id}>
                <td>{classItem.code}</td>
                <td>
                  <div className="schedule-display">
                    {getScheduleDisplay(classItem) !== 'N/A' ? 
                      getScheduleDisplay(classItem).split(', ').map((schedule, index) => (
                        <span key={index} className="schedule-chip">
                          {schedule}
                        </span>
                      )) : 
                      <span className="no-schedule">N/A</span>
                    }
                  </div>
                </td>
                <td>{classItem.campus || 'N/A'}</td>
                <td>{classItem.teacher_name || 'N/A'}</td>
                <td>{classItem.current_enrollment || 0}/{classItem.max_capacity}</td>
                <td className="action-buttons-class">
                  <button 
                    className="btn btn-sm btn-view" 
                    onClick={() => handleViewClass(classItem)}
                  >
                    View
                  </button>
                  <button 
                    className="btn btn-sm btn-primary" 
                    onClick={() => handleEditClass(classItem)}
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderClassForm = (isEdit = false) => {
    return (
      <div className="modal-overlay">
        <div className="modal class-form-modal">
          <div className="modal-header">
            <h3>{isEdit ? 'Edit Class' : 'Create New Class'}</h3>
            <button 
              className="modal-close" 
              onClick={() => {
                setShowCreateForm(false);
                setShowEditForm(false);
                resetForm();
              }}
            >
              ×
            </button>
          </div>
          
          {/* Error message display */}
          {formError && (
            <div className={`form-error-message ${formError.includes('successfully') ? 'success' : 'error'}`}>
              {formError}
            </div>
          )}
          
          <div className="modal-body">
            <div className="form-section">
              <h4>Basic Information</h4>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="course_id">Course</label>
                  <select
                    id="course_id"
                    name="course_id"
                    value={formData.course_id}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Course</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.code} - {course.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="teacher_id">Teacher</label>
                  <select
                    id="teacher_id"
                    name="teacher_id"
                    value={formData.teacher_id}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name} ({teacher.teacher_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="academic_year">Academic Year</label>
                  <input
                    type="number"
                    id="academic_year"
                    name="academic_year"
                    value={formData.academic_year}
                    onChange={handleInputChange}
                    min="2020"
                    max="2030"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="term">Term</label>
                  <select
                    id="term"
                    name="term"
                    value={formData.term}
                    onChange={handleInputChange}
                  >
                    <option value="term1">Term 1</option>
                    <option value="term2">Term 2</option>
                    <option value="term3">Term 3</option>
                    <option value="term4">Term 4</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="start_date">Start Date</label>
                  <input
                    type="date"
                    id="start_date"
                    name="start_date"
                    value={formData.start_date}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="end_date">End Date</label>
                  <input
                    type="date"
                    id="end_date"
                    name="end_date"
                    value={formData.end_date}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="campus">Campus</label>
                  <select
                    id="campus"
                    name="campus"
                    value={formData.campus}
                    onChange={handleInputChange}
                  >
                    <option value="Bentley">Bentley</option>
                    {/* Add more campuses as needed */}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="max_capacity">Max Capacity</label>
                  <input
                    type="number"
                    id="max_capacity"
                    name="max_capacity"
                    value={formData.max_capacity}
                    onChange={handleInputChange}
                    min="1"
                    max="30"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="enrollment_fee">Enrollment Fee</label>
                  <input
                    type="number"
                    id="enrollment_fee"
                    name="enrollment_fee"
                    value={formData.enrollment_fee}
                    onChange={handleInputChange}
                    min="0"
                    step="0.01"
                    placeholder="199.00"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="currency">Currency</label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    required
                  >
                    {SUPPORTED_CURRENCIES.map((supportedCurrency) => (
                      <option key={supportedCurrency} value={supportedCurrency}>
                        {supportedCurrency}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="form-section">
              <h4>Class Schedule</h4>
              {formData.schedules.map((schedule, index) => (
                <div key={index} className="schedule-item">
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor={`day_of_week_${index}`}>Day</label>
                      <select
                        id={`day_of_week_${index}`}
                        value={schedule.day_of_week}
                        onChange={(e) => handleScheduleChange(index, 'day_of_week', e.target.value)}
                      >
                        <option value="sunday">Sunday</option>
                        <option value="monday">Monday</option>
                        <option value="tuesday">Tuesday</option>
                        <option value="wednesday">Wednesday</option>
                        <option value="thursday">Thursday</option>
                        <option value="friday">Friday</option>
                        <option value="saturday">Saturday</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor={`start_time_${index}`}>Start Time</label>
                      <input
                        type="time"
                        id={`start_time_${index}`}
                        value={schedule.start_time}
                        onChange={(e) => handleScheduleChange(index, 'start_time', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor={`end_time_${index}`}>End Time</label>
                      <input
                        type="time"
                        id={`end_time_${index}`}
                        value={schedule.end_time}
                        onChange={(e) => handleScheduleChange(index, 'end_time', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor={`room_number_${index}`}>Room</label>
                      <select
                        id={`room_number_${index}`}
                        value={schedule.room_number}
                        onChange={(e) => handleScheduleChange(index, 'room_number', e.target.value)}
                      >
                        {rooms
                          .filter((room) => room.campus === formData.campus)
                          .map((room) => (
                            <option key={room.id} value={room.room_number}>
                              {room.room_number} (Capacity: {room.capacity})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="form-group">
                      {formData.schedules.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-error"
                          onClick={() => handleRemoveSchedule(index)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {/* <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAddSchedule}
              >
                Add Schedule
              </button> */}
            </div>
          </div>
          <div className="modal-footer">
            <button 
              className="btn btn-secondary" 
              onClick={() => {
                setShowCreateForm(false);
                setShowEditForm(false);
                resetForm();
              }}
            >
              Cancel
            </button>
            {isEdit && (
              <button 
                className="btn btn-error" 
                onClick={() => handleDeleteClass(selectedClass.id)}
              >
                Delete Class
              </button>
            )}
            <button 
              className="btn btn-primary" 
              onClick={isEdit ? handleUpdateClass : handleCreateClass}
            >
              {isEdit ? 'Update Class' : 'Create Class'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderClassView = () => {
    if (!selectedClass) return null;

    return (
      <div className="modal-overlay">
        <div className="modal class-view-modal">
          <div className="modal-header">
            <h3>Class Details</h3>
            <button 
              className="modal-close" 
              onClick={() => setShowViewModal(false)}
            >
              ×
            </button>
          </div>
          <div className="modal-body">
            <div className="view-section">
              <h4>Basic Information</h4>
              <div className="view-grid">
                <div className="view-item">
                  <span className="view-label">Course:</span>
                  <span className="view-value">{selectedClass.code}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Teacher:</span>
                  <span className="view-value">{selectedClass.teacher_name}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Academic Year:</span>
                  <span className="view-value">{selectedClass.academic_year}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Term:</span>
                  <span className="view-value capitalize">{selectedClass.term}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Start Date:</span>
                  <span className="view-value">{new Date(selectedClass.start_date).toLocaleDateString()}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">End Date:</span>
                  <span className="view-value">{new Date(selectedClass.end_date).toLocaleDateString()}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Campus:</span>
                  <span className="view-value">{selectedClass.campus}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Max Capacity:</span>
                  <span className="view-value">{selectedClass.max_capacity}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Current Enrollment:</span>
                  <span className="view-value">{selectedClass.current_enrollment}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Status:</span>
                  <span className={`view-value status-badge ${selectedClass.class_status}`}>
                    {selectedClass.class_status}
                  </span>
                </div>
                <div className="view-item">
                  <span className="view-label">Enrollment Fee:</span>
                  <span className="view-value">
                    {selectedClass.enrollment_fee === null || selectedClass.enrollment_fee === undefined
                      ? 'Not set'
                      : `${selectedClass.currency || 'AUD'} ${Number(selectedClass.enrollment_fee).toFixed(2)}`}
                  </span>
                </div>
              </div>
              {selectedClass.course_description && (
                <div className="view-item full-width">
                  <span className="view-label">Course Description:</span>
                  <p className="view-value description">{selectedClass.course_description}</p>
                </div>
              )}
            </div>

            {selectedClass.schedules && selectedClass.schedules.length > 0 && (
              <div className="view-section">
                <h4>Class Schedule</h4>
                <div className="schedule-list">
                  {selectedClass.schedules.map((schedule, index) => (
                    <div key={index} className="schedule-view-item">
                      <div className="schedule-day-time">
                        <span className="day capitalize">{schedule.day_of_week}</span>
                        <span className="time">
                          {formatTimeTo12Hour(schedule.start_time)} - {formatTimeTo12Hour(schedule.end_time)}
                        </span>
                      </div>
                      <div className="schedule-room">
                        <span className="room">{schedule.room_number}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedClass.students && selectedClass.students.length > 0 && (
              <div className="view-section">
                <h4>Enrolled Students</h4>
                <div className="student-list">
                  {selectedClass.students.map((student, index) => (
                    <div key={index} className="student-view-item">
                      <div className="student-info">
                        <span className="student-name">{student.first_name} {student.last_name}</span>
                        <span className="student-code">({student.student_code})</span>
                      </div>
                      <div className="student-details">
                        <span className="student-email">{student.email}</span>
                        <span className={`student-status ${student.enrollment_status}`}>
                          {student.enrollment_status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button 
              className="btn btn-primary" 
              onClick={() => {
                setShowViewModal(false);
                handleEditClass(selectedClass);
              }}
            >
              Edit Class
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => setShowViewModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="class-management">
      <div className="page-header">
        <div className="header-content">
          <h1>Class Management</h1>
          <p>Create and manage classes and timetables.</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={() => {
            resetForm();
            setShowCreateForm(true);
          }}
        >
          Create New Class
        </button>
      </div>

      {/* Display success/error messages outside of modals */}
      {formError && !showCreateForm && !showEditForm && !showViewModal && (
        <div className={`notification-message ${formError.includes('successfully') ? 'success' : 'error'}`}>
          {formError}
        </div>
      )}

      <div className="filter-controls">
        <div className="search-box">
          <i className="material-icons search-icon">search</i>
          <input
            type="text"
            placeholder="Search classes..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="search-input"
          />
        </div>
        <div className="filter-box">
          <select
            value={campusFilter}
            onChange={handleCampusFilterChange}
            className="filter-select"
          >
            <option value="all">All Campuses</option>
            <option value="Bentley">Bentley</option>
            {/* Add more campuses as needed */}
          </select>
        </div>
        <div className="filter-box">
          <select
            value={courseFilter}
            onChange={handleCourseFilterChange}
            className="filter-select"
          >
            <option value="all">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code} - {course.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        {renderClassesTable()}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-pages">
            {getVisiblePageItems(totalPages, currentPage).map((item, index) => {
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
                  className={`pagination-btn pagination-number ${item === currentPage ? 'active' : ''}`}
                  onClick={() => handlePageChange(item)}
                  aria-current={item === currentPage ? 'page' : undefined}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <span className="pagination-info">
            Page {currentPage} of {totalPages}
          </span>
        </div>
      )}

      {showCreateForm && renderClassForm(false)}
      {showEditForm && renderClassForm(true)}
      {showViewModal && renderClassView()}
    </div>
  );
};

export default ClassManagement;