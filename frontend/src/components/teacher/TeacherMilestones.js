import React, { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import '../styles/TeacherMilestones.css';

const buildInitialResponses = (milestones = []) => {
  const nextResponses = {};

  milestones.forEach((milestone) => {
    nextResponses[milestone.id] = {};
    (milestone.activities || []).forEach((activity) => {
      if (activity.type === 'task' || activity.type === 'link') {
        nextResponses[milestone.id][activity.id] = false;
      } else {
        nextResponses[milestone.id][activity.id] = '';
      }
    });
  });

  return nextResponses;
};

const TeacherMilestones = () => {
  const [milestones, setMilestones] = useState([]);
  const [responses, setResponses] = useState({});
  const [selectedMilestoneId, setSelectedMilestoneId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [validationMap, setValidationMap] = useState({});

  useEffect(() => {
    fetchMilestones();
  }, []);

  const completedCount = useMemo(
    () => milestones.filter((milestone) => milestone.is_completed).length,
    [milestones]
  );

  const progressPercent = useMemo(() => {
    if (!milestones.length) {
      return 0;
    }

    return Math.round((completedCount / milestones.length) * 100);
  }, [completedCount, milestones.length]);

  const activeMilestone = useMemo(() => {
    if (!milestones.length) {
      return null;
    }

    return milestones.find((milestone) => milestone.id === selectedMilestoneId)
      || milestones.find((milestone) => !milestone.is_completed)
      || milestones[0];
  }, [milestones, selectedMilestoneId]);

  const fetchMilestones = async () => {
    setLoading(true);
    try {
      const response = await api.get('/teachers/milestones');
      const nextMilestones = response.data || [];
      setMilestones(nextMilestones);
      setResponses(buildInitialResponses(nextMilestones));
      setSelectedMilestoneId((current) => current || nextMilestones.find((item) => !item.is_completed)?.id || nextMilestones[0]?.id || null);
      setValidationMap({});
    } catch (fetchError) {
      console.error('Error fetching milestones:', fetchError);
      setError('Unable to load milestones right now.');
    } finally {
      setLoading(false);
    }
  };

  const updateResponse = (milestoneId, activityId, value) => {
    setResponses((prev) => ({
      ...prev,
      [milestoneId]: {
        ...(prev[milestoneId] || {}),
        [activityId]: value
      }
    }));

    setValidationMap((prev) => {
      if (!prev[milestoneId]?.[activityId]) {
        return prev;
      }

      return {
        ...prev,
        [milestoneId]: {
          ...prev[milestoneId],
          [activityId]: ''
        }
      };
    });
  };

  const handleSubmitMilestone = async (milestone) => {
    setSubmittingId(milestone.id);
    setError('');
    setSuccessMessage('');

    try {
      const response = await api.post(`/teachers/milestones/${milestone.id}/complete`, {
        responses: responses[milestone.id] || {}
      });

      const submission = response.data?.submission;
      if (submission?.results) {
        setValidationMap((prev) => ({
          ...prev,
          [milestone.id]: {}
        }));
      }

      setMilestones((prev) => prev.map((item) => (
        item.id === milestone.id
          ? { ...item, is_completed: true, completed_at: new Date().toISOString() }
          : item
      )));

      setSuccessMessage(`${milestone.title} completed successfully.`);

      const nextIncomplete = milestones.find((item) => !item.is_completed && item.id !== milestone.id);
      if (nextIncomplete) {
        setSelectedMilestoneId(nextIncomplete.id);
      }
    } catch (submitError) {
      console.error('Error completing milestone:', submitError);
      const validation = submitError.response?.data?.validation;
      if (validation?.results) {
        setValidationMap((prev) => ({
          ...prev,
          [milestone.id]: validation.results.reduce((accumulator, result) => {
            accumulator[result.activityId] = result.passed ? '' : result.message;
            return accumulator;
          }, {})
        }));
      }
      setError(submitError.response?.data?.message || 'Unable to complete milestone.');
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return <div className="teacher-milestones-loading">Loading milestones...</div>;
  }

  if (!milestones.length) {
    return (
      <div className="teacher-milestones teacher-milestones-empty">
        <h1>Teacher Milestones</h1>
        <p>No milestones are available right now.</p>
      </div>
    );
  }

  return (
    <div className="teacher-milestones">
      <section className="teacher-milestones-hero">
        <div>
          <span className="teacher-milestones-eyebrow">Teacher onboarding</span>
          <h1>Complete your milestone journey</h1>
          <p>Finish each step by completing the required activities, quizzes, and reflections.</p>
        </div>
        <div className="teacher-milestones-progress-card">
          <strong>{progressPercent}%</strong>
          <span>{completedCount}/{milestones.length} milestones complete</span>
          <div className="teacher-milestones-progress-bar">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </section>

      {error ? <div className="teacher-milestones-alert error">{error}</div> : null}
      {successMessage ? <div className="teacher-milestones-alert success">{successMessage}</div> : null}

      <div className="teacher-milestones-layout">
        <aside className="teacher-milestones-sidebar">
          {milestones.map((milestone) => (
            <button
              key={milestone.id}
              type="button"
              className={`teacher-milestone-nav ${activeMilestone?.id === milestone.id ? 'active' : ''} ${milestone.is_completed ? 'completed' : ''}`}
              onClick={() => setSelectedMilestoneId(milestone.id)}
            >
              <div className="teacher-milestone-nav-top">
                <span>Step {milestone.order_index}</span>
                <span>{milestone.is_completed ? 'Done' : 'Pending'}</span>
              </div>
              <strong>{milestone.title}</strong>
              <p>{milestone.summary}</p>
            </button>
          ))}
        </aside>

        {activeMilestone ? (
          <section className="teacher-milestone-workspace">
            <div className="teacher-milestone-workspace-head">
              <div>
                <span className="teacher-milestone-category">{activeMilestone.category}</span>
                <h2>{activeMilestone.title}</h2>
                <p>{activeMilestone.summary}</p>
              </div>
              <div className="teacher-milestone-meta">
                <span>{activeMilestone.estimated_minutes} min</span>
                <span>{activeMilestone.activity_count} activities</span>
                <span>{activeMilestone.quiz_count} quizzes</span>
              </div>
            </div>

            {activeMilestone.is_completed ? (
              <div className="teacher-milestone-complete-banner">
                Completed on {activeMilestone.completed_at ? new Date(activeMilestone.completed_at).toLocaleDateString() : 'today'}
              </div>
            ) : null}

            <div className="teacher-milestone-activity-list">
              {(activeMilestone.activities || []).map((activity, index) => {
                const activityValue = responses[activeMilestone.id]?.[activity.id];
                const activityError = validationMap[activeMilestone.id]?.[activity.id];

                return (
                  <article key={activity.id} className="teacher-activity-card">
                    <div className="teacher-activity-head">
                      <div>
                        <span className="teacher-activity-type">{activity.type}</span>
                        <h3>{index + 1}. {activity.title}</h3>
                      </div>
                      {activity.required ? <span className="teacher-required-pill">Required</span> : <span className="teacher-optional-pill">Optional</span>}
                    </div>
                    {activity.prompt ? <p>{activity.prompt}</p> : null}
                    {activity.helperText ? <small>{activity.helperText}</small> : null}

                    {(activity.type === 'task' || activity.type === 'link') ? (
                      <div className="teacher-activity-action-row">
                        {activity.type === 'link' && activity.url ? (
                          <a href={activity.url} target="_blank" rel="noreferrer" className="teacher-resource-link">
                            {activity.buttonLabel || 'Open resource'}
                          </a>
                        ) : null}
                        <label className="teacher-check-row">
                          <input
                            type="checkbox"
                            checked={Boolean(activityValue)}
                            onChange={(event) => updateResponse(activeMilestone.id, activity.id, event.target.checked)}
                            disabled={activeMilestone.is_completed}
                          />
                          I have completed this activity
                        </label>
                      </div>
                    ) : null}

                    {activity.type === 'quiz' ? (
                      <div className="teacher-quiz-options">
                        {(activity.options || []).map((option) => (
                          <label key={option} className="teacher-quiz-option">
                            <input
                              type="radio"
                              name={`quiz-${activeMilestone.id}-${activity.id}`}
                              checked={activityValue === option}
                              onChange={() => updateResponse(activeMilestone.id, activity.id, option)}
                              disabled={activeMilestone.is_completed}
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    ) : null}

                    {activity.type === 'reflection' ? (
                      <textarea
                        className="teacher-reflection-input"
                        value={activityValue || ''}
                        onChange={(event) => updateResponse(activeMilestone.id, activity.id, event.target.value)}
                        placeholder={`Write at least ${activity.minLength || 20} characters...`}
                        disabled={activeMilestone.is_completed}
                      />
                    ) : null}

                    {activityError ? <div className="teacher-activity-error">{activityError}</div> : null}
                  </article>
                );
              })}
            </div>

            {!activeMilestone.is_completed ? (
              <div className="teacher-milestone-submit-row">
                <button
                  type="button"
                  className="teacher-milestone-submit"
                  onClick={() => handleSubmitMilestone(activeMilestone)}
                  disabled={submittingId === activeMilestone.id}
                >
                  {submittingId === activeMilestone.id ? 'Submitting...' : 'Submit milestone'}
                </button>
              </div>
            ) : null}

            {completedCount === milestones.length ? (
              <div className="teacher-milestone-finish-card">
                <h3>All milestones completed</h3>
                <p>Your onboarding is complete. You can now continue with the full teacher dashboard experience.</p>
                <button type="button" className="teacher-milestone-submit" onClick={() => { window.location.href = '/teacher/dashboard'; }}>
                  Go to dashboard
                </button>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
};

export default TeacherMilestones;