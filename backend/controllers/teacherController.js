const db = require('../config/db');
const CalendlyService = require('../services/calendly');
const {
  createInAppNotification,
  sendUserEmailNotification
} = require('../services/notificationService');
const {
  buildTeacherInPersonInterviewBookingEmail,
  sendTeacherModuleQuizFailedEmail
} = require('../services/email');
const {
  shapeMilestoneRecord,
  validateMilestoneSubmission
} = require('../utils/milestoneContent');
const {
  buildTeacherInterviewBookingProgressNotification
} = require('../utils/teacherApplicationNotifications');
const { syncFixedTeacherMilestones } = require('../utils/defaultTeacherMilestones');
const {
  ensureTeacherMilestoneSubmissionsTable,
  saveWwccSubmission,
  saveAtarSubmission,
  saveTfnSubmission,
  saveEmploymentContractSubmission
} = require('../utils/teacherMilestoneSubmissions');
const {
  ensureTeacherModuleQuizColumns,
  getModuleQuizConfig,
  getPublicModuleQuizQuestions,
  gradeModuleQuiz
} = require('../utils/moduleQuiz');
const {
  ensureTeacherMilestoneProgressReviewColumns
} = require('../utils/teacherMilestoneProgress');

const notifyTeacherToBookInPersonInterview = async ({ userId, email, firstName }) => {
  if (!userId || !email) return;

  const progressNotification = buildTeacherInterviewBookingProgressNotification();
  const interviewBookingEmail = buildTeacherInPersonInterviewBookingEmail({ firstName });

  await createInAppNotification({
    userId,
    title: progressNotification.title,
    message: progressNotification.message,
    type: progressNotification.type
  });

  await sendUserEmailNotification({
    userId,
    to: email,
    systemSettingKey: 'email_notifications',
    userPreferenceKey: 'email_notifications',
    subject: interviewBookingEmail.subject,
    text: interviewBookingEmail.text,
    html: interviewBookingEmail.html
  });
};

const getTeacherProfile = async (req, res) => {
  try {
    await syncFixedTeacherMilestones();
    await ensureTeacherMilestoneSubmissionsTable();
    await ensureTeacherMilestoneProgressReviewColumns();
    await ensureTeacherModuleQuizColumns();
    const quizConfig = await getModuleQuizConfig();

    const userId = req.user.id;
    
    // Get teacher details with all fields
    const teacherQuery = `
      SELECT t.*, u.first_name, u.last_name, u.email, u.status as user_status, u.profile_picture
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.user_id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacher = teacherResult.rows[0];
    
    // Get the latest interview status with all fields
    const interviewQuery = `
      SELECT status, start_time, end_time, event_uri
      FROM public.teacher_interviews
      WHERE teacher_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;
    
    const interviewResult = await db.query(interviewQuery, [teacher.id]);
    const interview = interviewResult.rows[0] || {};
    
    // Get milestone progress
    const milestoneQuery = `
      SELECT m.*, tmp.is_completed, tmp.completed_at
         , tmp.admin_redo_required, tmp.admin_review_note, tmp.admin_reviewed_at
      FROM public.milestones m
      LEFT JOIN public.teacher_milestone_progress tmp ON m.id = tmp.milestone_id AND tmp.teacher_id = $1
      WHERE m.is_active = true
      ORDER BY m.order_index
    `;
    
    const milestoneResult = await db.query(milestoneQuery, [teacher.id]);
    const milestones = milestoneResult.rows.map((milestone) => shapeMilestoneRecord(milestone, { includeAnswers: false }));
    
    // Calculate completed milestones
    const completedMilestones = milestones.filter(m => m.is_completed).length;
    
    // Update milestones_completed in teachers table
    await db.query(
      'UPDATE public.teachers SET milestones_completed = $1 WHERE id = $2',
      [completedMilestones, teacher.id]
    );
    
    // Determine interview status and update teacher record if needed
    let interviewStatus = interview.status || 'pending';
    let interviewScheduled = false;
    let interviewCompleted = false;
    let resolvedApplicationStatus = teacher.application_status || 'pending';
    
    const isTerminalStatus = ['active', 'rejected'].includes(String(teacher.application_status || '').toLowerCase());

    if (!isTerminalStatus) {
      if (interviewStatus === 'scheduled') {
        interviewScheduled = true;
        resolvedApplicationStatus = 'interview_scheduled';
      } else if (interviewStatus === 'completed' || interviewStatus === 'approved') {
        interviewCompleted = true;
        interviewScheduled = true; // Set this to true for approved interviews as well
        resolvedApplicationStatus = 'interview_completed';
      }
    } else {
      interviewScheduled = Boolean(teacher.interview_scheduled);
      interviewCompleted = Boolean(teacher.interview_completed);
    }
    
    // Update teacher record with interview status
    await db.query(
      `
        UPDATE public.teachers
        SET interview_scheduled = $1,
            interview_completed = $2,
            application_status = $3,
            updated_at = NOW()
        WHERE id = $4
      `,
      [interviewScheduled, interviewCompleted, resolvedApplicationStatus, teacher.id]
    );
    
    // Combine teacher, interview, and milestone data
    const response = {
      ...teacher,
      interview_status: interviewStatus,
      interview_time: interview.start_time,
      end_time: interview.end_time,
      event_uri: interview.event_uri,
      interview_scheduled: interviewScheduled,
      interview_completed: interviewCompleted,
      application_status: resolvedApplicationStatus,
      milestones,
      milestones_completed: completedMilestones,
      all_milestones_completed: completedMilestones === milestones.length,
      module_quiz_passed: Boolean(teacher.module_quiz_passed),
      module_quiz_attempts: Number(teacher.module_quiz_attempts || 0),
      module_quiz_last_score: teacher.module_quiz_last_score !== null ? Number(teacher.module_quiz_last_score) : null,
      module_quiz_passed_at: teacher.module_quiz_passed_at || null,
      module_quiz_locked: Number(teacher.module_quiz_attempts || 0) >= quizConfig.maxAttempts || resolvedApplicationStatus === 'rejected',
      module_quiz_attempts_remaining: Math.max(0, quizConfig.maxAttempts - Number(teacher.module_quiz_attempts || 0))
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching teacher profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getModuleQuiz = async (req, res) => {
  try {
    await ensureTeacherModuleQuizColumns();
    const quizConfig = await getModuleQuizConfig();

    const userId = req.user.id;
    const teacherResult = await db.query(
      `
        SELECT t.id, t.application_status, t.module_quiz_attempts, t.module_quiz_passed,
               t.module_quiz_last_score, t.module_quiz_locked_at
        FROM public.teachers t
        WHERE t.user_id = $1
        LIMIT 1
      `,
      [userId]
    );

    if (!teacherResult.rows.length) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const teacher = teacherResult.rows[0];
    const attemptsUsed = Number(teacher.module_quiz_attempts || 0);
    const attemptsRemaining = Math.max(0, quizConfig.maxAttempts - attemptsUsed);
    const locked = attemptsUsed >= quizConfig.maxAttempts || teacher.application_status === 'rejected';

    res.json({
      pass_mark: quizConfig.passMark,
      max_attempts: quizConfig.maxAttempts,
      attempts_used: attemptsUsed,
      attempts_remaining: attemptsRemaining,
      passed: Boolean(teacher.module_quiz_passed),
      locked,
      last_score: teacher.module_quiz_last_score !== null ? Number(teacher.module_quiz_last_score) : null,
      questions: await getPublicModuleQuizQuestions()
    });
  } catch (error) {
    console.error('Error fetching module quiz:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const submitModuleQuiz = async (req, res) => {
  try {
    await ensureTeacherModuleQuizColumns();
    const quizConfig = await getModuleQuizConfig();

    const userId = req.user.id;
    const answers = req.body?.answers;

    const teacherResult = await db.query(
      `
        SELECT t.id, t.application_status, t.module_quiz_attempts, t.module_quiz_passed,
               u.id AS user_id, u.first_name, u.email, u.status AS user_status
        FROM public.teachers t
        JOIN public.users u ON u.id = t.user_id
        WHERE t.user_id = $1
        LIMIT 1
      `,
      [userId]
    );

    if (!teacherResult.rows.length) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const teacher = teacherResult.rows[0];
    const attemptsUsed = Number(teacher.module_quiz_attempts || 0);

    if (teacher.module_quiz_passed) {
      return res.json({
        message: 'Module quiz already passed.',
        passed: true,
        already_passed: true,
        attempts_used: attemptsUsed,
        attempts_remaining: Math.max(0, quizConfig.maxAttempts - attemptsUsed)
      });
    }

    if (teacher.application_status === 'rejected' || teacher.user_status !== 'active' || attemptsUsed >= quizConfig.maxAttempts) {
      return res.status(403).json({
        message: 'Quiz access is locked for this account.',
        locked: true
      });
    }

    const grade = await gradeModuleQuiz(answers);
    const nextAttempts = attemptsUsed + 1;

    if (grade.passed) {
      await db.query(
        `
          UPDATE public.teachers
          SET module_quiz_attempts = $1,
              module_quiz_passed = true,
              module_quiz_passed_at = NOW(),
              module_quiz_last_score = $2,
              updated_at = NOW()
          WHERE id = $3
        `,
        [nextAttempts, grade.scorePercent, teacher.id]
      );

      return res.json({
        message: 'Quiz passed successfully.',
        passed: true,
        score_percent: grade.scorePercent,
        correct_answers: grade.correctAnswers,
        total_questions: grade.totalQuestions,
        pass_mark: grade.passMark,
        attempts_used: nextAttempts,
        attempts_remaining: Math.max(0, quizConfig.maxAttempts - nextAttempts)
      });
    }

    const shouldLock = nextAttempts >= quizConfig.maxAttempts;

    if (shouldLock) {
      await db.query(
        `
          UPDATE public.teachers
          SET module_quiz_attempts = $1,
              module_quiz_last_score = $2,
              module_quiz_locked_at = NOW(),
              application_status = 'rejected',
              updated_at = NOW()
          WHERE id = $3
        `,
        [nextAttempts, grade.scorePercent, teacher.id]
      );

      await db.query(
        `
          UPDATE public.users
          SET status = 'inactive',
              updated_at = NOW()
          WHERE id = $1
        `,
        [teacher.user_id]
      );

      sendTeacherModuleQuizFailedEmail({
        to: teacher.email,
        firstName: teacher.first_name,
        passMark: grade.passMark,
        maxAttempts: quizConfig.maxAttempts,
        finalScore: grade.scorePercent
      }).catch((emailError) => {
        console.warn('Failed to send quiz lockout email:', emailError.message);
      });

      return res.status(403).json({
        message: 'You did not achieve the required quiz pass mark in 3 attempts. Your account is now locked.',
        passed: false,
        locked: true,
        score_percent: grade.scorePercent,
        correct_answers: grade.correctAnswers,
        total_questions: grade.totalQuestions,
        pass_mark: grade.passMark,
        attempts_used: nextAttempts,
        attempts_remaining: 0
      });
    }

    await db.query(
      `
        UPDATE public.teachers
        SET module_quiz_attempts = $1,
            module_quiz_last_score = $2,
            updated_at = NOW()
        WHERE id = $3
      `,
      [nextAttempts, grade.scorePercent, teacher.id]
    );

    return res.json({
      message: 'Quiz submitted. Required pass mark not reached yet.',
      passed: false,
      locked: false,
      score_percent: grade.scorePercent,
      correct_answers: grade.correctAnswers,
      total_questions: grade.totalQuestions,
      pass_mark: grade.passMark,
      attempts_used: nextAttempts,
      attempts_remaining: Math.max(0, quizConfig.maxAttempts - nextAttempts)
    });
  } catch (error) {
    console.error('Error submitting module quiz:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const bookInterview = async (req, res) => {
  try {
    const userId = req.user.id;
    const rawEventUri = String(req.body?.eventUri || '').trim();
    
    console.log('Booking interview with eventUri:', rawEventUri || '(missing)');
    
    // Get teacher details
    const teacherQuery = `
      SELECT t.*, u.first_name, u.last_name, u.email
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.user_id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      console.error('Teacher not found for userId:', userId);
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacher = teacherResult.rows[0];
    console.log('Found teacher:', teacher);

    // Only approved teachers can book an interview.
    if (teacher.application_status !== 'approved') {
      return res.status(403).json({
        message: 'Your application must be approved by admin before you can book an interview.'
      });
    }
    
    // Check if teacher already has an interview scheduled
    const existingInterviewQuery = `
      SELECT id FROM public.teacher_interviews
      WHERE teacher_id = $1 AND status IN ('scheduled', 'completed')
      ORDER BY created_at DESC
      LIMIT 1
    `;
    
    const existingInterviewResult = await db.query(existingInterviewQuery, [teacher.id]);
    
    if (existingInterviewResult.rows.length > 0) {
      console.error('Teacher already has an interview scheduled');
      return res.status(400).json({ message: 'You already have an interview scheduled' });
    }

    let eventUri = rawEventUri;

    if (!eventUri) {
      try {
        const activeEvents = await CalendlyService.getActiveEventsForInvitee(teacher.email);
        if (activeEvents.length > 0 && activeEvents[0]?.uri) {
          eventUri = activeEvents[0].uri;
          console.log('Resolved missing eventUri from active Calendly invitee events:', eventUri);
        }
      } catch (fallbackError) {
        console.warn('Could not resolve fallback Calendly event URI:', fallbackError.message);
      }
    }

    if (!eventUri) {
      return res.status(400).json({
        message: 'We could not detect your Calendly booking yet. Please wait a few seconds and try again.'
      });
    }
    
    let eventDetails;
    
    try {
      // Get event details from Calendly
      eventDetails = await CalendlyService.getEventByUri(eventUri);
      console.log('Retrieved event details:', eventDetails);
    } catch (error) {
      console.error('Error getting event details from Calendly, attempting fallback:', error);

      try {
        const activeEvents = await CalendlyService.getActiveEventsForInvitee(teacher.email);
        const matchedEvent = activeEvents.find((item) => item?.uri === eventUri) || activeEvents[0];

        if (matchedEvent?.start_time && matchedEvent?.end_time) {
          eventDetails = {
            start_time: matchedEvent.start_time,
            end_time: matchedEvent.end_time,
            uri: matchedEvent.uri || eventUri
          };
          eventUri = matchedEvent.uri || eventUri;
          console.log('Recovered interview timing from active invitee events:', eventDetails);
        }
      } catch (fallbackError) {
        console.warn('Fallback active event lookup failed:', fallbackError.message);
      }

      if (!eventDetails?.start_time || !eventDetails?.end_time) {
        // Preserve previous behavior: save booking even if Calendly detail fetch is temporarily unavailable.
        const startTime = new Date();
        const endTime = new Date(startTime.getTime() + 30 * 60 * 1000);

        eventDetails = {
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          uri: eventUri
        };
        console.log('Using provisional interview timing fallback:', eventDetails);
      }
    }
    
    // Create interview record - Updated to include uuid
    const interviewQuery = `
      INSERT INTO public.teacher_interviews (uuid, teacher_id, event_uri, start_time, end_time, status)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, 'scheduled') RETURNING *
    `;
    
    const values = [
      teacher.id,
      eventUri,
      eventDetails.start_time,
      eventDetails.end_time
    ];
    
    console.log('Inserting interview with values:', values);
    
    let result;
    try {
      result = await db.query(interviewQuery, values);
      console.log('Interview insert result:', result.rows[0]);
    } catch (dbError) {
      console.error('Database error when inserting interview:', dbError);
      return res.status(500).json({ message: 'Database error: ' + dbError.message });
    }
    
    // Update teacher status
    try {
      await db.query(
        `
          UPDATE public.teachers
          SET interview_scheduled = true,
              interview_completed = false,
              application_status = 'interview_scheduled',
              updated_at = NOW()
          WHERE id = $1
        `,
        [teacher.id]
      );
      console.log('Updated teacher interview_scheduled status');
    } catch (updateError) {
      console.error('Error updating teacher status:', updateError);
      // Continue even if this fails
    }
    
    console.log('Interview booking result:', result.rows[0]);

    // Notify admins about the teacher interview booking
    try {
      const adminUsers = await db.query(
        `SELECT id FROM public.users WHERE role = 'admin' AND status = 'active'`
      );
      const interviewDate = new Date(eventDetails.start_time).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      await Promise.all(adminUsers.rows.map(admin =>
        createInAppNotification({
          userId: admin.id,
          title: 'Teacher interview scheduled',
          message: `${teacher.first_name} ${teacher.last_name} has booked their in-person interview for ${interviewDate}.`,
          type: 'info'
        })
      ));
    } catch (notifError) {
      console.warn(`Failed to send admin notifications for teacher interview booking:`, notifError.message);
    }

    res.status(201).json({
      message: 'Interview booked successfully',
      interview: {
        ...result.rows[0],
        end_time: eventDetails.end_time // Ensure end_time is included
      }
    });
  } catch (error) {
    console.error('Error booking interview:', error);
    res.status(500).json({ message: 'Failed to book interview: ' + error.message });
  }
};

const cancelTeacherInterview = async (req, res) => {
  try {
    const userId = req.user.id;
    const reason = String(req.body?.reason || '').trim();
    const action = String(req.body?.action || 'cancel').toLowerCase();

    const teacherResult = await db.query(
      `
        SELECT t.id, t.application_status, u.email, u.first_name
        FROM public.teachers t
        JOIN public.users u ON t.user_id = u.id
        WHERE t.user_id = $1
        LIMIT 1
      `,
      [userId]
    );

    if (!teacherResult.rows.length) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const teacherId = teacherResult.rows[0].id;

    const latestInterviewResult = await db.query(
      `
        SELECT id, status
        FROM public.teacher_interviews
        WHERE teacher_id = $1
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [teacherId]
    );

    if (!latestInterviewResult.rows.length) {
      return res.status(404).json({ message: 'No interview found to cancel.' });
    }

    const latestInterview = latestInterviewResult.rows[0];
    if (latestInterview.status !== 'scheduled') {
      return res.status(400).json({ message: 'Only scheduled interviews can be cancelled or rescheduled.' });
    }

    const cancelledStatus = action === 'reschedule' ? 'rescheduled' : 'cancelled';

    await db.query(
      `
        UPDATE public.teacher_interviews
        SET status = $1,
            updated_at = NOW()
        WHERE id = $2
      `,
      [cancelledStatus, latestInterview.id]
    );

    await db.query(
      `
        UPDATE public.teachers
        SET interview_scheduled = false,
            interview_completed = false,
            application_status = 'approved',
            updated_at = NOW()
        WHERE id = $1
      `,
      [teacherId]
    );

    try {
      await notifyTeacherToBookInPersonInterview({
        userId,
        email: teacherResult.rows[0].email,
        firstName: teacherResult.rows[0].first_name
      });
    } catch (notificationError) {
      console.warn('Teacher cancel interview notification issue:', notificationError.message);
    }

    res.json({
      message: action === 'reschedule'
        ? 'Interview cancelled. Please select a new interview slot.'
        : 'Interview cancelled successfully.',
      interviewId: latestInterview.id,
      status: cancelledStatus,
      reason: reason || null
    });
  } catch (error) {
    console.error('Error cancelling teacher interview:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Calendly webhook — handles invitee.created and invitee.canceled events
// Must be registered at: POST /api/teachers/webhooks/calendly (no auth)
const handleCalendlyWebhook = async (req, res) => {
  try {
    const { event, payload } = req.body || {};

    if (!event || !payload) {
      return res.status(400).json({ message: 'Invalid webhook payload' });
    }

    // The invitee's email identifies the teacher
    const inviteeEmail = payload.email;
    if (!inviteeEmail) {
      return res.status(200).json({ received: true, note: 'No invitee email — ignored' });
    }

    // Look up the teacher by email
    const teacherResult = await db.query(
      `SELECT t.id, t.user_id, t.application_status, u.first_name, u.email
       FROM public.teachers t
       JOIN public.users u ON t.user_id = u.id
       WHERE LOWER(u.email) = LOWER($1)
       LIMIT 1`,
      [inviteeEmail]
    );

    if (!teacherResult.rows.length) {
      // Not a known teacher — nothing to do
      return res.status(200).json({ received: true });
    }

    const teacher = teacherResult.rows[0];
    const calendlyEventUri = payload.event; // e.g. https://api.calendly.com/scheduled_events/UUID

    if (event === 'invitee.created') {
      // A new booking was made (or a rebooking after reschedule)
      let eventDetails;
      try {
        eventDetails = await CalendlyService.getEventByUri(calendlyEventUri);
      } catch (err) {
        console.error('Webhook: could not fetch event details from Calendly:', err.message);
        // Still acknowledge the webhook so Calendly doesn't retry
        return res.status(200).json({ received: true, note: 'Could not fetch event details' });
      }

      const startTime = eventDetails.start_time;
      const endTime = eventDetails.end_time;

      // Check for an existing scheduled interview for this teacher
      const existingResult = await db.query(
        `SELECT id, event_uri FROM public.teacher_interviews
         WHERE teacher_id = $1 AND status = 'scheduled'
         ORDER BY created_at DESC LIMIT 1`,
        [teacher.id]
      );

      if (existingResult.rows.length > 0) {
        // Update the existing scheduled record with the new event details
        await db.query(
          `UPDATE public.teacher_interviews
           SET event_uri = $1, start_time = $2, end_time = $3, updated_at = NOW()
           WHERE id = $4`,
          [calendlyEventUri, startTime, endTime, existingResult.rows[0].id]
        );
        console.log(`Webhook: updated interview ${existingResult.rows[0].id} with new Calendly time ${startTime}`);
      } else {
        // No scheduled record — insert a fresh one (covers the case where our own bookInterview call failed)
        await db.query(
          `INSERT INTO public.teacher_interviews (uuid, teacher_id, event_uri, start_time, end_time, status)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, 'scheduled')`,
          [teacher.id, calendlyEventUri, startTime, endTime]
        );
        await db.query(
          `UPDATE public.teachers
           SET interview_scheduled = true, interview_completed = false,
               application_status = 'interview_scheduled', updated_at = NOW()
           WHERE id = $1`,
          [teacher.id]
        );
        console.log(`Webhook: created new interview record for teacher ${teacher.id} at ${startTime}`);
      }

    } else if (event === 'invitee.canceled') {
      const isRescheduled = payload.rescheduled === true;
      const newStatus = isRescheduled ? 'rescheduled' : 'cancelled';

      // Mark the matching interview as rescheduled/cancelled
      const updateResult = await db.query(
        `UPDATE public.teacher_interviews
         SET status = $1, updated_at = NOW()
         WHERE teacher_id = $2 AND event_uri = $3 AND status = 'scheduled'
         RETURNING id`,
        [newStatus, teacher.id, calendlyEventUri]
      );

      if (updateResult.rows.length > 0 && !isRescheduled) {
        // Full cancellation — reset teacher status back to approved
        await db.query(
          `UPDATE public.teachers
           SET interview_scheduled = false, interview_completed = false,
               application_status = 'approved', updated_at = NOW()
           WHERE id = $1`,
          [teacher.id]
        );
        try {
          await notifyTeacherToBookInPersonInterview({
            userId: teacher.user_id,
            email: teacher.email,
            firstName: teacher.first_name
          });
        } catch (notificationError) {
          console.warn('Webhook cancellation notification issue:', notificationError.message);
        }
        console.log(`Webhook: interview cancelled for teacher ${teacher.id}`);
      } else if (isRescheduled) {
        console.log(`Webhook: interview marked rescheduled for teacher ${teacher.id} — awaiting invitee.created`);
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Calendly webhook processing error:', error);
    // Always return 200 to prevent Calendly from retrying failed webhooks indefinitely
    res.status(200).json({ received: true, error: 'Internal error during processing' });
  }
};

// In teacherController.js, update the completeMilestone function
const completeMilestone = async (req, res) => {
  try {
    await syncFixedTeacherMilestones();
    await ensureTeacherMilestoneSubmissionsTable();
    await ensureTeacherMilestoneProgressReviewColumns();
    await ensureTeacherModuleQuizColumns();

    const userId = req.user.id;
    let { responses = {} } = req.body || {};

    if (typeof responses === 'string') {
      try {
        responses = JSON.parse(responses);
      } catch (_error) {
        responses = {};
      }
    }
    
    // Try to get milestone ID from different sources
    let milestoneId = req.params.id;
    
    // If that doesn't work, try from req.params.milestoneId
    if (!milestoneId) {
      milestoneId = req.params.milestoneId;
    }
    
    // Add validation for milestoneId
    if (!milestoneId) {
      console.log('Milestone ID is missing or undefined');
      console.log('Request params:', req.params);
      console.log('Request URL:', req.originalUrl);
      return res.status(400).json({ message: 'Milestone ID is required' });
    }
    
    console.log(`Attempting to complete milestone with ID: ${milestoneId} for user: ${userId}`);
    
    // Get teacher details
    const teacherQuery = `
      SELECT t.id, t.module_quiz_passed
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.user_id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;

    if (!teacherResult.rows[0].module_quiz_passed) {
      return res.status(403).json({
        message: 'You must pass the module quiz with at least 85% before completing milestones.',
        requiresModuleQuiz: true
      });
    }
    
    // Check if milestone exists
    const milestoneQuery = 'SELECT * FROM public.milestones WHERE id = $1 AND is_active = true';
    const milestoneResult = await db.query(milestoneQuery, [milestoneId]);
    
    console.log(`Milestone query result:`, milestoneResult.rows);
    
    if (milestoneResult.rows.length === 0) {
      // Let's check what milestones exist
      const allMilestonesQuery = 'SELECT id, title FROM public.milestones';
      const allMilestonesResult = await db.query(allMilestonesQuery);
      console.log('All available milestones:', allMilestonesResult.rows);
      
      return res.status(404).json({ 
        message: `Milestone with ID ${milestoneId} not found`,
        availableMilestones: allMilestonesResult.rows
      });
    }
    
    const milestone = shapeMilestoneRecord(milestoneResult.rows[0], { includeAnswers: true });
    const wwccActivity = (milestone.activities || []).find((activity) => activity.type === 'wwcc');
    const atarActivity = (milestone.activities || []).find((activity) => activity.type === 'atar_transcript');
    const tfnActivity = (milestone.activities || []).find((activity) => activity.type === 'tfn');
    const employmentContractActivity = (milestone.activities || []).find((activity) => activity.type === 'employment_contract');
    const wwccFile = req.files?.wwccFile?.[0] || null;
    const atarFile = req.files?.atarTranscriptFile?.[0] || null;

    if (wwccActivity) {
      responses[wwccActivity.id] = {
        ...(responses[wwccActivity.id] || {}),
        filePath: wwccFile ? `/uploads/teacher_wwcc/${wwccFile.filename}` : responses?.[wwccActivity.id]?.filePath,
        fileName: wwccFile ? wwccFile.originalname : responses?.[wwccActivity.id]?.fileName,
        fileMimeType: wwccFile ? wwccFile.mimetype : responses?.[wwccActivity.id]?.fileMimeType,
        fileSize: wwccFile ? wwccFile.size : responses?.[wwccActivity.id]?.fileSize,
        expiryMonth: String(responses?.[wwccActivity.id]?.expiryMonth || req.body?.expiryMonth || '').trim(),
        expiryYear: String(responses?.[wwccActivity.id]?.expiryYear || req.body?.expiryYear || '').trim()
      };
    }

    if (atarActivity) {
      responses[atarActivity.id] = {
        ...(responses[atarActivity.id] || {}),
        filePath: atarFile ? `/uploads/teacher_atar_transcripts/${atarFile.filename}` : responses?.[atarActivity.id]?.filePath,
        fileName: atarFile ? atarFile.originalname : responses?.[atarActivity.id]?.fileName,
        fileMimeType: atarFile ? atarFile.mimetype : responses?.[atarActivity.id]?.fileMimeType,
        fileSize: atarFile ? atarFile.size : responses?.[atarActivity.id]?.fileSize
      };
    }

    if (tfnActivity) {
      responses[tfnActivity.id] = {
        ...(responses[tfnActivity.id] || {}),
        tfnNumber: String(responses?.[tfnActivity.id]?.tfnNumber || req.body?.tfnNumber || '').trim()
      };
    }

    if (employmentContractActivity) {
      responses[employmentContractActivity.id] = {
        ...(responses[employmentContractActivity.id] || {}),
        signerName: String(responses?.[employmentContractActivity.id]?.signerName || '').trim(),
        signatureMode: responses?.[employmentContractActivity.id]?.signatureMode === 'typed' ? 'typed' : 'draw',
        typedSignature: String(responses?.[employmentContractActivity.id]?.typedSignature || '').trim(),
        drawnSignatureDataUrl: String(responses?.[employmentContractActivity.id]?.drawnSignatureDataUrl || '').trim(),
        acknowledged: Boolean(responses?.[employmentContractActivity.id]?.acknowledged),
        scrolledToEnd: Boolean(responses?.[employmentContractActivity.id]?.scrolledToEnd),
        signedAt: String(responses?.[employmentContractActivity.id]?.signedAt || new Date().toISOString())
      };
    }

    const submission = validateMilestoneSubmission(milestone, responses);

    if (!submission.passed) {
      return res.status(400).json({
        message: 'Please complete the required activities before submitting this milestone.',
        validation: submission
      });
    }

    if (wwccActivity) {
      const wwccResponse = responses[wwccActivity.id] || {};
      await saveWwccSubmission({
        teacherId,
        milestoneId,
        activityId: wwccActivity.id,
        filePath: wwccResponse.filePath,
        fileName: wwccResponse.fileName,
        fileMimeType: wwccResponse.fileMimeType,
        fileSize: wwccResponse.fileSize,
        expiryMonth: Number.parseInt(wwccResponse.expiryMonth, 10),
        expiryYear: Number.parseInt(wwccResponse.expiryYear, 10)
      });
    }

    if (atarActivity) {
      const atarResponse = responses[atarActivity.id] || {};
      await saveAtarSubmission({
        teacherId,
        milestoneId,
        activityId: atarActivity.id,
        filePath: atarResponse.filePath,
        fileName: atarResponse.fileName,
        fileMimeType: atarResponse.fileMimeType,
        fileSize: atarResponse.fileSize
      });
    }

    if (tfnActivity) {
      const tfnResponse = responses[tfnActivity.id] || {};
      const sanitizedTfn = String(tfnResponse.tfnNumber || '').replace(/\s+/g, '').trim();
      await saveTfnSubmission({
        teacherId,
        milestoneId,
        activityId: tfnActivity.id,
        tfnNumber: sanitizedTfn
      });
    }

    if (employmentContractActivity) {
      const contractResponse = responses[employmentContractActivity.id] || {};
      await saveEmploymentContractSubmission({
        teacherId,
        milestoneId,
        activityId: employmentContractActivity.id,
        signerName: String(contractResponse.signerName || '').trim(),
        signatureMode: contractResponse.signatureMode === 'typed' ? 'typed' : 'draw',
        typedSignature: String(contractResponse.typedSignature || '').trim(),
        drawnSignatureDataUrl: String(contractResponse.drawnSignatureDataUrl || '').trim(),
        acknowledged: Boolean(contractResponse.acknowledged),
        scrolledToEnd: Boolean(contractResponse.scrolledToEnd),
        signedAt: String(contractResponse.signedAt || new Date().toISOString())
      });
    }

    // Update or insert milestone progress
    const progressQuery = `
      INSERT INTO public.teacher_milestone_progress (
        uuid,
        teacher_id,
        milestone_id,
        is_completed,
        completed_at,
        admin_redo_required,
        admin_review_note,
        admin_reviewed_at
      )
      VALUES (gen_random_uuid(), $1, $2, true, NOW(), false, NULL, NULL)
      ON CONFLICT (teacher_id, milestone_id)
      DO UPDATE SET
        is_completed = true,
        completed_at = NOW(),
        admin_redo_required = false,
        admin_review_note = NULL,
        admin_reviewed_at = NULL
      RETURNING *
    `;
    
    const result = await db.query(progressQuery, [teacherId, milestoneId]);
    
    // Get updated milestone count
    const countQuery = `
      SELECT COUNT(*) as completed_count
      FROM public.teacher_milestone_progress tmp
      JOIN public.milestones m ON m.id = tmp.milestone_id
      WHERE tmp.teacher_id = $1 AND tmp.is_completed = true AND m.is_active = true
    `;
    
    const countResult = await db.query(countQuery, [teacherId]);
    const completedCount = parseInt(countResult.rows[0].completed_count);
    
    // Update teacher milestones_completed
    await db.query(
      'UPDATE public.teachers SET milestones_completed = $1 WHERE id = $2',
      [completedCount, teacherId]
    );
    
    // Check if all milestones are completed
    const totalMilestonesQuery = 'SELECT COUNT(*) as total FROM public.milestones WHERE is_active = true';
    const totalResult = await db.query(totalMilestonesQuery);
    const totalMilestones = parseInt(totalResult.rows[0].total);
    
    if (completedCount === totalMilestones) {
      // Update teacher status to active
      await db.query(
        'UPDATE public.teachers SET application_status = $1 WHERE id = $2',
        ['active', teacherId]
      );
      
      // Also update user status
      const userQuery = 'SELECT user_id FROM public.teachers WHERE id = $1';
      const userResult = await db.query(userQuery, [teacherId]);
      
      if (userResult.rows.length > 0) {
        const userId = userResult.rows[0].user_id;
        await db.query(
          'UPDATE public.users SET status = $1 WHERE id = $2',
          ['active', userId]
        );
      }
    }
    
    res.json({
      message: 'Milestone completed successfully',
      milestone: result.rows[0],
      submission,
      milestones_completed: completedCount,
      all_milestones_completed: completedCount === totalMilestones
    });
  } catch (error) {
    console.error('Error completing milestone:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


const getMilestones = async (req, res) => {
  try {
    await syncFixedTeacherMilestones();
    await ensureTeacherMilestoneSubmissionsTable();
    await ensureTeacherMilestoneProgressReviewColumns();
    await ensureTeacherModuleQuizColumns();

    const userId = req.user.id;
    
    // Get teacher details
    const teacherQuery = `
      SELECT t.id, t.module_quiz_passed
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.user_id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;

    if (!teacherResult.rows[0].module_quiz_passed) {
      return res.status(403).json({
        message: 'You must pass the module quiz with at least 85% before accessing milestones.',
        requiresModuleQuiz: true
      });
    }
    
    // Get milestones with progress
    const milestoneQuery = `
      SELECT m.*, tmp.is_completed, tmp.completed_at, tmp.admin_redo_required, tmp.admin_review_note, tmp.admin_reviewed_at
      FROM public.milestones m
      LEFT JOIN public.teacher_milestone_progress tmp ON m.id = tmp.milestone_id AND tmp.teacher_id = $1
      WHERE m.is_active = true
      ORDER BY m.order_index
    `;
    
    const result = await db.query(milestoneQuery, [teacherId]);

    const submissionQuery = `
      SELECT milestone_id, activity_id, submission_type, file_path, file_name, file_mime_type, file_size, expiry_month, expiry_year, response_data
      FROM public.teacher_milestone_submissions
      WHERE teacher_id = $1
    `;

    const submissionResult = await db.query(submissionQuery, [teacherId]);
    const savedResponseMap = submissionResult.rows.reduce((accumulator, submission) => {
      if (!accumulator[submission.milestone_id]) {
        accumulator[submission.milestone_id] = {};
      }

      accumulator[submission.milestone_id][submission.activity_id] = submission.submission_type === 'wwcc'
        ? {
            filePath: submission.file_path,
            fileName: submission.file_name,
            fileMimeType: submission.file_mime_type,
            fileSize: submission.file_size,
            expiryMonth: submission.expiry_month ? String(submission.expiry_month).padStart(2, '0') : '',
            expiryYear: submission.expiry_year ? String(submission.expiry_year) : ''
          }
        : submission.submission_type === 'atar_transcript'
        ? {
            filePath: submission.file_path,
            fileName: submission.file_name,
            fileMimeType: submission.file_mime_type,
            fileSize: submission.file_size
          }
        : submission.response_data || {};

      return accumulator;
    }, {});

    res.json(result.rows.map((milestone) => ({
      ...shapeMilestoneRecord(milestone, { includeAnswers: false }),
      savedResponses: savedResponseMap[milestone.id] || {}
    })));
  } catch (error) {
    console.error('Error fetching milestones:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateTeacherProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const allowedFields = [
      'date_of_birth',
      'gender',
      'phone_number',
      'qualification',
      'atar_score',
      'academic_awards',
      'teaching_subjects',
      'tutoring_experience',
      'tutoring_details',
      'currently_working',
      'current_job',
      'current_job_duration',
      'current_job_hours',
      'currently_studying',
      'university_course',
      'study_mode',
      'study_year',
      'description',
      'how_hear_about_us',
      'available_days',
      'max_hours'
    ];
    const updateFields = Object.fromEntries(
      Object.entries(req.body || {}).filter(([key]) => allowedFields.includes(key))
    );
    
    // Get teacher ID
    const teacherQuery = 'SELECT id FROM public.teachers WHERE user_id = $1';
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Build dynamic update query
    const updateKeys = Object.keys(updateFields);
    const updateValues = Object.values(updateFields);
    
    if (updateKeys.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }
    
    const setClause = updateKeys.map((key, index) => `${key} = $${index + 2}`).join(', ');
    
    const updateQuery = `
      UPDATE public.teachers
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    
    const result = await db.query(updateQuery, [teacherId, ...updateValues]);
    
    res.json({
      message: 'Profile updated successfully',
      teacher: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating teacher profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const uploadTeacherProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Profile picture is required.' });
    }

    const profilePicturePath = `/uploads/profile_pictures/${req.file.filename}`;

    const userResult = await db.query(
      `
        UPDATE public.users
        SET profile_picture = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING id, first_name, last_name, email, role, sign_up_status, profile_picture
      `,
      [profilePicturePath, req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({
      message: 'Profile picture updated successfully',
      user: userResult.rows[0]
    });
  } catch (error) {
    console.error('Error uploading teacher profile picture:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTeacherCourses = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get teacher ID from users table
    const teacherQuery = `
      SELECT t.id FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE u.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Get courses for this teacher through course_offerings
    const coursesQuery = `
      SELECT DISTINCT c.id, c.code, c.title, c.description, c.level,
             COUNT(DISTINCT e.id) as student_count
      FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      LEFT JOIN public.enrollments e ON co.id = e.course_offering_id AND e.is_deleted = false
      WHERE co.teacher_id = $1 AND co.is_deleted = false AND c.is_deleted = false
      GROUP BY c.id, c.code, c.title, c.description, c.level
      ORDER BY c.code
    `;
    
    const result = await db.query(coursesQuery, [teacherId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching teacher courses:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Export all functions at the end
module.exports = {
  getTeacherProfile,
  bookInterview,
  cancelTeacherInterview,
  handleCalendlyWebhook,
  getModuleQuiz,
  submitModuleQuiz,
  completeMilestone,
  getMilestones,
  updateTeacherProfile,
  uploadTeacherProfilePicture,
  getTeacherCourses,
};