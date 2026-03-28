import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table';
import api from '../../services/api';
import '../styles/CourseManagement.css';

const SUPPORTED_CURRENCIES = ['AUD', 'USD', 'EUR', 'GBP', 'NZD', 'CAD'];

const SORT_OPTIONS = [
  { value: 'default', label: 'Default order' },
  { value: 'code:asc', label: 'Course Code (A-Z)' },
  { value: 'code:desc', label: 'Course Code (Z-A)' },
  { value: 'title:asc', label: 'Title (A-Z)' },
  { value: 'title:desc', label: 'Title (Z-A)' },
  { value: 'level:asc', label: 'Year Level (Low-High)' },
  { value: 'level:desc', label: 'Year Level (High-Low)' },
  { value: 'class_count:asc', label: 'Classes (Low-High)' },
  { value: 'class_count:desc', label: 'Classes (High-Low)' }
];

const CourseManagement = () => {
  // State for courses
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sorting, setSorting] = useState([]);

  // State for filters
  const [searchTerm, setSearchTerm] = useState('');

  // State for course form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [pricingByOffering, setPricingByOffering] = useState({});
  const [bulkPricing, setBulkPricing] = useState({ enrollment_fee: '', currency: 'AUD' });
  const [pricingSaving, setPricingSaving] = useState(false);

  // State for form error messages
  const [formError, setFormError] = useState('');

  // State for form data
  const [formData, setFormData] = useState({
    code: '',
    title: '',
    description: '',
    level: 'year-10',
    prerequisites: [],
    syllabus_url: ''
  });

  // Helper function to format level display
  const formatLevelDisplay = (level) => {
    if (!level) return 'N/A';
    return level.replace('year-', 'Year ');
  };

  const formatMoneyDisplay = (amount, currency) => {
    const numeric = Number(amount);
    if (!Number.isFinite(numeric)) {
      return 'Not set';
    }

    return `${currency || 'AUD'} ${numeric.toFixed(2)}`;
  };

  const initializePricingState = (course) => {
    const nextPricingByOffering = {};

    (course.classes || []).forEach((classItem) => {
      nextPricingByOffering[classItem.id] = {
        enrollment_fee: classItem.enrollment_fee === null || classItem.enrollment_fee === undefined
          ? ''
          : String(classItem.enrollment_fee),
        currency: (classItem.currency || 'AUD').toUpperCase()
      };
    });

    setPricingByOffering(nextPricingByOffering);
    setBulkPricing({ enrollment_fee: '', currency: 'AUD' });
  };

  // Fetch courses
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/courses', {
        params: {
          page: currentPage,
          limit: 10,
          search: searchTerm
        }
      });
      
      setCourses(response.data.courses);
      setTotalPages(response.data.pagination.pages);
    } catch (err) {
      console.error('Error fetching courses:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleCreateCourse = async () => {
    // Clear any previous errors
    setFormError('');
    
    // Validate form data before submission
    if (!formData.code || !formData.title || !formData.level) {
      setFormError('Please fill in all required fields: Course Code, Title, and Year Level');
      return;
    }
    
    try {
      await api.post('/admin/courses', formData);
      setShowCreateForm(false);
      resetForm();
      fetchCourses();
      // Show success message
      setFormError('Course created successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error creating course:', error);
      // Show more detailed error message
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error creating course: ' + errorMessage);
    }
  };

  const handleUpdateCourse = async () => {
    // Clear any previous errors
    setFormError('');
    
    // Validate form data before submission
    if (!formData.code || !formData.title || !formData.level) {
      setFormError('Please fill in all required fields: Course Code, Title, and Year Level');
      return;
    }
    
    try {
      await api.put(`/admin/courses/${selectedCourse.id}`, formData);
      setShowEditForm(false);
      resetForm();
      fetchCourses();
      // Show success message
      setFormError('Course updated successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      console.error('Error updating course:', error);
      // Show more detailed error message
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error updating course: ' + errorMessage);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course? This will also delete all associated classes.')) {
      try {
        await api.delete(`/admin/courses/${courseId}`);
        fetchCourses();
        // Show success message
        setFormError('Course deleted successfully');
        setTimeout(() => setFormError(''), 3000);
      } catch (error) {
        console.error('Error deleting course:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
        setFormError('Error deleting course: ' + errorMessage);
      }
    }
  };

  const handleEditCourse = async (course) => {
    try {
      // Clear any previous errors
      setFormError('');
      
      // Fetch full course details
      const response = await api.get(`/admin/courses/${course.id}`);
      const fullCourse = response.data;
      
      setSelectedCourse(fullCourse);
      setFormData({
        code: fullCourse.code,
        title: fullCourse.title,
        description: fullCourse.description,
        level: fullCourse.level || 'year-10',
        prerequisites: fullCourse.prerequisites || [],
        syllabus_url: fullCourse.syllabus_url || ''
      });
      setShowEditForm(true);
    } catch (error) {
      console.error('Error fetching course details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error fetching course details: ' + errorMessage);
    }
  };

  const handleViewCourse = async (course) => {
    try {
      // Clear any previous errors
      setFormError('');
      
      // Fetch full course details
      const response = await api.get(`/admin/courses/${course.id}`);
      const fullCourse = response.data;
      
      setSelectedCourse(fullCourse);
      initializePricingState(fullCourse);
      setShowViewModal(true);
    } catch (error) {
      console.error('Error fetching course details:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError('Error fetching course details: ' + errorMessage);
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      title: '',
      description: '',
      level: 'year-10',
      prerequisites: [],
      syllabus_url: ''
    });
    setSelectedCourse(null);
    setPricingByOffering({});
    setBulkPricing({ enrollment_fee: '', currency: 'AUD' });
    // Clear any errors when resetting form
    setFormError('');
  };

  const handleOfferingPricingInputChange = (offeringId, field, value) => {
    setPricingByOffering((prev) => ({
      ...prev,
      [offeringId]: {
        ...(prev[offeringId] || { enrollment_fee: '', currency: 'AUD' }),
        [field]: value
      }
    }));
    if (formError) setFormError('');
  };

  const validatePricingDraft = ({ enrollment_fee, currency }) => {
    const amount = Number(enrollment_fee);

    if (!Number.isFinite(amount)) {
      return { valid: false, message: 'Enrollment fee must be a valid number' };
    }

    const roundedAmount = Math.round(amount * 100) / 100;

    if (roundedAmount <= 0) {
      return { valid: false, message: 'Enrollment fee must be greater than 0' };
    }

    if (roundedAmount > 100000) {
      return { valid: false, message: 'Enrollment fee must be less than or equal to 100000' };
    }

    if (!SUPPORTED_CURRENCIES.includes((currency || '').toUpperCase())) {
      return { valid: false, message: 'Please choose a supported currency' };
    }

    return {
      valid: true,
      amount: roundedAmount,
      currency: currency.toUpperCase()
    };
  };

  const handleSaveOfferingPricing = async (offeringId) => {
    if (!selectedCourse) return;

    const draft = pricingByOffering[offeringId] || { enrollment_fee: '', currency: 'AUD' };
    const validation = validatePricingDraft(draft);

    if (!validation.valid) {
      setFormError(validation.message);
      return;
    }

    try {
      setPricingSaving(true);
      await api.put(`/admin/courses/${selectedCourse.id}/offerings/${offeringId}/pricing`, {
        enrollment_fee: validation.amount,
        currency: validation.currency
      });

      const refreshed = await api.get(`/admin/courses/${selectedCourse.id}`);
      const refreshedCourse = refreshed.data;
      setSelectedCourse(refreshedCourse);
      initializePricingState(refreshedCourse);
      fetchCourses();
      setFormError('Class pricing updated successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError(`Error updating class pricing: ${errorMessage}`);
    } finally {
      setPricingSaving(false);
    }
  };

  const handleApplyBulkPricing = async () => {
    if (!selectedCourse) return;

    const validation = validatePricingDraft(bulkPricing);
    if (!validation.valid) {
      setFormError(validation.message);
      return;
    }

    const shouldProceed = window.confirm(
      'Apply this pricing to all planned and active classes for this course?'
    );
    if (!shouldProceed) return;

    try {
      setPricingSaving(true);
      await api.put(`/admin/courses/${selectedCourse.id}/pricing`, {
        enrollment_fee: validation.amount,
        currency: validation.currency,
        statuses: ['planned', 'active']
      });

      const refreshed = await api.get(`/admin/courses/${selectedCourse.id}`);
      const refreshedCourse = refreshed.data;
      setSelectedCourse(refreshedCourse);
      initializePricingState(refreshedCourse);
      fetchCourses();
      setFormError('Bulk pricing updated successfully');
      setTimeout(() => setFormError(''), 3000);
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      setFormError(`Error applying bulk pricing: ${errorMessage}`);
    } finally {
      setPricingSaving(false);
    }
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

  const handleSortSelectionChange = (e) => {
    const nextValue = e.target.value;

    if (nextValue === 'default') {
      setSorting([]);
      return;
    }

    const [id, direction] = nextValue.split(':');
    setSorting([{ id, desc: direction === 'desc' }]);
  };

  const activeSort = sorting[0] || null;
  const activeSortValue = activeSort ? `${activeSort.id}:${activeSort.desc ? 'desc' : 'asc'}` : 'default';

  const courseColumns = useMemo(
    () => [
      {
        accessorKey: 'code',
        header: 'Course Code',
        cell: ({ row }) => row.original.code
      },
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => row.original.title
      },
      {
        accessorKey: 'level',
        header: 'Year Level',
        cell: ({ row }) => formatLevelDisplay(row.original.level)
      },
      {
        accessorKey: 'class_count',
        header: 'Classes',
        cell: ({ row }) => row.original.class_count ?? 0
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="action-buttons-class">
            <button
              className="btn btn-sm btn-view"
              onClick={() => handleViewCourse(row.original)}
            >
              View
            </button>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => handleEditCourse(row.original)}
            >
              Edit
            </button>
            <button
              className="btn btn-sm btn-error"
              onClick={() => handleDeleteCourse(row.original.id)}
            >
              Delete
            </button>
          </div>
        )
      }
    ],
    [handleDeleteCourse, handleEditCourse, handleViewCourse]
  );

  const courseTable = useReactTable({
    data: courses,
    columns: courseColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel()
  });

  const renderCoursesTable = () => {
    if (loading) return <div className="loading-state">Loading courses...</div>;
    if (courses.length === 0) return <div className="no-data">No courses found.</div>;

    return (
      <div className="table-container">
        <div className="table-toolbar">
          <div className="table-toolbar-copy">
            <span className="table-count-pill">{courses.length} courses</span>
          </div>
          <div className="table-sort-control">
            <label htmlFor="course-table-sort">Sort by</label>
            <select
              id="course-table-sort"
              className="table-sort-select"
              value={activeSortValue}
              onChange={handleSortSelectionChange}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <table className="modern-table">
          <thead>
            {courseTable.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <th key={header.id}>
                      <span className="header-label">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {courseTable.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderCourseForm = (isEdit = false) => {
    return (
      <div className="modal-overlay">
        <div className="modal course-form-modal">
          <div className="modal-header">
            <h3>{isEdit ? 'Edit Course' : 'Create New Course'}</h3>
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
                  <label htmlFor="code">Course Code</label>
                  <input
                    type="text"
                    id="code"
                    name="code"
                    value={formData.code}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., CHEM12"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="title">Course Title</label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="level">Year Level</label>
                  <select
                    id="level"
                    name="level"
                    value={formData.level}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Year Level</option>
                    <option value="year-10">Year 10</option>
                    <option value="year-11">Year 11</option>
                    <option value="year-12">Year 12</option>
                  </select>
                </div>
              </div>
              <div className="form-group full-width">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="4"
                ></textarea>
              </div>
              <div className="form-group full-width">
                <label htmlFor="syllabus_url">Syllabus URL</label>
                <input
                  type="text"
                  id="syllabus_url"
                  name="syllabus_url"
                  value={formData.syllabus_url}
                  onChange={handleInputChange}
                />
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
              onClick={isEdit ? handleUpdateCourse : handleCreateCourse}
            >
              {isEdit ? 'Update Course' : 'Create Course'}
            </button>
          </div>
        </div>
      </div>
    );
  };

const renderCourseView = () => {
  if (!selectedCourse) return null;

  return (
    <div className="modal-overlay">
      <div className="modal course-view-modal">
        <div className="modal-header">
          <h3>Course Details</h3>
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
                <span className="view-label">Course Code:</span>
                <span className="view-value">{selectedCourse.code}</span>
              </div>
              <div className="view-item">
                <span className="view-label">Course Title:</span>
                <span className="view-value">{selectedCourse.title}</span>
              </div>
              <div className="view-item">
                <span className="view-label">Year Level:</span>
                <span className="view-value">{formatLevelDisplay(selectedCourse.level)}</span>
              </div>
              <div className="view-item">
                <span className="view-label">Department:</span>
                <span className="view-value">{selectedCourse.department_name || 'N/A'}</span>
              </div>
              <div className="view-item">
                <span className="view-label">Status:</span>
                <span className={`view-value status-badge ${selectedCourse.status}`}>
                  {selectedCourse.status}
                </span>
              </div>
            </div>
            {selectedCourse.description && (
              <div className="view-item full-width">
                <span className="view-label">Description:</span>
                <p className="view-value description">{selectedCourse.description}</p>
              </div>
            )}
            {selectedCourse.prerequisites && selectedCourse.prerequisites.length > 0 && (
              <div className="view-item full-width">
                <span className="view-label">Prerequisites:</span>
                <div className="prerequisites-list">
                  {selectedCourse.prerequisites.map((prereq, index) => (
                    <span key={index} className="prerequisite-chip">
                      {prereq}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {selectedCourse.syllabus_url && (
              <div className="view-item full-width">
                <span className="view-label">Syllabus:</span>
                <a 
                  href={selectedCourse.syllabus_url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="view-value syllabus-link"
                >
                  <i className="material-icons">description</i>
                  View Syllabus
                </a>
              </div>
            )}
          </div>

          {selectedCourse.classes && selectedCourse.classes.length > 0 && (
            <div className="view-section">
              <h4>Classes</h4>
              <div className="course-pricing-bulk-panel">
                <h5>Bulk Pricing for Planned/Active Classes</h5>
                <p>
                  Set one enrollment price and currency, then apply it to all planned and active classes in this course.
                </p>
                <div className="course-pricing-bulk-controls">
                  <div className="form-group compact">
                    <label>Enrollment Fee</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={bulkPricing.enrollment_fee}
                      onChange={(e) => setBulkPricing((prev) => ({ ...prev, enrollment_fee: e.target.value }))}
                      placeholder="199.00"
                      disabled={pricingSaving}
                    />
                  </div>
                  <div className="form-group compact">
                    <label>Currency</label>
                    <select
                      value={bulkPricing.currency}
                      onChange={(e) => setBulkPricing((prev) => ({ ...prev, currency: e.target.value }))}
                      disabled={pricingSaving}
                    >
                      {SUPPORTED_CURRENCIES.map((currency) => (
                        <option key={currency} value={currency}>{currency}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    className="btn btn-primary bulk-pricing-btn"
                    onClick={handleApplyBulkPricing}
                    disabled={pricingSaving}
                  >
                    {pricingSaving ? 'Saving...' : 'Apply to Planned/Active Classes'}
                  </button>
                </div>
              </div>
              <div className="classes-grid">
                {selectedCourse.classes.map((classItem, classIndex) => (
                  <div key={classIndex} className="class-view-container">
                    <div className="class-view-header">
                      <h5>Class {classIndex + 1}</h5>
                      <div className="class-status">
                        <span className={`status-badge ${classItem.class_status}`}>
                          {classItem.class_status}
                        </span>
                      </div>
                    </div>
                    <div className="view-grid">
                      <div className="view-item">
                        <span className="view-label">Academic Year:</span>
                        <span className="view-value">{classItem.academic_year}</span>
                      </div>
                      <div className="view-item">
                        <span className="view-label">Term:</span>
                        <span className="view-value capitalize">{classItem.term}</span>
                      </div>
                      <div className="view-item">
                        <span className="view-label">Start Date:</span>
                        <span className="view-value">
                          {new Date(classItem.start_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      <div className="view-item">
                        <span className="view-label">End Date:</span>
                        <span className="view-value">
                          {new Date(classItem.end_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      <div className="view-item">
                        <span className="view-label">Teacher:</span>
                        <span className="view-value teacher-info">
                          <i className="material-icons teacher-icon">person</i>
                          {classItem.teacher_name || 'Not assigned'}
                        </span>
                      </div>
                      <div className="view-item">
                        <span className="view-label">Campus:</span>
                        <span className="view-value">
                          <i className="material-icons location-icon">location_on</i>
                          {classItem.campus || 'N/A'}
                        </span>
                      </div>
                      <div className="view-item">
                        <span className="view-label">Capacity:</span>
                        <span className="view-value">
                          <i className="material-icons capacity-icon">groups</i>
                          {classItem.current_enrollment || 0}/{classItem.max_capacity}
                        </span>
                      </div>
                      <div className="view-item full-width">
                        <span className="view-label">Current Enrollment Price:</span>
                        <span className="view-value">
                          {formatMoneyDisplay(classItem.enrollment_fee, classItem.currency)}
                        </span>
                      </div>
                    </div>

                    <div className="class-pricing-editor">
                      <h6>Update Class Pricing</h6>
                      <div className="class-pricing-editor-controls">
                        <div className="form-group compact">
                          <label>Enrollment Fee</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={pricingByOffering[classItem.id]?.enrollment_fee ?? ''}
                            onChange={(e) => handleOfferingPricingInputChange(classItem.id, 'enrollment_fee', e.target.value)}
                            placeholder="199.00"
                            disabled={pricingSaving}
                          />
                        </div>
                        <div className="form-group compact">
                          <label>Currency</label>
                          <select
                            value={pricingByOffering[classItem.id]?.currency ?? 'AUD'}
                            onChange={(e) => handleOfferingPricingInputChange(classItem.id, 'currency', e.target.value)}
                            disabled={pricingSaving}
                          >
                            {SUPPORTED_CURRENCIES.map((currency) => (
                              <option key={currency} value={currency}>{currency}</option>
                            ))}
                          </select>
                        </div>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleSaveOfferingPricing(classItem.id)}
                          disabled={pricingSaving}
                        >
                          {pricingSaving ? 'Saving...' : 'Save Price'}
                        </button>
                      </div>
                    </div>

                    {classItem.schedules && classItem.schedules.length > 0 && (
                      <div className="schedules-view-container">
                        <h6>Class Schedule</h6>
                        <div className="schedule-list">
                          {classItem.schedules.map((schedule, scheduleIndex) => (
                            <div key={scheduleIndex} className="schedule-view-item">
                              <div className="schedule-day-time">
                                <span className="day capitalize">
                                  <i className="material-icons schedule-icon">today</i>
                                  {schedule.day_of_week}
                                </span>
                                <span className="time">
                                  <i className="material-icons time-icon">access_time</i>
                                  {schedule.start_time.substring(0, 5)} - {schedule.end_time.substring(0, 5)}
                                </span>
                              </div>
                              <div className="schedule-room">
                                <span className="room">
                                  <i className="material-icons room-icon">meeting_room</i>
                                  {schedule.room_number}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(!selectedCourse.classes || selectedCourse.classes.length === 0) && (
            <div className="view-section">
              <h4>Pricing Setup</h4>
              <div className="course-pricing-bulk-panel">
                <h5>No classes created yet</h5>
                <p>
                  Pricing is set on classes (course offerings), not on the base course record.
                  Create the first class in Class Management, then return here and use View to set or bulk update pricing.
                </p>
              </div>
            </div>
          )}

          {selectedCourse.classes && selectedCourse.classes.length > 0 && (
            <div className="view-section">
              <h4>Enrollment Statistics</h4>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon enrollment">
                    <i className="material-icons">school</i>
                  </div>
                  <div className="stat-content">
                    <h4>{selectedCourse.classes.reduce((total, cls) => total + (cls.current_enrollment || 0), 0)}</h4>
                    <p>Total Enrolled</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon active">
                    <i className="material-icons">check_circle</i>
                  </div>
                  <div className="stat-content">
                    <h4>{selectedCourse.classes.reduce((total, cls) => total + (cls.current_enrollment || 0), 0) - selectedCourse.classes.reduce((total, cls) => total + ((cls.class_status === 'completed' || cls.class_status === 'dropped') ? (cls.current_enrollment || 0) : 0), 0)}</h4>
                    <p>Currently Active</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon capacity">
                    <i className="material-icons">people</i>
                  </div>
                  <div className="stat-content">
                    <h4>{Math.round(selectedCourse.classes.reduce((total, cls) => total + (cls.current_enrollment || 0), 0) / selectedCourse.classes.length)}</h4>
                    <p>Avg Class Size</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon filled">
                    <i className="material-icons">trending_up</i>
                  </div>
                  <div className="stat-content">
                    <h4>{selectedCourse.classes.filter(cls => cls.current_enrollment >= cls.max_capacity * 0.9).length}</h4>
                    <p>Near Capacity</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button 
            className="btn btn-primary" 
            onClick={() => {
              setShowViewModal(false);
              handleEditCourse(selectedCourse);
            }}
          >
            <i className="material-icons">edit</i>
            Edit Course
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
    <div className="course-management">
      <div className="page-header">
        <div className="header-content">
          <h1>Course Management</h1>
          <p>Create and manage courses.</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={() => {
            resetForm();
            setShowCreateForm(true);
          }}
        >
          Create New Course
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
            placeholder="Search courses..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="search-input"
          />
        </div>
      </div>

      {renderCoursesTable()}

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

      {showCreateForm && renderCourseForm(false)}
      {showEditForm && renderCourseForm(true)}
      {showViewModal && renderCourseView()}
    </div>
  );
};

export default CourseManagement;