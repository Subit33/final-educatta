import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import '../styles/TeacherMilestones.css';

const buildInitialResponses = (milestones = []) => {
  const nextResponses = {};

  milestones.forEach((milestone) => {
    nextResponses[milestone.id] = {};
    const savedResponses = milestone.savedResponses || {};
    (milestone.activities || []).forEach((activity) => {
      if (activity.type === 'wwcc' || activity.type === 'atar_transcript') {
        nextResponses[milestone.id][activity.id] = {
          file: null,
          fileName: savedResponses?.[activity.id]?.fileName || '',
          filePath: savedResponses?.[activity.id]?.filePath || '',
          fileMimeType: savedResponses?.[activity.id]?.fileMimeType || '',
          fileSize: savedResponses?.[activity.id]?.fileSize || '',
          expiryMonth: savedResponses?.[activity.id]?.expiryMonth || '',
          expiryYear: savedResponses?.[activity.id]?.expiryYear || ''
        };
        return;
      }

      if (activity.type === 'tfn') {
        nextResponses[milestone.id][activity.id] = {
          tfnNumber: savedResponses?.[activity.id]?.tfnNumber || ''
        };
        return;
      }

      if (activity.type === 'employment_contract') {
        nextResponses[milestone.id][activity.id] = {
          acknowledged: Boolean(savedResponses?.[activity.id]?.acknowledged),
          scrolledToEnd: Boolean(savedResponses?.[activity.id]?.scrolledToEnd),
          signerName: savedResponses?.[activity.id]?.signerName || '',
          signatureMode: savedResponses?.[activity.id]?.signatureMode === 'typed' ? 'typed' : 'draw',
          typedSignature: savedResponses?.[activity.id]?.typedSignature || '',
          drawnSignatureDataUrl: savedResponses?.[activity.id]?.drawnSignatureDataUrl || '',
          signedAt: savedResponses?.[activity.id]?.signedAt || ''
        };
        return;
      }

      nextResponses[milestone.id][activity.id] = activity.requiresScrollToEnd
        ? {
            acknowledged: Boolean(savedResponses?.[activity.id]?.acknowledged),
            scrolledToEnd: Boolean(savedResponses?.[activity.id]?.scrolledToEnd)
          }
        : (savedResponses?.[activity.id] ?? false);
    });
  });

  return nextResponses;
};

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

const buildPdfViewerUrl = (fileUrl) => {
  if (!fileUrl) return '';
  const hasHash = fileUrl.includes('#');
  return `${fileUrl}${hasHash ? '&' : '#'}view=FitH&zoom=page-width`;
};

const sanitizeFileNameSegment = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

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
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { wwccDocumentUrl, wwccDocumentName } = useSiteSettings();
  const signatureCanvasRefs = useRef({});
  const signatureDrawingRefs = useRef({});
  const [wwccDocumentModal, setWwccDocumentModal] = useState({
    open: false,
    title: 'WWCC Verification Guide',
    url: ''
  });
  const { updateTeacherStatus, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogoutClick = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/login', { replace: true });
    } finally {
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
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

  const getContractState = (value) => {
    const base = getTaskState(value);
    if (!value || typeof value !== 'object') {
      return {
        ...base,
        signerName: '',
        signatureMode: 'draw',
        typedSignature: '',
        drawnSignatureDataUrl: '',
        signedAt: ''
      };
    }

    return {
      ...base,
      signerName: String(value.signerName || ''),
      signatureMode: value.signatureMode === 'typed' ? 'typed' : 'draw',
      typedSignature: String(value.typedSignature || ''),
      drawnSignatureDataUrl: String(value.drawnSignatureDataUrl || ''),
      signedAt: String(value.signedAt || '')
    };
  };

  const getSignatureCanvasKey = (milestoneId, activityId) => `${milestoneId}::${activityId}`;

  const resolvePointerPosition = (canvas, event) => {
    const rect = canvas.getBoundingClientRect();
    const sourcePoint = event.touches?.[0] || event.changedTouches?.[0] || event;
    return {
      x: sourcePoint.clientX - rect.left,
      y: sourcePoint.clientY - rect.top
    };
  };

  const startDrawingSignature = (milestoneId, activityId, event) => {
    const key = getSignatureCanvasKey(milestoneId, activityId);
    const canvas = signatureCanvasRefs.current[key];
    if (!canvas) return;

    if (event.cancelable) {
      event.preventDefault();
    }

    const context = canvas.getContext('2d');
    if (!context) return;

    const { x, y } = resolvePointerPosition(canvas, event);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 2.5;
    context.strokeStyle = '#0f172a';
    context.beginPath();
    context.moveTo(x, y);

    signatureDrawingRefs.current[key] = {
      drawing: true,
      lastX: x,
      lastY: y
    };
  };

  const moveDrawingSignature = (milestoneId, activityId, event) => {
    const key = getSignatureCanvasKey(milestoneId, activityId);
    const drawState = signatureDrawingRefs.current[key];
    if (!drawState?.drawing) return;

    const canvas = signatureCanvasRefs.current[key];
    if (!canvas) return;

    if (event.cancelable) {
      event.preventDefault();
    }

    const context = canvas.getContext('2d');
    if (!context) return;

    const { x, y } = resolvePointerPosition(canvas, event);
    context.beginPath();
    context.moveTo(drawState.lastX, drawState.lastY);
    context.lineTo(x, y);
    context.stroke();

    signatureDrawingRefs.current[key] = {
      drawing: true,
      lastX: x,
      lastY: y
    };
  };

  const stopDrawingSignature = (milestoneId, activityId) => {
    const key = getSignatureCanvasKey(milestoneId, activityId);
    const drawState = signatureDrawingRefs.current[key];
    if (!drawState?.drawing) return;

    signatureDrawingRefs.current[key] = {
      drawing: false,
      lastX: drawState.lastX,
      lastY: drawState.lastY
    };

    const canvas = signatureCanvasRefs.current[key];
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const currentValue = responses[milestoneId]?.[activityId];
    updateResponse(milestoneId, activityId, {
      ...getContractState(currentValue),
      drawnSignatureDataUrl: dataUrl,
      signedAt: new Date().toISOString()
    });
  };

  const clearDrawnSignature = (milestoneId, activityId) => {
    const key = getSignatureCanvasKey(milestoneId, activityId);
    const canvas = signatureCanvasRefs.current[key];
    if (canvas) {
      const context = canvas.getContext('2d');
      if (context) {
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    const currentValue = responses[milestoneId]?.[activityId];
    updateResponse(milestoneId, activityId, {
      ...getContractState(currentValue),
      drawnSignatureDataUrl: ''
    });
  };

  const downloadSignedContractCopy = (milestone, activity, contractState) => {
    const signerName = String(contractState.signerName || '').trim();
    const typedSignature = String(contractState.typedSignature || '').trim();
    const drawnSignature = String(contractState.drawnSignatureDataUrl || '').trim();
    const signatureMode = contractState.signatureMode === 'typed' ? 'typed' : 'draw';

    const hasSignature = signatureMode === 'typed'
      ? typedSignature.length >= 2
      : drawnSignature.startsWith('data:image/');

    if (!signerName || !hasSignature) {
      toast.error('Please add your full name and a valid signature before downloading.');
      return;
    }

    const signedAt = contractState.signedAt
      ? new Date(contractState.signedAt)
      : new Date();
    const signedDateLabel = Number.isNaN(signedAt.getTime())
      ? new Date().toLocaleString()
      : signedAt.toLocaleString();

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 44;
    const bottomMargin = 54;
    const maxTextWidth = pageWidth - marginX * 2;
    let cursorY = 52;

    const ensurePageSpace = (requiredHeight = 24) => {
      if (cursorY + requiredHeight <= pageHeight - bottomMargin) {
        return;
      }
      doc.addPage();
      cursorY = 52;
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(milestone.title || 'Employment Contract', marginX, cursorY);
    cursorY += 24;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Signed teacher copy', marginX, cursorY);
    cursorY += 18;

    doc.setDrawColor(203, 213, 225);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 22;

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    const contractLines = doc.splitTextToSize(String(activity.scrollContent || ''), maxTextWidth);
    contractLines.forEach((line) => {
      ensurePageSpace(16);
      doc.text(line, marginX, cursorY);
      cursorY += 16;
    });

    cursorY += 10;
    ensurePageSpace(120);
    doc.setDrawColor(203, 213, 225);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 24;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Signature', marginX, cursorY);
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

    const milestoneSlug = sanitizeFileNameSegment(milestone.title) || 'employment-contract';
    const signerSlug = sanitizeFileNameSegment(signerName) || 'signed';
    doc.save(`${milestoneSlug}-${signerSlug}.pdf`);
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

  const fetchMilestones = useCallback(async () => {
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

      if (fetchError.response?.status === 403 && fetchError.response?.data?.requiresModuleQuiz) {
        toast.error(fetchError.response?.data?.message || 'Please pass the module quiz first.');
        navigate('/teacher/module-quiz', { replace: true });
        return;
      }

      setError('Unable to load milestones right now.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchMilestones();
  }, [fetchMilestones]);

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

      if (submitError.response?.status === 403 && submitError.response?.data?.requiresModuleQuiz) {
        toast.error(submitError.response?.data?.message || 'Please pass the module quiz first.');
        navigate('/teacher/module-quiz', { replace: true });
        return;
      }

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

  const openWwccDocumentModal = (activity) => {
    const resolvedUrl = resolveUploadUrl(wwccDocumentUrl || activity?.url || '');

    if (!resolvedUrl) {
      toast.error('No WWCC document has been uploaded yet. Please ask an admin to upload one.');
      return;
    }

    setWwccDocumentModal({
      open: true,
      title: wwccDocumentName || activity?.title || 'WWCC Verification Guide',
      url: resolvedUrl
    });
  };

  const closeWwccDocumentModal = () => {
    setWwccDocumentModal((prev) => ({ ...prev, open: false }));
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
    <>
      <div className="teacher-milestones">
      <section className="teacher-milestones-hero">
        <div>
          <div className="teacher-milestones-hero-actions">
            <button type="button" className="teacher-milestones-logout" onClick={handleLogoutClick}>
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
                <span>{milestone.admin_redo_required ? 'Redo required' : milestone.is_completed ? 'Done' : 'Pending'}</span>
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
            </div>

            {activeMilestone.is_completed ? (
              <div className="teacher-milestone-complete-banner">
                Completed on {activeMilestone.completed_at ? new Date(activeMilestone.completed_at).toLocaleDateString() : 'today'}
              </div>
            ) : null}

            {activeMilestone.admin_redo_required ? (
              <div className="teacher-milestone-redo-banner">
                <strong>This milestone needs to be redone.</strong>
                <span>{activeMilestone.admin_review_note || 'An admin requested that you review and resubmit this milestone.'}</span>
              </div>
            ) : null}

            <div className="teacher-milestone-activity-list">
              {(activeMilestone.activities || []).map((activity, index) => {
                const activityValue = responses[activeMilestone.id]?.[activity.id];
                const activityError = validationMap[activeMilestone.id]?.[activity.id];
                const isWwccActivity = activity.type === 'wwcc';
                const isAtarTranscriptActivity = activity.type === 'atar_transcript';
                const isTfnActivity = activity.type === 'tfn';
                const isEmploymentContractActivity = activity.type === 'employment_contract';
                const isScrollReadActivity = activity.requiresScrollToEnd && Boolean(activity.scrollContent);
                const taskState = getTaskState(activityValue);
                const contractState = getContractState(activityValue);
                const readProgress = getScrollProgress(activeMilestone.id, activity.id, taskState);
                const canDownloadSignedContract = Boolean(
                  contractState.signerName.trim()
                  && (
                    (contractState.signatureMode === 'typed' && contractState.typedSignature.trim().length >= 2)
                    || (contractState.signatureMode === 'draw' && contractState.drawnSignatureDataUrl.startsWith('data:image/'))
                  )
                );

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
                          <button
                            type="button"
                            className="teacher-resource-link teacher-wwcc-link"
                            onClick={() => openWwccDocumentModal(activity)}
                          >
                            Open WWCC Document
                          </button>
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

                        {!activeMilestone.is_completed ? (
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

                    {isEmploymentContractActivity ? (
                      <div className="teacher-contract-card">
                        <div className="teacher-activity-head">
                          <div>
                            <h3>{index + 1}. {activity.title}</h3>
                          </div>
                          {activity.required ? <span className="teacher-required-pill">Required</span> : <span className="teacher-optional-pill">Optional</span>}
                        </div>
                        {activity.prompt ? <p>{activity.prompt}</p> : null}
                        {activity.helperText ? <small>{activity.helperText}</small> : null}

                        {activeMilestone.is_completed ? (
                          <div className="teacher-policy-complete-card">
                            <strong>Employment contract signed</strong>
                            <p>Your signed contract details have been saved. You can still download your signed copy below.</p>
                          </div>
                        ) : null}

                        {isScrollReadActivity ? (
                          <div className="teacher-policy-reader teacher-contract-reader">
                            <div className="teacher-policy-reader-head">
                              <strong>Employment Contract</strong>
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
                            <div className={`teacher-scroll-hint ${contractState.scrolledToEnd ? 'ready' : ''}`}>
                              {contractState.scrolledToEnd
                                ? 'You have reached the end. You can now sign and acknowledge the contract.'
                                : 'Scroll to the very bottom to unlock signing.'}
                            </div>
                          </div>
                        ) : null}

                        <div className="teacher-contract-signing-grid">
                          <div className="teacher-contract-field">
                            <label className="teacher-wwcc-label">{activity.signatureNameLabel || 'Full legal name'}</label>
                            <input
                              type="text"
                              className="teacher-contract-input"
                              value={contractState.signerName}
                              onChange={(event) => updateResponse(activeMilestone.id, activity.id, {
                                ...contractState,
                                signerName: event.target.value,
                                signedAt: new Date().toISOString()
                              })}
                              placeholder="Enter your full name"
                              disabled={activeMilestone.is_completed}
                            />
                          </div>

                          <div className="teacher-contract-field">
                            <label className="teacher-wwcc-label">{activity.signatureModeLabel || 'Signature type'}</label>
                            <div className="teacher-contract-mode-switch">
                              <button
                                type="button"
                                className={`teacher-contract-mode-btn ${contractState.signatureMode === 'draw' ? 'active' : ''}`}
                                onClick={() => updateResponse(activeMilestone.id, activity.id, {
                                  ...contractState,
                                  signatureMode: 'draw'
                                })}
                                disabled={activeMilestone.is_completed}
                              >
                                Draw signature
                              </button>
                              <button
                                type="button"
                                className={`teacher-contract-mode-btn ${contractState.signatureMode === 'typed' ? 'active' : ''}`}
                                onClick={() => updateResponse(activeMilestone.id, activity.id, {
                                  ...contractState,
                                  signatureMode: 'typed'
                                })}
                                disabled={activeMilestone.is_completed}
                              >
                                Type signature
                              </button>
                            </div>
                          </div>
                        </div>

                        {contractState.signatureMode === 'typed' ? (
                          <div className="teacher-contract-field">
                            <label className="teacher-wwcc-label">{activity.typedSignatureLabel || 'Type your signature'}</label>
                            <input
                              type="text"
                              className="teacher-contract-input teacher-contract-signature-input"
                              value={contractState.typedSignature}
                              onChange={(event) => updateResponse(activeMilestone.id, activity.id, {
                                ...contractState,
                                typedSignature: event.target.value,
                                signedAt: new Date().toISOString()
                              })}
                              placeholder="Type your signature"
                              disabled={activeMilestone.is_completed}
                            />
                          </div>
                        ) : (
                          <div className="teacher-contract-field">
                            <div className="teacher-contract-draw-head">
                              <label className="teacher-wwcc-label">{activity.drawnSignatureLabel || 'Draw your signature'}</label>
                              <button
                                type="button"
                                className="teacher-contract-clear-btn"
                                onClick={() => clearDrawnSignature(activeMilestone.id, activity.id)}
                                disabled={activeMilestone.is_completed}
                              >
                                {activity.clearSignatureLabel || 'Clear'}
                              </button>
                            </div>
                            <canvas
                              ref={(node) => {
                                const key = getSignatureCanvasKey(activeMilestone.id, activity.id);
                                if (node) {
                                  signatureCanvasRefs.current[key] = node;
                                  const context = node.getContext('2d');
                                  if (context) {
                                    context.clearRect(0, 0, node.width, node.height);
                                    if (contractState.drawnSignatureDataUrl) {
                                      const image = new Image();
                                      image.onload = () => {
                                        context.clearRect(0, 0, node.width, node.height);
                                        context.drawImage(image, 0, 0, node.width, node.height);
                                      };
                                      image.src = contractState.drawnSignatureDataUrl;
                                    }
                                  }
                                }
                              }}
                              width={560}
                              height={180}
                              className={`teacher-contract-canvas ${activeMilestone.is_completed ? 'disabled' : ''}`}
                              onMouseDown={(event) => startDrawingSignature(activeMilestone.id, activity.id, event)}
                              onMouseMove={(event) => moveDrawingSignature(activeMilestone.id, activity.id, event)}
                              onMouseUp={() => stopDrawingSignature(activeMilestone.id, activity.id)}
                              onMouseLeave={() => stopDrawingSignature(activeMilestone.id, activity.id)}
                              onTouchStart={(event) => startDrawingSignature(activeMilestone.id, activity.id, event)}
                              onTouchMove={(event) => moveDrawingSignature(activeMilestone.id, activity.id, event)}
                              onTouchEnd={() => stopDrawingSignature(activeMilestone.id, activity.id)}
                            />
                          </div>
                        )}

                        <div className="teacher-contract-actions">
                          <label className="teacher-check-row">
                            <input
                              type="checkbox"
                              checked={contractState.acknowledged}
                              onChange={(event) => updateResponse(activeMilestone.id, activity.id, {
                                ...contractState,
                                acknowledged: event.target.checked
                              })}
                              disabled={activeMilestone.is_completed || (activity.requiresScrollToEnd && !contractState.scrolledToEnd)}
                            />
                            {activity.checkboxLabel || 'I have read and accepted the employment contract'}
                          </label>

                          <button
                            type="button"
                            className="teacher-resource-link teacher-contract-download-btn"
                            onClick={() => downloadSignedContractCopy(activeMilestone, activity, contractState)}
                            disabled={!canDownloadSignedContract}
                          >
                            {activity.downloadLabel || 'Download signed copy'}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {activity.type !== 'wwcc' && activity.type !== 'atar_transcript' && activity.type !== 'tfn' && activity.type !== 'employment_contract' ? (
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

      {showLogoutModal ? (
        <div className="teacher-milestones-modal-backdrop" onClick={cancelLogout}>
          <div className="teacher-milestones-modal" onClick={(event) => event.stopPropagation()}>
            <h3>Confirm logout</h3>
            <p>Are you sure you want to log out now?</p>
            <div className="teacher-milestones-modal-actions">
              <button type="button" className="teacher-milestones-modal-btn secondary" onClick={cancelLogout}>
                Cancel
              </button>
              <button type="button" className="teacher-milestones-modal-btn danger" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {wwccDocumentModal.open ? (
        <div className="teacher-wwcc-modal-overlay" onClick={closeWwccDocumentModal}>
          <div className="teacher-wwcc-modal" onClick={(event) => event.stopPropagation()}>
            <div className="teacher-wwcc-modal-header">
              <h3>{wwccDocumentModal.title}</h3>
              <button
                type="button"
                className="teacher-wwcc-modal-close"
                onClick={closeWwccDocumentModal}
                aria-label="Close WWCC document"
              >
                ×
              </button>
            </div>

            <p className="teacher-wwcc-modal-subtitle">
              This is the current WWCC reference document uploaded by admin for teacher onboarding.
            </p>

            <div className="teacher-wwcc-modal-viewer-wrap">
              <iframe
                src={buildPdfViewerUrl(wwccDocumentModal.url)}
                title="WWCC document"
                className="teacher-wwcc-modal-viewer"
              />
            </div>

            <p className="teacher-wwcc-modal-hint">If the embedded preview looks soft, open it in a new tab for full-resolution rendering.</p>

            <div className="teacher-wwcc-modal-actions">
              <a
                href={wwccDocumentModal.url}
                target="_blank"
                rel="noreferrer"
                className="teacher-resource-link"
              >
                Open in new tab
              </a>
              <button type="button" className="teacher-milestone-submit" onClick={closeWwccDocumentModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default TeacherMilestones;