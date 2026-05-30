import React, { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import '../styles/MilestoneManagement.css';

const MAX_WWCC_FILE_SIZE = 30 * 1024 * 1024;

const resolveUploadUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;

  const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
  const baseUrl = String(api.defaults.baseURL || '');

  if (baseUrl.startsWith('http://') || baseUrl.startsWith('https://')) {
    const origin = baseUrl.replace(/\/api\/?$/, '');
    return `${origin}${normalizedPath}`;
  }

  return normalizedPath;
};

const MilestoneManagement = () => {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wwccDocumentFile, setWwccDocumentFile] = useState(null);
  const [wwccUploading, setWwccUploading] = useState(false);
  const [wwccRemoving, setWwccRemoving] = useState(false);
  const [wwccDocumentMeta, setWwccDocumentMeta] = useState({
    name: '',
    url: ''
  });
  const { refreshSettings } = useSiteSettings();

  useEffect(() => {
    const fetchMilestones = async () => {
      setLoading(true);
      setError('');

      try {
        const [milestonesResponse, settingsResponse] = await Promise.all([
          api.get('/admin/milestones'),
          api.get('/admin/settings')
        ]);

        setMilestones(milestonesResponse.data || []);
        setWwccDocumentMeta({
          name: settingsResponse.data?.general?.wwcc_document_name || '',
          url: settingsResponse.data?.general?.wwcc_document_url || ''
        });
      } catch (fetchError) {
        console.error('Error fetching milestones:', fetchError);
        setError('Unable to load milestones right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchMilestones();
  }, []);

  const summary = useMemo(() => ({
    total: milestones.length
  }), [milestones]);

  const handleUploadWwccDocument = async () => {
    if (!wwccDocumentFile) {
      toast.error('Select a WWCC PDF before uploading.');
      return;
    }

    if (wwccDocumentFile.type !== 'application/pdf') {
      toast.error('Only PDF files are supported for the WWCC reference document.');
      return;
    }

    if (wwccDocumentFile.size > MAX_WWCC_FILE_SIZE) {
      toast.error('WWCC document must be 30MB or smaller.');
      return;
    }

    const formData = new FormData();
    formData.append('wwccDocument', wwccDocumentFile);

    setWwccUploading(true);
    try {
      const response = await api.post('/admin/milestones/wwcc-document', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setWwccDocumentMeta({
        name: response.data?.wwccDocumentName || wwccDocumentFile.name,
        url: response.data?.wwccDocumentUrl || ''
      });
      setWwccDocumentFile(null);
      await refreshSettings();
      toast.success('WWCC reference document uploaded successfully.');
    } catch (uploadError) {
      console.error('Error uploading WWCC document:', uploadError);
      toast.error(uploadError.response?.data?.message || 'Failed to upload WWCC reference document.');
    } finally {
      setWwccUploading(false);
    }
  };

  const handleRemoveWwccDocument = async () => {
    if (!wwccDocumentMeta.url) {
      return;
    }

    const confirmed = window.confirm('Remove the current WWCC reference document? Teachers will no longer be able to open it until a new file is uploaded.');
    if (!confirmed) {
      return;
    }

    setWwccRemoving(true);
    try {
      await api.delete('/admin/milestones/wwcc-document');
      setWwccDocumentMeta({ name: '', url: '' });
      setWwccDocumentFile(null);
      await refreshSettings();
      toast.success('WWCC reference document removed.');
    } catch (removeError) {
      console.error('Error removing WWCC document:', removeError);
      toast.error(removeError.response?.data?.message || 'Failed to remove WWCC reference document.');
    } finally {
      setWwccRemoving(false);
    }
  };

  if (loading) {
    return <div className="milestone-loading">Loading milestones...</div>;
  }

  return (
    <div className="milestone-management">
      <div className="page-header">
        <div className="header-content">
          <h1>Milestone Catalog Viewer</h1>
          <p>This catalog is fixed to the 5-step tutor onboarding flow and can not be edited from admin.</p>
        </div>
      </div>

      {error ? <div className="milestone-notice">{error}</div> : null}

      <div className="milestone-summary-grid">
        <div className="milestone-summary-card"><span>Total Milestones</span><strong>{summary.total}</strong></div>
      </div>

      <div className="milestone-layout">
        <section className="milestone-catalog-card milestone-document-card" style={{ gridColumn: '1 / -1' }}>
          <div className="catalog-head">
            <div>
              <h2>WWCC Reference Document</h2>
              <p>Upload a high-quality PDF (up to 30MB) shown to teachers from the WWCC milestone popup.</p>
            </div>
          </div>

          <div className="milestone-document-panel">
            <div className="milestone-document-status">
              <strong>{wwccDocumentMeta.name || 'No WWCC document uploaded yet'}</strong>
              <p>
                {wwccDocumentMeta.url
                  ? 'This file is currently live in the teacher milestone flow.'
                  : 'Upload a PDF here to make the WWCC reference document available to teachers.'}
              </p>
            </div>

            <div className="milestone-document-actions">
              <label className="milestone-document-upload" htmlFor="milestone_wwcc_document">
                <input
                  id="milestone_wwcc_document"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) => setWwccDocumentFile(event.target.files?.[0] || null)}
                />
                <span>{wwccDocumentFile?.name || 'Choose PDF'}</span>
              </label>

              <button
                type="button"
                className="btn btn-primary wwcc-upload-btn"
                onClick={handleUploadWwccDocument}
                disabled={wwccUploading || wwccRemoving || !wwccDocumentFile}
              >
                {wwccUploading ? 'Uploading...' : 'Upload WWCC Document'}
              </button>

              {wwccDocumentMeta.url ? (
                <button
                  type="button"
                  className="btn btn-secondary milestone-document-remove-btn"
                  onClick={handleRemoveWwccDocument}
                  disabled={wwccRemoving || wwccUploading}
                >
                  {wwccRemoving ? 'Removing...' : 'Remove Current File'}
                </button>
              ) : null}

              {wwccDocumentMeta.url ? (
                <a
                  href={resolveUploadUrl(wwccDocumentMeta.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  Preview Current File
                </a>
              ) : null}
            </div>
          </div>
        </section>

        <aside className="milestone-catalog-card" style={{ gridColumn: '1 / -1' }}>
          <div className="catalog-head">
            <h2>Current milestone catalog</h2>
            <p>Teachers complete these 5 milestones in sequence.</p>
          </div>

          <div className="milestone-catalog-list">
            {milestones.map((milestone) => (
              <article key={milestone.id} className="catalog-item">
                <div className="catalog-item-top">
                  <div>
                    <span className="catalog-order">Step {milestone.order_index}</span>
                    <h3>{milestone.title}</h3>
                  </div>
                  <span className={`catalog-status ${milestone.is_active ? 'active' : 'inactive'}`}>
                    {milestone.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p>{milestone.summary}</p>

                <div className="catalog-meta-row">
                  <span>{milestone.category}</span>
                </div>

                <div className="catalog-activity-preview">
                  {(milestone.activities || []).map((activity) => (
                    <span key={activity.id} className="activity-preview-chip">task: {activity.title}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default MilestoneManagement;
