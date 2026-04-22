import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherWorkspacePages.css';

const TeacherResources = () => {
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState(new Set());
  const [error, setError] = useState('');
  const [summary, setSummary] = useState({
    resource_packs: 0,
    lesson_guides: 0,
    policy_docs: 0
  });
  const [resources, setResources] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [uploadForm, setUploadForm] = useState({
    class_id: '',
    resource_type: 'lesson_plan',
    title: '',
    term_number: '1',
    week_number: '1',
    resource_file: null
  });
  const deleteTimersRef = useRef(new Map());

  useEffect(() => {
    const fetchResources = async () => {
      setLoading(true);
      setError('');

      try {
        const [resourceResponse, courseResponse] = await Promise.all([
          api.get('/teachers/resources'),
          api.get('/teachers/courses')
        ]);

        setSummary(resourceResponse.data?.summary || {
          resource_packs: 0,
          lesson_guides: 0,
          policy_docs: 0
        });
        setResources(Array.isArray(resourceResponse.data?.resources) ? resourceResponse.data.resources : []);

        const options = (Array.isArray(courseResponse.data) ? courseResponse.data : []).flatMap((course) => (
          Array.isArray(course.classes)
            ? course.classes.map((classItem) => ({
              id: classItem.id,
              label: `${course.code || 'Class'} - ${course.title || 'Untitled'}${classItem.academic_year ? ` - Year ${classItem.academic_year}` : ''}${classItem.term ? ` - Term ${classItem.term}` : ''}`
            }))
            : []
        ));

        setClassOptions(options);
        setUploadForm((previous) => ({
          ...previous,
          class_id: previous.class_id || String(options[0]?.id || '')
        }));
      } catch (fetchError) {
        console.error('Error fetching teacher resources:', fetchError);
        setError(fetchError?.response?.data?.message || 'Unable to load resources right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchResources();
  }, []);

  useEffect(() => () => {
    deleteTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    deleteTimersRef.current.clear();
  }, []);

  const refreshResources = async () => {
    try {
      const response = await api.get('/teachers/resources');
      setSummary(response.data?.summary || {
        resource_packs: 0,
        lesson_guides: 0,
        policy_docs: 0
      });
      setResources(Array.isArray(response.data?.resources) ? response.data.resources : []);
    } catch (refreshError) {
      console.error('Error refreshing resources:', refreshError);
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!uploadForm.class_id) {
      setError('Please select a class before uploading.');
      return;
    }

    if (!uploadForm.title.trim()) {
      setError('Resource title is required.');
      return;
    }

    if (!uploadForm.resource_file) {
      setError('Please choose a file to upload.');
      return;
    }

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('class_id', String(uploadForm.class_id));
    formData.append('resource_type', uploadForm.resource_type);
    formData.append('title', uploadForm.title.trim());
    formData.append('term_number', String(uploadForm.term_number));
    formData.append('week_number', String(uploadForm.week_number));
    formData.append('resourceFile', uploadForm.resource_file);

    try {
      await api.post('/teachers/resources/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      await refreshResources();
      setUploadForm((previous) => ({
        ...previous,
        title: '',
        resource_file: null
      }));
      toast.success('Resource uploaded successfully.');
    } catch (uploadError) {
      console.error('Error uploading resource:', uploadError);
      const message = uploadError?.response?.data?.message || 'Unable to upload resource right now.';
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResource = async (resource) => {
    const shouldDelete = window.confirm(`Delete resource "${resource.title}"?`);
    if (!shouldDelete) {
      return;
    }

    if (deleteTimersRef.current.has(resource.resource_id)) {
      return;
    }

    setPendingDeleteIds((previous) => {
      const next = new Set(previous);
      next.add(resource.resource_id);
      return next;
    });

    setError('');

    const executeDelete = async () => {
      try {
        await api.delete(`/teachers/resources/${resource.syllabus_id}`, {
          params: { type: resource.type }
        });
        await refreshResources();
        toast.success('Resource deleted successfully.');
      } catch (deleteError) {
        console.error('Error deleting resource:', deleteError);
        const message = deleteError?.response?.data?.message || 'Unable to delete resource right now.';
        setError(message);
        toast.error(message);
      } finally {
        deleteTimersRef.current.delete(resource.resource_id);
        setPendingDeleteIds((previous) => {
          const next = new Set(previous);
          next.delete(resource.resource_id);
          return next;
        });
      }
    };

    const timerId = window.setTimeout(executeDelete, 5000);
    deleteTimersRef.current.set(resource.resource_id, timerId);

    toast((toastInstance) => (
      <span>
        Resource scheduled for deletion.
        <button
          type="button"
          onClick={() => {
            const pendingTimerId = deleteTimersRef.current.get(resource.resource_id);
            if (pendingTimerId) {
              window.clearTimeout(pendingTimerId);
              deleteTimersRef.current.delete(resource.resource_id);
            }

            setPendingDeleteIds((previous) => {
              const next = new Set(previous);
              next.delete(resource.resource_id);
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

  const metrics = useMemo(() => ([
    { label: 'Resource Packs', value: `${summary.resource_packs || 0} Available` },
    { label: 'Lesson Guides', value: `${summary.lesson_guides || 0} Documents` },
    { label: 'Policy Docs', value: `${summary.policy_docs || 0} Active` }
  ]), [summary]);

  const resolveResourceUrl = (value) => {
    const raw = String(value || '').trim();
    if (!raw) {
      return '#';
    }

    if (/^https?:\/\//i.test(raw)) {
      return raw;
    }

    const cleanedPath = raw.replace(/^\/+/, '');
    const configuredApi = String(process.env.REACT_APP_API_URL || '').trim();
    if (configuredApi) {
      const base = configuredApi.replace(/\/?api\/?$/, '');
      return `${base}/${cleanedPath}`;
    }

    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      return `http://localhost:5001/${cleanedPath}`;
    }

    return `/${cleanedPath}`;
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const selectedFileName = uploadForm.resource_file?.name || 'No file selected';
  const selectedFileSizeKb = uploadForm.resource_file
    ? Math.max(1, Math.round(uploadForm.resource_file.size / 1024))
    : 0;
  const resourceTypeLabel = uploadForm.resource_type === 'lesson_plan' ? 'Lesson Plan' : 'Student Booklet';
  const uploadToneClass = uploadForm.resource_type === 'lesson_plan'
    ? 'teacher-resource-upload-tone-lesson'
    : 'teacher-resource-upload-tone-booklet';
  const hasSelectedFile = Boolean(uploadForm.resource_file);

  return (
    <div className="teacher-workspace-page">
      <header className="teacher-workspace-hero">
        <span className="teacher-workspace-eyebrow">Resources</span>
        <h1>Teaching Resources</h1>
        <p>Access curriculum resources, lesson planning references, and tutor support materials in one organized area.</p>
      </header>

      <section className="teacher-workspace-metric-grid">
        {metrics.map((item) => (
          <article key={item.label} className="teacher-workspace-metric">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className={`teacher-workspace-section teacher-resource-upload ${uploadToneClass}`}>
        <div className="teacher-resource-upload-head">
          <span className="teacher-resource-upload-badge">Resources</span>
          <h2>Upload New Resource</h2>
        </div>
        {error ? <p className="teacher-workspace-error">{error}</p> : null}
        <form className="teacher-workspace-form-grid teacher-resource-upload-form" onSubmit={handleUpload}>
          <label className="teacher-workspace-form-field">
            Class
            <select
              value={uploadForm.class_id}
              onChange={(event) => setUploadForm((previous) => ({ ...previous, class_id: event.target.value }))}
              required
            >
              <option value="">Select a class</option>
              {classOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="teacher-workspace-form-field">
            Resource Type
            <select
              value={uploadForm.resource_type}
              onChange={(event) => setUploadForm((previous) => ({ ...previous, resource_type: event.target.value }))}
            >
              <option value="lesson_plan">Lesson Plan</option>
              <option value="student_booklet">Student Booklet</option>
            </select>
          </label>

          <label className="teacher-workspace-form-field">
            Term Number
            <input
              type="number"
              min="1"
              max="4"
              value={uploadForm.term_number}
              onChange={(event) => setUploadForm((previous) => ({ ...previous, term_number: event.target.value }))}
              required
            />
          </label>

          <label className="teacher-workspace-form-field">
            Week Number
            <input
              type="number"
              min="1"
              max="40"
              value={uploadForm.week_number}
              onChange={(event) => setUploadForm((previous) => ({ ...previous, week_number: event.target.value }))}
              required
            />
          </label>

          <label className="teacher-workspace-form-field teacher-workspace-form-field-wide">
            Title
            <input
              type="text"
              value={uploadForm.title}
              onChange={(event) => setUploadForm((previous) => ({ ...previous, title: event.target.value }))}
              required
            />
          </label>

          <label className="teacher-workspace-form-field teacher-workspace-form-field-wide">
            Resource File
            <div className={`teacher-resource-upload-dropzone ${hasSelectedFile ? 'is-selected' : ''}`}>
              <div className="teacher-resource-upload-dropzone-main">
                <i className="fa-solid fa-cloud-arrow-up" />
                <div>
                  <strong>{resourceTypeLabel} Attachment</strong>
                  <p>{selectedFileName}{uploadForm.resource_file ? ` (${selectedFileSizeKb} KB)` : ' - PDF, DOC, DOCX'}</p>
                </div>
              </div>
              <label className="teacher-resource-upload-pick-btn">
                {hasSelectedFile ? 'Replace File' : 'Choose File'}
                <input
                  className="teacher-resource-upload-input"
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(event) => setUploadForm((previous) => ({
                    ...previous,
                    resource_file: event.target.files?.[0] || null
                  }))}
                  required
                />
              </label>
            </div>
          </label>

          <div className="teacher-workspace-form-actions">
            <button type="submit" className="teacher-workspace-action-btn" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload Resource'}
            </button>
          </div>
        </form>
      </section>

      <section className="teacher-workspace-section">
        <h2>Available Resource Files</h2>
        <div className="teacher-workspace-table-wrap">
          <table className="teacher-workspace-table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Class</th>
                <th>Term / Week</th>
                <th>Type</th>
                <th>Access</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {resources.length === 0 ? (
                <tr>
                  <td colSpan={6}>No resource files are available yet for your assigned classes.</td>
                </tr>
              ) : (
                resources.map((item) => (
                  <tr
                    key={item.resource_id}
                    className={pendingDeleteIds.has(item.resource_id) ? 'teacher-workspace-row-pending' : ''}
                  >
                    <td>{item.title}</td>
                    <td>{item.class_name}</td>
                    <td>{item.term_label}</td>
                    <td>
                      <span className={`teacher-workspace-pill ${item.type === 'lesson_plan' ? 'info' : 'good'}`}>
                        {item.type === 'lesson_plan' ? 'Lesson Plan' : 'Student Booklet'}
                      </span>
                    </td>
                    <td>
                      {pendingDeleteIds.has(item.resource_id) ? (
                        <span className="teacher-workspace-pending-note">Scheduled for deletion...</span>
                      ) : (
                        <a className="teacher-workspace-action-btn" href={resolveResourceUrl(item.url)} target="_blank" rel="noreferrer">
                          Open
                        </a>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="teacher-workspace-inline-btn teacher-workspace-inline-btn-danger"
                        onClick={() => handleDeleteResource(item)}
                        disabled={pendingDeleteIds.has(item.resource_id)}
                      >
                        {pendingDeleteIds.has(item.resource_id) ? 'Pending...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default TeacherResources;
