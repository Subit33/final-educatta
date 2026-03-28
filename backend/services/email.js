const nodemailer = require('nodemailer');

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

const sendPasswordResetOtpEmail = async ({ to, otp }) => {
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: 'Email service is not configured'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  await client.sendMail({
    from,
    to,
    subject: 'Educatta Password Reset OTP',
    text: `Your Educatta password reset OTP is ${otp}. It is valid for 10 minutes. If you did not request this, ignore this email.`,
    html: `<p>Your Educatta password reset OTP is:</p><h2 style="letter-spacing:2px;">${otp}</h2><p>This code is valid for <strong>10 minutes</strong>.</p><p>If you did not request this, you can ignore this email.</p>`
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

  await client.sendMail({
    from,
    to,
    subject: 'Educatta Tutor Application: Next Step Video Interview',
    text: `Dear ${safeFirstName},\n\nThank you very much for applying for a tutor role at Educatta!\nWe were thoroughly impressed by your application, and would like to invite you to complete a video interview.\nCongratulations on progressing to this stage.\n\nBefore we get to know you, we'd like you to learn a bit about us:\n${introductionUrl}\n\nLoom interview\n\nThe next step in the application process is a video interview, consisting of a few short questions. You will film your responses using the Loom app, and upload them to the attached Typeform.\n\nTo get started, please complete your submission here:\n${typeformUrl}\n\nHelpful video interview tips:\n- Find a quiet and well-lit space, free from interruptions.\n- Remove any distracting items from the background.\n- Ensure your internet connection is stable.\n- Check that your computer audio and webcam are working.\n- Speak naturally and avoid sticking to a script.\n\nTimeline and questions\nPlease ensure to complete this within 48 hours. We will be in touch with an outcome within 2 days once you complete.\n\nIf you encounter any issues, please contact us at educattateam@gmail.com.\n\nKind regards,\nThe Educatta Team`,
    html: `
      <p>Dear ${safeFirstName},</p>
      <p>Thank you very much for applying for a tutor role at Educatta!</p>
      <p>
        We were thoroughly impressed by your application, and would like to invite you to complete a video interview.
        Congratulations on progressing to this stage.
      </p>
      <p>
        Before we get to know you, we'd like you to learn a bit about us:
        <a href="${introductionUrl}" target="_blank" rel="noopener noreferrer">Introduction to Educatta</a>.
      </p>
      <h3>Loom interview</h3>
      <p>
        The next step in the application process is a video interview, consisting of a few short questions.
        You will film your responses using the Loom app and upload them to the Typeform.
      </p>
      <p>
        To get started, please complete your submission here:
        <a href="${typeformUrl}" target="_blank" rel="noopener noreferrer">Typeform submission</a>.
      </p>
      <h3>Helpful video interview tips</h3>
      <ul>
        <li>Find a quiet and well-lit space, free from interruptions.</li>
        <li>Remove any distracting items from the background.</li>
        <li>Ensure your internet connection is stable.</li>
        <li>Check that your computer audio and webcam are working.</li>
        <li>Speak naturally and avoid sticking to a script.</li>
      </ul>
      <h3>Timeline and questions</h3>
      <p>
        Please ensure to complete this within <strong>48 hours</strong>.
        We will be in touch with an outcome within 2 days once you complete.
      </p>
      <p>If you encounter any issues, contact us at educattateam@gmail.com.</p>
      <p>Kind regards,<br/><strong>The Educatta Team</strong></p>
    `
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

  await client.sendMail({
    from,
    to,
    subject: 'Welcome to Educatta: Tutor Onboarding Steps',
    text: `Welcome to Educatta!\n\nDear ${safeFirstName},\n\nMy name is ${coordinatorName}; I am the Operations Coordinator at Educatta.\n\nWe were so impressed by you throughout the recruitment period, and we are thrilled to invite you to join Educatta as a tutor!\n\nBefore you can start tutoring, there are a few onboarding processes to complete.\n\nOnboarding\n\nYou can now access your Educatta tutor portal here:\n${tutorPortalUrl}\n\nPlease complete all the following steps over the next five days.\n\n1. Complete all your Educatta training and quiz\nThis tutor training will provide an introduction to Educatta and show you how our software works and how to become a fantastic tutor and maximise your earnings. Please ensure you complete all of the tutor training modules and pass the training quiz prior to building your profile.\n\n2. Join the Educatta Tutor Community\nWe use the tutor community to communicate with you directly, inform you about new student requests you receive and share important announcements and product updates. The information regarding how to join the community is available in your tutor training.\n\n3. Build your tutor profile\nYour profile is shown to parents interested in engaging you as a tutor, and helps our Learning Advisor team make great student-tutor matches. In the tutor training, there are a number of tips on how to build an excellent tutor profile. If the 'submit for review' button is greyed out, it means you haven't added information to every section.\n\n4. Fill out the documents and preference section\nThis is where you will select which subjects you want to tutor and where you will add the necessary information and documents that are required before you can start tutoring on Educatta. When you add your bank details, please triple-check that the details are correct. Any incorrect information can result in us sending your pay to the wrong account.\n\nOnce these steps are complete:\nA member of our team will review your profile, preferences and docs. If our team requires you to make any changes, you will receive an email from us. You will then need to edit the relevant sections and resubmit within two days of when the changes are requested.\n\nOnce the profile, preferences and docs are approved, you will start receiving student requests. Please note that it can take several weeks to receive your first student request, as the demand for tutoring services varies throughout the year.\n\nFor all other questions or concerns, please refer to the Tutor Community.\n\nOnce again, congratulations and welcome to Educatta. We are all very excited to work with you!\n\nKind regards,\nThe Educatta Team`,
    html: `
      <h2>Welcome to Educatta!</h2>
      <p>Dear ${safeFirstName},</p>
      <p>
        My name is ${coordinatorName}; I am the Operations Coordinator at Educatta.
      </p>
      <p>
        We were so impressed by you throughout the recruitment period,
        and we are thrilled to invite you to join Educatta as a tutor.
      </p>
      <p>
        Before you can start tutoring, there are a few onboarding processes to complete.
      </p>
      <p>
        You can now access your tutor portal
        <a href="${tutorPortalUrl}" target="_blank" rel="noopener noreferrer">here</a>.
        Please complete all the following steps over the next five days.
      </p>
      <h3>Onboarding</h3>
      <ol>
        <li>
          <strong>Complete all your Educatta training and quiz</strong>
          <p>
            This tutor training will provide an introduction to Educatta and show you how our software works
            and how to become a fantastic tutor and maximise your earnings. Please ensure you complete all
            of the tutor training modules and pass the training quiz prior to building your profile.
          </p>
        </li>
        <li>
          <strong>Join the Educatta Tutor Community</strong>
          <p>
            We use the tutor community to communicate with you directly, inform you about new student requests
            you receive and share important announcements and product updates. The information regarding how to
            join the community is available in your tutor training.
          </p>
        </li>
        <li>
          <strong>Build your tutor profile</strong>
          <p>
            Your profile is shown to parents interested in engaging you as a tutor, and helps our Learning
            Advisor team make great student-tutor matches. In the tutor training, there are a number of tips on
            how to build an excellent tutor profile. If the submit for review button is greyed out, it means you
            have not added information to every section.
          </p>
        </li>
        <li>
          <strong>Fill out the documents and preference section</strong>
          <p>
            This is where you will select which subjects you want to tutor and where you will add the necessary
            information and documents that are required before you can start tutoring on Educatta. When you add
            your bank details, please triple-check that the details are correct. Any incorrect information can
            result in us sending your pay to the wrong account.
          </p>
        </li>
      </ol>
      <p><strong>Once these steps are complete:</strong></p>
      <p>
        A member of our team will review your profile, preferences and docs. If our team requires you to make
        any changes, you will receive an email from us. You will then need to edit the relevant sections and
        resubmit within two days of when the changes are requested.
      </p>
      <p>
        Once the profile, preferences and docs are approved, you will start receiving student requests.
        Please note that it can take several weeks to receive your first student request, as the demand for
        tutoring services varies throughout the year.
      </p>
      <p>
        For all other questions or concerns, please refer to the Tutor Community.
      </p>
      <p>
        Once again, congratulations and welcome to Educatta. We are all very excited to work with you.
      </p>
      <p>Kind regards,<br/><strong>The Educatta Team</strong></p>
    `
  });

  return { sent: true };
};

const sendTeacherApplicationApprovedEmail = async ({ to, firstName }) => {
  const safeFirstName = firstName || 'there';

  return sendEmail({
    to,
    subject: 'Educatta Application Update: Approved',
    text: `Hi ${safeFirstName},\n\nGreat news - your tutor application has been approved.\n\nYou can now log in and continue with your onboarding steps from your tutor dashboard.\n\nIf you have any issues, please reply to this email.\n\nRegards,\nEducatta Team`,
    html: `
      <p>Hi ${safeFirstName},</p>
      <p><strong>Great news:</strong> your tutor application has been approved.</p>
      <p>You can now log in and continue with your onboarding steps from your tutor dashboard.</p>
      <p>If you have any issues, please reply to this email.</p>
      <p>Regards,<br/><strong>Educatta Team</strong></p>
    `
  });
};

const sendTeacherApplicationRejectedEmail = async ({ to, firstName }) => {
  const safeFirstName = firstName || 'there';

  return sendEmail({
    to,
    subject: 'Educatta Application Update',
    text: `Hi ${safeFirstName},\n\nThank you for your interest in tutoring with Educatta.\n\nAfter review, we are unable to progress your application at this stage.\n\nWe appreciate your time and effort, and we wish you all the best.\n\nRegards,\nEducatta Team`,
    html: `
      <p>Hi ${safeFirstName},</p>
      <p>Thank you for your interest in tutoring with Educatta.</p>
      <p>After review, we are unable to progress your application at this stage.</p>
      <p>We appreciate your time and effort, and we wish you all the best.</p>
      <p>Regards,<br/><strong>Educatta Team</strong></p>
    `
  });
};

module.exports = {
  sendEmail,
  sendPasswordResetOtpEmail,
  sendTeacherInterviewInviteEmail,
  sendTeacherWelcomeOnboardingEmail,
  sendTeacherApplicationApprovedEmail,
  sendTeacherApplicationRejectedEmail,
  isMailConfigured
};
