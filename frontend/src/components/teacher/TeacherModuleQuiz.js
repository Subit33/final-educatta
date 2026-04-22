import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherModuleQuiz.css';

const getTeacherModulesStorageKey = (userId) => `teacherModulesCompleted:${userId || 'unknown'}`;
const getTeacherModuleQuizPassedStorageKey = (userId) => `teacherModuleQuizPassed:${userId || 'unknown'}`;

const MAX_ATTEMPTS = 3;
const PASS_MARK = 85;

const DEFAULT_QUIZ_COPY = {
  eyebrow: 'Final onboarding step',
  title: 'Module Knowledge Quiz',
  passRuleTitle: 'Pass mark is {passMark}%',
  passRuleBody: 'Score {passMark}% or above to continue your onboarding and unlock the milestones stage.',
  attemptsRuleTitle: '{attemptsLeft} attempt(s) remaining',
  attemptsRuleBody: 'You are allowed a maximum of {maxAttempts} attempts total. You have used {attemptsUsed} so far.',
  lockRuleTitle: 'Failure means your application is permanently denied',
  lockRuleBody: 'If all {maxAttempts} attempts are failed, your account will be locked with no appeal. Take your time — the quiz is based entirely on the modules you just read.',
  finalWarningText: 'This is your final attempt. If you do not pass with {passMark}%, your application will be permanently denied. Take your time.',
  questionsLabel: '{totalQuestions} questions — answer all before submitting'
};

const formatDynamicText = (template, replacements) => {
  const raw = String(template || '');

  return raw
    .replaceAll('{passMark}', String(replacements.passMark))
    .replaceAll('{maxAttempts}', String(replacements.maxAttempts))
    .replaceAll('{attemptsLeft}', String(replacements.attemptsLeft))
    .replaceAll('{attemptsUsed}', String(replacements.attemptsUsed))
    .replaceAll('{totalQuestions}', String(replacements.totalQuestions));
};

const TeacherModuleQuiz = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [quizMeta, setQuizMeta] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [locked, setLocked] = useState(false);
  const [quizCopy, setQuizCopy] = useState(DEFAULT_QUIZ_COPY);

  const modulesCompleted = localStorage.getItem(getTeacherModulesStorageKey(user?.id)) === 'true';
  const quizPassed = localStorage.getItem(getTeacherModuleQuizPassedStorageKey(user?.id)) === 'true';

  const unansweredCount = useMemo(() => {
    if (!quizMeta?.questions?.length) return 0;
    return quizMeta.questions.reduce((total, question) => (
      Number.isInteger(answers[question.id]) ? total : total + 1
    ), 0);
  }, [quizMeta, answers]);

  const answeredCount = useMemo(() => {
    if (!quizMeta?.questions?.length) return 0;
    return quizMeta.questions.length - unansweredCount;
  }, [quizMeta, unansweredCount]);

  useEffect(() => {
    if (!modulesCompleted) {
      navigate('/teacher/modules', { replace: true });
      return;
    }
    if (quizPassed) {
      navigate('/teacher/milestones', { replace: true });
      return;
    }
    fetchQuiz();
    fetchQuizCopy();
  }, []);

  const fetchQuizCopy = async () => {
    try {
      const response = await api.get('/settings/onboarding');
      const onboarding = response.data?.onboarding || {};

      setQuizCopy({
        eyebrow: String(onboarding.quiz_page_eyebrow || '').trim() || DEFAULT_QUIZ_COPY.eyebrow,
        title: String(onboarding.quiz_page_title || '').trim() || DEFAULT_QUIZ_COPY.title,
        passRuleTitle: String(onboarding.quiz_rule_pass_title || '').trim() || DEFAULT_QUIZ_COPY.passRuleTitle,
        passRuleBody: String(onboarding.quiz_rule_pass_body || '').trim() || DEFAULT_QUIZ_COPY.passRuleBody,
        attemptsRuleTitle: String(onboarding.quiz_rule_attempt_title || '').trim() || DEFAULT_QUIZ_COPY.attemptsRuleTitle,
        attemptsRuleBody: String(onboarding.quiz_rule_attempt_body || '').trim() || DEFAULT_QUIZ_COPY.attemptsRuleBody,
        lockRuleTitle: String(onboarding.quiz_rule_lock_title || '').trim() || DEFAULT_QUIZ_COPY.lockRuleTitle,
        lockRuleBody: String(onboarding.quiz_rule_lock_body || '').trim() || DEFAULT_QUIZ_COPY.lockRuleBody,
        finalWarningText: String(onboarding.quiz_final_warning_text || '').trim() || DEFAULT_QUIZ_COPY.finalWarningText,
        questionsLabel: String(onboarding.quiz_questions_label || '').trim() || DEFAULT_QUIZ_COPY.questionsLabel
      });
    } catch (error) {
      console.warn('Unable to load quiz copy settings, using defaults:', error?.message || error);
    }
  };

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const response = await api.get('/teachers/module-quiz');
      setQuizMeta(response.data);
      setLocked(Boolean(response.data?.locked));

      if (response.data?.passed) {
        localStorage.setItem(getTeacherModuleQuizPassedStorageKey(user?.id), 'true');
        navigate('/teacher/milestones', { replace: true });
      }
    } catch (error) {
      console.error('Error loading module quiz:', error);
      if (error?.response?.status === 403) {
        setLocked(true);
      } else {
        toast.error(error.response?.data?.message || 'Unable to load quiz right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (questionId, optionIndex) => {
    if (submitting || locked) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (!quizMeta?.questions?.length || submitting || locked) return;

    if (unansweredCount > 0) {
      toast.error(`Please answer all ${quizMeta.questions.length} questions before submitting.`);
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/teachers/module-quiz/submit', { answers });
      const payload = response.data;
      setResult(payload);

      if (payload.passed) {
        localStorage.setItem(getTeacherModuleQuizPassedStorageKey(user?.id), 'true');
        toast.success(`You passed with ${payload.score_percent}% — well done!`);
        setTimeout(() => navigate('/teacher/milestones'), 600);
        return;
      }

      setQuizMeta((prev) => ({
        ...prev,
        attempts_used: payload.attempts_used,
        attempts_remaining: payload.attempts_remaining,
        last_score: payload.score_percent,
        locked: Boolean(payload.locked)
      }));

      if (payload.locked) {
        setLocked(true);
        toast.error('All attempts used. Your application has been denied.');
        setTimeout(() => { logout({ silent: true }); navigate('/login'); }, 2000);
      } else {
        toast.error(`${payload.score_percent}% — you need ${payload.pass_mark}% to pass. You have ${payload.attempts_remaining} attempt${payload.attempts_remaining === 1 ? '' : 's'} left.`);
        setAnswers({});
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Unable to submit quiz.';
      const responseLocked = Boolean(error.response?.data?.locked);

      setResult(error.response?.data || null);
      if (responseLocked || error.response?.status === 403) {
        setLocked(true);
        toast.error(message);
        setTimeout(() => { logout({ silent: true }); navigate('/login'); }, 2000);
      } else {
        toast.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  if (!quizMeta) {
    return (
      <div className="tmq-wrap">
        <div className="tmq-card">
          <h2>Quiz Unavailable</h2>
          <p>We could not load your quiz right now. Please try again.</p>
          <button type="button" className="tmq-btn" onClick={fetchQuiz}>Retry</button>
        </div>
      </div>
    );
  }

  const passMark = Number(quizMeta.pass_mark || PASS_MARK);
  const maxAttempts = Number(quizMeta.max_attempts || MAX_ATTEMPTS);
  const attemptsUsed = Number(quizMeta.attempts_used || 0);
  const attemptsLeft = Number(quizMeta.attempts_remaining ?? (maxAttempts - attemptsUsed));
  const totalQuestions = quizMeta.questions?.length ?? 0;
  const progressPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const templateValues = {
    passMark,
    maxAttempts,
    attemptsLeft,
    attemptsUsed,
    totalQuestions
  };

  // ── Locked state ────────────────────────────────────────────────────────────
  if (locked) {
    return (
      <div className="tmq-wrap">
        <div className="tmq-card tmq-card--locked">
          <div className="tmq-locked-icon"><i className="fa-solid fa-ban" /></div>
          <span className="tmq-eyebrow">Application status</span>
          <h2>Application Denied</h2>
          <p>
            You have used all <strong>{maxAttempts} attempts</strong> and did not reach the required{' '}
            <strong>{passMark}%</strong> pass mark. Your application has been permanently denied and
            your account has been deactivated.
          </p>
          <p className="tmq-locked-sub">
            If you believe there has been an error, please contact the Educatta team directly.
          </p>
        </div>
      </div>
    );
  }

  // ── Pre-quiz gate ───────────────────────────────────────────────────────────
  // ── Quiz with inline info ─────────────────────────────────────────────────────
  return (
    <div className="tmq-wrap">
      <div className="tmq-card">

        <div className="tmq-quiz-header">
          <div>
            <span className="tmq-eyebrow">{quizCopy.eyebrow}</span>
            <h2>{quizCopy.title}</h2>
          </div>
          <div className="tmq-quiz-stats">
            <span className="tmq-stat">
              <i className="fa-solid fa-bullseye" /> Pass <strong>{passMark}%</strong>
            </span>
            <span className={`tmq-stat ${attemptsLeft <= 1 ? 'tmq-stat--danger' : 'tmq-stat--amber'}`}>
              <i className="fa-solid fa-rotate-left" /> <strong>{attemptsLeft}</strong> attempt{attemptsLeft === 1 ? '' : 's'} left
            </span>
          </div>
        </div>

        {attemptsLeft <= 1 && (
          <div className="tmq-final-warning">
            <i className="fa-solid fa-triangle-exclamation" />
            <span>
              {formatDynamicText(quizCopy.finalWarningText, templateValues)}
            </span>
          </div>
        )}

        {/* Previous attempt banner */}
        {result && !result.passed && (
          <div className="tmq-attempt-result">
            <i className="fa-solid fa-circle-xmark" />
            <div>
              <strong>Last attempt: {result.score_percent}%</strong>
              <span>You needed {passMark}% — you were {passMark - result.score_percent}% short. Read the rules below and try again.</span>
            </div>
          </div>
        )}

        {/* Inline info rules */}
        <div className="tmq-gate-rules">
          <div className="tmq-rule">
            <div className="tmq-rule-icon tmq-rule-icon--blue"><i className="fa-solid fa-bullseye" /></div>
            <div>
              <strong>{formatDynamicText(quizCopy.passRuleTitle, templateValues)}</strong>
              <span>{formatDynamicText(quizCopy.passRuleBody, templateValues)}</span>
            </div>
          </div>
          <div className="tmq-rule">
            <div className="tmq-rule-icon tmq-rule-icon--amber"><i className="fa-solid fa-rotate-left" /></div>
            <div>
              <strong>{formatDynamicText(quizCopy.attemptsRuleTitle, templateValues)}</strong>
              <span>{formatDynamicText(quizCopy.attemptsRuleBody, templateValues)}</span>
            </div>
          </div>
          <div className="tmq-rule tmq-rule--danger">
            <div className="tmq-rule-icon tmq-rule-icon--red"><i className="fa-solid fa-triangle-exclamation" /></div>
            <div>
              <strong>{formatDynamicText(quizCopy.lockRuleTitle, templateValues)}</strong>
              <span>{formatDynamicText(quizCopy.lockRuleBody, templateValues)}</span>
            </div>
          </div>
        </div>

        {/* Divider + progress */}
        <div className="tmq-questions-header">
          <span className="tmq-questions-label">
            <i className="fa-solid fa-list-check" /> {formatDynamicText(quizCopy.questionsLabel, templateValues)}
          </span>
          <div className="tmq-progress-bar-wrap">
            <div className="tmq-progress-bar-track">
              <div className="tmq-progress-bar-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="tmq-progress-label">{answeredCount}/{totalQuestions}</span>
          </div>
        </div>

        <div className="tmq-questions">
          {quizMeta.questions.map((question, index) => {
            const isAnswered = Number.isInteger(answers[question.id]);
            return (
              <article key={question.id} className={`tmq-question ${isAnswered ? 'tmq-question--answered' : ''}`}>
                <div className="tmq-question-header">
                  <span className="tmq-question-num">{index + 1}</span>
                  <h3>{question.prompt}</h3>
                </div>
                <div className="tmq-options">
                  {question.options.map((option, optionIndex) => (
                    <button
                      key={`${question.id}-${optionIndex}`}
                      type="button"
                      className={`tmq-option ${answers[question.id] === optionIndex ? 'tmq-option--selected' : ''}`}
                      onClick={() => handleSelect(question.id, optionIndex)}
                      disabled={submitting}
                    >
                      <span className="tmq-option-tag">{String.fromCharCode(65 + optionIndex)}</span>
                      <span>{option}</span>
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        <div className="tmq-quiz-footer">
          <button
            type="button"
            className="tmq-btn tmq-btn--secondary"
            onClick={() => navigate('/teacher/modules')}
            disabled={submitting}
          >
            <i className="fa-solid fa-arrow-left" /> Review modules
          </button>
          <div className="tmq-quiz-footer-right">
            {unansweredCount > 0 && (
              <span className="tmq-unanswered-hint">
                {unansweredCount} question{unansweredCount === 1 ? '' : 's'} unanswered
              </span>
            )}
            <button
              type="button"
              className="tmq-btn"
              onClick={handleSubmit}
              disabled={submitting || unansweredCount > 0}
            >
              {submitting ? (
                <><i className="fa-solid fa-spinner fa-spin" /> Submitting…</>
              ) : (
                <>Submit quiz <i className="fa-solid fa-paper-plane" /></>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherModuleQuiz;