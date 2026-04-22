const slugify = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const buildActivityId = (activity, index) =>
  activity.id || `${slugify(activity.title || activity.type || `activity-${index + 1}`)}-${index + 1}`;

const normalizeActivity = (activity = {}, index = 0, includeAnswers = true) => {
  const type = ['task', 'quiz', 'reflection', 'link', 'wwcc', 'atar_transcript', 'tfn', 'employment_contract'].includes(activity.type) ? activity.type : 'task';
  const supportsResourceLink = type === 'task' || type === 'link' || type === 'wwcc';
  const isUploadType = type === 'wwcc' || type === 'atar_transcript';
  const options = Array.isArray(activity.options)
    ? activity.options.map((option) => String(option).trim()).filter(Boolean)
    : [];

  const normalized = {
    id: buildActivityId(activity, index),
    type,
    title: String(activity.title || `Activity ${index + 1}`).trim(),
    prompt: String(activity.prompt || '').trim(),
    required: activity.required !== false,
    helperText: String(activity.helperText || '').trim(),
    requiresScrollToEnd: Boolean(activity.requiresScrollToEnd),
    scrollContent: String(activity.scrollContent || '').trim(),
    checkboxLabel: String(activity.checkboxLabel || '').trim(),
    options,
    minLength:
      type === 'reflection'
        ? Math.max(0, Number.parseInt(activity.minLength, 10) || 20)
        : undefined,
    acceptsUpload: isUploadType,
    uploadLabel: type === 'atar_transcript' ? String(activity.uploadLabel || 'Upload transcript').trim() : undefined,
    inputLabel: type === 'tfn' ? String(activity.inputLabel || 'Enter TFN').trim() : undefined,
    placeholder: type === 'tfn' ? String(activity.placeholder || 'e.g. 123 456 789').trim() : undefined,
    signatureNameLabel: type === 'employment_contract' ? String(activity.signatureNameLabel || 'Full legal name').trim() : undefined,
    signatureModeLabel: type === 'employment_contract' ? String(activity.signatureModeLabel || 'Signature type').trim() : undefined,
    typedSignatureLabel: type === 'employment_contract' ? String(activity.typedSignatureLabel || 'Type your signature').trim() : undefined,
    drawnSignatureLabel: type === 'employment_contract' ? String(activity.drawnSignatureLabel || 'Draw your signature').trim() : undefined,
    clearSignatureLabel: type === 'employment_contract' ? String(activity.clearSignatureLabel || 'Clear').trim() : undefined,
    downloadLabel: type === 'employment_contract' ? String(activity.downloadLabel || 'Download signed copy').trim() : undefined,
    expiryMonthLabel: type === 'wwcc' ? String(activity.expiryMonthLabel || 'Month').trim() : undefined,
    expiryYearLabel: type === 'wwcc' ? String(activity.expiryYearLabel || 'Year').trim() : undefined,
    saveButtonLabel: isUploadType ? String(activity.saveButtonLabel || 'Save').trim() : undefined,
    allowedFileExtensions:
      type === 'wwcc'
        ? ['png', 'jpg', 'jpeg']
        : type === 'atar_transcript'
        ? ['pdf', 'png', 'jpg', 'jpeg']
        : undefined,
    maxFileSizeMb:
      type === 'wwcc'
        ? Math.max(1, Number.parseInt(activity.maxFileSizeMb, 10) || 3)
        : type === 'atar_transcript'
        ? Math.max(1, Number.parseInt(activity.maxFileSizeMb, 10) || 5)
        : undefined,
    url: supportsResourceLink ? String(activity.url || '').trim() : undefined,
    buttonLabel: supportsResourceLink ? String(activity.buttonLabel || 'Open resource').trim() : undefined
  };

  if (type === 'quiz' && includeAnswers) {
    normalized.correctAnswer = String(activity.correctAnswer || options[0] || '').trim();
  }

  return normalized;
};

const createDefaultTask = (summary = '') => [{
  id: 'review-overview-1',
  type: 'task',
  title: 'Review milestone overview',
  prompt: summary || 'Read and acknowledge the milestone requirements before completing this step.',
  required: true,
  helperText: 'Tick the box after reviewing the instructions.'
}];

const parseMilestoneDescription = (description, options = {}) => {
  const { includeAnswers = true } = options;
  const fallbackSummary = String(description || '').trim();

  if (!description) {
    return {
      summary: '',
      category: 'General',
      estimated_minutes: 20,
      activities: createDefaultTask('Complete the required onboarding activity.')
    };
  }

  try {
    const parsed = JSON.parse(description);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid milestone metadata');
    }

    const summary = String(parsed.summary || parsed.description || fallbackSummary).trim();
    const activitiesSource = Array.isArray(parsed.activities) && parsed.activities.length
      ? parsed.activities
      : createDefaultTask(summary);

    return {
      summary,
      category: String(parsed.category || 'General').trim(),
      estimated_minutes: Math.max(5, Number.parseInt(parsed.estimated_minutes, 10) || 20),
      activities: activitiesSource.map((activity, index) => normalizeActivity(activity, index, includeAnswers))
    };
  } catch (error) {
    return {
      summary: fallbackSummary,
      category: 'General',
      estimated_minutes: 20,
      activities: createDefaultTask(fallbackSummary)
    };
  }
};

const serializeMilestonePayload = (payload = {}) => {
  const summary = String(payload.summary || payload.description || '').trim();
  const category = String(payload.category || 'General').trim();
  const estimatedMinutes = Math.max(5, Number.parseInt(payload.estimated_minutes, 10) || 20);
  const activitiesSource = Array.isArray(payload.activities) && payload.activities.length
    ? payload.activities
    : createDefaultTask(summary);

  const activities = activitiesSource.map((activity, index) => normalizeActivity(activity, index, true));

  return JSON.stringify({
    version: 1,
    summary,
    category,
    estimated_minutes: estimatedMinutes,
    activities
  });
};

const shapeMilestoneRecord = (record = {}, options = {}) => {
  const metadata = parseMilestoneDescription(record.description, options);

  return {
    ...record,
    summary: metadata.summary,
    category: metadata.category,
    estimated_minutes: metadata.estimated_minutes,
    activities: metadata.activities,
    activity_count: metadata.activities.length,
    quiz_count: metadata.activities.filter((activity) => activity.type === 'quiz').length
  };
};

const validateMilestoneSubmission = (milestone, responses = {}) => {
  const activityResults = [];
  let completedRequired = 0;
  let totalRequired = 0;
  let quizCorrect = 0;
  let quizTotal = 0;

  for (const activity of milestone.activities || []) {
    const value = responses?.[activity.id];
    const result = {
      activityId: activity.id,
      title: activity.title,
      type: activity.type,
      passed: true,
      message: ''
    };

    if (activity.required) {
      totalRequired += 1;
    }

    if (activity.type === 'task' || activity.type === 'link') {
      const acknowledged =
        (value && typeof value === 'object' && value.acknowledged === true)
        || value === true
        || value === 'true'
        || value === 'on';

      const scrolledToEnd =
        !activity.requiresScrollToEnd
        || (value && typeof value === 'object' && value.scrolledToEnd === true);

      if (activity.required && !acknowledged) {
        result.passed = false;
        result.message = 'This activity must be acknowledged before completing the milestone.';
      } else if (activity.required && !scrolledToEnd) {
        result.passed = false;
        result.message = 'Please scroll to the end before acknowledging this activity.';
      }
      if (acknowledged && scrolledToEnd && activity.required) {
        completedRequired += 1;
      }
    }

    if (activity.type === 'wwcc') {
      const month = Number.parseInt(value?.expiryMonth, 10);
      const year = Number.parseInt(value?.expiryYear, 10);
      const currentYear = new Date().getFullYear();
      const hasFile = Boolean(value?.filePath);
      const maxBytes = Number(activity.maxFileSizeMb || 3) * 1024 * 1024;
      const sizeValid = !value?.fileSize || Number(value.fileSize) <= maxBytes;
      const monthValid = Number.isInteger(month) && month >= 1 && month <= 12;
      const yearValid = Number.isInteger(year) && year >= currentYear;

      if (!hasFile) {
        result.passed = false;
        result.message = 'Please upload your WWCC image or confirmation email screenshot.';
      } else if (!sizeValid) {
        result.passed = false;
        result.message = `WWCC upload must be ${activity.maxFileSizeMb || 3}MB or smaller.`;
      } else if (!monthValid) {
        result.passed = false;
        result.message = 'Please enter a valid WWCC expiry month.';
      } else if (!yearValid) {
        result.passed = false;
        result.message = 'Please enter a valid WWCC expiry year.';
      } else if (activity.required) {
        completedRequired += 1;
      }
    }

    if (activity.type === 'atar_transcript') {
      const hasFile = Boolean(value?.filePath);
      const maxBytes = Number(activity.maxFileSizeMb || 5) * 1024 * 1024;
      const sizeValid = !value?.fileSize || Number(value.fileSize) <= maxBytes;

      if (!hasFile) {
        result.passed = false;
        result.message = 'Please upload your ATAR transcript before continuing.';
      } else if (!sizeValid) {
        result.passed = false;
        result.message = `ATAR transcript upload must be ${activity.maxFileSizeMb || 5}MB or smaller.`;
      } else if (activity.required) {
        completedRequired += 1;
      }
    }

    if (activity.type === 'tfn') {
      const normalizedTfn = String(value?.tfnNumber || value || '').replace(/\s+/g, '').trim();
      const tfnValid = /^\d{9}$/.test(normalizedTfn);

      if (!normalizedTfn) {
        result.passed = false;
        result.message = 'Please enter your Tax File Number (TFN).';
      } else if (!tfnValid) {
        result.passed = false;
        result.message = 'TFN must be exactly 9 digits.';
      } else if (activity.required) {
        completedRequired += 1;
      }
    }

    if (activity.type === 'employment_contract') {
      const acknowledged =
        (value && typeof value === 'object' && value.acknowledged === true)
        || value === true
        || value === 'true'
        || value === 'on';
      const scrolledToEnd =
        !activity.requiresScrollToEnd
        || (value && typeof value === 'object' && value.scrolledToEnd === true);
      const signerName = String(value?.signerName || '').trim();
      const signatureMode = value?.signatureMode === 'typed' ? 'typed' : 'draw';
      const typedSignature = String(value?.typedSignature || '').trim();
      const drawnSignatureDataUrl = String(value?.drawnSignatureDataUrl || '').trim();

      if (activity.required && !scrolledToEnd) {
        result.passed = false;
        result.message = 'Please scroll to the end of the contract before signing.';
      } else if (!signerName) {
        result.passed = false;
        result.message = 'Please enter your full legal name for the contract.';
      } else if (signatureMode === 'typed' && typedSignature.length < 2) {
        result.passed = false;
        result.message = 'Please type your signature to continue.';
      } else if (signatureMode === 'draw' && !drawnSignatureDataUrl.startsWith('data:image/')) {
        result.passed = false;
        result.message = 'Please draw your signature to continue.';
      } else if (activity.required && !acknowledged) {
        result.passed = false;
        result.message = 'Please acknowledge that you have read and accepted the employment contract.';
      } else if (activity.required) {
        completedRequired += 1;
      }
    }

    if (activity.type === 'quiz') {
      const answer = String(value || '').trim();
      const correctAnswer = String(activity.correctAnswer || '').trim();
      quizTotal += 1;

      if (answer && answer.toLowerCase() === correctAnswer.toLowerCase()) {
        quizCorrect += 1;
        if (activity.required) {
          completedRequired += 1;
        }
      } else {
        result.passed = false;
        result.message = 'Please choose the correct answer to continue.';
      }
    }

    if (activity.type === 'reflection') {
      const text = String(value || '').trim();
      const minLength = activity.minLength || 20;
      if (text.length >= minLength) {
        if (activity.required) {
          completedRequired += 1;
        }
      } else {
        result.passed = false;
        result.message = `Please enter at least ${minLength} characters.`;
      }
    }

    activityResults.push(result);
  }

  const passed = activityResults.every((result) => result.passed);

  return {
    passed,
    score: quizTotal ? Math.round((quizCorrect / quizTotal) * 100) : 100,
    completedRequired,
    totalRequired,
    results: activityResults
  };
};

module.exports = {
  parseMilestoneDescription,
  serializeMilestonePayload,
  shapeMilestoneRecord,
  validateMilestoneSubmission
};
