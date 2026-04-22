import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherWorkspacePages.css';

const TeacherAssignments = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState(new Set());
  const [error, setError] = useState('');
  const [summary, setSummary] = useState({
    assignments_due: 0,
    submitted: 0,
    needs_follow_up: 0
  });
  const [assignments, setAssignments] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const deleteTimersRef = useRef(new Map());
  const [formState, setFormState] = useState({
    class_id: '',
    title: '',
    description: '',
    instructions: '',
    due_date: '',
    total_points: '100',
    is_published: true,
    allow_late_submission: false,
    late_submission_penalty: ''
  });

  useEffect(() => {
    const fetchAssignments = async () => {
      setLoading(true);
      setError('');

      try {
        const [assignmentResponse, courseResponse] = await Promise.all([
          api.get('/teachers/assignments'),
          api.get('/teachers/courses')
        ]);

        setSummary(assignmentResponse.data?.summary || {
          assignments_due: 0,
          submitted: 0,
          needs_follow_up: 0
        });

        setAssignments(Array.isArray(assignmentResponse.data?.assignments) ? assignmentResponse.data.assignments : []);

        const options = (Array.isArray(courseResponse.data) ? courseResponse.data : []).flatMap((course) => (
          Array.isArray(course.classes)
            ? course.classes.map((classItem) => ({
              id: classItem.id,
              label: `${course.code || 'Class'} - ${course.title || 'Untitled'}${classItem.academic_year ? ` - Year ${classItem.academic_year}` : ''}${classItem.term ? ` - Term ${classItem.term}` : ''}`
            }))
            : []
        ));

        setClassOptions(options);
        setFormState((previous) => ({
          ...previous,
          class_id: previous.class_id || String(options[0]?.id || '')
        }));
      } catch (fetchError) {
        console.error('Error fetching teacher assignments:', fetchError);
        setError(fetchError?.response?.data?.message || 'Unable to load assignments right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, []);

  useEffect(() => () => {
    deleteTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    deleteTimersRef.current.clear();
  }, []);

  const refreshAssignments = async () => {
    try {
      const response = await api.get('/teachers/assignments');
      setSummary(response.data?.summary || {
        assignments_due: 0,
        submitted: 0,
        needs_follow_up: 0
      });
      setAssignments(Array.isArray(response.data?.assignments) ? response.data.assignments : []);
    } catch (refreshError) {
      console.error('Error refreshing assignments:', refreshError);
    }
  };

  const resetForm = () => {
    setEditingAssignmentId(null);
    setFormState({
      class_id: String(classOptions[0]?.id || ''),
      title: '',
      description: '',
      instructions: '',
      due_date: '',
      total_points: '100',
      is_published: true,
      allow_late_submission: false,
      late_submission_penalty: ''
    });
  };

  const startEdit = (assignment) => {
    setEditingAssignmentId(assignment.assignment_id);
    setFormState({
      class_id: String(assignment.class_id || classOptions[0]?.id || ''),
      title: assignment.title || '',
      description: assignment.description || '',
      instructions: assignment.instructions || '',
      due_date: assignment.due_date ? new Date(assignment.due_date).toISOString().slice(0, 10) : '',
      total_points: String(assignment.total_points || 100),
      is_published: Boolean(assignment.is_published),
      allow_late_submission: Boolean(assignment.allow_late_submission),
      late_submission_penalty: assignment.late_submission_penalty === null || assignment.late_submission_penalty === undefined
        ? ''
        : String(assignment.late_submission_penalty)
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formState.title.trim()) {
      setError('Assignment title is required.');
      return;
    }

    if (!formState.class_id) {
      setError('Please choose a class.');
      return;
    }

    setSaving(true);
    setError('');

    const payload = {
      class_id: Number(formState.class_id),
      title: formState.title.trim(),
      description: formState.description.trim(),
      instructions: formState.instructions.trim(),
      due_date: formState.due_date || null,
      total_points: Number(formState.total_points || 100),
      is_published: Boolean(formState.is_published),
      allow_late_submission: Boolean(formState.allow_late_submission),
      late_submission_penalty: formState.late_submission_penalty === ''
        ? null
        : Number(formState.late_submission_penalty)
    };

    try {
      if (editingAssignmentId) {
        await api.put(`/teachers/assignments/${editingAssignmentId}`, payload);
        toast.success('Assignment updated successfully.');
      } else {
        await api.post('/teachers/assignments', payload);
        toast.success('Assignment created successfully.');
      }

      await refreshAssignments();
      resetForm();
    } catch (submitError) {
      console.error('Error saving assignment:', submitError);
      const message = submitError?.response?.data?.message || 'Unable to save assignment right now.';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssignment = async (assignment) => {
    const shouldDelete = window.confirm(`Delete assignment "${assignment.title}"?`);
    if (!shouldDelete) {
      return;
    }

    if (deleteTimersRef.current.has(assignment.assignment_id)) {
      return;
    }

    setPendingDeleteIds((previous) => {
      const next = new Set(previous);
      next.add(assignment.assignment_id);
      return next;
    });

    setError('');

    const executeDelete = async () => {
      try {
        await api.delete(`/teachers/assignments/${assignment.assignment_id}`);

        if (editingAssignmentId === assignment.assignment_id) {
          resetForm();
        }

        await refreshAssignments();
        toast.success('Assignment deleted successfully.');
      } catch (deleteError) {
        console.error('Error deleting assignment:', deleteError);
        const message = deleteError?.response?.data?.message || 'Unable to delete assignment right now.';
        setError(message);
        toast.error(message);
      } finally {
        deleteTimersRef.current.delete(assignment.assignment_id);
        setPendingDeleteIds((previous) => {
          const next = new Set(previous);
          next.delete(assignment.assignment_id);
          return next;
        });
      }
    };

    const timerId = window.setTimeout(executeDelete, 5000);
    deleteTimersRef.current.set(assignment.assignment_id, timerId);

    toast((toastInstance) => (
      <span>
        Assignment scheduled for deletion.
        <button
          type="button"
          onClick={() => {
            const pendingTimerId = deleteTimersRef.current.get(assignment.assignment_id);
            if (pendingTimerId) {
              window.clearTimeout(pendingTimerId);
              deleteTimersRef.current.delete(assignment.assignment_id);
            }

            setPendingDeleteIds((previous) => {
              const next = new Set(previous);
              next.delete(assignment.assignment_id);
              return next;
            });

            toast.dismiss(toastInstance.id);
            toast.success('Delete undone.');
          }}
          style={{ marginLeft: 8, border: 'none', background: 'transparent', color: '#1d4ed8', cursor: 'pointer', fontWeight: 700 }}
        >
          Undo
        </button>
      </span>
    ), { duration: 5000 });
  };

  const assignmentSummary = useMemo(() => ([
    { label: 'Assignments Due', value: `${summary.assignments_due || 0} This Week` },
    { label: 'Submitted', value: String(summary.submitted || 0) },
    { label: 'Needs Follow-Up', value: String(summary.needs_follow_up || 0) }
  ]), [summary]);

  const formatDate = (value) => {
    if (!value) return 'No due date';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'No due date';
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="teacher-workspace-page">
      <header className="teacher-workspace-hero">
        <span className="teacher-workspace-eyebrow">Assignments</span>
        <h1>Assignment Workflow</h1>
        <p>Track assignment completion, highlight students needing support, and prepare follow-up actions from one place.</p>
      </header>

      <section className="teacher-workspace-metric-grid">
        {assignmentSummary.map((item) => (
          <article key={item.label} className="teacher-workspace-metric">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="teacher-workspace-section">
        <h2>{editingAssignmentId ? 'Edit Assignment' : 'Create Assignment'}</h2>
        {error ? <p className="teacher-workspace-error">{error}</p> : null}
        <form className="teacher-workspace-form-grid" onSubmit={handleSubmit}>
          <label className="teacher-workspace-form-field">
            Class
            <select
              value={formState.class_id}
              onChange={(event) => setFormState((previous) => ({ ...previous, class_id: event.target.value }))}
              required
            >
              <option value="">Select a class</option>
              {classOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="teacher-workspace-form-field">
            Title
            <input
              type="text"
              value={formState.title}
              onChange={(event) => setFormState((previous) => ({ ...previous, title: event.target.value }))}
              required
            />
          </label>

          <label className="teacher-workspace-form-field">
            Due Date
            <input
              type="date"
              value={formState.due_date}
              onChange={(event) => setFormState((previous) => ({ ...previous, due_date: event.target.value }))}
            />
          </label>

          <label className="teacher-workspace-form-field">
            Total Points
            <input
              type="number"
              min="1"
              value={formState.total_points}
              onChange={(event) => setFormState((previous) => ({ ...previous, total_points: event.target.value }))}
            />
          </label>

          <label className="teacher-workspace-form-field teacher-workspace-form-field-wide">
            Description
            <textarea
              rows={3}
              value={formState.description}
              onChange={(event) => setFormState((previous) => ({ ...previous, description: event.target.value }))}
            />
          </label>

          <label className="teacher-workspace-form-field teacher-workspace-form-field-wide">
            Instructions
            <textarea
              rows={3}
              value={formState.instructions}
              onChange={(event) => setFormState((previous) => ({ ...previous, instructions: event.target.value }))}
            />
          </label>

          <label className="teacher-workspace-checkbox">
            <input
              type="checkbox"
              checked={formState.is_published}
              onChange={(event) => setFormState((previous) => ({ ...previous, is_published: event.target.checked }))}
            />
            Publish immediately
          </label>

          <label className="teacher-workspace-checkbox">
            <input
              type="checkbox"
              checked={formState.allow_late_submission}
              onChange={(event) => setFormState((previous) => ({ ...previous, allow_late_submission: event.target.checked }))}
            />
            Allow late submission
          </label>

          {formState.allow_late_submission ? (
            <label className="teacher-workspace-form-field">
              Late Penalty (%)
              <input
                type="number"
                min="0"
                max="100"
                value={formState.late_submission_penalty}
                onChange={(event) => setFormState((previous) => ({ ...previous, late_submission_penalty: event.target.value }))}
              />
            </label>
          ) : null}

          <div className="teacher-workspace-form-actions">
            <button type="submit" className="teacher-workspace-action-btn" disabled={saving}>
              {saving ? 'Saving...' : editingAssignmentId ? 'Update Assignment' : 'Create Assignment'}
            </button>
            {editingAssignmentId ? (
              <button type="button" className="teacher-workspace-action-btn teacher-workspace-action-btn-secondary" onClick={resetForm}>
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="teacher-workspace-section">
        <h2>Recent Assignments</h2>
        {error ? <p className="teacher-workspace-error">{error}</p> : null}
        <div className="teacher-workspace-table-wrap">
          <table className="teacher-workspace-table">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Class</th>
                <th>Due</th>
                <th>Progress</th>
                <th>Follow-Up</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignments.length === 0 ? (
                <tr>
                  <td colSpan={6}>No assignments yet for your classes.</td>
                </tr>
              ) : (
                assignments.map((item) => (
                  <tr
                    key={item.assignment_id}
                    className={pendingDeleteIds.has(item.assignment_id) ? 'teacher-workspace-row-pending' : ''}
                  >
                    <td>{item.title}</td>
                    <td>{item.class_name}</td>
                    <td>{formatDate(item.due_date)}</td>
                    <td>{item.submitted_students}/{item.total_students} submitted</td>
                    <td>
                      {pendingDeleteIds.has(item.assignment_id) ? (
                        <span className="teacher-workspace-pending-note">Scheduled for deletion...</span>
                      ) : (
                        <span className={`teacher-workspace-pill ${item.missing_students > 0 ? 'warn' : 'good'}`}>
                          {item.missing_students > 0 ? `${item.missing_students} missing` : 'On Track'}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="teacher-workspace-inline-actions">
                        <button
                          type="button"
                          className="teacher-workspace-inline-btn"
                          onClick={() => startEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="teacher-workspace-inline-btn teacher-workspace-inline-btn-danger"
                          onClick={() => handleDeleteAssignment(item)}
                          disabled={pendingDeleteIds.has(item.assignment_id)}
                        >
                          {pendingDeleteIds.has(item.assignment_id) ? 'Pending...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <button className="teacher-workspace-action-btn" onClick={() => navigate('/teacher/courses')}>Go to My Classes</button>
      </section>
    </div>
  );
};

export default TeacherAssignments;
