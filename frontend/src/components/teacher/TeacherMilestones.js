import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import '../styles/TeacherMilestones.css';

const buildInitialResponses = (milestones = []) => {
  const nextResponses = {};

  milestones.forEach((milestone) => {
    nextResponses[milestone.id] = {};
    (milestone.activities || []).forEach((activity) => {
      if (activity.type === 'wwcc' || activity.type === 'atar_transcript') {
        nextResponses[milestone.id][activity.id] = {
          file: null,
          fileName: '',
          expiryMonth: '',
          expiryYear: ''
        };
        return;
      }

      if (activity.type === 'tfn') {
        nextResponses[milestone.id][activity.id] = {
          tfnNumber: ''
        };
        return;
      }

      nextResponses[milestone.id][activity.id] = activity.requiresScrollToEnd
        ? { acknowledged: false, scrolledToEnd: false }
        : false;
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
  const [scrollProgressMap, setScrollProgressMap] = useState({});
  const { updateTeacherStatus, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getTaskState = (value) => {
    if (value && typeof value === 'object') {
      return {
        acknowledged: Boolean(value.acknowledged),
        scrolledToEnd: Boolean(value.scrolledToEnd)
      };
    }

    return {
      acknowledged: Boolean(value),
      scrolledToEnd: false
    };
  };

  const getScrollProgress = (milestoneId, activityId, taskState) => {
    if (taskState.scrolledToEnd) {
      return 100;
    }

    return scrollProgressMap?.[milestoneId]?.[activityId] || 0;
  };

  const handlePolicyScroll = (milestoneId, activityId, currentValue, event) => {
    const element = event.currentTarget;
    const scrollableHeight = Math.max(1, element.scrollHeight - element.clientHeight);
    const rawProgress = Math.round((element.scrollTop / scrollableHeight) * 100);
    const normalizedProgress = Math.min(100, Math.max(0, rawProgress));

    setScrollProgressMap((prev) => ({
      ...prev,
      [milestoneId]: {
        ...(prev[milestoneId] || {}),
        [activityId]: normalizedProgress
      }
    }));

    const atBottom = Math.ceil(element.scrollTop + element.clientHeight) >= element.scrollHeight;
    if (!atBottom) {
      return;
    }

    const nextState = getTaskState(currentValue);
    if (nextState.scrolledToEnd) {
      return;
    }

    updateResponse(milestoneId, activityId, {
      ...nextState,
      scrolledToEnd: true
    });

    setScrollProgressMap((prev) => ({
      ...prev,
      [milestoneId]: {
        ...(prev[milestoneId] || {}),
        [activityId]: 100
      }
    }));
  };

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
      setScrollProgressMap({});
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
      const uploadActivities = (milestone.activities || []).filter(
        (activity) => activity.type === 'wwcc' || activity.type === 'atar_transcript'
      );
      const wwccActivity = uploadActivities.find((activity) => activity.type === 'wwcc');
      const atarActivity = uploadActivities.find((activity) => activity.type === 'atar_transcript');
      const wwccState = wwccActivity ? responses[milestone.id]?.[wwccActivity.id] || {} : null;
      let response;

      if (uploadActivities.length > 0) {
        const formData = new FormData();
        const payloadResponses = {};

        uploadActivities.forEach((activity) => {
          const activityState = responses[milestone.id]?.[activity.id] || {};

          payloadResponses[activity.id] = {
            fileName: activityState.fileName || '',
            filePath: activityState.filePath || ''
          };

          if (activity.type === 'wwcc') {
            payloadResponses[activity.id].expiryMonth = activityState.expiryMonth || '';
            payloadResponses[activity.id].expiryYear = activityState.expiryYear || '';
          }
        });

        formData.append('responses', JSON.stringify(payloadResponses));

        if (wwccState?.file) {
          formData.append('wwccFile', wwccState.file);
        }

        const atarState = atarActivity ? responses[milestone.id]?.[atarActivity.id] || {} : null;
        if (atarState?.file) {
          formData.append('atarTranscriptFile', atarState.file);
        }

        response = await api.post(`/teachers/milestones/${milestone.id}/complete`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      } else {
        response = await api.post(`/teachers/milestones/${milestone.id}/complete`, {
          responses: responses[milestone.id] || {}
        });
      }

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

      // Update context immediately so sidebar appears when navigating to dashboard
      if (response.data?.all_milestones_completed) {
        updateTeacherStatus('active');
        toast.success('All milestones completed! 🎉 Taking you to your dashboard…', {
          duration: 3200,
          style: {
            background: 'linear-gradient(135deg, #4F46E5, #2563EB)',
            color: '#fff',
            fontWeight: '700',
            borderRadius: '14px',
            padding: '14px 20px',
            fontSize: '0.92rem',
            boxShadow: '0 12px 32px rgba(79,70,229,0.35)',
            border: '1px solid rgba(255,255,255,0.18)',
          },
          iconTheme: { primary: '#fff', secondary: '#4F46E5' },
        });
        setTimeout(() => navigate('/teacher/dashboard'), 3400);
      }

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

  const buildYearOptions = () => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 15 }, (_value, index) => String(currentYear + index));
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
          <div className="teacher-milestones-hero-actions">
            <button type="button" className="teacher-milestones-logout" onClick={handleLogout}>
              <span className="teacher-milestones-logout-icon">🚪</span>
              Logout
            </button>
          </div>
          <span className="teacher-milestones-eyebrow">Teacher onboarding</span>
          <h1>Complete your milestone journey</h1>
          <p>Finish each step by completing the required onboarding checklist items.</p>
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
                <span>{activeMilestone.activity_count} activities</span>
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
                const isWwccActivity = activity.type === 'wwcc';
                const isAtarTranscriptActivity = activity.type === 'atar_transcript';
                const isTfnActivity = activity.type === 'tfn';
                const isScrollReadActivity = activity.requiresScrollToEnd && Boolean(activity.scrollContent);
                const taskState = getTaskState(activityValue);
                const readProgress = getScrollProgress(activeMilestone.id, activity.id, taskState);

                return (
                  <article key={activity.id} className="teacher-activity-card">
                    {!isWwccActivity ? (
                      <>
                        <div className="teacher-activity-head">
                          <div>
                            <h3>{index + 1}. {activity.title}</h3>
                          </div>
                          {activity.required ? <span className="teacher-required-pill">Required</span> : <span className="teacher-optional-pill">Optional</span>}
                        </div>
                        {activity.prompt ? <p>{activity.prompt}</p> : null}
                        {activity.helperText ? <small>{activity.helperText}</small> : null}
                      </>
                    ) : null}

                    {isWwccActivity ? (
                      <div className="teacher-wwcc-form-card">
                        <div className="teacher-wwcc-copy-block">
                          <h3>{activity.title}</h3>
                          <p>{activity.prompt}</p>
                          {activity.url ? (
                            <a href={activity.url} target="_blank" rel="noreferrer" className="teacher-resource-link teacher-wwcc-link">
                              {activity.buttonLabel || 'Find out more information here'}
                            </a>
                          ) : null}
                        </div>

                        {activeMilestone.is_completed ? (
                          <div className="teacher-wwcc-complete-card">
                            <strong>WWCC submitted successfully</strong>
                            <p>
                              Your WWCC details have been saved and are now available for admin review.
                              If you need to change this later, contact an administrator.
                            </p>
                          </div>
                        ) : null}

                        {!activeMilestone.is_completed && activity.url ? (
                          <div className="teacher-wwcc-spacer" />
                        ) : null}

                        {!activeMilestone.is_completed ? (
                          <>
                            <div className="teacher-wwcc-upload-group">
                              <label className="teacher-wwcc-label">Please upload a clear photo of your WWCC or a screenshot of your WWCC confirmation email PNG or JPG - up to 3mb</label>
                              <label className="teacher-wwcc-upload-box">
                                <input
                                  type="file"
                                  accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                                  onChange={(event) => {
                                    const file = event.target.files?.[0] || null;
                                    updateResponse(activeMilestone.id, activity.id, {
                                      ...(activityValue || {}),
                                      file,
                                      fileName: file?.name || ''
                                    });
                                  }}
                                  disabled={activeMilestone.is_completed}
                                />
                                <span>{activityValue?.fileName || 'Upload'}</span>
                              </label>
                            </div>

                            <div className="teacher-wwcc-expiry-copy">Please enter the date that your WWCC expires.</div>

                            <div className="teacher-wwcc-expiry-grid">
                              <div>
                                <label className="teacher-wwcc-label">{activity.expiryMonthLabel || 'Month'}</label>
                                <select
                                  className="teacher-wwcc-select"
                                  value={activityValue?.expiryMonth || ''}
                                  onChange={(event) => updateResponse(activeMilestone.id, activity.id, {
                                    ...(activityValue || {}),
                                    expiryMonth: event.target.value
                                  })}
                                  disabled={activeMilestone.is_completed}
                                >
                                  <option value="">Month</option>
                                  {Array.from({ length: 12 }, (_value, itemIndex) => String(itemIndex + 1).padStart(2, '0')).map((month) => (
                                    <option key={month} value={month}>{month}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="teacher-wwcc-label">{activity.expiryYearLabel || 'Year'}</label>
                                <select
                                  className="teacher-wwcc-select"
                                  value={activityValue?.expiryYear || ''}
                                  onChange={(event) => updateResponse(activeMilestone.id, activity.id, {
                                    ...(activityValue || {}),
                                    expiryYear: event.target.value
                                  })}
                                  disabled={activeMilestone.is_completed}
                                >
                                  <option value="">Year</option>
                                  {buildYearOptions().map((year) => (
                                    <option key={year} value={year}>{year}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </>
                        ) : null}

                        {activity.helperText ? <div className="teacher-wwcc-note">{activity.helperText}</div> : null}
                      </div>
                    ) : null}

                    {isAtarTranscriptActivity ? (
                      <div className="teacher-wwcc-form-card teacher-atar-form-card">
                        <div className="teacher-wwcc-copy-block">
                          <h3>{activity.title}</h3>
                          <p>{activity.prompt}</p>
                        </div>

                        {activeMilestone.is_completed ? (
                          <div className="teacher-wwcc-complete-card">
                            <strong>ATAR transcript submitted successfully</strong>
                            <p>
                              Your ATAR transcript has been saved and is available for admin review.
                            </p>
                          </div>
                        ) : (
                          <div className="teacher-wwcc-upload-group">
                            <label className="teacher-wwcc-label">{activity.uploadLabel || 'Upload your ATAR transcript'}</label>
                            <label className="teacher-wwcc-upload-box">
                              <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                                onChange={(event) => {
                                  const file = event.target.files?.[0] || null;
                                  updateResponse(activeMilestone.id, activity.id, {
                                    ...(activityValue || {}),
                                    file,
                                    fileName: file?.name || ''
                                  });
                                }}
                                disabled={activeMilestone.is_completed}
                              />
                              <span>{activityValue?.fileName || 'Upload transcript'}</span>
                            </label>
                          </div>
                        )}

                        {activity.helperText ? <div className="teacher-wwcc-note">{activity.helperText}</div> : null}
                      </div>
                    ) : null}

                    {isTfnActivity ? (
                      <div className="teacher-wwcc-form-card teacher-tfn-form-card">
                        <div className="teacher-wwcc-copy-block">
                          <h3>{activity.title}</h3>
                          <p>{activity.prompt}</p>
                        </div>

                        {activeMilestone.is_completed ? (
                          <div className="teacher-wwcc-complete-card">
                            <strong>TFN submitted successfully</strong>
                            <p>
                              Your TFN has been securely recorded for payroll setup.
                            </p>
                          </div>
                        ) : (
                          <div className="teacher-wwcc-upload-group">
                            <label className="teacher-wwcc-label">{activity.inputLabel || 'Enter TFN'}</label>
                            <input
                              type="text"
                              className="teacher-tfn-input"
                              inputMode="numeric"
                              maxLength={11}
                              placeholder={activity.placeholder || 'e.g. 123 456 789'}
                              value={activityValue?.tfnNumber || ''}
                              onChange={(event) => {
                                const digitsOnly = event.target.value.replace(/[^\d\s]/g, '').slice(0, 11);
                                updateResponse(activeMilestone.id, activity.id, {
                                  ...(activityValue || {}),
                                  tfnNumber: digitsOnly
                                });
                              }}
                              disabled={activeMilestone.is_completed}
                            />
                          </div>
                        )}

                        {activity.helperText ? <div className="teacher-wwcc-note">{activity.helperText}</div> : null}
                      </div>
                    ) : null}

                    {activity.type !== 'wwcc' && activity.type !== 'atar_transcript' && activity.type !== 'tfn' ? (
                      <div className="teacher-activity-action-row">
                      {activeMilestone.is_completed && isScrollReadActivity ? (
                        <div className="teacher-policy-complete-card">
                          <strong>Policy acknowledgement recorded</strong>
                          <p>
                            You have read and accepted the Terms and Conditions and Privacy Policy for this onboarding step.
                          </p>
                        </div>
                      ) : (
                        <>
                      {activity.url ? (
                        <a href={activity.url} target="_blank" rel="noreferrer" className="teacher-resource-link">
                          {activity.buttonLabel || 'Open resource'}
                        </a>
                      ) : null}
                      {isScrollReadActivity ? (
                        <div className="teacher-policy-reader">
                          <div className="teacher-policy-reader-head">
                            <strong>Legal Document Reader</strong>
                            <span>{readProgress}% read</span>
                          </div>
                          <div className="teacher-policy-progress">
                            <span style={{ width: `${readProgress}%` }} />
                          </div>
                          <div
                            className="teacher-scroll-content policy"
                            onScroll={(event) => handlePolicyScroll(activeMilestone.id, activity.id, activityValue, event)}
                          >
                            <pre>{activity.scrollContent}</pre>
                          </div>
                          <div className={`teacher-scroll-hint ${taskState.scrolledToEnd ? 'ready' : ''}`}>
                            {taskState.scrolledToEnd
                              ? 'You have reached the end. You can now tick this as read.'
                              : 'Scroll to the very bottom to unlock the checkbox.'}
                          </div>
                        </div>
                      ) : null}
                      <label className="teacher-check-row">
                        {(() => {
                          const checkboxChecked = taskState.acknowledged;
                          const canAcknowledge = !activity.requiresScrollToEnd || taskState.scrolledToEnd;

                          return (
                            <>
                              <input
                                type="checkbox"
                                checked={checkboxChecked}
                                onChange={(event) => {
                                  if (activity.requiresScrollToEnd) {
                                    updateResponse(activeMilestone.id, activity.id, {
                                      ...taskState,
                                      acknowledged: event.target.checked
                                    });
                                    return;
                                  }

                                  updateResponse(activeMilestone.id, activity.id, event.target.checked);
                                }}
                                disabled={activeMilestone.is_completed || !canAcknowledge}
                              />
                              {activity.checkboxLabel || 'I have completed this activity'}
                            </>
                          );
                        })()}
                      </label>
                        </>
                      )}
                    </div>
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
                  {submittingId === activeMilestone.id
                    ? 'Saving...'
                    : ((activeMilestone.activities || []).some((activity) => activity.type === 'wwcc' || activity.type === 'atar_transcript' || activity.type === 'tfn') ? 'Save' : 'Submit milestone')}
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