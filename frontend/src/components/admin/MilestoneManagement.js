import React, { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import '../styles/MilestoneManagement.css';

const MilestoneManagement = () => {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMilestones = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get('/admin/milestones');
        setMilestones(response.data || []);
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
    total: milestones.length,
    activities: milestones.reduce((sum, milestone) => sum + (milestone.activity_count || 0), 0)
  }), [milestones]);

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
        <div className="milestone-summary-card"><span>Total Activities</span><strong>{summary.activities}</strong></div>
      </div>

      <div className="milestone-layout">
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
                  <span>{milestone.activity_count} activities</span>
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
