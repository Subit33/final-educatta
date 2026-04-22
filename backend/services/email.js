const nodemailer = require('nodemailer');
const db = require('../config/db');

let transporter;

const isMailConfigured = () => (
  Boolean(process.env.SMTP_HOST)
  && Boolean(process.env.SMTP_PORT)
  && Boolean(process.env.SMTP_USER)
  && Boolean(process.env.SMTP_PASS)
);

const getTransporter = () => {
  if (transporter) return transporter;

  if (!isMailConfigured()) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  return transporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: 'Email service is not configured'
    };
  }

  if (!to || !subject) {
    return {
      sent: false,
      reason: 'Missing required email fields'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  await client.sendMail({
    from,
    to,
    subject,
    text,
    html
  });

  return { sent: true };
};

// ---------------------------------------------------------------------------
// Shared HTML email template helpers
// ---------------------------------------------------------------------------

const buildEmailHtml = ({ eyebrow = 'Educatta', title, bodyHtml, accent = '#2563eb' }) => `
  <div style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
      <div style="padding:18px 24px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">
        <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${accent};font-weight:700;margin-bottom:6px;">${eyebrow}</div>
        <h2 style="margin:0;font-size:22px;line-height:1.25;color:#0f172a;">${title}</h2>
      </div>
      <div style="padding:24px 26px;">
        ${bodyHtml}
        <p style="margin:24px 0 0;font-size:14px;line-height:1.7;color:#475569;">Kind regards,<br/><strong style="color:#0f172a;">The Educatta Team</strong></p>
      </div>
      <div style="padding:14px 26px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
        <p style="margin:0;font-size:11px;color:#94a3b8;">This email was sent by Educatta. Please do not reply to this automated message.</p>
      </div>
    </div>
  </div>
`;

// ---------------------------------------------------------------------------
// Individual email senders
// ---------------------------------------------------------------------------

const sendPasswordResetOtpEmail = async ({ to, otp }) => {
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: 'Email service is not configured'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
      We received a request to reset your Educatta account password. Use the code below to continue.
    </p>
    <div style="margin:0 0 20px;padding:20px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;text-align:center;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0284c7;">One-Time Passcode</p>
      <div style="font-size:36px;font-weight:700;letter-spacing:6px;color:#0f172a;font-family:monospace;">${otp}</div>
      <p style="margin:10px 0 0;font-size:12px;color:#64748b;">Valid for <strong>10 minutes</strong></p>
    </div>
    <div style="padding:12px 14px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;">
      <p style="margin:0;font-size:13px;color:#9a3412;">If you did not request this, you can safely ignore this email. Your account is secure.</p>
    </div>
  `;

  await client.sendMail({
    from,
    to,
    subject: 'Educatta — Password Reset Code',
    text: `Your Educatta password reset OTP is ${otp}. It is valid for 10 minutes. If you did not request this, ignore this email.`,
    html: buildEmailHtml({ eyebrow: 'Educatta Account Security', title: 'Password Reset Request', bodyHtml, accent: '#0284c7' })
  });

  return { sent: true };
};

const sendTeacherInterviewInviteEmail = async ({ to, firstName }) => {
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: 'Email service is not configured'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const safeFirstName = firstName || 'there';
  const introductionUrl = process.env.TEACHER_INTRODUCTION_URL || 'https://www.notion.so/Introduction-to-Educatta-26ddafa4b94381d59076cc2ca1a29bc5?pvs=21';
  const typeformUrl = process.env.TEACHER_TYPEFORM_URL || 'https://www.notion.so/Typeform-submission-26ddafa4b94381bab0d4f71e477b840a?pvs=21';
  const contactEmail = process.env.SUPPORT_EMAIL || 'educattateam@gmail.com';

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Dear ${safeFirstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      Thank you very much for applying for a tutor role at Educatta. We were thoroughly impressed by your application
      and would like to invite you to complete a video interview.
    </p>
    <div style="padding:14px 16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;margin:0 0 20px;">
      <p style="margin:0;font-size:14px;color:#166534;font-weight:700;">Congratulations on progressing to this stage.</p>
    </div>
    <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#0f172a;">Before the interview</p>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#475569;">
      Before we get to know you, we would like you to learn a bit about us:
      <a href="${introductionUrl}" style="color:#2563eb;text-decoration:none;" target="_blank" rel="noopener noreferrer">Introduction to Educatta</a>
    </p>
    <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#0f172a;">Video interview</p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#475569;">
      Film your responses using the <strong>Loom</strong> app and upload them via the Typeform below.
    </p>
    <div style="margin:0 0 20px;text-align:center;">
      <a href="${typeformUrl}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;" target="_blank" rel="noopener noreferrer">Complete Your Submission</a>
    </div>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin:0 0 18px;">
      <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#475569;">Video interview tips</p>
      <ul style="margin:0;padding-left:18px;">
        <li style="font-size:13px;color:#64748b;margin-bottom:4px;">Find a quiet and well-lit space, free from interruptions.</li>
        <li style="font-size:13px;color:#64748b;margin-bottom:4px;">Remove any distracting items from the background.</li>
        <li style="font-size:13px;color:#64748b;margin-bottom:4px;">Ensure your internet connection is stable.</li>
        <li style="font-size:13px;color:#64748b;margin-bottom:4px;">Check that your computer audio and webcam are working.</li>
        <li style="font-size:13px;color:#64748b;">Speak naturally and avoid sticking to a script.</li>
      </ul>
    </div>
    <p style="margin:0 0 6px;font-size:13px;color:#64748b;">
      Please complete your submission within <strong style="color:#0f172a;">48 hours</strong>.
      We will be in touch with an outcome within 2 business days of your submission.
    </p>
    <p style="margin:14px 0 0;font-size:13px;color:#64748b;">
      If you encounter any issues, contact us at
      <a href="mailto:${contactEmail}" style="color:#2563eb;text-decoration:none;">${contactEmail}</a>.
    </p>
  `;

  await client.sendMail({
    from,
    to,
    subject: 'Educatta Tutor Application: Video Interview Invitation',
    text: `Dear ${safeFirstName},\n\nCongratulations on progressing to the video interview stage!\n\nLearn about us: ${introductionUrl}\n\nComplete your Loom video interview here: ${typeformUrl}\n\nPlease complete within 48 hours. We will respond within 2 business days.\n\nContact: ${contactEmail}\n\nKind regards,\nThe Educatta Team`,
    html: buildEmailHtml({ eyebrow: 'Educatta Tutor Application', title: 'Video Interview Invitation', bodyHtml, accent: '#2563eb' })
  });

  return { sent: true };
};

const sendTeacherWelcomeOnboardingEmail = async ({ to, firstName }) => {
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: 'Email service is not configured'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const safeFirstName = firstName || 'there';
  const coordinatorName = process.env.OPERATIONS_COORDINATOR_NAME || 'the Operations Coordinator';
  const tutorPortalUrl = process.env.TEACHER_PORTAL_URL || 'https://educatta.com/teacher/dashboard';

  const stepStyle = 'margin:0 0 14px;padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;';
  const stepNumStyle = 'display:inline-block;width:22px;height:22px;border-radius:50%;background:#2563eb;color:#fff;font-size:12px;font-weight:700;text-align:center;line-height:22px;margin-right:8px;vertical-align:middle;';
  const stepTitleStyle = 'font-size:14px;font-weight:700;color:#0f172a;margin:0 0 6px;';
  const stepBodyStyle = 'font-size:13px;line-height:1.6;color:#64748b;margin:0;';

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Dear ${safeFirstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      My name is ${coordinatorName}, the Operations Coordinator at Educatta.
      We were so impressed by you throughout the recruitment period — we are thrilled to welcome you to the team!
    </p>
    <div style="padding:14px 16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;margin:0 0 20px;">
      <p style="margin:0;font-size:14px;color:#166534;font-weight:700;">Welcome to Educatta. A few steps to complete before you begin tutoring.</p>
    </div>
    <div style="margin:0 0 16px;text-align:center;">
      <a href="${tutorPortalUrl}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;" target="_blank" rel="noopener noreferrer">Access Your Tutor Portal</a>
    </div>
    <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.06em;">Complete these 4 onboarding steps within 5 days</p>
    <div style="${stepStyle}">
      <p style="${stepTitleStyle}"><span style="${stepNumStyle}">1</span>Complete your Educatta training and quiz</p>
      <p style="${stepBodyStyle}">This training introduces Educatta and shows you how to become a fantastic tutor. Complete all modules and pass the quiz before building your profile.</p>
    </div>
    <div style="${stepStyle}">
      <p style="${stepTitleStyle}"><span style="${stepNumStyle}">2</span>Join the Educatta Tutor Community</p>
      <p style="${stepBodyStyle}">We use the community to communicate directly, notify you about student requests, and share important updates. Instructions are inside your training.</p>
    </div>
    <div style="${stepStyle}">
      <p style="${stepTitleStyle}"><span style="${stepNumStyle}">3</span>Build your tutor profile</p>
      <p style="${stepBodyStyle}">Parents and our team use your profile for matching. If the submit button is greyed out, you have not completed every section yet.</p>
    </div>
    <div style="${stepStyle}margin-bottom:0;">
      <p style="${stepTitleStyle}"><span style="${stepNumStyle}">4</span>Fill out documents and preferences</p>
      <p style="${stepBodyStyle}">Select subjects to tutor and upload required documents. Double-check bank details carefully — incorrect information may delay your pay.</p>
    </div>
    <div style="margin:20px 0 0;padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
      <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#0f172a;">After you submit</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        Our team will review your profile, preferences, and documents. If changes are needed, we will email you — please resubmit within two days.
        Once approved, you will begin receiving student requests.
      </p>
    </div>
  `;

  await client.sendMail({
    from,
    to,
    subject: 'Welcome to Educatta — Your Tutor Onboarding Steps',
    text: `Welcome to Educatta!\n\nDear ${safeFirstName},\n\nMy name is ${coordinatorName}. We are thrilled to welcome you to the team!\n\nAccess your tutor portal: ${tutorPortalUrl}\n\nPlease complete these 4 steps within 5 days:\n1. Complete your Educatta training and quiz.\n2. Join the Educatta Tutor Community.\n3. Build your tutor profile.\n4. Fill out documents and preferences.\n\nKind regards,\nThe Educatta Team`,
    html: buildEmailHtml({ eyebrow: 'Educatta Welcome', title: `Welcome aboard, ${safeFirstName}!`, bodyHtml, accent: '#16a34a' })
  });

  return { sent: true };
};

const sendTeacherApplicationApprovedEmail = async ({ to, firstName }) => {
  const safeFirstName = firstName || 'there';
  const tutorPortalUrl = process.env.TEACHER_PORTAL_URL || 'https://educatta.com/teacher/dashboard';

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Hi ${safeFirstName},</p>
    <div style="padding:14px 18px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;margin:0 0 18px;">
      <p style="margin:0;font-size:15px;font-weight:700;color:#166534;">Your tutor application has been approved.</p>
    </div>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#475569;">
      You can now log in to your tutor dashboard and proceed with your onboarding steps. We are excited to have you on the team!
    </p>
    <div style="margin:0 0 16px;text-align:center;">
      <a href="${tutorPortalUrl}" style="display:inline-block;padding:12px 24px;background:#16a34a;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;" target="_blank" rel="noopener noreferrer">Go to Your Dashboard</a>
    </div>
    <p style="margin:0;font-size:13px;color:#64748b;">If you have any questions or encounter any issues, please reply to this email and we will get back to you.</p>
  `;

  return sendEmail({
    to,
    subject: 'Educatta Application Update — Approved',
    text: `Hi ${safeFirstName},\n\nGreat news — your tutor application has been approved!\n\nYou can now log in to your tutor dashboard: ${tutorPortalUrl}\n\nIf you have any questions, please reply to this email.\n\nKind regards,\nThe Educatta Team`,
    html: buildEmailHtml({ eyebrow: 'Educatta Application', title: 'Application Approved', bodyHtml, accent: '#16a34a' })
  });
};

const sendTeacherApplicationRejectedEmail = async ({ to, firstName }) => {
  const safeFirstName = firstName || 'there';
  const contactEmail = process.env.SUPPORT_EMAIL || 'educattateam@gmail.com';

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Hi ${safeFirstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      Thank you sincerely for your interest in tutoring with Educatta and for the time you invested in your application.
    </p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">
      After careful review, we are unfortunately unable to progress your application at this stage.
    </p>
    <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:0 0 18px;">
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
        We appreciate your effort and enthusiasm, and wish you every success in your future endeavours.
      </p>
    </div>
    <p style="margin:0;font-size:13px;color:#64748b;">
      If you have any questions, feel free to reach out at
      <a href="mailto:${contactEmail}" style="color:#2563eb;text-decoration:none;">${contactEmail}</a>.
    </p>
  `;

  return sendEmail({
    to,
    subject: 'Educatta Application Update',
    text: `Hi ${safeFirstName},\n\nThank you for your interest in tutoring with Educatta.\n\nAfter careful review, we are unable to progress your application at this stage. We appreciate your time and wish you all the best.\n\nIf you have questions, contact us at ${contactEmail}.\n\nKind regards,\nThe Educatta Team`,
    html: buildEmailHtml({ eyebrow: 'Educatta Application', title: 'Application Outcome', bodyHtml, accent: '#64748b' })
  });
};

const sendTeacherModuleQuizFailedEmail = async ({
  to,
  firstName,
  passMark = 85,
  maxAttempts = 3,
  finalScore
}) => {
  const safeFirstName = firstName || 'there';
  const safePassMark = Number.isFinite(Number(passMark)) ? Number(passMark) : 85;
  const safeMaxAttempts = Number.isFinite(Number(maxAttempts)) ? Number(maxAttempts) : 3;
  const hasScore = Number.isFinite(Number(finalScore));
  const safeFinalScore = hasScore ? Number(finalScore) : null;
  const supportEmail = process.env.SUPPORT_EMAIL || 'educattateam@gmail.com';
  let templateSubject = '';
  let templateText = '';
  let templateHtml = '';

  try {
    const templateResult = await db.query(
      `
        SELECT setting_key, setting_value
        FROM public.system_settings
        WHERE setting_key IN (
          'onboarding_lockout_email_subject',
          'onboarding_lockout_email_text',
          'onboarding_lockout_email_html'
        )
      `
    );

    const templateMap = templateResult.rows.reduce((accumulator, row) => {
      accumulator[row.setting_key] = String(row.setting_value || '');
      return accumulator;
    }, {});

    templateSubject = templateMap.onboarding_lockout_email_subject || '';
    templateText = templateMap.onboarding_lockout_email_text || '';
    templateHtml = templateMap.onboarding_lockout_email_html || '';
  } catch (templateError) {
    console.warn('Unable to load onboarding lockout email templates:', templateError.message);
  }

  const applyTemplateVars = (content) => {
    if (!content) {
      return '';
    }

    return String(content)
      .replace(/{{\s*firstName\s*}}/g, safeFirstName)
      .replace(/{{\s*passMark\s*}}/g, String(safePassMark))
      .replace(/{{\s*maxAttempts\s*}}/g, String(safeMaxAttempts))
      .replace(/{{\s*finalScore\s*}}/g, hasScore ? String(safeFinalScore) : 'N/A')
      .replace(/{{\s*supportEmail\s*}}/g, supportEmail);
  };

  const customSubject = applyTemplateVars(templateSubject).trim();
  const customText = applyTemplateVars(templateText).trim();
  const customHtml = applyTemplateVars(templateHtml).trim();

  return sendEmail({
    to,
    subject: customSubject || 'Educatta Tutor Application Outcome',
    text: customText || `Hi ${safeFirstName},\n\nThank you for completing the Educatta module training and quiz.\n\nWe are unable to continue your tutor application because the required quiz pass mark was not achieved within the allowed attempts.\n\nSummary:\n- Required pass mark: ${safePassMark}%\n- Maximum attempts: ${safeMaxAttempts}\n${hasScore ? `- Final attempt score: ${safeFinalScore}%\n` : ''}\nYour application has now been closed and your teacher account has been deactivated.\n\nIf you believe this decision was made in error, please contact us at ${supportEmail}.\n\nRegards,\nEducatta Team`,
    html: customHtml || `
      <div style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;">
        <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
          <div style="padding:18px 24px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">
            <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#2563eb;font-weight:700;">Educatta Tutor Application</div>
            <h2 style="margin:8px 0 0;font-size:22px;line-height:1.2;color:#0f172a;">Application Outcome</h2>
          </div>
          <div style="padding:24px;">
            <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Hi ${safeFirstName},</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Thank you for completing the Educatta module training and quiz.</p>
            <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#334155;">We are unable to continue your tutor application because the required quiz pass mark was not achieved within the allowed attempts.</p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin:0 0 18px;">
              <div style="font-size:13px;font-weight:700;color:#475569;margin-bottom:10px;">Assessment summary</div>
              <div style="display:inline-block;margin:0 8px 8px 0;padding:5px 10px;border-radius:999px;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;font-size:12px;font-weight:700;">Pass mark: ${safePassMark}%</div>
              <div style="display:inline-block;margin:0 8px 8px 0;padding:5px 10px;border-radius:999px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;font-weight:700;">Attempts allowed: ${safeMaxAttempts}</div>
              ${hasScore ? `<div style="display:inline-block;margin:0 8px 8px 0;padding:5px 10px;border-radius:999px;background:#fff1f2;border:1px solid #fecdd3;color:#9f1239;font-size:12px;font-weight:700;">Final score: ${safeFinalScore}%</div>` : ''}
            </div>
            <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:12px;padding:12px 14px;margin:0 0 18px;">
              <p style="margin:0;font-size:14px;line-height:1.6;color:#9f1239;">Your application has now been closed and your teacher account has been deactivated.</p>
            </div>
            <p style="margin:0 0 8px;font-size:14px;line-height:1.7;color:#475569;">
              If you believe this decision was made in error, please contact us at
              <a href="mailto:${supportEmail}" style="color:#2563eb;text-decoration:none;">${supportEmail}</a>.
            </p>
            <p style="margin:14px 0 0;font-size:14px;line-height:1.7;color:#475569;">Regards,<br/><strong style="color:#0f172a;">Educatta Team</strong></p>
          </div>
        </div>
      </div>
    `
  });
};

const sendTeacherApplicationReceivedEmail = async ({ to, firstName }) => {
  const client = getTransporter();

  if (!client) {
    return { sent: false, reason: 'Email service is not configured' };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const safeFirstName = firstName || 'there';
  const contactEmail = process.env.SUPPORT_EMAIL || 'educattateam@gmail.com';

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Dear ${safeFirstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      Thank you for applying for a tutor role at Educatta. We have received your application and our team will review it shortly.
    </p>
    <div style="padding:14px 16px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;margin:0 0 20px;">
      <p style="margin:0;font-size:14px;color:#0369a1;font-weight:700;">We will be in touch with an update as soon as possible.</p>
    </div>
    <p style="margin:0 0 6px;font-size:14px;line-height:1.7;color:#475569;">
      If you have any questions in the meantime, feel free to reach out to us at
      <a href="mailto:${contactEmail}" style="color:#2563eb;text-decoration:none;">${contactEmail}</a>.
    </p>
  `;

  await client.sendMail({
    from,
    to,
    subject: 'Educatta Tutor Application: We Have Received Your Application',
    text: `Dear ${safeFirstName},\n\nThank you for applying for a tutor role at Educatta. We have received your application and our team will review it shortly. We will be in touch with an update as soon as possible.\n\nIf you have any questions, contact us at ${contactEmail}.\n\nKind regards,\nThe Educatta Team`,
    html: buildEmailHtml({ eyebrow: 'Educatta Tutor Application', title: 'Application Received', bodyHtml, accent: '#0284c7' })
  });

  return { sent: true };
};

const buildTeacherInPersonInterviewBookingEmail = ({ firstName, bookingUrl }) => {
  const safeFirstName = firstName || 'there';
  const resolvedBookingUrl = bookingUrl
    || process.env.TEACHER_INTERVIEW_BOOKING_URL
    || (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL.replace(/\/$/, '')}/teacher/book-interview` : null)
    || 'https://educatta.com/teacher/book-interview';

  const subject = 'Educatta Tutor Application: Book Your In-Person Interview';
  const text = `Hi ${safeFirstName},\n\nThank you again for your application to tutor with Educatta.\n\nYour application has progressed to the next stage. Please book your in-person interview using the link below:\n${resolvedBookingUrl}\n\nPlease book your interview within 48 hours.\n\nIf you need assistance, reply to this email and our team will help.\n\nKind regards,\nEducatta Team`;
  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Hi ${safeFirstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      Thank you again for your application to tutor with Educatta.
    </p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      Your application has progressed to the next stage. Please book your <strong>in-person interview</strong> using the button below.
    </p>
    <div style="margin:0 0 16px;text-align:center;">
      <a href="${resolvedBookingUrl}" style="display:inline-block;padding:12px 24px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;" target="_blank" rel="noopener noreferrer">Book In-Person Interview</a>
    </div>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.7;color:#475569;">Please book your interview within <strong>48 hours</strong>.</p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.7;color:#475569;">If the button does not work, use this link: <a href="${resolvedBookingUrl}" style="color:#2563eb;text-decoration:none;" target="_blank" rel="noopener noreferrer">${resolvedBookingUrl}</a></p>
    <p style="margin:0;font-size:14px;line-height:1.7;color:#475569;">If you need assistance, simply reply to this email and our team will help.</p>
  `;

  return {
    subject,
    text,
    html: buildEmailHtml({
      eyebrow: 'Educatta Tutor Application',
      title: 'Book Your In-Person Interview',
      bodyHtml,
      accent: '#0f766e'
    })
  };
};

const buildTeacherMilestoneRedoEmail = ({ firstName, milestoneTitle, note, dashboardUrl }) => {
  const safeFirstName = firstName || 'there';
  const safeMilestoneTitle = milestoneTitle || 'your milestone';
  const safeDashboardUrl = dashboardUrl
    || process.env.TEACHER_PORTAL_URL
    || (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL.replace(/\/$/, '')}/teacher/dashboard` : null)
    || 'https://educatta.com/teacher/dashboard';
  const safeNote = String(note || '').trim();

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">Hi ${safeFirstName},</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">
      One of your onboarding milestones has been reviewed and needs to be updated before your onboarding can continue.
    </p>
    <div style="padding:14px 16px;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;margin:0 0 18px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#c2410c;">Milestone To Review</p>
      <p style="margin:0;font-size:16px;font-weight:700;color:#9a3412;">${safeMilestoneTitle}</p>
    </div>
    ${safeNote ? `
      <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin:0 0 18px;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#475569;">Admin Review Note</p>
        <p style="margin:0;font-size:14px;line-height:1.7;color:#475569;">${safeNote}</p>
      </div>
    ` : ''}
    <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#475569;">
      Please log in to your teacher dashboard, open this milestone, make the required updates, and resubmit it for review.
    </p>
    <div style="margin:0 0 18px;text-align:center;">
      <a href="${safeDashboardUrl}" style="display:inline-block;padding:12px 24px;background:#ea580c;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;" target="_blank" rel="noopener noreferrer">Open Teacher Dashboard</a>
    </div>
    <p style="margin:0;font-size:13px;color:#64748b;">Once you resubmit the milestone, our team will review it again.</p>
  `;

  return {
    subject: `Educatta milestone review: ${safeMilestoneTitle}`,
    text: `Hi ${safeFirstName},\n\nYour milestone "${safeMilestoneTitle}" needs to be updated before onboarding can continue.${safeNote ? `\n\nAdmin review note: ${safeNote}` : ''}\n\nPlease log in to your teacher dashboard and resubmit it: ${safeDashboardUrl}\n\nKind regards,\nThe Educatta Team`,
    html: buildEmailHtml({
      eyebrow: 'Educatta Milestone Review',
      title: 'Milestone Update Required',
      bodyHtml,
      accent: '#ea580c'
    })
  };
};

module.exports = {
  sendEmail,
  sendPasswordResetOtpEmail,
  sendTeacherApplicationReceivedEmail,
  buildTeacherInPersonInterviewBookingEmail,
  buildTeacherMilestoneRedoEmail,
  sendTeacherInterviewInviteEmail,
  sendTeacherWelcomeOnboardingEmail,
  sendTeacherApplicationApprovedEmail,
  sendTeacherApplicationRejectedEmail,
  sendTeacherModuleQuizFailedEmail,
  isMailConfigured
};
