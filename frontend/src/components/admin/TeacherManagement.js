import React, { useCallback, useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import api from '../../services/api';
import toast from 'react-hot-toast';
import '../styles/TeacherManagement.css';

const TeacherManagement = () => {
  const toTitleCase = (value) => String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const getSubmissionTypeLabel = (type) => {
    if (type === 'wwcc') return 'WWCC';
    if (type === 'atar_transcript') return 'ATAR Transcript';
    if (type === 'tfn') return 'Tax File Number (TFN)';
    if (type === 'employment_contract') return 'Employment Contract';
    return toTitleCase(type || 'Submission');
  };

  const formatTfnDisplay = (value) => {
    const digits = String(value || '').replace(/\D/g, '');
    if (digits.length !== 9) {
      return 'N/A';
    }

    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  };

  const formatGenderDisplay = (value) => {
    if (!value) return 'N/A';
    const normalized = String(value).trim().toLowerCase();
    if (normalized === 'male') return 'Male';
    if (normalized === 'female') return 'Female';
    if (normalized === 'other') return 'Other';
    if (normalized === 'prefer_not_to_say') return 'Prefer Not To Say';
    return toTitleCase(normalized);
  };

  const calculateAge = (value) => {
    if (!value) return null;

    const birthDate = new Date(value);
    if (Number.isNaN(birthDate.getTime())) return null;

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
      age -= 1;
    }

    return age >= 0 ? age : null;
  };

  const formatFileSize = (bytes) => {
    const parsedBytes = Number(bytes);
    if (!Number.isFinite(parsedBytes) || parsedBytes <= 0) return 'N/A';

    if (parsedBytes < 1024) return `${parsedBytes} B`;
    if (parsedBytes < 1024 * 1024) return `${(parsedBytes / 1024).toFixed(1)} KB`;
    return `${(parsedBytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getUploadUrl = (filePath) => {
    if (!filePath) return null;
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;

    const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
    const baseUrl = String(api.defaults.baseURL || '');

    if (baseUrl.startsWith('http://') || baseUrl.startsWith('https://')) {
      const origin = baseUrl.replace(/\/api\/?$/, '');
      return `${origin}${normalizedPath}`;
    }

    return normalizedPath;
  };

  const downloadEmploymentContractPdf = (milestoneTitle, responseData = {}) => {
    const signerName = String(responseData.signerName || '').trim();
    const signatureMode = responseData.signatureMode === 'typed' ? 'typed' : 'draw';
    const typedSignature = String(responseData.typedSignature || '').trim();
    const drawnSignature = String(responseData.drawnSignatureDataUrl || '').trim();
    const signedAt = responseData.signedAt ? new Date(responseData.signedAt) : new Date();

    if (!signerName) {
      toast.error('No signer name is available for this contract.');
      return;
    }

    if (signatureMode === 'draw' && !drawnSignature.startsWith('data:image/')) {
      toast.error('No drawn signature is available for this contract.');
      return;
    }

    if (signatureMode === 'typed' && typedSignature.length < 2) {
      toast.error('No typed signature is available for this contract.');
      return;
    }

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 44;
    const bottomMargin = 54;
    const signedDateLabel = Number.isNaN(signedAt.getTime()) ? 'N/A' : signedAt.toLocaleString();
    let cursorY = 52;

    const ensurePageSpace = (requiredHeight = 24) => {
      if (cursorY + requiredHeight <= pageHeight - bottomMargin) return;
      doc.addPage();
      cursorY = 52;
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(milestoneTitle || 'Employment Contract', marginX, cursorY);
    cursorY += 24;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Admin downloaded signed teacher copy', marginX, cursorY);
    cursorY += 18;

    doc.setDrawColor(203, 213, 225);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 24;

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Signature Summary', marginX, cursorY);
    cursorY += 20;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(`Name: ${signerName}`, marginX, cursorY);
    cursorY += 16;
    doc.text(`Signed at: ${signedDateLabel}`, marginX, cursorY);
    cursorY += 16;
    doc.text(`Method: ${signatureMode === 'typed' ? 'Typed signature' : 'Drawn signature'}`, marginX, cursorY);
    cursorY += 24;

    if (signatureMode === 'typed') {
      doc.setFont('times', 'italic');
      doc.setFontSize(26);
      doc.text(typedSignature, marginX, cursorY);
      cursorY += 24;
    } else {
      ensurePageSpace(90);
      doc.addImage(drawnSignature, 'PNG', marginX, cursorY - 6, 220, 72, undefined, 'FAST');
      cursorY += 78;
    }

    doc.setDrawColor(15, 23, 42);
    doc.line(marginX, cursorY, marginX + 240, cursorY);
    const safeName = signerName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'signed';
    const safeMilestone = String(milestoneTitle || 'employment-contract').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    doc.save(`${safeMilestone}-${safeName}.pdf`);
  };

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
  const [detailsSource, setDetailsSource] = useState('all');

  // UI State
  const [activeTab, setActiveTab] = useState('all');
  const [totalTeachersCount, setTotalTeachersCount] = useState(0);
  const [actionLoading, setActionLoading] = useState({});
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [milestoneReviewNotes, setMilestoneReviewNotes] = useState({});
  const [rejectTargetTeacherId, setRejectTargetTeacherId] = useState(null);
  const [rejectReasonCategory, setRejectReasonCategory] = useState('');
  const [rejectCustomMessage, setRejectCustomMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch pending teachers
  const fetchPendingTeachers = useCallback(async () => {
    try {
      setPendingLoading(true);
      const response = await api.get('/admin/teachers/pending');
      setPendingTeachers(response.data);
    } catch (error) {
      console.error('Error fetching pending teachers:', error);
    } finally {
      setPendingLoading(false);
    }
  }, []);

  // Fetch all teachers with pagination and filtering
  const fetchAllTeachers = useCallback(async () => {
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
      setTotalTeachersCount(response.data.pagination.total || 0);
    } catch (error) {
      console.error('Error fetching all teachers:', error);
    } finally {
      setAllLoading(false);
    }
  }, [currentPage, searchTerm, statusFilter]);

  // Fetch teacher details
  const fetchTeacherDetails = async (teacherId, source = 'all') => {
    try {
      setDetailsLoading(true);
      setDetailsSource(source);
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
    fetchAllTeachers();
  }, [fetchAllTeachers]);

  useEffect(() => {
    fetchPendingTeachers();
  }, [fetchPendingTeachers]);

  const handleApproveTeacher = async (teacherId) => {
    try {
      setActionLoading(prev => ({ ...prev, [teacherId]: true }));
      await api.put(`/admin/teachers/${teacherId}/approve`);
      toast.success('Teacher approved successfully.');
      fetchPendingTeachers();
    } catch (error) {
      console.error('Error approving teacher:', error);
      toast.error('Error approving teacher: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [teacherId]: false }));
    }
  };

  const handleRejectTeacher = (teacherId) => {
    setRejectTargetTeacherId(teacherId);
    setRejectReasonCategory('');
    setRejectCustomMessage('');
    setShowRejectModal(true);
  };

  const confirmRejectTeacher = async () => {
    if (!rejectReasonCategory) {
      toast.error('Please select a rejection reason.');
      return;
    }
    if (rejectReasonCategory === 'Other' && !rejectCustomMessage.trim()) {
      toast.error('Please describe the reason when selecting "Other".');
      return;
    }

    const reason = rejectReasonCategory === 'Other'
      ? rejectCustomMessage.trim()
      : rejectCustomMessage.trim()
        ? `${rejectReasonCategory}: ${rejectCustomMessage.trim()}`
        : rejectReasonCategory;

    try {
      setActionLoading(prev => ({ ...prev, [rejectTargetTeacherId]: true }));
      await api.put(`/admin/teachers/${rejectTargetTeacherId}/reject`, { reason });
      toast.success('Teacher application rejected.');
      setShowRejectModal(false);
      setRejectTargetTeacherId(null);
      setRejectReasonCategory('');
      setRejectCustomMessage('');
      setShowDetailsModal(false);
      setTeacherDetails(null);
      fetchPendingTeachers();
    } catch (error) {
      console.error('Error rejecting teacher:', error);
      toast.error('Error rejecting teacher: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(prev => ({ ...prev, [rejectTargetTeacherId]: false }));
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
      toast.success('Teacher details updated successfully.');
    } catch (error) {
      console.error('Error updating teacher:', error);
      toast.error('Failed to update teacher details.');
    } finally {
      setActionLoading(prev => ({ ...prev, update: false }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSelectedTeacher(prev => ({ ...prev, [name]: value }));
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
  };

  const handleRequestMilestoneRedo = async (teacherId, milestoneId) => {
    const actionKey = `milestone-redo-${milestoneId}`;
    const note = String(milestoneReviewNotes[milestoneId] || '').trim();

    try {
      setActionLoading((prev) => ({ ...prev, [actionKey]: true }));
      await api.put(`/admin/teachers/${teacherId}/milestones/${milestoneId}/reopen`, { note });
      toast.success('Milestone marked for redo.');
      setMilestoneReviewNotes((prev) => ({ ...prev, [milestoneId]: '' }));
      await fetchTeacherDetails(teacherId, detailsSource);
      fetchAllTeachers();
    } catch (error) {
      console.error('Error requesting milestone redo:', error);
      toast.error(error.response?.data?.message || 'Unable to mark milestone for redo.');
    } finally {
      setActionLoading((prev) => ({ ...prev, [actionKey]: false }));
    }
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
    setCurrentPage(1); // Reset to first page when searching
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleApproveFromDetails = async () => {
    if (!teacherDetails?.id) return;
    await handleApproveTeacher(teacherDetails.id);
    setShowDetailsModal(false);
    setTeacherDetails(null);
  };

  const handleRejectFromDetails = () => {
    if (!teacherDetails?.id) return;
    handleRejectTeacher(teacherDetails.id);
  };

  const getChecklistItems = (teacherData) => {
    if (!teacherData) return [];

    const subjectCount = Array.isArray(teacherData.teaching_subjects) ? teacherData.teaching_subjects.length : 0;
    const availableDayCount = Array.isArray(teacherData.available_days) ? teacherData.available_days.length : 0;
    const hasQualification = Boolean(teacherData.qualification && String(teacherData.qualification).trim());
    const maxHoursNumber = Number(teacherData.max_hours);

    const checklistItems = [
      {
        label: 'Qualification',
        value: teacherData.qualification || 'N/A',
        tone: hasQualification ? 'good' : 'bad',
        hint: hasQualification ? 'Strong' : 'Missing'
      },
      {
        label: 'Subjects',
        value: subjectCount,
        tone: subjectCount >= 3 ? 'good' : subjectCount >= 1 ? 'warn' : 'bad',
        hint: subjectCount >= 3 ? 'Strong' : subjectCount >= 1 ? 'Review' : 'Missing'
      },
      {
        label: 'Tutoring Experience',
        value: teacherData.tutoring_experience ? 'Yes' : 'No',
        tone: teacherData.tutoring_experience ? 'good' : 'warn',
        hint: teacherData.tutoring_experience ? 'Strong' : 'Review'
      },
      {
        label: 'Available Days',
        value: availableDayCount,
        tone: availableDayCount >= 3 ? 'good' : availableDayCount >= 1 ? 'warn' : 'bad',
        hint: availableDayCount >= 3 ? 'Strong' : availableDayCount >= 1 ? 'Review' : 'Missing'
      },
      {
        label: 'Max Hours',
        value: teacherData.max_hours || 'N/A',
        tone:
          Number.isFinite(maxHoursNumber) && maxHoursNumber >= 8
            ? 'good'
            : Number.isFinite(maxHoursNumber) && maxHoursNumber >= 4
            ? 'warn'
            : 'bad',
        hint:
          Number.isFinite(maxHoursNumber) && maxHoursNumber >= 8
            ? 'Strong'
            : Number.isFinite(maxHoursNumber) && maxHoursNumber >= 4
            ? 'Review'
            : 'Missing'
      }
    ];

    const tonePriority = { bad: 0, warn: 1, good: 2 };
    return checklistItems.sort((a, b) => tonePriority[a.tone] - tonePriority[b.tone]);
  };

  const calculateAcceptanceScore = (teacher) => {
    if (!teacher) {
      return {
        score: 0,
        maxScore: 120,
        percentage: 0,
        recommendation: 'Not Recommended',
        recommendationTone: 'bad',
        factors: []
      };
    }

    let score = 0;
    const factors = [];
    const subjectCount = Array.isArray(teacher.teaching_subjects) ? teacher.teaching_subjects.length : 0;
    const availableDayCount = Array.isArray(teacher.available_days) ? teacher.available_days.length : 0;
    const parsedAtar = parseFloat(teacher.atar_score);
    const hasAtar = Number.isFinite(parsedAtar);
    const parsedMaxHours = parseInt(teacher.max_hours, 10);
    const hasMaxHours = Number.isFinite(parsedMaxHours);
    const descriptionLength = String(teacher.description || '').trim().length;

    if (teacher.qualification) {
      score += 15;
      factors.push({ name: 'Has Qualification', points: 15 });
    }

    if (hasAtar && parsedAtar >= 95) {
      score += 15;
      factors.push({ name: 'High ATAR (95+)', points: 15 });
    } else if (hasAtar && parsedAtar >= 90) {
      score += 10;
      factors.push({ name: 'Good ATAR (90-94)', points: 10 });
    } else if (hasAtar && parsedAtar >= 80) {
      score += 5;
      factors.push({ name: 'ATAR (80-89)', points: 5 });
    }

    if (teacher.tutoring_experience) {
      score += 15;
      factors.push({ name: 'Tutoring Experience', points: 15 });
    }

    if (teacher.currently_working) {
      score += 10;
      factors.push({ name: 'Currently Working', points: 10 });
    }

    if (teacher.currently_studying) {
      score += 10;
      factors.push({ name: 'Currently Studying', points: 10 });
      if (teacher.study_mode === 'full-time' || teacher.study_mode === 'full_time') {
        score += 5;
        factors.push({ name: 'Full-time Study', points: 5 });
      }
    }

    if (subjectCount > 0) {
      score += 10;
      factors.push({ name: 'Teaching Subjects', points: 10 });
      if (subjectCount >= 3) {
        score += 5;
        factors.push({ name: '3+ Subjects', points: 5 });
      }
    }

    if (availableDayCount > 0) {
      score += 5;
      factors.push({ name: 'Availability Added', points: 5 });
      if (availableDayCount >= 3) {
        score += 5;
        factors.push({ name: '3+ Available Days', points: 5 });
      }
    }

    if (hasMaxHours && parsedMaxHours >= 10) {
      score += 10;
      factors.push({ name: '10+ Max Hours', points: 10 });
    } else if (hasMaxHours && parsedMaxHours >= 5) {
      score += 5;
      factors.push({ name: '5-9 Max Hours', points: 5 });
    }

    if (descriptionLength > 100) {
      score += 10;
      factors.push({ name: 'Detailed Profile', points: 10 });
    } else if (descriptionLength > 0) {
      score += 5;
      factors.push({ name: 'Profile Description', points: 5 });
    }

    if (teacher.academic_awards && String(teacher.academic_awards).trim().length > 0) {
      score += 10;
      factors.push({ name: 'Academic Awards', points: 10 });
    }

    let recommendation = 'Not Recommended';
    let recommendationTone = 'bad';

    if (score >= 80) {
      recommendation = 'Highly Recommended';
      recommendationTone = 'good';
    } else if (score >= 60) {
      recommendation = 'Recommended';
      recommendationTone = 'info';
    } else if (score >= 40) {
      recommendation = 'Consider';
      recommendationTone = 'warn';
    }

    return {
      score,
      maxScore: 120,
      percentage: Math.round((score / 120) * 100),
      recommendation,
      recommendationTone,
      factors: factors.sort((a, b) => b.points - a.points)
    };
  };

  const reviewChecklistItems = getChecklistItems(teacherDetails);
  const acceptanceScore = calculateAcceptanceScore(teacherDetails);
  const activeTeachersOnPage = allTeachers.filter((teacher) => teacher.application_status === 'active').length;
  const approvedTeachersOnPage = allTeachers.filter((teacher) => teacher.application_status === 'approved').length;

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
              <th>Score</th>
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
                <td>
                  {(() => {
                    const rowScore = calculateAcceptanceScore(teacher);
                    return (
                      <span className={`candidate-score-pill tone-${rowScore.recommendationTone}`}>
                        {rowScore.score}/{rowScore.maxScore}
                      </span>
                    );
                  })()}
                </td>
                <td className="action-buttons">
                  <button 
                    className="btn btn-sm btn-primary" 
                    onClick={() => fetchTeacherDetails(teacher.id, 'pending')}
                  >
                    View Profile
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
                      {toTitleCase(teacher.application_status)}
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
                      onClick={() => fetchTeacherDetails(teacher.id, 'all')}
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
          <div className="pagination" aria-label="Teacher table pagination">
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
      contact_phone_number,
      user_phone_number,
      date_of_birth,
      gender,
      teacher_id,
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
      milestones_completed,
      interview_scheduled,
      interview_completed,
      user_created_at,
      module_quiz_passed,
      module_quiz_attempts,
      module_quiz_last_score,
      module_quiz_passed_at,
      module_quiz_locked,
      module_quiz_attempts_remaining,
      milestones,
      interviews,
      milestone_submissions
    } = teacherDetails;

    const isPendingReview = detailsSource === 'pending' && application_status === 'pending';

    const formattedStatus = application_status
      ? application_status.replace(/_/g, ' ')
      : 'unknown';
    const formattedPhoneNumber = contact_phone_number || phone_number || user_phone_number || 'N/A';
    const age = calculateAge(date_of_birth);

    const allMilestoneSubmissions = Array.isArray(milestone_submissions) ? milestone_submissions : [];

    return (
      <div className={`teacher-details ${isPendingReview ? 'teacher-details-review' : ''}`}>
        {isPendingReview && (
          <div className="details-section review-summary full-width-section">
            <h3>Quick Review Summary</h3>
            <div className="review-summary-grid">
              <div className="review-pill">
                <span className="review-pill-label">Candidate</span>
                <strong>{first_name} {last_name}</strong>
              </div>
              <div className="review-pill">
                <span className="review-pill-label">Email</span>
                <strong>{email || 'N/A'}</strong>
              </div>
              <div className="review-pill">
                <span className="review-pill-label">Status</span>
                <span className={`badge badge-${application_status}`}>{toTitleCase(formattedStatus)}</span>
              </div>
              <div className="review-pill">
                <span className="review-pill-label">Subjects</span>
                <strong>
                  {teaching_subjects && teaching_subjects.length > 0
                    ? `${teaching_subjects.length} selected`
                    : 'N/A'}
                </strong>
              </div>
              <div className="review-pill">
                <span className="review-pill-label">Suitability Score</span>
                <strong>{acceptanceScore.score}/{acceptanceScore.maxScore} ({acceptanceScore.percentage}%)</strong>
              </div>
              <div className="review-pill">
                <span className="review-pill-label">Recommendation</span>
                <span className={`score-recommendation-badge tone-${acceptanceScore.recommendationTone}`}>
                  {acceptanceScore.recommendation}
                </span>
              </div>
            </div>
          </div>
        )}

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
              <span className="detail-value">{formattedPhoneNumber}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date of Birth:</span>
              <span className="detail-value">
                {date_of_birth ? new Date(date_of_birth).toLocaleDateString() : 'N/A'}
                {age !== null ? ` (${age} years old)` : ''}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Gender:</span>
              <span className="detail-value">{formatGenderDisplay(gender)}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Teacher ID:</span>
              <span className="detail-value">{teacher_id || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Account Created:</span>
              <span className="detail-value">{user_created_at ? new Date(user_created_at).toLocaleDateString() : 'N/A'}</span>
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
                  {toTitleCase(application_status)}
                </span>
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Milestones Completed:</span>
              <span className="detail-value">{milestones_completed ?? 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Interview Scheduled:</span>
              <span className="detail-value">{interview_scheduled ? 'Yes' : 'No'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Interview Completed:</span>
              <span className="detail-value">{interview_completed ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </div>

        <div className="details-section">
          <h3>Module Quiz Progress</h3>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Quiz Status:</span>
              <span className="detail-value">
                {module_quiz_passed ? (
                  <span className="badge badge-approved">Passed ✓</span>
                ) : (
                  <span className="badge badge-pending">Not Passed</span>
                )}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Last Score:</span>
              <span className="detail-value">
                {module_quiz_last_score !== null 
                  ? `${module_quiz_last_score}%` 
                  : 'No attempts yet'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Attempts Used:</span>
              <span className="detail-value">{module_quiz_attempts || 0} / 3</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Attempts Remaining:</span>
              <span className="detail-value">
                {module_quiz_locked ? (
                  <span style={{ color: '#dc2626' }}>Locked (Max attempts reached)</span>
                ) : (
                  `${module_quiz_attempts_remaining || 0}`
                )}
              </span>
            </div>
            {module_quiz_passed_at && (
              <div className="detail-item">
                <span className="detail-label">Passed Date:</span>
                <span className="detail-value">
                  {new Date(module_quiz_passed_at).toLocaleDateString()} at {new Date(module_quiz_passed_at).toLocaleTimeString()}
                </span>
              </div>
            )}
          </div>
        </div>

        {milestones && milestones.length > 0 && !isPendingReview && (
          <div className="details-section full-width-section">
            <h3>Milestone Progress</h3>
            <div className="milestone-list">
              {milestones.map((milestone) => {
                const milestoneEvidence = allMilestoneSubmissions.filter((submission) => submission.milestone_id === milestone.id);
                const redoActionKey = `milestone-redo-${milestone.id}`;
                const milestoneNeedsRedo = Boolean(milestone.admin_redo_required);
                const canRequestRedo = Boolean(milestone.is_completed || milestoneNeedsRedo);

                return (
                  <details
                    key={milestone.id}
                    className={`milestone-collapsible ${milestone.is_completed ? 'completed' : 'pending'}`}
                  >
                    <summary className="milestone-summary-row">
                      <span className={`milestone-state-icon ${milestone.is_completed ? 'completed' : 'pending'}`} />
                      <span className="milestone-summary-main">
                        <strong>{toTitleCase(milestone.title)}</strong>
                        <small>
                          {toTitleCase(milestone.category || 'General')} | {milestone.activity_count || 0} Activities
                        </small>
                      </span>
                      <span className={`milestone-status-badge ${milestoneNeedsRedo ? 'redo' : milestone.is_completed ? 'completed' : 'pending'}`}>
                        {milestoneNeedsRedo
                          ? 'Redo required'
                          : milestone.is_completed
                          ? `Completed ${milestone.completed_at ? new Date(milestone.completed_at).toLocaleDateString() : ''}`
                          : 'Pending'}
                      </span>
                    </summary>

                    <div className="milestone-collapse-body">
                      {milestoneNeedsRedo ? (
                        <div className="milestone-review-alert">
                          <strong>Redo requested</strong>
                          <span>{milestone.admin_review_note || 'Admin asked the teacher to complete this milestone again.'}</span>
                        </div>
                      ) : null}

                      <div className="milestone-evidence-block">
                        {milestoneEvidence.length > 0 ? (
                          <div className="submission-card-list">
                            {milestoneEvidence.map((submission) => {
                              const fileUrl = getUploadUrl(submission.file_url || submission.file_path);
                              const fileIsImage = String(submission.file_mime_type || '').startsWith('image/');
                              const submittedTfn = submission.response_data?.tfnNumber;
                              const isTfnSubmission = submission.submission_type === 'tfn';
                              const isEmploymentContractSubmission = submission.submission_type === 'employment_contract';
                              const typeLabel = getSubmissionTypeLabel(submission.submission_type);

                              return (
                                <div key={submission.id} className="submission-card">
                                  <div className="submission-card-head">
                                    <span className={`submission-type-icon type-${submission.submission_type || 'generic'}`} />
                                    <strong>{typeLabel}</strong>
                                    <span>{submission.updated_at ? new Date(submission.updated_at).toLocaleString() : 'N/A'}</span>
                                  </div>

                                  <div className="details-grid">
                                    {!isTfnSubmission ? (
                                      <>
                                        <div className="detail-item">
                                          <span className="detail-label">File Name:</span>
                                          <span className="detail-value">{submission.file_name || 'N/A'}</span>
                                        </div>
                                        <div className="detail-item">
                                          <span className="detail-label">File Size:</span>
                                          <span className="detail-value">{formatFileSize(submission.file_size)}</span>
                                        </div>
                                      </>
                                    ) : null}
                                    {submission.submission_type === 'wwcc' ? (
                                      <>
                                        <div className="detail-item">
                                          <span className="detail-label">Expiry Month:</span>
                                          <span className="detail-value">{submission.expiry_month || 'N/A'}</span>
                                        </div>
                                        <div className="detail-item">
                                          <span className="detail-label">Expiry Year:</span>
                                          <span className="detail-value">{submission.expiry_year || 'N/A'}</span>
                                        </div>
                                      </>
                                    ) : null}
                                    {isTfnSubmission ? (
                                      <div className="detail-item">
                                        <span className="detail-label">TFN:</span>
                                        <span className="detail-value">{formatTfnDisplay(submittedTfn)}</span>
                                      </div>
                                    ) : null}
                                    {isEmploymentContractSubmission ? (
                                      <>
                                        <div className="detail-item">
                                          <span className="detail-label">Signer Name:</span>
                                          <span className="detail-value">{submission.response_data?.signerName || 'N/A'}</span>
                                        </div>
                                        <div className="detail-item">
                                          <span className="detail-label">Signature Method:</span>
                                          <span className="detail-value">{toTitleCase(submission.response_data?.signatureMode || 'N/A')}</span>
                                        </div>
                                        <div className="detail-item full-width">
                                          <span className="detail-label">Signed At:</span>
                                          <span className="detail-value">
                                            {submission.response_data?.signedAt ? new Date(submission.response_data.signedAt).toLocaleString() : 'N/A'}
                                          </span>
                                        </div>
                                      </>
                                    ) : null}
                                  </div>

                                  {fileUrl && fileIsImage ? (
                                    <div className="wwcc-preview-wrap">
                                      <img src={fileUrl} alt="Milestone submission evidence" className="wwcc-preview-image" />
                                    </div>
                                  ) : null}

                                  {isEmploymentContractSubmission && submission.response_data?.drawnSignatureDataUrl ? (
                                    <div className="wwcc-preview-wrap">
                                      <img src={submission.response_data.drawnSignatureDataUrl} alt="Employment contract signature" className="wwcc-preview-image signature-preview-image" />
                                    </div>
                                  ) : null}

                                  {isEmploymentContractSubmission && submission.response_data?.signatureMode === 'typed' && submission.response_data?.typedSignature ? (
                                    <div className="typed-signature-preview">
                                      {submission.response_data.typedSignature}
                                    </div>
                                  ) : null}

                                  {isEmploymentContractSubmission ? (
                                    <button
                                      type="button"
                                      className="wwcc-view-link submission-download-btn"
                                      onClick={() => downloadEmploymentContractPdf(milestone.title, submission.response_data || {})}
                                    >
                                      Download Signed Contract PDF
                                    </button>
                                  ) : null}

                                  {fileUrl ? (
                                    <a href={fileUrl} target="_blank" rel="noreferrer" className="wwcc-view-link">
                                      Open Uploaded File
                                    </a>
                                  ) : isTfnSubmission ? (
                                    <div className="wwcc-missing-file">TFN is stored as secure data (no file upload required).</div>
                                  ) : isEmploymentContractSubmission ? (
                                    <div className="wwcc-missing-file">Employment contract is stored as signed response data.</div>
                                  ) : (
                                    <div className="wwcc-missing-file">No file attached to this submission.</div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="no-data">No uploads or submission evidence for this milestone yet.</p>
                        )}
                      </div>

                      {canRequestRedo ? (
                        <div className="milestone-review-controls">
                          <label className="milestone-review-label" htmlFor={`redo-note-${milestone.id}`}>
                            Admin note for redo request
                          </label>
                          <textarea
                            id={`redo-note-${milestone.id}`}
                            className="milestone-review-textarea"
                            value={milestoneReviewNotes[milestone.id] ?? milestone.admin_review_note ?? ''}
                            onChange={(event) => setMilestoneReviewNotes((prev) => ({
                              ...prev,
                              [milestone.id]: event.target.value
                            }))}
                            placeholder="Explain what needs to be corrected before resubmission."
                            rows={3}
                          />
                          <div className="milestone-review-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRequestMilestoneRedo(teacherDetails.id, milestone.id)}
                              disabled={actionLoading[redoActionKey]}
                            >
                              {actionLoading[redoActionKey] ? 'Sending...' : milestoneNeedsRedo ? 'Resend redo request' : 'Request redo'}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        )}

        {interviews && interviews.length > 0 && (
          <div className="details-section full-width-section">
            <h3>Interview History</h3>
            <div className="interview-list">
              {interviews.map((interview) => (
                <div key={interview.id} className="interview-item">
                  <div className="interview-status">
                    <span className={`badge badge-${interview.status}`}>
                      {toTitleCase(interview.status)}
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
        <div className="page-header-copy">
          <span className="page-header-badge">Admin Workspace</span>
          <h1>Teacher Management</h1>
          <p>Review applications, keep profiles current, and move quickly through the teacher pipeline.</p>
        </div>
      </div>

      <div className="teacher-overview-grid">
        <div className="overview-card">
          <span className="overview-label">Total teachers</span>
          <strong>{totalTeachersCount}</strong>
          <p>Registered across the platform</p>
        </div>
        <div className="overview-card">
          <span className="overview-label">Pending review</span>
          <strong>{pendingTeachers.length}</strong>
          <p>Applications waiting for action</p>
        </div>
        <div className="overview-card">
          <span className="overview-label">Visible now</span>
          <strong>{activeTab === 'pending' ? pendingTeachers.length : allTeachers.length}</strong>
          <p>
            {activeTab === 'pending'
              ? 'Rows in the pending queue'
              : `${activeTeachersOnPage} active, ${approvedTeachersOnPage} approved on this page`}
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Teachers ({totalTeachersCount})
        </button>
        <button
          className={`tab ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending Applications ({pendingTeachers.length})
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'pending' ? renderPendingTeachersTable() : renderAllTeachersTable()}
      </div>

      {/* Teacher Details Modal */}
      {showDetailsModal && (
        <div className="modal-overlay">
          <div className={`modal teacher-details-modal ${detailsSource === 'pending' ? 'review-modal' : ''}`}>
            <div className="modal-header">
              <h3>{detailsSource === 'pending' ? 'Review Pending Application' : 'Teacher Details'}</h3>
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
              {detailsSource === 'pending' && teacherDetails?.application_status === 'pending' && (
                <div className="review-footer-content">
                  <div className="decision-score-card">
                    <h4>Suitability Score</h4>
                    <div className="decision-score-main">{acceptanceScore.score}<span>/{acceptanceScore.maxScore}</span></div>
                    <div className="decision-score-sub">{acceptanceScore.percentage}% overall</div>
                    <div className={`score-recommendation-badge tone-${acceptanceScore.recommendationTone}`}>
                      {acceptanceScore.recommendation}
                    </div>
                    <ul className="decision-factor-list">
                      {acceptanceScore.factors.slice(0, 4).map((factor) => (
                        <li key={factor.name}>
                          <span>{factor.name}</span>
                          <strong>+{factor.points}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="decision-checklist">
                    <h4>Decision Checklist</h4>
                    <ul>
                      {reviewChecklistItems.map((item) => (
                        <li key={item.label} className={`item-${item.tone}`}>
                          <span>{item.label}</span>
                          <div className="decision-item-meta">
                            <strong>{item.value}</strong>
                            <small>{item.hint}</small>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="review-footer-actions">
                    <button
                      className="btn btn-error"
                      onClick={handleRejectFromDetails}
                      disabled={actionLoading[teacherDetails.id]}
                    >
                      {actionLoading[teacherDetails.id] ? 'Processing...' : 'Reject'}
                    </button>
                    <button
                      className="btn btn-success"
                      onClick={handleApproveFromDetails}
                      disabled={actionLoading[teacherDetails.id]}
                    >
                      {actionLoading[teacherDetails.id] ? 'Processing...' : 'Approve'}
                    </button>
                  </div>
                </div>
              )}
              <button className="btn btn-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Application Modal */}
      {showRejectModal && (
        <div className="modal-overlay">
          <div className="modal reject-modal">
            <div className="modal-header">
              <h3>Reject Application</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectTargetTeacherId(null);
                  setRejectReasonCategory('');
                  setRejectCustomMessage('');
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="reject-modal-notice">
                <span className="reject-notice-icon">⚠</span>
                <p>This will reject the teacher's application and notify them by email. Their account will be deactivated.</p>
              </div>
              <div className="form-group">
                <label htmlFor="rejectReasonCategory">
                  Rejection reason <span className="reject-required">*</span>
                </label>
                <select
                  id="rejectReasonCategory"
                  value={rejectReasonCategory}
                  onChange={(e) => setRejectReasonCategory(e.target.value)}
                >
                  <option value="">— Select a reason —</option>
                  <option value="Insufficient qualifications">Insufficient qualifications</option>
                  <option value="Missing teaching subjects">Missing teaching subjects</option>
                  <option value="Availability does not meet requirements">Availability does not meet requirements</option>
                  <option value="Insufficient tutoring experience">Insufficient tutoring experience</option>
                  <option value="Profile incomplete">Profile incomplete</option>
                  <option value="Does not meet our standards">Does not meet our standards</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="rejectCustomMessage">
                  {rejectReasonCategory === 'Other' ? (
                    <>Reason description <span className="reject-required">*</span></>
                  ) : (
                    <>Additional message <span className="reject-optional">(optional)</span></>
                  )}
                </label>
                <textarea
                  id="rejectCustomMessage"
                  value={rejectCustomMessage}
                  onChange={(e) => setRejectCustomMessage(e.target.value)}
                  placeholder={
                    rejectReasonCategory === 'Other'
                      ? 'Describe the specific reason for rejection...'
                      : 'Add any extra context to include in the notification email...'
                  }
                  rows={4}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectTargetTeacherId(null);
                  setRejectReasonCategory('');
                  setRejectCustomMessage('');
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-error"
                onClick={confirmRejectTeacher}
                disabled={
                  !rejectReasonCategory ||
                  (rejectReasonCategory === 'Other' && !rejectCustomMessage.trim()) ||
                  actionLoading[rejectTargetTeacherId]
                }
              >
                {actionLoading[rejectTargetTeacherId] ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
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