import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import '../styles/WeeklySyllabusManagement.css';

const WeeklySyllabusManagement = () => {
  // State for weekly syllabus
  const [weeklySyllabus, setWeeklySyllabus] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // State for filters
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');

  // State for syllabus form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedSyllabus, setSelectedSyllabus] = useState(null);

  // State for form error messages
  const [formError, setFormError] = useState('');

  // State for reference data
  const [courses, setCourses] = useState([]);

  // State for form data
  const [formData, setFormData] = useState({
    course_id: '',
    week_number: '',
    term_number: '',
    title: '',
    description: '',
    content: '',
    is_active: true
  });

  // State for file uploads
  const [studentBookletFile, setStudentBookletFile] = useState(null);
  const [teacherLessonPlanFile, setTeacherLessonPlanFile] = useState(null);
  const [uploadingStudentBooklet, setUploadingStudentBooklet] = useState(false);
  const [uploadingTeacherLessonPlan, setUploadingTeacherLessonPlan] = useState(false);

  // State for batch editing
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedSyllabus, setEditedSyllabus] = useState([]);
  const [savingBatch, setSavingBatch] = useState(false);

  // State for newly created syllabus ID (for file uploads after creation)
  const [newSyllabusId, setNewSyllabusId] = useState(null);

  // Calculate week range for a term
  const getWeekRangeForTerm = (term) => {
    const startWeek = (term - 1) * 10 + 1;
    const endWeek = term * 10;
    return { startWeek, endWeek };
  };

  // Fetch weekly syllabus
  const fetchWeeklySyllabus = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/weekly-syllabus', {
        params: {
          page: currentPage,
          limit: 100,
          search: searchTerm,
          course_id: courseFilter,
          term_number: termFilter
        }
      });
      
      setWeeklySyllabus(response.data.weeklySyllabus);
      setTotalPages(response.data.pagination.pages);
    } catch (err) {
      console.error('Error fetching weekly syllabus:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, courseFilter, termFilter]);

  // Fetch reference data
  const fetchReferenceData = useCallback(async () => {
    try {
      const coursesRes = await api.get('/admin/weekly-syllabus/reference/courses');
      setCourses(coursesRes.data);
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  }, []);

  useEffect(() => {
    fetchWeeklySyllabus();
    fetchReferenceData();
  }, [fetchWeeklySyllabus, fetchReferenceData]);

  const handleCreateSyllabus = async () => {
    // Clear any previous errors
    setFormError('');
    
    // Validate form data before submission
    if (!formData.course_id || !formData.week_number || !formData.term_number || !formData.title) {
      setFormError('Please fill in all required fields: Course, Week Number, Term Number, and Title');
      return;
    }
    
    try {
      const response = await api.post('/admin/weekly-syllabus', formData);
      const newSyllabus = response.data.weeklySyllabus;
      setNewSyllabusId(newSyllabus.id);
      
      // Reset form but keep the modal open for file uploads
      setFormData({
        course_id: '',
        week_number: '',
        term_number: '',
        title: '',
        description: '',
        content: '',
        is_active: true
      });
      
      // Show success message
      setFormError('Weekly syllabus created successfully. You can now upload files for this entry.');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error creating weekly syllabus:', error);
      // Show more detailed error message
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error creating weekly syllabus: ' + errorMessage);
    }
  };

  const handleUpdateSyllabus = async () => {
    // Clear any previous errors
    setFormError('');
    
    // Validate form data before submission
    if (!formData.title) {
      setFormError('Please fill in required field: Title');
      return;
    }
    
    try {
      await api.put(`/admin/weekly-syllabus/${selectedSyllabus.id}`, formData);
      setShowEditForm(false);
      resetForm();
      fetchWeeklySyllabus();
      // Show success message
      setFormError('Weekly syllabus updated successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error updating weekly syllabus:', error);
      // Show more detailed error message
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error updating weekly syllabus: ' + errorMessage);
    }
  };

  const handleDeleteSyllabus = async (syllabusId) => {
    if (window.confirm('Are you sure you want to delete this weekly syllabus entry?')) {
      try {
        await api.delete(`/admin/weekly-syllabus/${syllabusId}`);
        fetchWeeklySyllabus();
        // Show success message
        setFormError('Weekly syllabus deleted successfully');
        setTimeout(() => setFormError(''), 3000);
      } catch (error) {
        console.error('Error deleting weekly syllabus:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
        setFormError('Error deleting weekly syllabus: ' + errorMessage);
      }
    }
  };

  const handleEditSyllabus = async (syllabus) => {
    try {
      // Clear any previous errors
      setFormError('');
      
      // Fetch full syllabus details
      const response = await api.get(`/admin/weekly-syllabus/${syllabus.id}`);
      const fullSyllabus = response.data;
      
      setSelectedSyllabus(fullSyllabus);
      setFormData({
        course_id: fullSyllabus.course_id,
        week_number: fullSyllabus.week_number,
        term_number: fullSyllabus.term_number,
        title: fullSyllabus.title,
        description: fullSyllabus.description || '',
        content: fullSyllabus.content,
        is_active: fullSyllabus.is_active
      });
      setShowEditForm(true);
    } catch (error) {
      console.error('Error fetching syllabus details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error fetching syllabus details: ' + errorMessage);
    }
  };

  const handleViewSyllabus = async (syllabus) => {
    try {
      // Clear any previous errors
      setFormError('');
      
      // Fetch full syllabus details
      const response = await api.get(`/admin/weekly-syllabus/${syllabus.id}`);
      const fullSyllabus = response.data;
      
      setSelectedSyllabus(fullSyllabus);
      setShowViewModal(true);
    } catch (error) {
      console.error('Error fetching syllabus details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error fetching syllabus details: ' + errorMessage);
    }
  };

  const handleStudentBookletUpload = async (syllabusId) => {
    if (!studentBookletFile) {
      setFormError('Please select a file to upload');
      return;
    }

    const uploadFormData = new FormData();
    uploadFormData.append('file', studentBookletFile);

    try {
      setUploadingStudentBooklet(true);
      await api.post(`/admin/weekly-syllabus/${syllabusId}/student-booklet`, uploadFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setStudentBookletFile(null);
      fetchWeeklySyllabus();
      // Show success message
      setFormError('Student booklet uploaded successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error uploading student booklet:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error uploading student booklet: ' + errorMessage);
    } finally {
      setUploadingStudentBooklet(false);
    }
  };

  const handleTeacherLessonPlanUpload = async (syllabusId) => {
    if (!teacherLessonPlanFile) {
      setFormError('Please select a file to upload');
      return;
    }

    const uploadFormData = new FormData();
    uploadFormData.append('file', teacherLessonPlanFile);

    try {
      setUploadingTeacherLessonPlan(true);
      await api.post(`/admin/weekly-syllabus/${syllabusId}/teacher-lesson-plan`, uploadFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setTeacherLessonPlanFile(null);
      fetchWeeklySyllabus();
      // Show success message
      setFormError('Teacher lesson plan uploaded successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error uploading teacher lesson plan:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error uploading teacher lesson plan: ' + errorMessage);
    } finally {
      setUploadingTeacherLessonPlan(false);
    }
  };

  const handleToggleEditMode = () => {
    if (isEditMode) {
      // Cancel edit mode
      setIsEditMode(false);
      setEditedSyllabus([]);
    } else {
      // Enter edit mode
      setIsEditMode(true);
      // Create a copy of the syllabus data for editing
      setEditedSyllabus(weeklySyllabus.map(item => ({ ...item })));
    }
  };

  const handleSyllabusChange = (id, field, value) => {
    setEditedSyllabus(prev => 
      prev.map(item => 
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const handleSaveBatch = async () => {
    if (window.confirm('Are you sure you want to save all changes?')) {
      try {
        setSavingBatch(true);
        await api.post('/admin/weekly-syllabus/batch-update', {
          syllabusUpdates: editedSyllabus
        });
        setIsEditMode(false);
        setEditedSyllabus([]);
        fetchWeeklySyllabus();
        // Show success message
        setFormError('Weekly syllabus batch updated successfully');
        setTimeout(() => setFormError(''), 3000);
      } catch (error) {
        console.error('Error batch updating weekly syllabus:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
        setFormError('Error batch updating weekly syllabus: ' + errorMessage);
      } finally {
        setSavingBatch(false);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      course_id: '',
      week_number: '',
      term_number: '',
      title: '',
      description: '',
      content: '',
      is_active: true
    });
    setSelectedSyllabus(null);
    setStudentBookletFile(null);
    setTeacherLessonPlanFile(null);
    setNewSyllabusId(null);
    // Clear any errors when resetting form
    setFormError('');
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? e.target.checked : value 
    }));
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

  const handleCourseFilterChange = (e) => {
    setCourseFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleTermFilterChange = (e) => {
    setTermFilter(e.target.value);
    setCurrentPage(1);
  };

  const renderWeeklySyllabusTable = () => {
    if (loading) return <div className="loading-state">Loading weekly syllabus...</div>;
    if (weeklySyllabus.length === 0) return <div className="no-data">No weekly syllabus found.</div>;

    const displayData = isEditMode ? editedSyllabus : weeklySyllabus;

    return (
      <div className="table-container">
        <div className="table-actions">
          <button 
            className={`btn ${isEditMode ? 'btn-error' : 'btn-primary'}`}
            onClick={handleToggleEditMode}
            disabled={savingBatch}
          >
            {isEditMode ? 'Cancel Edit' : 'Edit All'}
          </button>
          {isEditMode && (
            <button 
              className="btn btn-primary"
              onClick={handleSaveBatch}
              disabled={savingBatch}
            >
              {savingBatch ? 'Saving...' : 'Save All Changes'}
            </button>
          )}
        </div>
        <table className="modern-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Week</th>
              <th>Term</th>
              <th>Student Booklet</th>
              <th>Teacher Lesson Plan</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayData.map((syllabus) => (
              <tr key={syllabus.id}>
                <td>
                  {isEditMode ? (
                    <select
                      value={syllabus.course_id}
                      onChange={(e) => handleSyllabusChange(syllabus.id, 'course_id', parseInt(e.target.value))}
                      className="edit-select"
                    >
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.code}
                        </option>
                      ))}
                    </select>
                  ) : (
                    syllabus.course_code
                  )}
                </td>
                <td>
                  {isEditMode ? (
                    <select
                      value={syllabus.week_number}
                      onChange={(e) => handleSyllabusChange(syllabus.id, 'week_number', parseInt(e.target.value))}
                      className="edit-select"
                    >
                      {Array.from({ length: 40 }, (_, i) => i + 1).map(week => (
                        <option key={week} value={week}>
                          Week {week}
                        </option>
                      ))}
                    </select>
                  ) : (
                    syllabus.week_number
                  )}
                </td>
                <td>
                  {isEditMode ? (
                    <select
                      value={syllabus.term_number}
                      onChange={(e) => handleSyllabusChange(syllabus.id, 'term_number', parseInt(e.target.value))}
                      className="edit-select"
                    >
                      <option value={1}>Term 1 (Weeks 1-10)</option>
                      <option value={2}>Term 2 (Weeks 11-20)</option>
                      <option value={3}>Term 3 (Weeks 21-30)</option>
                      <option value={4}>Term 4 (Weeks 31-40)</option>
                    </select>
                  ) : (
                    <div className="term-info">
                      <span className="term-badge">Term {syllabus.term_number}</span>
                    </div>
                  )}
                </td>
                <td>
                  {syllabus.student_booklet_url ? (
                    <a href={syllabus.student_booklet_url} target="_blank" rel="noopener noreferrer" className="file-link">
                      <i className="material-icons">description</i>
                      View Booklet
                    </a>
                  ) : (
                    <span className="no-file">No file</span>
                  )}
                </td>
                <td>
                  {syllabus.teacher_lesson_plan_url ? (
                    <a href={syllabus.teacher_lesson_plan_url} target="_blank" rel="noopener noreferrer" className="file-link">
                      <i className="material-icons">menu_book</i>
                      View Lesson Plan
                    </a>
                  ) : (
                    <span className="no-file">No file</span>
                  )}
                </td>
                <td>
                  {isEditMode ? (
                    <div className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={syllabus.is_active}
                        onChange={(e) => handleSyllabusChange(syllabus.id, 'is_active', e.target.checked)}
                      />
                      <span className="slider"></span>
                    </div>
                  ) : (
                    <span className={`status-badge ${syllabus.is_active ? 'active' : 'inactive'}`}>
                      {syllabus.is_active ? 'Active' : 'Inactive'}
                    </span>
                  )}
                </td>
                <td className="action-buttons">
                  {!isEditMode && (
                    <>
                      <button 
                        className="btn btn-sm btn-view" 
                        onClick={() => handleViewSyllabus(syllabus)}
                      >
                        <i className="material-icons">visibility</i>
                        View
                      </button>
                      <button 
                        className="btn btn-sm btn-primary" 
                        onClick={() => handleEditSyllabus(syllabus)}
                      >
                        <i className="material-icons">edit</i>
                        Edit
                      </button>
                      <button 
                        className="btn btn-sm btn-error" 
                        onClick={() => handleDeleteSyllabus(syllabus.id)}
                      >
                        <i className="material-icons">delete</i>
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderSyllabusForm = (isEdit = false) => {
    return (
      <div className="modal-overlay">
        <div className="modal syllabus-form-modal">
          <div className="modal-header">
            <h3>{isEdit ? 'Edit Weekly Syllabus' : 'Create New Weekly Syllabus'}</h3>
            <button 
              className="modal-close" 
              onClick={() => {
                setShowCreateForm(false);
                setShowEditForm(false);
                resetForm();
              }}
            >
              <i className="material-icons">close</i>
            </button>
          </div>
          
          {/* Error message display */}
          {formError && (
            <div className={`form-error-message ${formError.includes('successfully') ? 'success' : 'error'}`}>
              <i className="material-icons">{formError.includes('successfully') ? 'check_circle' : 'error'}</i>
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
                    disabled={isEdit}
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
                  <label htmlFor="term_number">Term Number</label>
                  <select
                    id="term_number"
                    name="term_number"
                    value={formData.term_number}
                    onChange={handleInputChange}
                    required
                    disabled={isEdit}
                  >
                    <option value="">Select Term</option>
                    <option value={1}>Term 1 (Weeks 1-10)</option>
                    <option value={2}>Term 2 (Weeks 11-20)</option>
                    <option value={3}>Term 3 (Weeks 21-30)</option>
                    <option value={4}>Term 4 (Weeks 31-40)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="week_number">Week Number</label>
                  <select
                    id="week_number"
                    name="week_number"
                    value={formData.week_number}
                    onChange={handleInputChange}
                    required
                    disabled={isEdit}
                  >
                    <option value="">Select Week</option>
                    {formData.term_number && (
                      Array.from({ length: 10 }, (_, i) => {
                        const weekNum = (formData.term_number - 1) * 10 + i + 1;
                        return (
                          <option key={weekNum} value={weekNum}>
                            Week {weekNum}
                          </option>
                        );
                      })
                    )}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="is_active">Status</label>
                  <div className="toggle-switch">
                    <input
                      type="checkbox"
                      id="is_active"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={handleInputChange}
                    />
                    <span className="slider"></span>
                  </div>
                </div>
              </div>
              <div className="form-group full-width">
                <label htmlFor="title">Title</label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group full-width">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                ></textarea>
              </div>
              <div className="form-group full-width">
                <label htmlFor="content">Content</label>
                <textarea
                  id="content"
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  rows="10"
                  required
                ></textarea>
              </div>
            </div>
            
            <div className="form-section">
              <h4>File Uploads</h4>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="student_booklet">Student Booklet</label>
                  {isEdit && selectedSyllabus && selectedSyllabus.student_booklet_url ? (
                    <div className="file-info">
                      <a href={selectedSyllabus.student_booklet_url} target="_blank" rel="noopener noreferrer" className="file-link">
                        <i className="material-icons">description</i>
                        View Current Booklet
                      </a>
                      <div className="file-upload">
                        <input
                          type="file"
                          id="student_booklet"
                          accept=".pdf"
                          onChange={(e) => setStudentBookletFile(e.target.files[0])}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleStudentBookletUpload(selectedSyllabus.id)}
                          disabled={!studentBookletFile || uploadingStudentBooklet}
                        >
                          {uploadingStudentBooklet ? (
                            <>
                              <i className="material-icons spinning">refresh</i>
                              Uploading...
                            </>
                          ) : (
                            <>
                              <i className="material-icons">file_upload</i>
                              Replace Booklet
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="file-upload">
                      <input
                        type="file"
                        id="student_booklet"
                        accept=".pdf"
                        onChange={(e) => setStudentBookletFile(e.target.files[0])}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => newSyllabusId ? handleStudentBookletUpload(newSyllabusId) : null}
                        disabled={!studentBookletFile || uploadingStudentBooklet || !newSyllabusId}
                      >
                        {uploadingStudentBooklet ? (
                          <>
                            <i className="material-icons spinning">refresh</i>
                            Uploading...
                          </>
                        ) : (
                          <>
                            <i className="material-icons">file_upload</i>
                            Upload Booklet
                          </>
                        )}
                      </button>
                      {newSyllabusId && (
                        <div className="upload-info">
                          <span className="upload-note">Created syllabus ID: {newSyllabusId}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label htmlFor="teacher_lesson_plan">Teacher Lesson Plan</label>
                  {isEdit && selectedSyllabus && selectedSyllabus.teacher_lesson_plan_url ? (
                    <div className="file-info">
                      <a href={selectedSyllabus.teacher_lesson_plan_url} target="_blank" rel="noopener noreferrer" className="file-link">
                        <i className="material-icons">menu_book</i>
                        View Current Lesson Plan
                      </a>
                      <div className="file-upload">
                        <input
                          type="file"
                          id="teacher_lesson_plan"
                          accept=".pdf"
                          onChange={(e) => setTeacherLessonPlanFile(e.target.files[0])}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleTeacherLessonPlanUpload(selectedSyllabus.id)}
                          disabled={!teacherLessonPlanFile || uploadingTeacherLessonPlan}
                        >
                          {uploadingTeacherLessonPlan ? (
                            <>
                              <i className="material-icons spinning">refresh</i>
                              Uploading...
                            </>
                          ) : (
                            <>
                              <i className="material-icons">file_upload</i>
                              Replace Lesson Plan
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="file-upload">
                      <input
                        type="file"
                        id="teacher_lesson_plan"
                        accept=".pdf"
                        onChange={(e) => setTeacherLessonPlanFile(e.target.files[0])}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => newSyllabusId ? handleTeacherLessonPlanUpload(newSyllabusId) : null}
                        disabled={!teacherLessonPlanFile || uploadingTeacherLessonPlan || !newSyllabusId}
                      >
                        {uploadingTeacherLessonPlan ? (
                          <>
                            <i className="material-icons spinning">refresh</i>
                            Uploading...
                          </>
                        ) : (
                          <>
                            <i className="material-icons">file_upload</i>
                            Upload Lesson Plan
                          </>
                        )}
                      </button>
                      {newSyllabusId && (
                        <div className="upload-info">
                          <span className="upload-note">Created syllabus ID: {newSyllabusId}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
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
            <button 
              className="btn btn-primary" 
              onClick={isEdit ? handleUpdateSyllabus : handleCreateSyllabus}
            >
              {isEdit ? 'Update Syllabus' : 'Create Syllabus'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderSyllabusView = () => {
    if (!selectedSyllabus) return null;

    return (
      <div className="modal-overlay">
        <div className="modal syllabus-view-modal">
          <div className="modal-header">
            <h3>Weekly Syllabus Details</h3>
            <button 
              className="modal-close" 
              onClick={() => setShowViewModal(false)}
            >
              <i className="material-icons">close</i>
            </button>
          </div>
          <div className="modal-body">
            <div className="view-section">
              <h4>Basic Information</h4>
              <div className="view-grid">
                <div className="view-item">
                  <span className="view-label">Course:</span>
                  <span className="view-value">{selectedSyllabus.course_code} - {selectedSyllabus.course_title}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Week:</span>
                  <span className="view-value">{selectedSyllabus.week_number}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Term:</span>
                  <div className="term-info">
                    <span className="term-badge">Term {selectedSyllabus.term_number}</span>
                    <span className="week-range">
                      {getWeekRangeForTerm(selectedSyllabus.term_number).startWeek}-{getWeekRangeForTerm(selectedSyllabus.term_number).endWeek}
                    </span>
                  </div>
                </div>
                <div className="view-item">
                  <span className="view-label">Title:</span>
                  <span className="view-value">{selectedSyllabus.title}</span>
                </div>
                <div className="view-item">
                  <span className="view-label">Status:</span>
                  <span className={`view-value status-badge ${selectedSyllabus.is_active ? 'active' : 'inactive'}`}>
                    {selectedSyllabus.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              {selectedSyllabus.description && (
                <div className="view-item full-width">
                  <span className="view-label">Description:</span>
                  <p className="view-value description">{selectedSyllabus.description}</p>
                </div>
              )}
            </div>

            <div className="view-section">
              <h4>Content</h4>
              <div className="syllabus-content">
                <div className="syllabus-text">{selectedSyllabus.content}</div>
              </div>
            </div>

            <div className="view-section">
              <h4>Resources</h4>
              <div className="view-grid">
                <div className="view-item">
                  <span className="view-label">Student Booklet:</span>
                  {selectedSyllabus.student_booklet_url ? (
                    <a href={selectedSyllabus.student_booklet_url} target="_blank" rel="noopener noreferrer" className="file-link">
                      <i className="material-icons">description</i>
                      View Booklet
                    </a>
                  ) : (
                    <span className="view-value">No file uploaded</span>
                  )}
                </div>
                <div className="view-item">
                  <span className="view-label">Teacher Lesson Plan:</span>
                  {selectedSyllabus.teacher_lesson_plan_url ? (
                    <a href={selectedSyllabus.teacher_lesson_plan_url} target="_blank" rel="noopener noreferrer" className="file-link">
                      <i className="material-icons">menu_book</i>
                      View Lesson Plan
                    </a>
                  ) : (
                    <span className="view-value">No file uploaded</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button 
              className="btn btn-primary" 
              onClick={() => {
                setShowViewModal(false);
                handleEditSyllabus(selectedSyllabus);
              }}
            >
              <i className="material-icons">edit</i>
              Edit Syllabus
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => setShowViewModal(false)}
            >
              <i className="material-icons">close</i>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="weekly-syllabus-management">
      <div className="page-header">
        <div className="header-content">
          <h1>Weekly Syllabus Management</h1>
          <p>Manage weekly syllabus content for all courses (40 weeks per course, 4 terms)</p>
        </div>
        <div className="header-actions">
          <button 
            className="btn btn-primary" 
            onClick={() => {
              resetForm();
              setShowCreateForm(true);
            }}
          >
            <i className="material-icons">auto_stories</i>
            Generate Syllabus
          </button>
        </div>
      </div>

      {/* Display success/error messages outside of modals */}
      {formError && !showCreateForm && !showEditForm && !showViewModal && (
        <div className={`notification-message ${formError.includes('successfully') ? 'success' : 'error'}`}>
          <i className="material-icons">{formError.includes('successfully') ? 'check_circle' : 'error'}</i>
          {formError}
        </div>
      )}

      <div className="filter-controls">
        <div className="search-box">
          <i className="material-icons">search</i>
          <input
            type="text"
            placeholder="Search weekly syllabus..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="search-input"
          />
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
        <div className="filter-box">
          <select
            value={termFilter}
            onChange={handleTermFilterChange}
            className="filter-select"
          >
            <option value="all">All Terms</option>
            <option value={1}>Term 1 (Weeks 1-10)</option>
            <option value={2}>Term 2 (Weeks 11-20)</option>
            <option value={3}>Term 3 (Weeks 21-30)</option>
            <option value={4}>Term 4 (Weeks 31-40)</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        {renderWeeklySyllabusTable()}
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

      {showCreateForm && renderSyllabusForm(false)}
      {showEditForm && renderSyllabusForm(true)}
      {showViewModal && renderSyllabusView()}
    </div>
  );
};

export default WeeklySyllabusManagement;