const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused'];
const HOMEWORK_STATUSES = ['complete', 'partial', 'incomplete', 'not_set'];
const BEHAVIOUR_STATUSES = ['excellent', 'good', 'fair', 'needs_attention'];

let trackingSchemaPromise = null;

const ensureTeacherTrackingSchema = async () => {
  if (trackingSchemaPromise) {
    return trackingSchemaPromise;
  }

  trackingSchemaPromise = (async () => {
    await db.query(`
      CREATE TABLE IF NOT EXISTS public.class_student_feedback (
        id SERIAL PRIMARY KEY,
        course_offering_id INTEGER NOT NULL REFERENCES public.course_offerings(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
        teacher_id INTEGER REFERENCES public.teachers(id) ON DELETE SET NULL,
        session_date DATE NOT NULL,
        homework_status VARCHAR(20),
        behaviour_status VARCHAR(30),
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT class_student_feedback_homework_status_check CHECK (
          homework_status IS NULL OR homework_status = ANY (ARRAY['complete', 'partial', 'incomplete', 'not_set'])
        ),
        CONSTRAINT class_student_feedback_behaviour_status_check CHECK (
          behaviour_status IS NULL OR behaviour_status = ANY (ARRAY['excellent', 'good', 'fair', 'needs_attention'])
        ),
        CONSTRAINT class_student_feedback_unique_session UNIQUE (course_offering_id, student_id, session_date)
      )
    `);

    await db.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_unique_session
      ON public.attendance (course_offering_id, student_id, date)
      WHERE is_deleted = false
    `);
  })();

  return trackingSchemaPromise;
};

const getTeacherIdForUser = async (userId) => {
  const teacherQuery = `
    SELECT t.id FROM public.teachers t
    JOIN public.users u ON t.user_id = u.id
    WHERE u.id = $1
  `;

  const teacherResult = await db.query(teacherQuery, [userId]);
  return teacherResult.rows[0]?.id || null;
};

const getAssignedClassForTeacher = async (teacherId, classId) => {
  const result = await db.query(
    `
      SELECT co.id, co.course_id
      FROM public.course_offerings co
      WHERE co.id = $1 AND co.teacher_id = $2 AND co.is_deleted = false
    `,
    [classId, teacherId]
  );

  return result.rows[0] || null;
};

const normalizeSessionDate = (value) => {
  const raw = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return null;
  }
  return raw;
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
    
    const coursesQuery = `
      SELECT DISTINCT c.id, c.code, c.title, c.description, c.level
      FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      WHERE co.teacher_id = $1 AND co.is_deleted = false AND c.is_deleted = false
      ORDER BY c.code
    `;

    const result = await db.query(coursesQuery, [teacherId]);
    const courses = [];

    for (const course of result.rows) {
      const classesQuery = `
        SELECT co.id,
               co.academic_year,
               co.term,
               co.start_date,
               co.end_date,
               co.status AS class_status,
               co.campus,
               co.room_number,
               co.max_capacity,
               co.current_enrollment
        FROM public.course_offerings co
        WHERE co.course_id = $1
          AND co.teacher_id = $2
          AND co.is_deleted = false
        ORDER BY co.start_date NULLS LAST, co.id
      `;

      const classResult = await db.query(classesQuery, [course.id, teacherId]);
      let totalStudents = 0;

      const classes = [];
      for (const classItem of classResult.rows) {
        const scheduleQuery = `
          SELECT day_of_week, start_time, end_time, room_number
          FROM public.course_schedules
          WHERE course_offering_id = $1
          ORDER BY day_of_week, start_time
        `;

        const studentQuery = `
          SELECT e.id AS enrollment_id,
                 e.status AS enrollment_status,
                 e.grade,
                 e.grade_points,
                 s.id AS student_id,
                 s.student_id AS student_code,
                 u.first_name,
                 u.last_name,
                 u.email
          FROM public.enrollments e
          JOIN public.students s ON e.student_id = s.id
          JOIN public.users u ON s.user_id = u.id
          WHERE e.course_offering_id = $1 AND e.is_deleted = false
          ORDER BY u.last_name, u.first_name
        `;

        const [scheduleResult, studentResult] = await Promise.all([
          db.query(scheduleQuery, [classItem.id]),
          db.query(studentQuery, [classItem.id])
        ]);

        totalStudents += studentResult.rows.length;
        classes.push({
          ...classItem,
          schedules: scheduleResult.rows,
          students: studentResult.rows,
          student_count: studentResult.rows.length
        });
      }

      courses.push({
        ...course,
        student_count: totalStudents,
        class_count: classes.length,
        classes
      });
    }

    res.json(courses);
  } catch (error) {
    console.error('Error fetching teacher courses:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getCourseById = async (req, res) => {
  try {
    const userId = req.user.id;
    const courseId = Number(req.params.id || req.params.courseId);
    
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
    
    // Get course details
    const courseQuery = `
      SELECT c.*, 
             COUNT(DISTINCT e.id) as student_count,
             array_agg(DISTINCT s.id) as student_ids
      FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      LEFT JOIN public.enrollments e ON co.id = e.course_offering_id AND e.is_deleted = false
      LEFT JOIN public.students s ON e.student_id = s.id
      WHERE c.id = $1 AND co.teacher_id = $2 AND c.is_deleted = false
      GROUP BY c.id
    `;
    
    const result = await db.query(courseQuery, [courseId, teacherId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching course details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createCourse = async (_req, res) => {
  res.status(403).json({
    message: 'Teachers cannot create courses. Courses and class assignments are managed by admin.'
  });
};

const updateCourse = async (_req, res) => {
  res.status(403).json({
    message: 'Teachers cannot update courses. Courses and class assignments are managed by admin.'
  });
};

const deleteCourse = async (_req, res) => {
  res.status(403).json({
    message: 'Teachers cannot delete courses. Courses and class assignments are managed by admin.'
  });
};

const getClassSessionRecords = async (req, res) => {
  try {
    await ensureTeacherTrackingSchema();

    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const classId = Number(req.params.classId);
    const sessionDate = normalizeSessionDate(req.query.date);

    if (!Number.isFinite(classId)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }

    if (!sessionDate) {
      return res.status(400).json({ message: 'A valid session date is required.' });
    }

    const assignedClass = await getAssignedClassForTeacher(teacherId, classId);
    if (!assignedClass) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const studentResult = await db.query(
      `
        SELECT s.id AS student_id,
               e.id AS enrollment_id,
               s.student_id AS student_code,
               u.first_name,
               u.last_name,
               u.email,
               e.status AS enrollment_status
        FROM public.enrollments e
        JOIN public.students s ON e.student_id = s.id
        JOIN public.users u ON s.user_id = u.id
        WHERE e.course_offering_id = $1 AND e.is_deleted = false
        ORDER BY u.last_name, u.first_name
      `,
      [classId]
    );

    const attendanceResult = await db.query(
      `
        SELECT student_id, status, notes
        FROM public.attendance
        WHERE course_offering_id = $1 AND date = $2 AND is_deleted = false
      `,
      [classId, sessionDate]
    );

    const feedbackResult = await db.query(
      `
        SELECT student_id, homework_status, behaviour_status, notes
        FROM public.class_student_feedback
        WHERE course_offering_id = $1 AND session_date = $2
      `,
      [classId, sessionDate]
    );

    const attendanceMap = new Map(attendanceResult.rows.map((row) => [Number(row.student_id), row]));
    const feedbackMap = new Map(feedbackResult.rows.map((row) => [Number(row.student_id), row]));

    const records = studentResult.rows.map((student) => {
      const attendance = attendanceMap.get(Number(student.student_id));
      const feedback = feedbackMap.get(Number(student.student_id));

      return {
        student_id: student.student_id,
        enrollment_id: student.enrollment_id,
        student_code: student.student_code,
        first_name: student.first_name,
        last_name: student.last_name,
        email: student.email,
        enrollment_status: student.enrollment_status,
        attendance_status: attendance?.status || 'present',
        homework_status: feedback?.homework_status || 'not_set',
        behaviour_status: feedback?.behaviour_status || 'good',
        notes: feedback?.notes || attendance?.notes || ''
      };
    });

    res.json({ class_id: classId, date: sessionDate, records });
  } catch (error) {
    console.error('Error fetching class session records:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const saveClassSessionRecords = async (req, res) => {
  const client = await db.connect();

  try {
    await ensureTeacherTrackingSchema();

    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const classId = Number(req.params.classId);
    const sessionDate = normalizeSessionDate(req.body?.date);
    const records = Array.isArray(req.body?.records) ? req.body.records : [];

    if (!Number.isFinite(classId)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }

    if (!sessionDate) {
      return res.status(400).json({ message: 'A valid session date is required.' });
    }

    const assignedClass = await getAssignedClassForTeacher(teacherId, classId);
    if (!assignedClass) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const studentResult = await client.query(
      `
        SELECT DISTINCT e.student_id
        FROM public.enrollments e
        WHERE e.course_offering_id = $1 AND e.is_deleted = false
      `,
      [classId]
    );
    const validStudentIds = new Set(studentResult.rows.map((row) => Number(row.student_id)));

    await client.query('BEGIN');

    for (const record of records) {
      const studentId = Number(record?.student_id);
      const attendanceStatus = String(record?.attendance_status || '').trim().toLowerCase();
      const homeworkStatus = String(record?.homework_status || '').trim().toLowerCase() || null;
      const behaviourStatus = String(record?.behaviour_status || '').trim().toLowerCase() || null;
      const notes = String(record?.notes || '').trim() || null;

      if (!Number.isFinite(studentId) || !validStudentIds.has(studentId)) {
        throw new Error('One or more students do not belong to this class.');
      }

      if (!ATTENDANCE_STATUSES.includes(attendanceStatus)) {
        throw new Error('Attendance status must be present, absent, late, or excused.');
      }

      if (homeworkStatus && !HOMEWORK_STATUSES.includes(homeworkStatus)) {
        throw new Error('Homework status is invalid.');
      }

      if (behaviourStatus && !BEHAVIOUR_STATUSES.includes(behaviourStatus)) {
        throw new Error('Behaviour status is invalid.');
      }

      await client.query(
        `
          INSERT INTO public.attendance (course_offering_id, student_id, date, status, notes, is_deleted, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT (course_offering_id, student_id, date)
          WHERE is_deleted = false
          DO UPDATE SET
            status = EXCLUDED.status,
            notes = EXCLUDED.notes,
            updated_at = CURRENT_TIMESTAMP,
            is_deleted = false
        `,
        [classId, studentId, sessionDate, attendanceStatus, notes]
      );

      await client.query(
        `
          INSERT INTO public.class_student_feedback (course_offering_id, student_id, teacher_id, session_date, homework_status, behaviour_status, notes, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT (course_offering_id, student_id, session_date)
          DO UPDATE SET
            teacher_id = EXCLUDED.teacher_id,
            homework_status = EXCLUDED.homework_status,
            behaviour_status = EXCLUDED.behaviour_status,
            notes = EXCLUDED.notes,
            updated_at = CURRENT_TIMESTAMP
        `,
        [classId, studentId, teacherId, sessionDate, homeworkStatus, behaviourStatus, notes]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Class records saved successfully.' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error saving class session records:', error);
    res.status(400).json({ message: error.message || 'Unable to save class records.' });
  } finally {
    client.release();
  }
};

const getTeacherReports = async (req, res) => {
  try {
    await ensureTeacherTrackingSchema();

    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const summaryResult = await db.query(
      `
        WITH assigned_classes AS (
          SELECT COUNT(*)::int AS count
          FROM public.course_offerings co
          WHERE co.teacher_id = $1 AND co.is_deleted = false
        ),
        tracked_students AS (
          SELECT COUNT(DISTINCT e.student_id)::int AS count
          FROM public.enrollments e
          JOIN public.course_offerings co ON co.id = e.course_offering_id
          WHERE co.teacher_id = $1
            AND co.is_deleted = false
            AND e.is_deleted = false
        ),
        attendance_window AS (
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE a.status IN ('present', 'late', 'excused'))::int AS positive
          FROM public.attendance a
          JOIN public.course_offerings co ON co.id = a.course_offering_id
          WHERE co.teacher_id = $1
            AND co.is_deleted = false
            AND a.is_deleted = false
            AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        )
        SELECT
          (SELECT count FROM assigned_classes) AS assigned_classes,
          (SELECT count FROM tracked_students) AS tracked_students,
          (SELECT total FROM attendance_window) AS attendance_total,
          (SELECT positive FROM attendance_window) AS attendance_positive
      `,
      [teacherId]
    );

    const classReportResult = await db.query(
      `
        SELECT
          co.id AS class_id,
          c.code,
          c.title,
          co.academic_year,
          co.term,
          COUNT(a.id)::int AS attendance_records,
          ROUND(
            100.0
            * COUNT(a.id) FILTER (WHERE a.status IN ('present', 'late', 'excused'))
            / NULLIF(COUNT(a.id), 0),
            1
          ) AS attendance_percent,
          AVG(
            CASE f.homework_status
              WHEN 'complete' THEN 4
              WHEN 'partial' THEN 3
              WHEN 'not_set' THEN 2
              WHEN 'incomplete' THEN 1
              ELSE NULL
            END
          ) AS homework_score,
          AVG(
            CASE f.behaviour_status
              WHEN 'excellent' THEN 4
              WHEN 'good' THEN 3
              WHEN 'fair' THEN 2
              WHEN 'needs_attention' THEN 1
              ELSE NULL
            END
          ) AS behaviour_score
        FROM public.course_offerings co
        JOIN public.courses c ON c.id = co.course_id
        LEFT JOIN public.attendance a
          ON a.course_offering_id = co.id
         AND a.is_deleted = false
         AND a.date >= CURRENT_DATE - INTERVAL '60 days'
        LEFT JOIN public.class_student_feedback f
          ON f.course_offering_id = co.id
         AND f.session_date >= CURRENT_DATE - INTERVAL '60 days'
        WHERE co.teacher_id = $1
          AND co.is_deleted = false
          AND c.is_deleted = false
        GROUP BY co.id, c.code, c.title, co.academic_year, co.term
        ORDER BY co.academic_year DESC NULLS LAST, co.term DESC NULLS LAST, c.code ASC
      `,
      [teacherId]
    );

    const summaryRow = summaryResult.rows[0] || {};
    const attendanceTotal = Number(summaryRow.attendance_total || 0);
    const attendancePositive = Number(summaryRow.attendance_positive || 0);
    const attendanceAverage = attendanceTotal > 0
      ? Math.round((attendancePositive / attendanceTotal) * 100)
      : null;

    const mapScoreToLabel = (score, type) => {
      if (!Number.isFinite(Number(score))) return 'No data';
      const numericScore = Number(score);

      if (type === 'homework') {
        if (numericScore >= 3.6) return 'High';
        if (numericScore >= 2.6) return 'Good';
        if (numericScore >= 1.8) return 'Developing';
        return 'Needs Attention';
      }

      if (numericScore >= 3.6) return 'Excellent';
      if (numericScore >= 2.6) return 'Good';
      if (numericScore >= 1.8) return 'Fair';
      return 'Needs Attention';
    };

    const classReports = classReportResult.rows.map((row) => ({
      class_id: row.class_id,
      class_name: `${row.code || 'Class'} - ${row.title || 'Untitled'} - ${row.academic_year ? `Year ${row.academic_year}` : 'Year TBA'}${row.term ? ` - Term ${row.term}` : ''}`,
      attendance_percent: Number.isFinite(Number(row.attendance_percent)) ? Number(row.attendance_percent) : null,
      homework_label: mapScoreToLabel(row.homework_score, 'homework'),
      behaviour_label: mapScoreToLabel(row.behaviour_score, 'behaviour')
    }));

    res.json({
      summary: {
        assigned_classes: Number(summaryRow.assigned_classes || 0),
        tracked_students: Number(summaryRow.tracked_students || 0),
        attendance_average: attendanceAverage
      },
      class_reports: classReports
    });
  } catch (error) {
    console.error('Error fetching teacher reports:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTeacherAssignments = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const metricsResult = await db.query(
      `
        WITH assignment_scope AS (
          SELECT a.id, a.due_date
          FROM public.assignments a
          JOIN public.course_offerings co ON co.id = a.course_offering_id
          WHERE co.teacher_id = $1
            AND co.is_deleted = false
            AND a.is_deleted = false
            AND a.is_published = true
        ),
        due_this_week AS (
          SELECT COUNT(*)::int AS count
          FROM assignment_scope
          WHERE due_date IS NOT NULL
            AND due_date >= CURRENT_DATE
            AND due_date < CURRENT_DATE + INTERVAL '7 days'
        ),
        submission_summary AS (
          SELECT
            COUNT(s.id)::int AS submitted,
            COUNT(*) FILTER (WHERE s.status IN ('late', 'resubmission_required'))::int AS follow_up
          FROM public.submissions s
          JOIN assignment_scope a ON a.id = s.assignment_id
          WHERE s.is_deleted = false
        )
        SELECT
          (SELECT count FROM due_this_week) AS assignments_due,
          COALESCE((SELECT submitted FROM submission_summary), 0) AS submitted,
          COALESCE((SELECT follow_up FROM submission_summary), 0) AS needs_follow_up
      `,
      [teacherId]
    );

    const listResult = await db.query(
      `
        SELECT
          a.id,
          a.course_offering_id,
          a.title,
          a.description,
          a.instructions,
          a.due_date,
          a.total_points,
          a.is_published,
          a.allow_late_submission,
          a.late_submission_penalty,
          c.code,
          c.title AS course_title,
          co.academic_year,
          co.term,
          COUNT(DISTINCT e.student_id)::int AS total_students,
          COUNT(DISTINCT s.student_id)::int AS submitted_students,
          COUNT(DISTINCT e.student_id) FILTER (
            WHERE s.id IS NULL OR s.status IN ('not_submitted', 'resubmission_required')
          )::int AS missing_students
        FROM public.assignments a
        JOIN public.course_offerings co ON co.id = a.course_offering_id
        JOIN public.courses c ON c.id = co.course_id
        LEFT JOIN public.enrollments e
          ON e.course_offering_id = co.id
         AND e.is_deleted = false
        LEFT JOIN public.submissions s
          ON s.assignment_id = a.id
         AND s.student_id = e.student_id
         AND s.is_deleted = false
        WHERE co.teacher_id = $1
          AND co.is_deleted = false
          AND c.is_deleted = false
          AND a.is_deleted = false
        GROUP BY a.id, c.code, c.title, co.academic_year, co.term
        ORDER BY a.due_date ASC NULLS LAST, a.created_at DESC
        LIMIT 12
      `,
      [teacherId]
    );

    const metricRow = metricsResult.rows[0] || {};

    const assignments = listResult.rows.map((row) => ({
      assignment_id: row.id,
      class_id: row.course_offering_id,
      title: row.title,
      description: row.description,
      instructions: row.instructions,
      due_date: row.due_date,
      total_points: row.total_points,
      is_published: row.is_published,
      allow_late_submission: row.allow_late_submission,
      late_submission_penalty: row.late_submission_penalty,
      class_name: `${row.code || 'Class'} - ${row.course_title || 'Untitled'}${row.academic_year ? ` - Year ${row.academic_year}` : ''}${row.term ? ` - Term ${row.term}` : ''}`,
      total_students: Number(row.total_students || 0),
      submitted_students: Number(row.submitted_students || 0),
      missing_students: Number(row.missing_students || 0)
    }));

    res.json({
      summary: {
        assignments_due: Number(metricRow.assignments_due || 0),
        submitted: Number(metricRow.submitted || 0),
        needs_follow_up: Number(metricRow.needs_follow_up || 0)
      },
      assignments
    });
  } catch (error) {
    console.error('Error fetching teacher assignments:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createTeacherAssignment = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const classId = Number(req.body?.class_id);
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim() || null;
    const instructions = String(req.body?.instructions || '').trim() || null;
    const dueDateRaw = String(req.body?.due_date || '').trim();
    const totalPointsRaw = Number(req.body?.total_points);
    const isPublished = Boolean(req.body?.is_published);
    const allowLateSubmission = Boolean(req.body?.allow_late_submission);
    const latePenaltyRaw = req.body?.late_submission_penalty;

    if (!Number.isFinite(classId)) {
      return res.status(400).json({ message: 'A valid class is required.' });
    }

    if (!title) {
      return res.status(400).json({ message: 'Assignment title is required.' });
    }

    const assignedClass = await getAssignedClassForTeacher(teacherId, classId);
    if (!assignedClass) {
      return res.status(404).json({ message: 'Class not found.' });
    }

    let dueDate = null;
    if (dueDateRaw) {
      const parsed = new Date(dueDateRaw);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ message: 'Due date is invalid.' });
      }
      dueDate = parsed.toISOString();
    }

    const totalPoints = Number.isFinite(totalPointsRaw) && totalPointsRaw > 0
      ? Math.round(totalPointsRaw)
      : 100;

    let latePenalty = null;
    if (latePenaltyRaw !== undefined && latePenaltyRaw !== null && String(latePenaltyRaw).trim() !== '') {
      const numericPenalty = Number(latePenaltyRaw);
      if (!Number.isFinite(numericPenalty) || numericPenalty < 0 || numericPenalty > 100) {
        return res.status(400).json({ message: 'Late submission penalty must be between 0 and 100.' });
      }
      latePenalty = Number(numericPenalty.toFixed(2));
    }

    const result = await db.query(
      `
        INSERT INTO public.assignments (
          course_offering_id,
          title,
          description,
          instructions,
          due_date,
          total_points,
          is_published,
          allow_late_submission,
          late_submission_penalty
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id
      `,
      [
        classId,
        title,
        description,
        instructions,
        dueDate,
        totalPoints,
        isPublished,
        allowLateSubmission,
        latePenalty
      ]
    );

    res.status(201).json({
      message: 'Assignment created successfully.',
      assignment_id: result.rows[0]?.id || null
    });
  } catch (error) {
    console.error('Error creating teacher assignment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateTeacherAssignment = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const assignmentId = Number(req.params.assignmentId);
    const classId = Number(req.body?.class_id);
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim() || null;
    const instructions = String(req.body?.instructions || '').trim() || null;
    const dueDateRaw = String(req.body?.due_date || '').trim();
    const totalPointsRaw = Number(req.body?.total_points);
    const isPublished = Boolean(req.body?.is_published);
    const allowLateSubmission = Boolean(req.body?.allow_late_submission);
    const latePenaltyRaw = req.body?.late_submission_penalty;

    if (!Number.isFinite(assignmentId)) {
      return res.status(400).json({ message: 'Assignment ID is invalid.' });
    }

    if (!Number.isFinite(classId)) {
      return res.status(400).json({ message: 'A valid class is required.' });
    }

    if (!title) {
      return res.status(400).json({ message: 'Assignment title is required.' });
    }

    const assignmentOwnershipResult = await db.query(
      `
        SELECT a.id
        FROM public.assignments a
        JOIN public.course_offerings co ON co.id = a.course_offering_id
        WHERE a.id = $1
          AND a.is_deleted = false
          AND co.teacher_id = $2
          AND co.is_deleted = false
      `,
      [assignmentId, teacherId]
    );

    if (assignmentOwnershipResult.rows.length === 0) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    const assignedClass = await getAssignedClassForTeacher(teacherId, classId);
    if (!assignedClass) {
      return res.status(404).json({ message: 'Class not found.' });
    }

    let dueDate = null;
    if (dueDateRaw) {
      const parsed = new Date(dueDateRaw);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ message: 'Due date is invalid.' });
      }
      dueDate = parsed.toISOString();
    }

    const totalPoints = Number.isFinite(totalPointsRaw) && totalPointsRaw > 0
      ? Math.round(totalPointsRaw)
      : 100;

    let latePenalty = null;
    if (latePenaltyRaw !== undefined && latePenaltyRaw !== null && String(latePenaltyRaw).trim() !== '') {
      const numericPenalty = Number(latePenaltyRaw);
      if (!Number.isFinite(numericPenalty) || numericPenalty < 0 || numericPenalty > 100) {
        return res.status(400).json({ message: 'Late submission penalty must be between 0 and 100.' });
      }
      latePenalty = Number(numericPenalty.toFixed(2));
    }

    await db.query(
      `
        UPDATE public.assignments
        SET
          course_offering_id = $1,
          title = $2,
          description = $3,
          instructions = $4,
          due_date = $5,
          total_points = $6,
          is_published = $7,
          allow_late_submission = $8,
          late_submission_penalty = $9,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $10
      `,
      [
        classId,
        title,
        description,
        instructions,
        dueDate,
        totalPoints,
        isPublished,
        allowLateSubmission,
        latePenalty,
        assignmentId
      ]
    );

    res.json({ message: 'Assignment updated successfully.' });
  } catch (error) {
    console.error('Error updating teacher assignment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteTeacherAssignment = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const assignmentId = Number(req.params.assignmentId);
    if (!Number.isFinite(assignmentId)) {
      return res.status(400).json({ message: 'Assignment ID is invalid.' });
    }

    const ownershipResult = await db.query(
      `
        SELECT a.id
        FROM public.assignments a
        JOIN public.course_offerings co ON co.id = a.course_offering_id
        WHERE a.id = $1
          AND a.is_deleted = false
          AND co.teacher_id = $2
          AND co.is_deleted = false
      `,
      [assignmentId, teacherId]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    await db.query(
      `
        UPDATE public.assignments
        SET is_deleted = true, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `,
      [assignmentId]
    );

    res.json({ message: 'Assignment deleted successfully.' });
  } catch (error) {
    console.error('Error deleting teacher assignment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTeacherSchedule = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const scheduleResult = await db.query(
      `
        SELECT
          cs.id AS schedule_id,
          cs.day_of_week,
          cs.start_time,
          cs.end_time,
          cs.room_number,
          co.id AS class_id,
          co.status AS class_status,
          co.campus,
          c.code,
          c.title
        FROM public.course_schedules cs
        JOIN public.course_offerings co ON co.id = cs.course_offering_id
        JOIN public.courses c ON c.id = co.course_id
        WHERE co.teacher_id = $1
          AND co.is_deleted = false
          AND c.is_deleted = false
        ORDER BY
          CASE cs.day_of_week
            WHEN 'monday' THEN 1
            WHEN 'tuesday' THEN 2
            WHEN 'wednesday' THEN 3
            WHEN 'thursday' THEN 4
            WHEN 'friday' THEN 5
            WHEN 'saturday' THEN 6
            ELSE 7
          END,
          cs.start_time
      `,
      [teacherId]
    );

    const schedule = scheduleResult.rows.map((row) => ({
      schedule_id: row.schedule_id,
      class_id: row.class_id,
      day: String(row.day_of_week || '').toLowerCase(),
      start_time: row.start_time,
      end_time: row.end_time,
      room: row.room_number || null,
      class_name: `${row.code || 'Class'} - ${row.title || 'Untitled'}`,
      status: row.class_status === 'active' ? 'confirmed' : 'scheduled',
      campus: row.campus || null
    }));

    res.json({ schedule });
  } catch (error) {
    console.error('Error fetching teacher schedule:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTeacherResources = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const summaryResult = await db.query(
      `
        WITH teacher_courses AS (
          SELECT DISTINCT co.course_id
          FROM public.course_offerings co
          WHERE co.teacher_id = $1 AND co.is_deleted = false
        ),
        resource_packs AS (
          SELECT COUNT(*)::int AS count
          FROM public.weekly_syllabus ws
          JOIN teacher_courses tc ON tc.course_id = ws.course_id
          WHERE ws.is_deleted = false
            AND ws.is_active = true
        ),
        lesson_guides AS (
          SELECT COUNT(*)::int AS count
          FROM public.weekly_syllabus ws
          JOIN teacher_courses tc ON tc.course_id = ws.course_id
          WHERE ws.is_deleted = false
            AND COALESCE(ws.teacher_lesson_plan_url, '') <> ''
        ),
        policy_docs AS (
          SELECT COUNT(*)::int AS count
          FROM public.syllabi s
          JOIN teacher_courses tc ON tc.course_id = s.course_id
          WHERE s.is_deleted = false
            AND s.is_active = true
        )
        SELECT
          (SELECT count FROM resource_packs) AS resource_packs,
          (SELECT count FROM lesson_guides) AS lesson_guides,
          (SELECT count FROM policy_docs) AS policy_docs
      `,
      [teacherId]
    );

    const resourcesResult = await db.query(
      `
        SELECT
          ws.id,
          ws.title,
          ws.term_number,
          ws.week_number,
          ws.student_booklet_url,
          ws.teacher_lesson_plan_url,
          c.code,
          c.title AS course_title
        FROM public.weekly_syllabus ws
        JOIN public.courses c ON c.id = ws.course_id
        JOIN public.course_offerings co ON co.course_id = c.id
        WHERE co.teacher_id = $1
          AND co.is_deleted = false
          AND ws.is_deleted = false
          AND ws.is_active = true
          AND c.is_deleted = false
        ORDER BY ws.updated_at DESC
        LIMIT 16
      `,
      [teacherId]
    );

    const resources = resourcesResult.rows.flatMap((row) => {
      const className = `${row.code || 'Class'} - ${row.course_title || 'Untitled'}`;
      const entries = [];

      if (row.teacher_lesson_plan_url) {
        entries.push({
          resource_id: `lesson-plan-${row.id}`,
          syllabus_id: row.id,
          type: 'lesson_plan',
          title: row.title,
          class_name: className,
          term_label: `Term ${row.term_number} • Week ${row.week_number}`,
          url: row.teacher_lesson_plan_url
        });
      }

      if (row.student_booklet_url) {
        entries.push({
          resource_id: `student-booklet-${row.id}`,
          syllabus_id: row.id,
          type: 'student_booklet',
          title: row.title,
          class_name: className,
          term_label: `Term ${row.term_number} • Week ${row.week_number}`,
          url: row.student_booklet_url
        });
      }

      return entries;
    });

    const summaryRow = summaryResult.rows[0] || {};

    res.json({
      summary: {
        resource_packs: Number(summaryRow.resource_packs || 0),
        lesson_guides: Number(summaryRow.lesson_guides || 0),
        policy_docs: Number(summaryRow.policy_docs || 0)
      },
      resources
    });
  } catch (error) {
    console.error('Error fetching teacher resources:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const uploadTeacherResource = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a file to upload.' });
    }

    const classId = Number(req.body?.class_id);
    const resourceType = String(req.body?.resource_type || '').trim().toLowerCase();
    const termNumber = Number(req.body?.term_number);
    const weekNumber = Number(req.body?.week_number);
    const title = String(req.body?.title || '').trim();

    if (!Number.isFinite(classId)) {
      return res.status(400).json({ message: 'A valid class is required.' });
    }

    if (!['lesson_plan', 'student_booklet'].includes(resourceType)) {
      return res.status(400).json({ message: 'Resource type must be lesson_plan or student_booklet.' });
    }

    if (!Number.isFinite(termNumber) || termNumber < 1 || termNumber > 4) {
      return res.status(400).json({ message: 'Term number must be between 1 and 4.' });
    }

    if (!Number.isFinite(weekNumber) || weekNumber < 1 || weekNumber > 40) {
      return res.status(400).json({ message: 'Week number must be between 1 and 40.' });
    }

    if (!title) {
      return res.status(400).json({ message: 'Resource title is required.' });
    }

    const assignedClass = await getAssignedClassForTeacher(teacherId, classId);
    if (!assignedClass) {
      return res.status(404).json({ message: 'Class not found.' });
    }

    const existingSyllabusResult = await db.query(
      `
        SELECT id
        FROM public.weekly_syllabus
        WHERE course_id = $1
          AND term_number = $2
          AND week_number = $3
          AND is_deleted = false
        ORDER BY id DESC
        LIMIT 1
      `,
      [assignedClass.course_id, termNumber, weekNumber]
    );

    let syllabusId = existingSyllabusResult.rows[0]?.id || null;

    if (!syllabusId) {
      const insertResult = await db.query(
        `
          INSERT INTO public.weekly_syllabus (
            course_id,
            week_number,
            term_number,
            title,
            description,
            content,
            is_active,
            is_deleted
          )
          VALUES ($1, $2, $3, $4, $5, $6, true, false)
          RETURNING id
        `,
        [
          assignedClass.course_id,
          weekNumber,
          termNumber,
          title,
          `Uploaded by teacher for Term ${termNumber}, Week ${weekNumber}`,
          ''
        ]
      );

      syllabusId = insertResult.rows[0]?.id || null;
    }

    if (!syllabusId) {
      return res.status(500).json({ message: 'Unable to prepare a syllabus record for this resource.' });
    }

    const resourcePath = req.file.path
      ? req.file.path.replace(/^.*\/uploads\//, 'uploads/')
      : null;

    if (!resourcePath) {
      return res.status(500).json({ message: 'Uploaded file path is invalid.' });
    }

    if (resourceType === 'lesson_plan') {
      await db.query(
        `
          UPDATE public.weekly_syllabus
          SET
            title = $1,
            teacher_lesson_plan_url = $2,
            updated_at = CURRENT_TIMESTAMP,
            is_active = true,
            is_deleted = false
          WHERE id = $3
        `,
        [title, resourcePath, syllabusId]
      );
    } else {
      await db.query(
        `
          UPDATE public.weekly_syllabus
          SET
            title = $1,
            student_booklet_url = $2,
            updated_at = CURRENT_TIMESTAMP,
            is_active = true,
            is_deleted = false
          WHERE id = $3
        `,
        [title, resourcePath, syllabusId]
      );
    }

    res.status(201).json({ message: 'Resource uploaded successfully.' });
  } catch (error) {
    console.error('Error uploading teacher resource:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteTeacherResource = async (req, res) => {
  try {
    const teacherId = await getTeacherIdForUser(req.user.id);
    if (!teacherId) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const syllabusId = Number(req.params.syllabusId);
    const resourceType = String(req.query.type || '').trim().toLowerCase();

    if (!Number.isFinite(syllabusId)) {
      return res.status(400).json({ message: 'Syllabus ID is invalid.' });
    }

    if (!['lesson_plan', 'student_booklet'].includes(resourceType)) {
      return res.status(400).json({ message: 'Resource type must be lesson_plan or student_booklet.' });
    }

    const ownershipResult = await db.query(
      `
        SELECT
          ws.id,
          ws.teacher_lesson_plan_url,
          ws.student_booklet_url
        FROM public.weekly_syllabus ws
        JOIN public.course_offerings co ON co.course_id = ws.course_id
        WHERE ws.id = $1
          AND ws.is_deleted = false
          AND co.teacher_id = $2
          AND co.is_deleted = false
        LIMIT 1
      `,
      [syllabusId, teacherId]
    );

    if (ownershipResult.rows.length === 0) {
      return res.status(404).json({ message: 'Resource not found.' });
    }

    const resourceRow = ownershipResult.rows[0];
    const resourcePath = resourceType === 'lesson_plan'
      ? resourceRow.teacher_lesson_plan_url
      : resourceRow.student_booklet_url;

    if (!resourcePath) {
      return res.status(404).json({ message: 'Selected resource file was not found.' });
    }

    if (resourceType === 'lesson_plan') {
      await db.query(
        `
          UPDATE public.weekly_syllabus
          SET teacher_lesson_plan_url = NULL, updated_at = CURRENT_TIMESTAMP
          WHERE id = $1
        `,
        [syllabusId]
      );
    } else {
      await db.query(
        `
          UPDATE public.weekly_syllabus
          SET student_booklet_url = NULL, updated_at = CURRENT_TIMESTAMP
          WHERE id = $1
        `,
        [syllabusId]
      );
    }

    const absolutePath = path.join(__dirname, '..', resourcePath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    res.json({ message: 'Resource deleted successfully.' });
  } catch (error) {
    console.error('Error deleting teacher resource:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getTeacherCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getClassSessionRecords,
  saveClassSessionRecords,
  getTeacherReports,
  getTeacherAssignments,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment,
  getTeacherSchedule,
  getTeacherResources,
  uploadTeacherResource,
  deleteTeacherResource
};