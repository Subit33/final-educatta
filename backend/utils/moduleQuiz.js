const db = require('../config/db');

const MODULE_QUIZ_PASS_PERCENT = 85;
const MODULE_QUIZ_MAX_ATTEMPTS = 3;

const MODULE_QUIZ_QUESTIONS = [
  {
    id: 'q1',
    prompt: 'What is the primary purpose of Educatta tutoring?',
    options: [
      'To finish as many worksheets as possible in each session',
      'To deliver student-centred, high-quality tutoring with consistent progress',
      'To focus only on test scores and ignore student confidence',
      'To replace school teachers in all learning situations'
    ],
    correctIndex: 1
  },
  {
    id: 'q2',
    prompt: 'How should tutors approach child safety concerns?',
    options: [
      'Ignore minor concerns unless a parent complains',
      'Wait until the next lesson before doing anything',
      'Escalate concerns immediately using proper channels',
      'Handle everything privately without documentation'
    ],
    correctIndex: 2
  },
  {
    id: 'q3',
    prompt: 'What best describes effective session structure?',
    options: [
      'Warm start, focused teaching, guided practice, clear close',
      'Start with hard questions, end abruptly when time runs out',
      'Let students choose everything without direction',
      'Repeat the same format regardless of student needs'
    ],
    correctIndex: 0
  },
  {
    id: 'q4',
    prompt: 'What does teaching "in the zone" mean?',
    options: [
      'Always giving advanced content to push students',
      'Keeping lessons very easy to avoid stress',
      'Finding the right level of challenge for the learner',
      'Teaching exactly from the textbook without adaptation'
    ],
    correctIndex: 2
  },
  {
    id: 'q5',
    prompt: 'Why is student retention important at Educatta?',
    options: [
      'It reflects trust, consistency, and visible progress',
      'It is only useful for admin reporting',
      'It matters less than acquiring new students every week',
      'It is unrelated to lesson quality'
    ],
    correctIndex: 0
  },
  {
    id: 'q6',
    prompt: 'How should tutors use class resources?',
    options: [
      'Use as many resources as possible in every session',
      'Use resources intentionally to support teaching goals',
      'Avoid resources because they distract students',
      'Use the same resources for every student'
    ],
    correctIndex: 1
  },
  {
    id: 'q7',
    prompt: 'What is the best response to disengagement in class?',
    options: [
      'Escalate frustration to show authority',
      'Ignore disengagement and continue the lesson plan',
      'Calmly redirect and reset expectations',
      'End the lesson early'
    ],
    correctIndex: 2
  },
  {
    id: 'q8',
    prompt: 'What should tutors prioritise during a student\'s first session?',
    options: [
      'Assigning large amounts of homework',
      'Welcoming structure, rapport, and clear expectations',
      'Covering as much syllabus content as possible',
      'Strict correction without relationship-building'
    ],
    correctIndex: 1
  },
  {
    id: 'q9',
    prompt: 'How should tutors represent the Educatta brand?',
    options: [
      'Through professional communication and reliability',
      'Only by sharing social media posts',
      'By focusing only on lesson speed',
      'By avoiding collaboration with the team'
    ],
    correctIndex: 0
  },
  {
    id: 'q10',
    prompt: 'Before submitting official documents, tutors should:',
    options: [
      'Upload any version and update later if needed',
      'Only submit documents if requested again',
      'Double-check quality, validity, and completeness',
      'Skip documents and continue to milestones directly'
    ],
    correctIndex: 2
  }
];

const getOnboardingSettingMap = async () => {
  const result = await db.query(
    `
      SELECT setting_key, setting_value
      FROM public.system_settings
      WHERE setting_key IN (
        'onboarding_quiz_pass_mark',
        'onboarding_quiz_max_attempts',
        'onboarding_quiz_questions_json'
      )
    `
  );

  return result.rows.reduce((accumulator, row) => {
    accumulator[row.setting_key] = row.setting_value;
    return accumulator;
  }, {});
};

const toBoundedInt = (value, fallback, min, max) => {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  const rounded = Math.round(parsed);
  return Math.min(max, Math.max(min, rounded));
};

const sanitizeQuestion = (question, index) => {
  if (!question || typeof question !== 'object') {
    return null;
  }

  const prompt = String(question.prompt || '').trim();
  const options = Array.isArray(question.options)
    ? question.options.map((option) => String(option || '').trim()).filter(Boolean)
    : [];
  const correctIndex = Number(question.correctIndex);

  if (!prompt || options.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
    return null;
  }

  return {
    id: String(question.id || `q${index + 1}`),
    prompt,
    options,
    correctIndex
  };
};

const parseConfiguredQuestions = (rawQuestions) => {
  if (!rawQuestions || typeof rawQuestions !== 'string') {
    return null;
  }

  try {
    const parsed = JSON.parse(rawQuestions);
    if (!Array.isArray(parsed)) {
      return null;
    }

    const sanitized = parsed
      .map((question, index) => sanitizeQuestion(question, index))
      .filter(Boolean);

    return sanitized.length > 0 ? sanitized : null;
  } catch (_error) {
    return null;
  }
};

const getModuleQuizConfig = async () => {
  const settings = await getOnboardingSettingMap();

  const passMark = toBoundedInt(settings.onboarding_quiz_pass_mark, MODULE_QUIZ_PASS_PERCENT, 1, 100);
  const maxAttempts = toBoundedInt(settings.onboarding_quiz_max_attempts, MODULE_QUIZ_MAX_ATTEMPTS, 1, 10);
  const configuredQuestions = parseConfiguredQuestions(settings.onboarding_quiz_questions_json);

  return {
    passMark,
    maxAttempts,
    questions: configuredQuestions || MODULE_QUIZ_QUESTIONS
  };
};

let schemaEnsurePromise = null;

const ensureTeacherModuleQuizColumns = async () => {
  if (!schemaEnsurePromise) {
    schemaEnsurePromise = (async () => {
      await db.query('ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS module_quiz_attempts INTEGER NOT NULL DEFAULT 0');
      await db.query('ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS module_quiz_passed BOOLEAN NOT NULL DEFAULT false');
      await db.query('ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS module_quiz_passed_at TIMESTAMP NULL');
      await db.query('ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS module_quiz_last_score NUMERIC(5,2) NULL');
      await db.query('ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS module_quiz_locked_at TIMESTAMP NULL');
    })().catch((error) => {
      schemaEnsurePromise = null;
      throw error;
    });
  }

  return schemaEnsurePromise;
};

const getPublicModuleQuizQuestions = async () => {
  const config = await getModuleQuizConfig();

  return config.questions.map((question) => ({
    id: question.id,
    prompt: question.prompt,
    options: question.options
  }));
};

const normalizeAnswers = (answers) => {
  if (!answers || typeof answers !== 'object') {
    return {};
  }

  return answers;
};

const gradeModuleQuiz = async (answers) => {
  const config = await getModuleQuizConfig();
  const normalizedAnswers = normalizeAnswers(answers);
  const totalQuestions = config.questions.length;

  let correctAnswers = 0;

  config.questions.forEach((question) => {
    const submitted = normalizedAnswers[question.id];

    if (Number.isInteger(submitted) && submitted === question.correctIndex) {
      correctAnswers += 1;
    }
  });

  const scorePercent = totalQuestions > 0
    ? Number(((correctAnswers / totalQuestions) * 100).toFixed(2))
    : 0;

  return {
    totalQuestions,
    correctAnswers,
    scorePercent,
    passed: scorePercent >= config.passMark,
    passMark: config.passMark,
    maxAttempts: config.maxAttempts
  };
};

module.exports = {
  MODULE_QUIZ_PASS_PERCENT,
  MODULE_QUIZ_MAX_ATTEMPTS,
  ensureTeacherModuleQuizColumns,
  getModuleQuizConfig,
  getPublicModuleQuizQuestions,
  gradeModuleQuiz
};