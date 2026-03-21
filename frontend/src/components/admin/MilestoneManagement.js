import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import '../styles/MilestoneManagement.css';

const MILESTONE_CATEGORIES = ['Onboarding', 'Compliance', 'Teaching Prep', 'Platform Training', 'Assessment', 'Communication'];

const createActivity = (type = 'task') => ({
  id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  type,
  title: '',
  prompt: '',
  required: true,
  helperText: '',
  options: type === 'quiz' ? ['', ''] : [],
  correctAnswer: '',
  minLength: 20,
  url: '',
  buttonLabel: 'Open resource'
});

const createInitialForm = (order = 1) => ({
  title: '',
  summary: '',
  category: 'Onboarding',
  order_index: order,
  estimated_minutes: 20,
  is_active: true,
  activities: [createActivity('task')]
});

const MilestoneManagement = () => {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [notice, setNotice] = useState('');
  const [formData, setFormData] = useState(createInitialForm());

  const summaryStats = useMemo(() => ({
    total: milestones.length,
    active: milestones.filter((milestone) => milestone.is_active).length,
    activities: milestones.reduce((sum, milestone) => sum + (milestone.activity_count || 0), 0),
    quizzes: milestones.reduce((sum, milestone) => sum + (milestone.quiz_count || 0), 0)
  }), [milestones]);

  const fetchMilestones = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/milestones');
      const nextMilestones = response.data || [];
      setMilestones(nextMilestones);
      if (!editingMilestone) {
        setFormData(createInitialForm(nextMilestones.length + 1));
      }
    } catch (error) {
      console.error('Error fetching milestones:', error);
      setNotice('Unable to load milestones.');
    } finally {
      setLoading(false);
    }
  }, [editingMilestone]);

  useEffect(() => {
    fetchMilestones();
  }, [fetchMilestones]);

  const setField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const setActivityField = (activityId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      activities: prev.activities.map((activity) =>
        activity.id === activityId ? { ...activity, [field]: value } : activity
      )
    }));
  };

  const addActivity = (type) => {
    setFormData((prev) => ({
      ...prev,
      activities: [...prev.activities, createActivity(type)]
    }));
  };

  const removeActivity = (activityId) => {
    setFormData((prev) => ({
      ...prev,
      activities: prev.activities.filter((activity) => activity.id !== activityId)
    }));
  };

  const updateQuizOption = (activityId, optionIndex, value) => {
    setFormData((prev) => ({
      ...prev,
      activities: prev.activities.map((activity) => {
        if (activity.id !== activityId) {
          return activity;
        }

        const nextOptions = [...(activity.options || [])];
        nextOptions[optionIndex] = value;
        return { ...activity, options: nextOptions };
      })
    }));
  };

  const addQuizOption = (activityId) => {
    setFormData((prev) => ({
      ...prev,
      activities: prev.activities.map((activity) =>
        activity.id === activityId
          ? { ...activity, options: [...(activity.options || []), ''] }
          : activity
      )
    }));
  };

  const removeQuizOption = (activityId, optionIndex) => {
    setFormData((prev) => ({
      ...prev,
      activities: prev.activities.map((activity) => {
        if (activity.id !== activityId) {
          return activity;
        }

        const nextOptions = (activity.options || []).filter((_, index) => index !== optionIndex);
        return {
          ...activity,
          options: nextOptions,
          correctAnswer: nextOptions.includes(activity.correctAnswer) ? activity.correctAnswer : (nextOptions[0] || '')
        };
      })
    }));
  };

  const resetForm = () => {
    setEditingMilestone(null);
    setFormData(createInitialForm(milestones.length + 1));
  };

  const handleEditMilestone = (milestone) => {
    setEditingMilestone(milestone);
    setFormData({
      title: milestone.title,
      summary: milestone.summary || '',
      category: milestone.category || 'Onboarding',
      order_index: milestone.order_index,
      estimated_minutes: milestone.estimated_minutes || 20,
      is_active: milestone.is_active,
      activities: (milestone.activities || []).map((activity) => ({
        ...activity,
        options: activity.options || []
      }))
    });
    setNotice('');
  };

  const validateForm = () => {
    if (!formData.title.trim() || !formData.summary.trim()) {
      return 'Title and summary are required.';
    }

    if (!formData.activities.length) {
      return 'Add at least one activity.';
    }

    for (const activity of formData.activities) {
      if (!activity.title.trim()) {
        return 'Every activity needs a title.';
      }

      if (activity.type === 'quiz') {
        const cleanedOptions = (activity.options || []).map((option) => option.trim()).filter(Boolean);
        if (cleanedOptions.length < 2) {
          return 'Each quiz must contain at least two options.';
        }
        if (!activity.correctAnswer || !cleanedOptions.includes(activity.correctAnswer)) {
          return 'Each quiz must have a correct answer selected.';
        }
      }

      if (activity.type === 'link' && !activity.url.trim()) {
        return 'Resource activities require a URL.';
      }
    }

    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      setNotice(validationError);
      return;
    }

    setSaving(true);
    setNotice('');

    const payload = {
      ...formData,
      activities: formData.activities.map((activity) => ({
        ...activity,
        options: (activity.options || []).map((option) => option.trim()).filter(Boolean)
      }))
    };

    try {
      if (editingMilestone) {
        await api.put(`/admin/milestones/${editingMilestone.id}`, payload);
        setNotice('Milestone updated successfully.');
      } else {
        await api.post('/admin/milestones', payload);
        setNotice('Milestone created successfully.');
      }

      resetForm();
      fetchMilestones();
    } catch (error) {
      console.error('Error saving milestone:', error);
      setNotice(error.response?.data?.message || 'Unable to save milestone.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMilestone = async (milestoneId) => {
    if (!window.confirm('Delete this milestone?')) {
      return;
    }

    try {
      await api.delete(`/admin/milestones/${milestoneId}`);
      setNotice('Milestone deleted successfully.');
      fetchMilestones();
    } catch (error) {
      console.error('Error deleting milestone:', error);
      setNotice(error.response?.data?.message || 'Unable to delete milestone.');
    }
  };

  if (loading) {
    return <div className="milestone-loading">Loading milestones...</div>;
  }

  return (
    <div className="milestone-management">
      <div className="page-header">
        <div className="header-content">
          <h1>Milestone Builder</h1>
          <p>Turn milestones into real teacher workflows with quizzes, tasks, reflections, and guided resources.</p>
        </div>
      </div>

      <div className="milestone-summary-grid">
        <div className="milestone-summary-card"><span>Total Milestones</span><strong>{summaryStats.total}</strong></div>
        <div className="milestone-summary-card"><span>Active Milestones</span><strong>{summaryStats.active}</strong></div>
        <div className="milestone-summary-card"><span>Total Activities</span><strong>{summaryStats.activities}</strong></div>
        <div className="milestone-summary-card"><span>Quiz Activities</span><strong>{summaryStats.quizzes}</strong></div>
      </div>

      {notice ? <div className="milestone-notice">{notice}</div> : null}

      <div className="milestone-layout">
        <section className="milestone-form-card">
          <div className="milestone-form-head">
            <div>
              <h2>{editingMilestone ? 'Edit milestone flow' : 'Create a new milestone flow'}</h2>
              <p>Define what the teacher must do before the milestone is considered complete.</p>
            </div>
            {editingMilestone ? (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="milestone-builder-form">
            <div className="milestone-grid">
              <div className="form-group full-width">
                <label htmlFor="milestone-title">Title</label>
                <input id="milestone-title" value={formData.title} onChange={(event) => setField('title', event.target.value)} required />
              </div>
              <div className="form-group full-width">
                <label htmlFor="milestone-summary">Summary</label>
                <textarea id="milestone-summary" value={formData.summary} onChange={(event) => setField('summary', event.target.value)} required />
              </div>
              <div className="form-group">
                <label htmlFor="milestone-category">Category</label>
                <select id="milestone-category" value={formData.category} onChange={(event) => setField('category', event.target.value)}>
                  {MILESTONE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="milestone-order">Order</label>
                <input id="milestone-order" type="number" min="1" value={formData.order_index} onChange={(event) => setField('order_index', Number.parseInt(event.target.value, 10) || 1)} required />
              </div>
              <div className="form-group">
                <label htmlFor="milestone-estimated">Estimated Minutes</label>
                <input id="milestone-estimated" type="number" min="5" value={formData.estimated_minutes} onChange={(event) => setField('estimated_minutes', Number.parseInt(event.target.value, 10) || 20)} />
              </div>
              <div className="form-group toggle-group">
                <label>
                  <input type="checkbox" checked={formData.is_active} onChange={(event) => setField('is_active', event.target.checked)} />
                  Active milestone
                </label>
              </div>
            </div>

            <div className="activity-builder-head">
              <div>
                <h3>Milestone activities</h3>
                <p>Combine action items, quizzes, reflection prompts, and resources.</p>
              </div>
              <div className="activity-actions">
                <button type="button" className="btn btn-secondary" onClick={() => addActivity('task')}>+ Task</button>
                <button type="button" className="btn btn-secondary" onClick={() => addActivity('quiz')}>+ Quiz</button>
                <button type="button" className="btn btn-secondary" onClick={() => addActivity('reflection')}>+ Reflection</button>
                <button type="button" className="btn btn-secondary" onClick={() => addActivity('link')}>+ Resource</button>
              </div>
            </div>

            <div className="activity-list">
              {formData.activities.map((activity, index) => (
                <article key={activity.id} className="activity-card">
                  <div className="activity-card-head">
                    <div>
                      <span className="activity-type-pill">{activity.type}</span>
                      <h4>Activity {index + 1}</h4>
                    </div>
                    <button type="button" className="activity-remove" onClick={() => removeActivity(activity.id)} disabled={formData.activities.length === 1}>Remove</button>
                  </div>

                  <div className="milestone-grid activity-grid">
                    <div className="form-group">
                      <label>Title</label>
                      <input value={activity.title} onChange={(event) => setActivityField(activity.id, 'title', event.target.value)} required />
                    </div>
                    <div className="form-group toggle-group">
                      <label>
                        <input type="checkbox" checked={activity.required !== false} onChange={(event) => setActivityField(activity.id, 'required', event.target.checked)} />
                        Required activity
                      </label>
                    </div>
                    <div className="form-group full-width">
                      <label>Prompt / Instructions</label>
                      <textarea value={activity.prompt} onChange={(event) => setActivityField(activity.id, 'prompt', event.target.value)} />
                    </div>
                    <div className="form-group full-width">
                      <label>Helper Text</label>
                      <input value={activity.helperText || ''} onChange={(event) => setActivityField(activity.id, 'helperText', event.target.value)} />
                    </div>

                    {activity.type === 'quiz' ? (
                      <>
                        <div className="form-group full-width">
                          <label>Answer Options</label>
                          <div className="quiz-options-list">
                            {(activity.options || []).map((option, optionIndex) => (
                              <div key={`${activity.id}-${optionIndex}`} className="quiz-option-row">
                                <input value={option} onChange={(event) => updateQuizOption(activity.id, optionIndex, event.target.value)} placeholder={`Option ${optionIndex + 1}`} />
                                <button type="button" className="btn btn-secondary" onClick={() => removeQuizOption(activity.id, optionIndex)} disabled={(activity.options || []).length <= 2}>Remove</button>
                              </div>
                            ))}
                          </div>
                          <button type="button" className="btn btn-secondary add-option-btn" onClick={() => addQuizOption(activity.id)}>Add option</button>
                        </div>
                        <div className="form-group full-width">
                          <label>Correct Answer</label>
                          <select value={activity.correctAnswer || ''} onChange={(event) => setActivityField(activity.id, 'correctAnswer', event.target.value)}>
                            <option value="">Select correct answer</option>
                            {(activity.options || []).filter(Boolean).map((option) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        </div>
                      </>
                    ) : null}

                    {activity.type === 'reflection' ? (
                      <div className="form-group">
                        <label>Minimum characters</label>
                        <input type="number" min="10" value={activity.minLength || 20} onChange={(event) => setActivityField(activity.id, 'minLength', Number.parseInt(event.target.value, 10) || 20)} />
                      </div>
                    ) : null}

                    {activity.type === 'link' ? (
                      <>
                        <div className="form-group full-width">
                          <label>Resource URL</label>
                          <input value={activity.url || ''} onChange={(event) => setActivityField(activity.id, 'url', event.target.value)} />
                        </div>
                        <div className="form-group">
                          <label>Button label</label>
                          <input value={activity.buttonLabel || ''} onChange={(event) => setActivityField(activity.id, 'buttonLabel', event.target.value)} />
                        </div>
                      </>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingMilestone ? 'Update milestone' : 'Create milestone'}
              </button>
            </div>
          </form>
        </section>

        <aside className="milestone-catalog-card">
          <div className="catalog-head">
            <h2>Current milestone catalog</h2>
            <p>See what each milestone asks teachers to complete.</p>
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
                  <span>{milestone.estimated_minutes} min</span>
                  <span>{milestone.activity_count} activities</span>
                  <span>{milestone.quiz_count} quizzes</span>
                </div>
                <div className="catalog-activity-preview">
                  {(milestone.activities || []).slice(0, 4).map((activity) => (
                    <span key={activity.id} className="activity-preview-chip">{activity.type}: {activity.title}</span>
                  ))}
                </div>
                <div className="catalog-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => handleEditMilestone(milestone)}>Edit</button>
                  <button type="button" className="btn btn-danger" onClick={() => handleDeleteMilestone(milestone.id)}>Delete</button>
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