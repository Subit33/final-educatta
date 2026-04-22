const db = require('../config/db');
const { serializeMilestonePayload } = require('./milestoneContent');

const FIXED_TEACHER_MILESTONES = [
  {
    title: 'Working With Children Check',
    summary: 'Verify that you hold an active Working With Children Check by uploading your WWCC evidence and expiry details.',
    category: 'Compliance',
    order_index: 1,
    estimated_minutes: 10,
    is_active: true,
    activities: [
      {
        id: 'wwcc-requirement-1',
        type: 'wwcc',
        title: 'Working With Children Check',
        prompt: 'You must have a valid Working With Children Check (WWCC). Please fill out the details below to verify that you hold an active WWCC by uploading a photo of your WWCC or a screenshot of your WWCC confirmation email.',
        helperText: 'You must renew your WWCC before expiry to continue tutoring.',
        required: true,
        url: 'https://www.workingwithchildren.vic.gov.au/individuals/applicants/how-to-get-a-check',
        buttonLabel: 'Find out more information here',
        expiryMonthLabel: 'Month',
        expiryYearLabel: 'Year',
        saveButtonLabel: 'Save',
        maxFileSizeMb: 3
      }
    ]
  },
  {
    title: 'Employment Contract',
    summary: 'Read and acknowledge the employment contract before continuing onboarding.',
    category: 'Compliance',
    order_index: 2,
    estimated_minutes: 15,
    is_active: true,
    activities: [
      {
        id: 'employment-contract-read-1',
        type: 'employment_contract',
        title: 'Employment Contract',
        prompt: 'Please read the employment contract carefully. You must scroll to the bottom before you can acknowledge it.',
        helperText: 'Review the contract in full, then confirm that you have read and accepted it.',
        required: true,
        requiresScrollToEnd: true,
        scrollContent: `EDUCATTA EMPLOYMENT CONTRACT\n\n1. Engagement\nThis contract outlines the terms of your engagement with Educatta as a tutor.\n\n2. Role Responsibilities\nYou are expected to deliver tutoring services professionally, prepare adequately for sessions, and follow Educatta policies and procedures.\n\n3. Availability and Scheduling\nYou agree to maintain accurate availability and communicate promptly regarding scheduling changes or conflicts.\n\n4. Conduct and Professional Standards\nYou must uphold a professional standard of behaviour with students, parents, guardians, and Educatta staff at all times.\n\n5. Child Safety and Compliance\nYou must maintain all required compliance documentation and follow child safety obligations throughout your engagement.\n\n6. Confidentiality\nYou must keep confidential all student, family, and company information obtained through your work with Educatta.\n\n7. Payment and Administration\nYou are responsible for providing accurate information required for payroll, taxation, and onboarding administration.\n\n8. Policies and Procedures\nYou agree to comply with Educatta policies, operational guidelines, and any reasonable updates communicated to you.\n\n9. Termination\nEducatta may suspend or terminate engagement where there is non-compliance, misconduct, or other legitimate operational or legal reasons.\n\n10. Acknowledgement\nBy checking the acknowledgement box, you confirm that you have read, understood, and accepted this employment contract.`,
        checkboxLabel: 'I have read and accepted the employment contract',
        signatureNameLabel: 'Full legal name',
        signatureModeLabel: 'Choose signature method',
        typedSignatureLabel: 'Type your signature',
        drawnSignatureLabel: 'Draw your signature',
        clearSignatureLabel: 'Clear signature',
        downloadLabel: 'Download signed contract'
      }
    ]
  },
  {
    title: "T&C's and Privacy Policy",
    summary: 'Read the Terms and Conditions and Privacy Policy in full before continuing onboarding.',
    category: 'Compliance',
    order_index: 3,
    estimated_minutes: 15,
    is_active: true,
    activities: [
      {
        id: 'terms-privacy-read-1',
        type: 'task',
        title: "T&C's and Privacy Policy",
        prompt: "Please read the Terms and Conditions and Privacy Policy. You must scroll to the bottom before you can tick this as read.",
        helperText: 'Scroll to the end of the document, then confirm that you have read and accepted it.',
        required: true,
        requiresScrollToEnd: true,
        scrollContent: `EDUCATTA TERMS AND CONDITIONS\n\n1. Tutor Engagement\nYou agree to provide tutoring services professionally, respectfully, and in alignment with Educatta standards.\n\n2. Child Safety and Conduct\nYou must maintain appropriate boundaries at all times and comply with all child safety obligations, including mandatory reporting requirements where applicable.\n\n3. Session Preparation and Delivery\nYou are responsible for preparing for each session, arriving on time, and delivering tutoring that aligns with the student's learning plan.\n\n4. Communication\nAll student-related communication should be professional, timely, and, where required, through approved Educatta channels.\n\n5. Confidentiality\nYou must keep student information, family details, and internal Educatta materials confidential and secure.\n\n6. Payments and Administration\nYou agree to submit required onboarding, finance, and profile information accurately and on time so that payment processing and tutor activation are not delayed.\n\n7. Platform and Resource Use\nEducatta systems and resources must be used only for approved educational purposes. Unauthorized copying, sharing, or misuse is prohibited.\n\n8. Compliance\nYou agree to maintain all required checks and documentation, including keeping expiry-based credentials current.\n\n9. Changes and Updates\nEducatta may update policies from time to time. Continued engagement may require your acceptance of revised terms.\n\n10. Acknowledgement\nBy checking the acknowledgement box, you confirm you have read and understood these terms and agree to comply with them.\n\nPRIVACY POLICY SUMMARY\n\nA. Information We Collect\nWe may collect contact details, profile information, interview details, onboarding submissions, and tutoring-related activity information.\n\nB. How We Use Information\nInformation is used to manage tutor onboarding, compliance, scheduling, communication, and service quality.\n\nC. Information Sharing\nInformation is shared only where needed for Educatta operations, legal compliance, or approved service delivery.\n\nD. Data Security\nEducatta takes reasonable administrative and technical steps to protect personal information from unauthorized access or misuse.\n\nE. Retention\nInformation is retained for operational, legal, and compliance purposes and then managed according to retention obligations.\n\nF. Your Responsibilities\nYou must keep your own account secure and ensure any uploaded documents are accurate, current, and lawful to provide.\n\nG. Contact\nIf you have questions about these Terms or Privacy commitments, contact the Educatta team before accepting.`,
        checkboxLabel: "I have read and accepted the Terms and Conditions and Privacy Policy"
      }
    ]
  },
  {
    title: 'Upload ATAR Transcript',
    summary: 'Upload your ATAR transcript so Educatta can verify academic eligibility.',
    category: 'Compliance',
    order_index: 4,
    estimated_minutes: 10,
    is_active: true,
    activities: [
      {
        id: 'atar-transcript-upload-1',
        type: 'atar_transcript',
        title: 'Upload ATAR Transcript',
        prompt: 'Please upload your official ATAR transcript for onboarding verification.',
        helperText: 'Accepted formats: PDF, PNG, JPG. Maximum file size: 5MB.',
        required: true,
        uploadLabel: 'Upload your ATAR transcript',
        saveButtonLabel: 'Save',
        maxFileSizeMb: 5
      }
    ]
  },
  {
    title: 'Tax File Number (TFN)',
    summary: 'Provide your TFN so payroll setup can be completed.',
    category: 'Compliance',
    order_index: 5,
    estimated_minutes: 10,
    is_active: true,
    activities: [
      {
        id: 'tfn-submission-1',
        type: 'tfn',
        title: 'Tax File Number (TFN)',
        prompt: 'Please enter your 9-digit Tax File Number (TFN).',
        helperText: 'Your TFN is required for payroll setup and compliance.',
        required: true,
        inputLabel: 'Enter TFN',
        placeholder: 'e.g. 123 456 789',
        saveButtonLabel: 'Save TFN'
      }
    ]
  }
];

const syncFixedTeacherMilestones = async () => {
  await db.query('BEGIN');

  try {
    const activeIds = [];

    for (const milestone of FIXED_TEACHER_MILESTONES) {
      const serializedDescription = serializeMilestonePayload(milestone);

      const existingResult = await db.query(
        `
          SELECT id
          FROM public.milestones
          WHERE LOWER(title) = LOWER($1)
          ORDER BY id ASC
          LIMIT 1
        `,
        [milestone.title]
      );

      if (existingResult.rows.length > 0) {
        const milestoneId = existingResult.rows[0].id;

        await db.query(
          `
            UPDATE public.milestones
            SET description = $1,
                order_index = $2,
                is_active = true
            WHERE id = $3
          `,
          [serializedDescription, milestone.order_index, milestoneId]
        );

        await db.query(
          `
            UPDATE public.milestones
            SET is_active = false
            WHERE LOWER(title) = LOWER($1) AND id <> $2
          `,
          [milestone.title, milestoneId]
        );

        activeIds.push(milestoneId);
      } else {
        const insertResult = await db.query(
          `
            INSERT INTO public.milestones (title, description, order_index, is_active)
            VALUES ($1, $2, $3, true)
            RETURNING id
          `,
          [milestone.title, serializedDescription, milestone.order_index]
        );

        activeIds.push(insertResult.rows[0].id);
      }
    }

    await db.query(
      `
        UPDATE public.milestones
        SET is_active = false
        WHERE is_active = true
          AND NOT (id = ANY($1::int[]))
      `,
      [activeIds]
    );

    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
};

module.exports = {
  FIXED_TEACHER_MILESTONES,
  syncFixedTeacherMilestones
};
