const db = require('../config/db');
const CalendlyService = require('../services/calendly');
const Stripe = require('stripe');
const { finalizePaymentBySessionId } = require('./paymentController');

const parseNullableNumeric = (value) => {
  if (value === null || value === undefined) return null;

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getStripeClient = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !key.startsWith('sk_')) {
    return null;
  }

  return new Stripe(key, {
    apiVersion: '2024-06-20'
  });
};

const getStudentProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get student details
    const studentQuery = `
      SELECT 
        s.*, 
        u.first_name, 
        u.last_name, 
        u.email, 
        u.profile_picture,
        u.sign_up_status,
        spd.academic_level AS academic_average,
        spd.dream_university_career,
        spd.school_awards_aiming,
        spd.previous_tutoring_experience,
        spd.previous_tutoring_good,
        spd.previous_tutoring_bad,
        spd.previous_tutoring_location,
        spd.passionate_about,
        spd.favourite_subject,
        spd.sports_played,
        spd.favourite_movie_tv,
        spd.dream_job,
        spd.proudest_achievement,
        spd.languages_spoken,
        spd.fun_fact,
        spd.pets,
        spd.favourite_holiday,
        spd.preferred_music_genre,
        spd.siblings,
        spd.like_about_school,
        spd.free_time_activities,
        spd.has_job,
        spd.tags,
        spd.goal_atar,
        COALESCE(spd.learning_style[1], '') AS learning_style,
        CASE
          WHEN spd.availability IS NULL THEN ARRAY[]::text[]
          WHEN jsonb_typeof(spd.availability) = 'array'
            AND jsonb_array_length(spd.availability) > 0
            AND jsonb_typeof(spd.availability -> 0) = 'array'
          THEN ARRAY(SELECT jsonb_array_elements_text(spd.availability -> 0))
          WHEN jsonb_typeof(spd.availability) = 'array'
          THEN ARRAY(SELECT jsonb_array_elements_text(spd.availability))
          ELSE ARRAY[]::text[]
        END AS availability_days,
        pgd.full_name AS parent_name,
        pgd.phone_number AS parent_phone,
        pgd.email_address AS parent_email,
        COALESCE((
          SELECT array_agg(ss.subject_name ORDER BY ss.subject_name)
          FROM public.student_subjects ss
          WHERE ss.student_id = s.id
        ), ARRAY[]::text[]) AS subjects
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      LEFT JOIN public.student_profile_details spd ON spd.student_id = s.id
      LEFT JOIN public.parent_guardian_details pgd ON pgd.student_id = s.id
      WHERE s.user_id = $1
    `;
    
    const studentResult = await db.query(studentQuery, [userId]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const student = studentResult.rows[0];
    
    // Check if trial has expired
    let currentStatus = student.sign_up_status;
    if (student.sign_up_status === 'trial' && student.trial_end_date) {
      const trialEndDate = new Date(student.trial_end_date);
      const today = new Date();
      if (today > trialEndDate) {
        currentStatus = 'trial_expired';
        
        // Update status in database
        await db.query(
          'UPDATE public.users SET sign_up_status = $1 WHERE id = $2',
          ['trial_expired', userId]
        );
      }
    }
    
    // Get the latest interview status
    const interviewQuery = `
      SELECT status, start_time, end_time, event_uri, is_second_interview
      FROM public.student_interviews
      WHERE student_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;
    
    const interviewResult = await db.query(interviewQuery, [student.id]);
    const interview = interviewResult.rows[0] || {};
    
    // Get all interviews to check if a second interview is already scheduled
    const allInterviewsQuery = `
      SELECT status, is_second_interview
      FROM public.student_interviews
      WHERE student_id = $1
    `;
    
    const allInterviewsResult = await db.query(allInterviewsQuery, [student.id]);
    const hasScheduledSecondInterview = allInterviewsResult.rows.some(
      row => row.is_second_interview && row.status === 'scheduled'
    );
    
    // Combine student and interview data
    const response = {
      ...student,
      sign_up_status: currentStatus, // Use the potentially updated status
      interview_status: interview.status || 'pending',
      interview_time: interview.start_time,
      event_uri: interview.event_uri,
      is_second_interview: interview.is_second_interview || false,
      has_scheduled_second_interview: hasScheduledSecondInterview,
      requires_payment: currentStatus === 'payment_pending',
      can_access_dashboard: currentStatus === 'active' || currentStatus === 'paid'
    };
    
    console.log('Sending student profile data:', response);
    res.json(response);
  } catch (error) {
    console.error('Error fetching student profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const uploadStudentProfilePicture = async (req, res) => {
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
    console.error('Error uploading student profile picture:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const bookInterview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { eventUri, isSecondInterview = false } = req.body;
    
    // Get student details
    const studentQuery = `
      SELECT s.*, u.first_name, u.last_name, u.email, u.sign_up_status
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE s.user_id = $1
    `;
    
    const studentResult = await db.query(studentQuery, [userId]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const student = studentResult.rows[0];
    
    // For first interview
    if (!isSecondInterview) {
      // Check if student already has a first interview
      const existingInterviewQuery = `
        SELECT * FROM public.student_interviews 
        WHERE student_id = $1 AND is_second_interview = false
      `;
      const existingInterviewResult = await db.query(existingInterviewQuery, [student.id]);
      
      if (existingInterviewResult.rows.length > 0) {
        return res.status(400).json({ 
          message: 'You already have a first interview scheduled' 
        });
      }
      
      // Check if student is already in trial or active
      if (student.sign_up_status === 'trial' || student.sign_up_status === 'active') {
        return res.status(400).json({ 
          message: 'You are already in trial or active status. No first interview needed.' 
        });
      }
    } 
    // For second interview
    else {
      // Check if student has completed first interview and is in trial or pending_approval
      if (student.sign_up_status !== 'trial' && student.sign_up_status !== 'pending_approval') {
        return res.status(400).json({ 
          message: 'You must be in trial period or have completed your profile to book a second interview' 
        });
      }
      
      // Check if student already has a second interview
      const existingSecondInterviewQuery = `
        SELECT * FROM public.student_interviews 
        WHERE student_id = $1 AND is_second_interview = true
      `;
      const existingSecondInterviewResult = await db.query(existingSecondInterviewQuery, [student.id]);
      
      if (existingSecondInterviewResult.rows.length > 0) {
        return res.status(400).json({ 
          message: 'You already have a second interview scheduled' 
        });
      }
      
      // Check if student has already completed second interview
      if (student.second_interview_completed) {
        return res.status(400).json({ 
          message: 'You have already completed your second interview' 
        });
      }
    }
    
    // Get event details from Calendly
    const eventDetails = await CalendlyService.getEventByUri(eventUri);
    
    // Create interview record with is_second_interview flag
    const interviewQuery = `
      INSERT INTO public.student_interviews (student_id, event_uri, start_time, end_time, is_second_interview)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `;
    
    const values = [
      student.id,
      eventUri,
      eventDetails.start_time,
      eventDetails.end_time,
      isSecondInterview
    ];
    
    const result = await db.query(interviewQuery, values);
    
    // Update student status if needed
    if (isSecondInterview) {
      // No status change needed for second interview, just return the interview
      res.status(201).json({
        message: 'Second interview booked successfully',
        interview: result.rows[0]
      });
    } else {
      // For first interview, mark as interview_scheduled — admin must approve before trial starts
      const updateUserQuery = `
        UPDATE public.users 
        SET sign_up_status = 'interview_scheduled'
        WHERE id = $1
      `;
      await db.query(updateUserQuery, [student.user_id]);

      res.status(201).json({
        message: 'First interview booked successfully',
        interview: result.rows[0]
      });
    }
  } catch (error) {
    console.error('Error booking interview:', error);
    res.status(500).json({ message: 'Failed to book interview' });
  }
};

const updateStudentProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      // Personal Details
      date_of_birth,
      gender,
      home_address,
      academic_average,
      high_school_id,
      subjects,
      
      // Parent/Guardian Details
      parent_name,
      parent_phone,
      parent_email,
      
      // Availability
      availability_days,
      
      // About Me
      passionate_about,
      favourite_subject,
      sports_played,
      favourite_movie_tv,
      dream_job,
      proudest_achievement,
      languages_spoken,
      fun_fact,
      pets,
      favourite_holiday,
      preferred_music_genre,
      siblings,
      like_about_school,
      free_time_activities,
      has_job,
      
      // Tags
      tags,
      
      // Academic Goals
      goal_atar,
      dream_university_career,
      school_awards_aiming,
      
      // Learning Style
      learning_style,
      previous_tutoring_experience,
      previous_tutoring_good,
      previous_tutoring_bad,
      previous_tutoring_location
    } = req.body;

    const normalizedSubjects = Array.isArray(subjects) ? subjects : [];
    const normalizedAvailabilityDays = Array.isArray(availability_days) ? availability_days : [];
    const normalizedLanguagesSpoken = Array.isArray(languages_spoken) ? languages_spoken : [];
    const normalizedTags = Array.isArray(tags) ? tags : [];
    const normalizedLearningStyle = learning_style ? [learning_style] : [];
    const normalizedGoalAtar = parseNullableNumeric(goal_atar);
    const normalizedHighSchoolId = parseNullableNumeric(high_school_id);

    if (goal_atar !== '' && goal_atar !== null && goal_atar !== undefined && normalizedGoalAtar === null) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: {
          goal_atar: 'Goal ATAR must be a valid number'
        }
      });
    }
    
    // Validation
    const validationErrors = {};
    
    if (parent_name && parent_name.length > 100) {
      validationErrors.parent_name = 'Parent name must be less than 100 characters';
    }
    
    if (parent_phone && parent_phone.length > 20) {
      validationErrors.parent_phone = 'Parent phone must be less than 20 characters';
    }
    
    if (parent_email && parent_email.length > 100) {
      validationErrors.parent_email = 'Parent email must be less than 100 characters';
    }
    
    if (home_address && home_address.length > 500) {
      validationErrors.home_address = 'Home address must be less than 500 characters';
    }
    
    if (passionate_about && passionate_about.length > 500) {
      validationErrors.passionate_about = 'Passionate about must be less than 500 characters';
    }
    
    if (favourite_subject && favourite_subject.length > 100) {
      validationErrors.favourite_subject = 'Favourite subject must be less than 100 characters';
    }
    
    if (sports_played && sports_played.length > 100) {
      validationErrors.sports_played = 'Sports played must be less than 100 characters';
    }
    
    if (favourite_movie_tv && favourite_movie_tv.length > 100) {
      validationErrors.favourite_movie_tv = 'Favourite movie/TV must be less than 100 characters';
    }
    
    if (dream_job && dream_job.length > 100) {
      validationErrors.dream_job = 'Dream job must be less than 100 characters';
    }
    
    if (proudest_achievement && proudest_achievement.length > 500) {
      validationErrors.proudest_achievement = 'Proudest achievement must be less than 500 characters';
    }
    
    if (fun_fact && fun_fact.length > 100) {
      validationErrors.fun_fact = 'Fun fact must be less than 100 characters';
    }
    
    if (pets && pets.length > 100) {
      validationErrors.pets = 'Pets must be less than 100 characters';
    }
    
    if (favourite_holiday && favourite_holiday.length > 100) {
      validationErrors.favourite_holiday = 'Favourite holiday must be less than 100 characters';
    }
    
    if (preferred_music_genre && preferred_music_genre.length > 100) {
      validationErrors.preferred_music_genre = 'Preferred music genre must be less than 100 characters';
    }
    
    if (siblings && siblings.length > 100) {
      validationErrors.siblings = 'Siblings must be less than 100 characters';
    }
    
    if (like_about_school && like_about_school.length > 500) {
      validationErrors.like_about_school = 'Like about school must be less than 500 characters';
    }
    
    if (free_time_activities && free_time_activities.length > 500) {
      validationErrors.free_time_activities = 'Free time activities must be less than 500 characters';
    }
    
    if (school_awards_aiming && school_awards_aiming.length > 500) {
      validationErrors.school_awards_aiming = 'School awards aiming must be less than 500 characters';
    }
    
    if (previous_tutoring_good && previous_tutoring_good.length > 500) {
      validationErrors.previous_tutoring_good = 'Previous tutoring good must be less than 500 characters';
    }
    
    if (previous_tutoring_bad && previous_tutoring_bad.length > 500) {
      validationErrors.previous_tutoring_bad = 'Previous tutoring bad must be less than 500 characters';
    }
    
    if (previous_tutoring_location && previous_tutoring_location.length > 100) {
      validationErrors.previous_tutoring_location = 'Previous tutoring location must be less than 100 characters';
    }
    
    if (Object.keys(validationErrors).length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: validationErrors 
      });
    }
    
    // Start transaction
    await db.query('BEGIN');
    
    try {
      // Update student profile - only update fields that exist in students table
      const updateQuery = `
        UPDATE public.students 
        SET 
          date_of_birth = $1,
          gender = $2,
          home_address = $3,
          high_school_id = $4,
          updated_at = NOW()
        WHERE user_id = $5
        RETURNING *
      `;
      
      const values = [
        date_of_birth,
        gender,
        home_address,
        normalizedHighSchoolId,
        userId
      ];
      
      const result = await db.query(updateQuery, values);
      
      if (result.rows.length === 0) {
        await db.query('ROLLBACK');
        return res.status(404).json({ message: 'Student not found' });
      }
      
      // Update student profile details
      const profileDetailsQuery = `
        INSERT INTO public.student_profile_details (
          student_id,
          academic_level,
          dream_university_career,
          school_awards_aiming,
          learning_style,
          previous_tutoring_experience,
          previous_tutoring_good,
          previous_tutoring_bad,
          previous_tutoring_location,
          passionate_about,
          favourite_subject,
          sports_played,
          favourite_movie_tv,
          dream_job,
          proudest_achievement,
          languages_spoken,
          fun_fact,
          pets,
          favourite_holiday,
          preferred_music_genre,
          siblings,
          like_about_school,
          free_time_activities,
          has_job,
          tags,
          goal_atar,
          availability
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27)
        ON CONFLICT (student_id) 
        DO UPDATE SET
          academic_level = EXCLUDED.academic_level,
          dream_university_career = EXCLUDED.dream_university_career,
          school_awards_aiming = EXCLUDED.school_awards_aiming,
          learning_style = EXCLUDED.learning_style,
          previous_tutoring_experience = EXCLUDED.previous_tutoring_experience,
          previous_tutoring_good = EXCLUDED.previous_tutoring_good,
          previous_tutoring_bad = EXCLUDED.previous_tutoring_bad,
          previous_tutoring_location = EXCLUDED.previous_tutoring_location,
          passionate_about = EXCLUDED.passionate_about,
          favourite_subject = EXCLUDED.favourite_subject,
          sports_played = EXCLUDED.sports_played,
          favourite_movie_tv = EXCLUDED.favourite_movie_tv,
          dream_job = EXCLUDED.dream_job,
          proudest_achievement = EXCLUDED.proudest_achievement,
          languages_spoken = EXCLUDED.languages_spoken,
          fun_fact = EXCLUDED.fun_fact,
          pets = EXCLUDED.pets,
          favourite_holiday = EXCLUDED.favourite_holiday,
          preferred_music_genre = EXCLUDED.preferred_music_genre,
          siblings = EXCLUDED.siblings,
          like_about_school = EXCLUDED.like_about_school,
          free_time_activities = EXCLUDED.free_time_activities,
          has_job = EXCLUDED.has_job,
          tags = EXCLUDED.tags,
          goal_atar = EXCLUDED.goal_atar,
          availability = EXCLUDED.availability
        RETURNING *
      `;
      
      const profileDetailsValues = [
        result.rows[0].id,
        academic_average,
        dream_university_career,
        school_awards_aiming,
        normalizedLearningStyle,
        previous_tutoring_experience,
        previous_tutoring_good,
        previous_tutoring_bad,
        previous_tutoring_location,
        passionate_about,
        favourite_subject,
        sports_played,
        favourite_movie_tv,
        dream_job,
        proudest_achievement,
        normalizedLanguagesSpoken,
        fun_fact,
        pets,
        favourite_holiday,
        preferred_music_genre,
        siblings,
        like_about_school,
        free_time_activities,
        has_job,
        normalizedTags,
        normalizedGoalAtar,
        JSON.stringify([normalizedAvailabilityDays])
      ];
      
      await db.query(profileDetailsQuery, profileDetailsValues);
      
      // Store parent information separately
      const parentDetailsQuery = `
        INSERT INTO public.parent_guardian_details (
          student_id,
          full_name,
          phone_number,
          email_address
        ) VALUES ($1, $2, $3, $4)
        ON CONFLICT (student_id) 
        DO UPDATE SET
          full_name = EXCLUDED.full_name,
          phone_number = EXCLUDED.phone_number,
          email_address = EXCLUDED.email_address
        RETURNING *
      `;
      
      const parentDetailsValues = [
        result.rows[0].id,
        parent_name,
        parent_phone,
        parent_email
      ];
      
      await db.query(parentDetailsQuery, parentDetailsValues);
      
      // Store subjects separately
      const subjectsQuery = `
        INSERT INTO public.student_subjects (
          student_id,
          subject_name
        ) VALUES ($1, $2)
        ON CONFLICT (student_id, subject_name) 
        DO NOTHING
      `;
      
      // Replace subject list with the latest selection
      await db.query('DELETE FROM public.student_subjects WHERE student_id = $1', [result.rows[0].id]);

      for (const subject of normalizedSubjects) {
        await db.query(subjectsQuery, [result.rows[0].id, subject]);
      }
      
      // Set profile_completed to true
      try {
        const updateProfileStatusQuery = `
          UPDATE public.students 
          SET profile_completed = true
          WHERE id = $1
        `;
        
        await db.query(updateProfileStatusQuery, [result.rows[0].id]);
      } catch (err) {
        // If the column doesn't exist, just log the error and continue
        console.warn('Could not update profile_completed status. Column might not exist:', err.message);
      }

      const currentUserResult = await db.query(
        `
          SELECT sign_up_status
          FROM public.users
          WHERE id = $1
          FOR UPDATE
        `,
        [userId]
      );

      if (currentUserResult.rows.length === 0) {
        await db.query('ROLLBACK');
        return res.status(404).json({ message: 'User not found' });
      }

      const currentSignUpStatus = currentUserResult.rows[0].sign_up_status;
      const nextSignUpStatus = ['trial', 'pending_approval'].includes(currentSignUpStatus)
        ? 'pending_approval'
        : currentSignUpStatus;

      const updateUserQuery = `
        UPDATE public.users 
        SET sign_up_status = $1
        WHERE id = $2
      `;
      
      await db.query(updateUserQuery, [nextSignUpStatus, userId]);
      
      await db.query('COMMIT');
      
      res.json({
        message: 'Profile updated successfully',
        student: result.rows[0],
        sign_up_status: nextSignUpStatus
      });
    } catch (error) {
      await db.query('ROLLBACK');
      console.error('Error updating student profile:', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    console.error('Error updating student profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const requestFinalApproval = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Update user status to pending_approval
    const updateQuery = `
      UPDATE public.users 
      SET sign_up_status = 'pending_approval'
      WHERE id = $1
    `;
    
    await db.query(updateQuery, [userId]);
    
    res.json({
      message: 'Profile submitted for final approval'
    });
  } catch (error) {
    console.error('Error requesting final approval:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const completeProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      // All the profile data from the request
      date_of_birth,
      gender,
      home_address,
      academic_average,
      high_school_id,
      subjects,
      parent_name,
      parent_phone,
      parent_email,
      availability_days,
      passionate_about,
      favourite_subject,
      sports_played,
      favourite_movie_tv,
      dream_job,
      proudest_achievement,
      languages_spoken,
      fun_fact,
      pets,
      favourite_holiday,
      preferred_music_genre,
      siblings,
      like_about_school,
      free_time_activities,
      has_job,
      tags,
      goal_atar,
      dream_university_career,
      school_awards_aiming,
      learning_style,
      previous_tutoring_experience,
      previous_tutoring_good,
      previous_tutoring_bad,
      previous_tutoring_location
    } = req.body;

    const normalizedSubjects = Array.isArray(subjects) ? subjects : [];
    const normalizedAvailabilityDays = Array.isArray(availability_days) ? availability_days : [];
    const normalizedLanguagesSpoken = Array.isArray(languages_spoken) ? languages_spoken : [];
    const normalizedTags = Array.isArray(tags) ? tags : [];
    const normalizedLearningStyle = learning_style ? [learning_style] : [];
    const normalizedGoalAtar = parseNullableNumeric(goal_atar);
    const normalizedHighSchoolId = parseNullableNumeric(high_school_id);

    if (goal_atar !== '' && goal_atar !== null && goal_atar !== undefined && normalizedGoalAtar === null) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: {
          goal_atar: 'Goal ATAR must be a valid number'
        }
      });
    }
    
    // Validation (same as before)
    const validationErrors = {};
    // ... validation logic ...
    
    if (Object.keys(validationErrors).length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: validationErrors 
      });
    }
    
    // Start transaction
    await db.query('BEGIN');
    
    try {
      // Update student profile - only update fields that exist in students table
      const updateQuery = `
        UPDATE public.students 
        SET 
          date_of_birth = $1,
          gender = $2,
          home_address = $3,
          high_school_id = $4,
          updated_at = NOW()
        WHERE user_id = $5
        RETURNING *
      `;
      
      const values = [
        date_of_birth,
        gender,
        home_address,
        normalizedHighSchoolId,
        userId
      ];
      
      const result = await db.query(updateQuery, values);
      
      if (result.rows.length === 0) {
        await db.query('ROLLBACK');
        return res.status(404).json({ message: 'Student not found' });
      }
      
      // Update student profile details
      const profileDetailsQuery = `
        INSERT INTO public.student_profile_details (
          student_id,
          academic_level,
          dream_university_career,
          school_awards_aiming,
          learning_style,
          previous_tutoring_experience,
          previous_tutoring_good,
          previous_tutoring_bad,
          previous_tutoring_location,
          passionate_about,
          favourite_subject,
          sports_played,
          favourite_movie_tv,
          dream_job,
          proudest_achievement,
          languages_spoken,
          fun_fact,
          pets,
          favourite_holiday,
          preferred_music_genre,
          siblings,
          like_about_school,
          free_time_activities,
          has_job,
          tags,
          goal_atar,
          availability
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27)
        ON CONFLICT (student_id) 
        DO UPDATE SET
          academic_level = EXCLUDED.academic_level,
          dream_university_career = EXCLUDED.dream_university_career,
          school_awards_aiming = EXCLUDED.school_awards_aiming,
          learning_style = EXCLUDED.learning_style,
          previous_tutoring_experience = EXCLUDED.previous_tutoring_experience,
          previous_tutoring_good = EXCLUDED.previous_tutoring_good,
          previous_tutoring_bad = EXCLUDED.previous_tutoring_bad,
          previous_tutoring_location = EXCLUDED.previous_tutoring_location,
          passionate_about = EXCLUDED.passionate_about,
          favourite_subject = EXCLUDED.favourite_subject,
          sports_played = EXCLUDED.sports_played,
          favourite_movie_tv = EXCLUDED.favourite_movie_tv,
          dream_job = EXCLUDED.dream_job,
          proudest_achievement = EXCLUDED.proudest_achievement,
          languages_spoken = EXCLUDED.languages_spoken,
          fun_fact = EXCLUDED.fun_fact,
          pets = EXCLUDED.pets,
          favourite_holiday = EXCLUDED.favourite_holiday,
          preferred_music_genre = EXCLUDED.preferred_music_genre,
          siblings = EXCLUDED.siblings,
          like_about_school = EXCLUDED.like_about_school,
          free_time_activities = EXCLUDED.free_time_activities,
          has_job = EXCLUDED.has_job,
          tags = EXCLUDED.tags,
          goal_atar = EXCLUDED.goal_atar,
          availability = EXCLUDED.availability
        RETURNING *
      `;
      
      const profileDetailsValues = [
        result.rows[0].id,
        academic_average,
        dream_university_career,
        school_awards_aiming,
        normalizedLearningStyle,
        previous_tutoring_experience,
        previous_tutoring_good,
        previous_tutoring_bad,
        previous_tutoring_location,
        passionate_about,
        favourite_subject,
        sports_played,
        favourite_movie_tv,
        dream_job,
        proudest_achievement,
        normalizedLanguagesSpoken,
        fun_fact,
        pets,
        favourite_holiday,
        preferred_music_genre,
        siblings,
        like_about_school,
        free_time_activities,
        has_job,
        normalizedTags,
        normalizedGoalAtar,
        JSON.stringify([normalizedAvailabilityDays])
      ];
      
      await db.query(profileDetailsQuery, profileDetailsValues);
      
      // Store parent information separately
      const parentDetailsQuery = `
        INSERT INTO public.parent_guardian_details (
          student_id,
          full_name,
          phone_number,
          email_address
        ) VALUES ($1, $2, $3, $4)
        ON CONFLICT (student_id) 
        DO UPDATE SET
          full_name = EXCLUDED.full_name,
          phone_number = EXCLUDED.phone_number,
          email_address = EXCLUDED.email_address
        RETURNING *
      `;
      
      const parentDetailsValues = [
        result.rows[0].id,
        parent_name,
        parent_phone,
        parent_email
      ];
      
      await db.query(parentDetailsQuery, parentDetailsValues);
      
      // Store subjects separately
      const subjectsQuery = `
        INSERT INTO public.student_subjects (
          student_id,
          subject_name
        ) VALUES ($1, $2)
        ON CONFLICT (student_id, subject_name) 
        DO NOTHING
      `;
      
      // Replace subject list with the latest selection
      await db.query('DELETE FROM public.student_subjects WHERE student_id = $1', [result.rows[0].id]);

      for (const subject of normalizedSubjects) {
        await db.query(subjectsQuery, [result.rows[0].id, subject]);
      }
      
      // Update user status to pending_approval
      const updateUserQuery = `
        UPDATE public.users 
        SET sign_up_status = 'pending_approval'
        WHERE id = $1
      `;
      
      await db.query(updateUserQuery, [userId]);
      
      await db.query('COMMIT');
      
      res.json({
        message: 'Profile completed successfully',
        student: result.rows[0]
      });
    } catch (error) {
      await db.query('ROLLBACK');
      console.error('Error completing student profile:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
  catch (error) {
    console.error('Error completing student profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get upcoming classes for a student
const getUpcomingClasses = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get student ID
    const studentQuery = `
      SELECT s.id FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE u.id = $1
    `;
    
    const studentResult = await db.query(studentQuery, [userId]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const studentId = studentResult.rows[0].id;
    
    // Get upcoming classes
    const classesQuery = `
      SELECT co.id, co.start_time, co.end_time, co.campus, co.room_number,
             c.title as course_title, c.code as course_code,
             u.first_name || ' ' || u.last_name as teacher_name
      FROM public.course_offerings co
      JOIN public.courses c ON co.course_id = c.id
      JOIN public.teachers t ON co.teacher_id = t.id
      JOIN public.users u ON t.user_id = u.id
      JOIN public.enrollments e ON co.id = e.course_offering_id
      WHERE e.student_id = $1 AND e.status = 'active' 
        AND co.start_time > NOW()
        AND co.is_deleted = false
      ORDER BY co.start_time ASC
      LIMIT 5
    `;
    
    const result = await db.query(classesQuery, [studentId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching upcoming classes:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get recent assignments for a student
const getRecentAssignments = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get student ID
    const studentQuery = `
      SELECT s.id FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE u.id = $1
    `;
    
    const studentResult = await db.query(studentQuery, [userId]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const studentId = studentResult.rows[0].id;
    
    // Get recent assignments
    const assignmentsQuery = `
      SELECT a.id, a.title, a.due_date, a.total_points,
             c.title as course_title, c.code as course_code,
             s.status, s.grade, s.score
      FROM public.assignments a
      JOIN public.course_offerings co ON a.course_offering_id = co.id
      JOIN public.courses c ON co.course_id = c.id
      JOIN public.enrollments e ON co.id = e.course_offering_id
      LEFT JOIN public.submissions s ON a.id = s.assignment_id AND s.student_id = $1
      WHERE e.student_id = $1 AND a.is_published = true
        AND a.is_deleted = false
      ORDER BY a.due_date DESC
      LIMIT 5
    `;
    
    const result = await db.query(assignmentsQuery, [studentId]);
    
    // Format the response
    const formattedAssignments = result.rows.map(assignment => ({
      ...assignment,
      status: assignment.status || 'not_submitted'
    }));
    
    res.json(formattedAssignments);
  } catch (error) {
    console.error('Error fetching recent assignments:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get notifications for a student
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get notifications
    const notificationsQuery = `
      SELECT id, title, message, type, is_read, created_at
      FROM public.notifications
      WHERE user_id = $1 AND is_deleted = false
      ORDER BY created_at DESC
      LIMIT 10
    `;
    
    const result = await db.query(notificationsQuery, [userId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get grades for a student
const getGrades = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get student ID
    const studentQuery = `
      SELECT s.id FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE u.id = $1
    `;
    
    const studentResult = await db.query(studentQuery, [userId]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const studentId = studentResult.rows[0].id;
    
    // Get grades
    const gradesQuery = `
      SELECT c.title as course_title, c.code as course_code,
             AVG(CASE WHEN e.grade_points IS NOT NULL THEN e.grade_points ELSE NULL END) as average_grade,
             COUNT(e.id) as assignment_count
      FROM public.enrollments e
      JOIN public.course_offerings co ON e.course_offering_id = co.id
      JOIN public.courses c ON co.course_id = c.id
      WHERE e.student_id = $1 AND e.is_deleted = false
      GROUP BY c.id, c.title, c.code
      ORDER BY c.title
    `;
    
    const result = await db.query(gradesQuery, [studentId]);
    
    // Format the response
    const formattedGrades = result.rows.map(grade => ({
      ...grade,
      grade: grade.average_grade ? grade.average_grade.toFixed(1) : 'N/A'
    }));
    
    res.json(formattedGrades);
  } catch (error) {
    console.error('Error fetching grades:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getPaymentOptions = async (req, res) => {
  try {
    const userId = req.user.id;

    const studentQuery = `
      SELECT s.id, u.sign_up_status
      FROM public.students s
      JOIN public.users u ON u.id = s.user_id
      WHERE s.user_id = $1
    `;

    const studentResult = await db.query(studentQuery, [userId]);

    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const student = studentResult.rows[0];

    const offeringsQuery = `
      SELECT
        co.id,
        c.title,
        c.code,
        co.academic_year,
        co.term,
        co.campus,
        co.room_number,
        co.enrollment_fee,
        co.currency,
        EXISTS (
          SELECT 1
          FROM public.enrollments e
          WHERE e.student_id = $1
            AND e.course_offering_id = co.id
            AND e.is_deleted = false
        ) AS already_enrolled,
        EXISTS (
          SELECT 1
          FROM public.student_payments sp
          WHERE sp.student_id = $1
            AND sp.course_offering_id = co.id
            AND sp.status = 'paid'
        ) AS already_paid
      FROM public.course_offerings co
      JOIN public.courses c ON c.id = co.course_id
      WHERE co.is_deleted = false
        AND c.is_deleted = false
        AND co.status IN ('planned', 'active')
      ORDER BY co.academic_year DESC, co.term ASC, c.title ASC
    `;

    const offeringsResult = await db.query(offeringsQuery, [student.id]);

    res.json({
      sign_up_status: student.sign_up_status,
      offerings: offeringsResult.rows
    });
  } catch (error) {
    console.error('Error fetching payment options:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createPaymentIntent = async (req, res) => {
  try {
    const stripe = getStripeClient();

    if (!stripe) {
      return res.status(503).json({
        message: 'Online payments are not yet enabled. Please contact the Educatta admin team to complete your enrollment.'
      });
    }

    const userId = req.user.id;
    const { course_offering_id } = req.body;

    if (!course_offering_id) {
      return res.status(400).json({ message: 'course_offering_id is required' });
    }

    const studentQuery = `
      SELECT s.id, u.sign_up_status, u.email, u.first_name, u.last_name
      FROM public.students s
      JOIN public.users u ON u.id = s.user_id
      WHERE s.user_id = $1
    `;

    const studentResult = await db.query(studentQuery, [userId]);

    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const student = studentResult.rows[0];

    if (student.sign_up_status !== 'payment_pending') {
      return res.status(400).json({
        message: 'Payment is only available after second interview approval'
      });
    }

    const offeringQuery = `
      SELECT co.id, co.enrollment_fee, co.currency, c.title, c.code
      FROM public.course_offerings co
      JOIN public.courses c ON c.id = co.course_id
      WHERE co.id = $1 AND co.is_deleted = false
    `;

    const offeringResult = await db.query(offeringQuery, [course_offering_id]);

    if (offeringResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course offering not found' });
    }

    const offering = offeringResult.rows[0];

    const amount = parseNullableNumeric(offering.enrollment_fee);

    if (amount === null || amount <= 0) {
      return res.status(400).json({
        message: 'Selected course does not have a valid enrollment fee'
      });
    }

    const insertPaymentQuery = `
      INSERT INTO public.student_payments (
        student_id,
        course_offering_id,
        amount,
        currency,
        status,
        provider
      ) VALUES ($1, $2, $3, $4, 'pending', 'stripe')
      RETURNING *
    `;

    const paymentResult = await db.query(insertPaymentQuery, [
      student.id,
      course_offering_id,
      amount,
      offering.currency || 'AUD'
    ]);

    const paymentRecord = paymentResult.rows[0];
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const unitAmount = Math.round(amount * 100);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: student.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: (offering.currency || 'AUD').toLowerCase(),
            unit_amount: unitAmount,
            product_data: {
              name: `${offering.title} (${offering.code})`,
              description: `Enrollment fee for ${offering.term || ''} ${offering.academic_year || ''}`.trim()
            }
          }
        }
      ],
      metadata: {
        payment_id: String(paymentRecord.id),
        student_id: String(student.id),
        course_offering_id: String(course_offering_id)
      },
      success_url: `${frontendUrl}/student/payment?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/student/payment?checkout=cancel`
    });

    await db.query(
      `
        UPDATE public.student_payments
        SET checkout_session_id = $1, updated_at = NOW()
        WHERE id = $2
      `,
      [session.id, paymentRecord.id]
    );

    res.status(201).json({
      message: 'Checkout session created',
      payment: {
        ...paymentRecord,
        checkout_session_id: session.id
      },
      checkout_url: session.url,
      checkout_session_id: session.id
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    const stripeMsg = error?.raw?.message || error?.message;
    res.status(500).json({ message: stripeMsg || 'Server error' });
  }
};

const confirmPayment = async (req, res) => {
  return res.status(400).json({
    message: 'Manual payment confirmation is disabled. Complete checkout via Stripe.'
  });
};

const getPaymentStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const sessionId = (req.query?.session_id || '').trim();

    const studentQuery = `
      SELECT s.id, s.is_paid, u.sign_up_status
      FROM public.students s
      JOIN public.users u ON u.id = s.user_id
      WHERE s.user_id = $1
    `;

    let studentResult = await db.query(studentQuery, [userId]);

    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    let student = studentResult.rows[0];

    // Fallback finalization: if Stripe webhook is delayed, verify session on-demand.
    if (sessionId && student.sign_up_status === 'payment_pending') {
      try {
        const stripe = getStripeClient();

        if (stripe) {
          const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

          if (checkoutSession && checkoutSession.payment_status === 'paid') {
            await finalizePaymentBySessionId(
              checkoutSession.id,
              checkoutSession.payment_intent,
              student.id
            );

            studentResult = await db.query(studentQuery, [userId]);
            student = studentResult.rows[0] || student;
          }
        }
      } catch (sessionError) {
        console.error('Error verifying checkout session during payment status check:', sessionError.message);
      }
    }

    const latestPaymentQuery = `
      SELECT sp.*, c.title AS course_title, c.code AS course_code
      FROM public.student_payments sp
      JOIN public.course_offerings co ON co.id = sp.course_offering_id
      JOIN public.courses c ON c.id = co.course_id
      WHERE sp.student_id = $1
      ORDER BY sp.created_at DESC
      LIMIT 1
    `;

    const latestPaymentResult = await db.query(latestPaymentQuery, [student.id]);

    res.json({
      sign_up_status: student.sign_up_status,
      is_paid: student.is_paid,
      latest_payment: latestPaymentResult.rows[0] || null
    });
  } catch (error) {
    console.error('Error fetching payment status:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


module.exports = {
  getStudentProfile,
  bookInterview,
  updateStudentProfile,
  uploadStudentProfilePicture,
  requestFinalApproval,
  completeProfile,
  getUpcomingClasses,
  getRecentAssignments,
  getNotifications,
  getGrades,
  getPaymentOptions,
  createPaymentIntent,
  getPaymentStatus,
};