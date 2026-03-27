const db = require('../config/db');
const CalendlyService = require('../services/calendly');
const {
  shapeMilestoneRecord,
  validateMilestoneSubmission
} = require('../utils/milestoneContent');
const { syncFixedTeacherMilestones } = require('../utils/defaultTeacherMilestones');
const {
  ensureTeacherMilestoneSubmissionsTable,
  saveWwccSubmission,
  saveAtarSubmission,
  saveTfnSubmission
} = require('../utils/teacherMilestoneSubmissions');

const getTeacherProfile = async (req, res) => {
  try {
    await syncFixedTeacherMilestones();
    await ensureTeacherMilestoneSubmissionsTable();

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
    
    if (interviewStatus === 'scheduled') {
      interviewScheduled = true;
    } else if (interviewStatus === 'completed' || interviewStatus === 'approved') {
      interviewCompleted = true;
      interviewScheduled = true; // Set this to true for approved interviews as well
    }
    
    // Update teacher record with interview status
    await db.query(
      'UPDATE public.teachers SET interview_scheduled = $1, interview_completed = $2 WHERE id = $3',
      [interviewScheduled, interviewCompleted, teacher.id]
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
      milestones,
      milestones_completed: completedMilestones,
      all_milestones_completed: completedMilestones === milestones.length
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching teacher profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const bookInterview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { eventUri } = req.body;
    
    console.log('Booking interview with eventUri:', eventUri);
    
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
    
    let eventDetails;
    
    try {
      // Get event details from Calendly
      eventDetails = await CalendlyService.getEventByUri(eventUri);
      console.log('Retrieved event details:', eventDetails);
    } catch (error) {
      console.error('Error getting event details from Calendly:', error);
      
      // Use fallback values if Calendly API fails
      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + 30 * 60 * 1000); // 30 minutes from now
      
      eventDetails = {
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        uri: eventUri
      };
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
        'UPDATE public.teachers SET interview_scheduled = true WHERE id = $1',
        [teacher.id]
      );
      console.log('Updated teacher interview_scheduled status');
    } catch (updateError) {
      console.error('Error updating teacher status:', updateError);
      // Continue even if this fails
    }
    
    console.log('Interview booking result:', result.rows[0]);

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

// In teacherController.js, update the completeMilestone function
const completeMilestone = async (req, res) => {
  try {
    await syncFixedTeacherMilestones();
    await ensureTeacherMilestoneSubmissionsTable();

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
      SELECT t.id
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.user_id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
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

    // Update or insert milestone progress
    const progressQuery = `
      INSERT INTO public.teacher_milestone_progress (uuid, teacher_id, milestone_id, is_completed, completed_at)
      VALUES (gen_random_uuid(), $1, $2, true, NOW())
      ON CONFLICT (teacher_id, milestone_id)
      DO UPDATE SET
        is_completed = true,
        completed_at = NOW()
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

    const userId = req.user.id;
    
    // Get teacher details
    const teacherQuery = `
      SELECT t.id
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.user_id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Get milestones with progress
    const milestoneQuery = `
      SELECT m.*, tmp.is_completed, tmp.completed_at
      FROM public.milestones m
      LEFT JOIN public.teacher_milestone_progress tmp ON m.id = tmp.milestone_id AND tmp.teacher_id = $1
      WHERE m.is_active = true
      ORDER BY m.order_index
    `;
    
    const result = await db.query(milestoneQuery, [teacherId]);

    res.json(result.rows.map((milestone) => shapeMilestoneRecord(milestone, { includeAnswers: false })));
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
  completeMilestone,
  getMilestones,
  updateTeacherProfile,
  uploadTeacherProfilePicture,
  getTeacherCourses,
};