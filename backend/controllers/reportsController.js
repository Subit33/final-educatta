const db = require('../config/db');

const DATE_RANGE_INTERVALS = {
  week: '7 days',
  month: '30 days',
  quarter: '90 days',
  year: '365 days'
};

const gradePointExpression = (alias = 'e') => `
  COALESCE(
    ${alias}.grade_points,
    CASE ${alias}.grade
      WHEN 'A+' THEN 4
      WHEN 'A' THEN 4
      WHEN 'A-' THEN 3.7
      WHEN 'B+' THEN 3.3
      WHEN 'B' THEN 3
      WHEN 'B-' THEN 2.7
      WHEN 'C+' THEN 2.3
      WHEN 'C' THEN 2
      WHEN 'C-' THEN 1.7
      WHEN 'D' THEN 1
      ELSE NULL
    END
  )
`;

const addDateRangeFilter = (filters, params, column, dateRange) => {
  const interval = DATE_RANGE_INTERVALS[dateRange];

  if (!interval) {
    return null;
  }

  params.push(interval);
  filters.push(`${column} >= NOW() - $${params.length}::interval`);
  return `$${params.length}::interval`;
};

const addCourseFilter = (filters, params, courseId, column = 'c.id') => {
  if (!courseId || courseId === 'all') {
    return;
  }

  const parsedCourseId = Number.parseInt(courseId, 10);
  if (Number.isNaN(parsedCourseId)) {
    return;
  }

  params.push(parsedCourseId);
  filters.push(`${column} = $${params.length}`);
};

const toInt = (value) => Number.parseInt(value || 0, 10);
const toFloat = (value) => Number.parseFloat(value || 0);

const getEnrollmentStats = async (req, res) => {
  try {
    const { date_range: dateRange = 'month', course_id: courseId = 'all' } = req.query;
    const filters = ['e.is_deleted = false', 'co.is_deleted = false', 'c.is_deleted = false'];
    const params = [];

    addDateRangeFilter(filters, params, 'e.created_at', dateRange);
    addCourseFilter(filters, params, courseId);

    const whereClause = filters.join(' AND ');

    const summaryQuery = `
      SELECT
        COUNT(*)::int AS total_enrollments,
        COUNT(CASE WHEN e.status = 'active' THEN 1 END)::int AS active_enrollments,
        COUNT(CASE WHEN e.status = 'completed' THEN 1 END)::int AS completed_enrollments,
        COUNT(CASE WHEN e.status = 'dropped' THEN 1 END)::int AS dropped_enrollments,
        ROUND(COALESCE(AVG(${gradePointExpression('e')}), 0)::numeric, 2) AS avg_gpa,
        ROUND(
          COALESCE(
            COUNT(CASE WHEN e.status = 'completed' THEN 1 END)::numeric
            / NULLIF(COUNT(*), 0)
            * 100,
            0
          ),
          1
        ) AS completion_rate
      FROM public.enrollments e
      JOIN public.course_offerings co ON e.course_offering_id = co.id
      JOIN public.courses c ON co.course_id = c.id
      WHERE ${whereClause}
    `;

    const breakdownQuery = `
      SELECT COALESCE(e.status, 'unknown') AS status, COUNT(*)::int AS count
      FROM public.enrollments e
      JOIN public.course_offerings co ON e.course_offering_id = co.id
      JOIN public.courses c ON co.course_id = c.id
      WHERE ${whereClause}
      GROUP BY e.status
      ORDER BY count DESC
    `;

    const topCoursesQuery = `
      SELECT
        c.id,
        c.code,
        c.title,
        COUNT(*)::int AS count,
        COUNT(CASE WHEN e.status = 'active' THEN 1 END)::int AS active_count,
        COUNT(CASE WHEN e.status = 'completed' THEN 1 END)::int AS completed_count
      FROM public.enrollments e
      JOIN public.course_offerings co ON e.course_offering_id = co.id
      JOIN public.courses c ON co.course_id = c.id
      WHERE ${whereClause}
      GROUP BY c.id, c.code, c.title
      ORDER BY count DESC, c.title ASC
      LIMIT 6
    `;

    const [summaryResult, breakdownResult, topCoursesResult] = await Promise.all([
      db.query(summaryQuery, params),
      db.query(breakdownQuery, params),
      db.query(topCoursesQuery, params)
    ]);

    res.json({
      summary: summaryResult.rows[0],
      status_breakdown: breakdownResult.rows,
      top_courses: topCoursesResult.rows
    });
  } catch (error) {
    console.error('Error fetching enrollment stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getRevenueStats = async (req, res) => {
  try {
    const { date_range: dateRange = 'month' } = req.query;
    const filters = ['s.is_deleted = false', 'u.is_deleted = false'];
    const params = [];

    addDateRangeFilter(filters, params, 's.created_at', dateRange);
    const whereClause = filters.join(' AND ');

    const summaryQuery = `
      SELECT
        COUNT(*)::int AS total_students,
        COUNT(CASE WHEN s.is_paid = true THEN 1 END)::int AS paid_students,
        COUNT(CASE WHEN s.is_paid = false AND s.trial_end_date >= NOW() THEN 1 END)::int AS active_trials,
        COUNT(CASE WHEN s.is_paid = false AND s.trial_end_date BETWEEN NOW() AND NOW() + INTERVAL '7 days' THEN 1 END)::int AS trial_ending_soon,
        ROUND(
          COALESCE(
            COUNT(CASE WHEN s.is_paid = true THEN 1 END)::numeric
            / NULLIF(COUNT(*), 0)
            * 100,
            0
          ),
          1
        ) AS conversion_rate
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE ${whereClause}
    `;

    const breakdownQuery = `
      SELECT COALESCE(u.sign_up_status, 'unknown') AS status, COUNT(*)::int AS count
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE ${whereClause}
      GROUP BY u.sign_up_status
      ORDER BY count DESC
    `;

    const [summaryResult, breakdownResult] = await Promise.all([
      db.query(summaryQuery, params),
      db.query(breakdownQuery, params)
    ]);

    res.json({
      summary: summaryResult.rows[0],
      status_breakdown: breakdownResult.rows
    });
  } catch (error) {
    console.error('Error fetching lifecycle stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTeacherPerformance = async (req, res) => {
  try {
    const { date_range: dateRange = 'month' } = req.query;
    const interval = DATE_RANGE_INTERVALS[dateRange];
    const params = interval ? [interval] : [];
    const intervalPlaceholder = interval ? '$1::interval' : null;

    const offeringsDateClause = intervalPlaceholder ? `AND co.created_at >= NOW() - ${intervalPlaceholder}` : '';
    const enrollmentsDateClause = intervalPlaceholder ? `AND e.created_at >= NOW() - ${intervalPlaceholder}` : '';
    const interviewsDateClause = intervalPlaceholder ? `AND ti.created_at >= NOW() - ${intervalPlaceholder}` : '';

    const query = `
      SELECT
        t.id,
        t.teacher_id,
        u.first_name,
        u.last_name,
        t.application_status,
        COALESCE(t.rating, 0) AS avg_rating,
        COALESCE(t.milestones_completed, 0) AS milestones_completed,
        (
          SELECT COUNT(*)::int
          FROM public.course_offerings co
          WHERE co.teacher_id = t.id
            AND co.is_deleted = false
            ${offeringsDateClause}
        ) AS classes_taught,
        (
          SELECT COUNT(DISTINCT e.student_id)::int
          FROM public.course_offerings co
          JOIN public.enrollments e ON e.course_offering_id = co.id
          WHERE co.teacher_id = t.id
            AND co.is_deleted = false
            AND e.is_deleted = false
            ${enrollmentsDateClause}
        ) AS total_students,
        (
          SELECT COUNT(DISTINCT e.student_id)::int
          FROM public.course_offerings co
          JOIN public.enrollments e ON e.course_offering_id = co.id
          WHERE co.teacher_id = t.id
            AND co.is_deleted = false
            AND e.is_deleted = false
            AND e.status = 'active'
            ${enrollmentsDateClause}
        ) AS active_students,
        (
          SELECT COUNT(DISTINCT e.student_id)::int
          FROM public.course_offerings co
          JOIN public.enrollments e ON e.course_offering_id = co.id
          WHERE co.teacher_id = t.id
            AND co.is_deleted = false
            AND e.is_deleted = false
            AND e.status = 'completed'
            ${enrollmentsDateClause}
        ) AS completed_students,
        (
          SELECT ROUND(COALESCE(AVG(${gradePointExpression('e')}), 0)::numeric, 2)
          FROM public.course_offerings co
          JOIN public.enrollments e ON e.course_offering_id = co.id
          WHERE co.teacher_id = t.id
            AND co.is_deleted = false
            AND e.is_deleted = false
            ${enrollmentsDateClause}
        ) AS avg_student_gpa,
        (
          SELECT ROUND(
            COALESCE(
              AVG(
                CASE
                  WHEN co.max_capacity > 0 THEN (co.current_enrollment::numeric / co.max_capacity) * 100
                  ELSE 0
                END
              ),
              0
            ),
            1
          )
          FROM public.course_offerings co
          WHERE co.teacher_id = t.id
            AND co.is_deleted = false
            ${offeringsDateClause}
        ) AS avg_fill_rate,
        (
          SELECT COUNT(*)::int
          FROM public.teacher_interviews ti
          WHERE ti.teacher_id = t.id
            AND ti.status = 'scheduled'
            ${interviewsDateClause}
        ) AS scheduled_interviews,
        (
          SELECT COUNT(*)::int
          FROM public.teacher_interviews ti
          WHERE ti.teacher_id = t.id
            AND ti.status = 'completed'
            ${interviewsDateClause}
        ) AS completed_interviews
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.is_deleted = false
        AND u.is_deleted = false
      ORDER BY total_students DESC, classes_taught DESC, u.first_name ASC
    `;

    const statusBreakdownQuery = `
      SELECT application_status AS status, COUNT(*)::int AS count
      FROM public.teachers
      WHERE is_deleted = false
      GROUP BY application_status
      ORDER BY count DESC
    `;

    const [teachersResult, breakdownResult] = await Promise.all([
      db.query(query, params),
      db.query(statusBreakdownQuery)
    ]);

    const teachers = teachersResult.rows;
    const summary = {
      total_teachers: teachers.length,
      active_teachers: teachers.filter((teacher) => teacher.application_status === 'active').length,
      total_students: teachers.reduce((sum, teacher) => sum + toInt(teacher.total_students), 0),
      avg_rating: teachers.length
        ? (teachers.reduce((sum, teacher) => sum + toFloat(teacher.avg_rating), 0) / teachers.length).toFixed(1)
        : '0.0'
    };

    res.json({
      teachers,
      summary,
      status_breakdown: breakdownResult.rows
    });
  } catch (error) {
    console.error('Error fetching teacher performance:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getCoursePopularity = async (req, res) => {
  try {
    const { date_range: dateRange = 'month' } = req.query;
    const joinFilters = ['e.is_deleted = false'];
    const params = [];

    addDateRangeFilter(joinFilters, params, 'e.created_at', dateRange);
    const joinClause = joinFilters.join(' AND ');

    const query = `
      SELECT
        c.id,
        c.code,
        c.title,
        c.level,
        COUNT(DISTINCT co.id)::int AS total_classes,
        COUNT(DISTINCT e.id)::int AS total_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.id END)::int AS active_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.id END)::int AS completed_enrollments,
        ROUND(COALESCE(AVG(${gradePointExpression('e')}), 0)::numeric, 2) AS avg_gpa,
        ROUND(COALESCE(AVG(co.current_enrollment), 0)::numeric, 1) AS avg_class_size,
        ROUND(
          COALESCE(
            AVG(
              CASE
                WHEN co.max_capacity > 0 THEN (co.current_enrollment::numeric / co.max_capacity) * 100
                ELSE 0
              END
            ),
            0
          ),
          1
        ) AS fill_rate
      FROM public.courses c
      LEFT JOIN public.course_offerings co
        ON c.id = co.course_id
       AND co.is_deleted = false
      LEFT JOIN public.enrollments e
        ON co.id = e.course_offering_id
       AND ${joinClause}
      WHERE c.is_deleted = false
      GROUP BY c.id, c.code, c.title, c.level
      ORDER BY total_enrollments DESC, c.title ASC
    `;

    const levelBreakdownQuery = `
      SELECT COALESCE(level, 'Unspecified') AS status, COUNT(*)::int AS count
      FROM public.courses
      WHERE is_deleted = false
      GROUP BY level
      ORDER BY count DESC
    `;

    const [coursesResult, breakdownResult] = await Promise.all([
      db.query(query, params),
      db.query(levelBreakdownQuery)
    ]);

    const courses = coursesResult.rows;
    const summary = {
      total_courses: courses.length,
      total_enrollments: courses.reduce((sum, course) => sum + toInt(course.total_enrollments), 0),
      avg_class_size: courses.length
        ? (courses.reduce((sum, course) => sum + toFloat(course.avg_class_size), 0) / courses.length).toFixed(1)
        : '0.0'
    };

    res.json({
      courses,
      summary,
      level_breakdown: breakdownResult.rows
    });
  } catch (error) {
    console.error('Error fetching course popularity:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getStudentProgress = async (req, res) => {
  try {
    const { date_range: dateRange = 'month' } = req.query;
    const interval = DATE_RANGE_INTERVALS[dateRange];
    const params = interval ? [interval] : [];
    const intervalPlaceholder = interval ? '$1::interval' : null;
    const enrollmentsDateClause = intervalPlaceholder ? `AND e.created_at >= NOW() - ${intervalPlaceholder}` : '';
    const attendanceDateClause = intervalPlaceholder ? `AND a.created_at >= NOW() - ${intervalPlaceholder}` : '';

    const query = `
      SELECT
        s.id,
        s.student_id,
        u.first_name,
        u.last_name,
        u.sign_up_status,
        s.is_paid,
        COUNT(DISTINCT e.course_offering_id)::int AS total_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.course_offering_id END)::int AS active_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.course_offering_id END)::int AS completed_enrollments,
        ROUND(COALESCE(AVG(${gradePointExpression('e')}), 0)::numeric, 2) AS avg_gpa,
        (
          SELECT COUNT(*)::int
          FROM public.attendance a
          WHERE a.student_id = s.id
            AND a.is_deleted = false
            AND a.status = 'present'
            ${attendanceDateClause}
        ) AS attendance_days
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      LEFT JOIN public.enrollments e
        ON s.id = e.student_id
       AND e.is_deleted = false
       ${enrollmentsDateClause}
      WHERE s.is_deleted = false
        AND u.is_deleted = false
      GROUP BY s.id, s.student_id, u.first_name, u.last_name, u.sign_up_status, s.is_paid
      ORDER BY completed_enrollments DESC, avg_gpa DESC, u.first_name ASC
    `;

    const statusBreakdownQuery = `
      SELECT COALESCE(u.sign_up_status, 'unknown') AS status, COUNT(*)::int AS count
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE s.is_deleted = false
        AND u.is_deleted = false
      GROUP BY u.sign_up_status
      ORDER BY count DESC
    `;

    const [studentsResult, breakdownResult] = await Promise.all([
      db.query(query, params),
      db.query(statusBreakdownQuery)
    ]);

    const students = studentsResult.rows;
    const summary = {
      total_students: students.length,
      paid_students: students.filter((student) => student.is_paid === true).length,
      active_students: students.filter((student) => toInt(student.active_enrollments) > 0).length,
      avg_gpa: students.length
        ? (students.reduce((sum, student) => sum + toFloat(student.avg_gpa), 0) / students.length).toFixed(2)
        : '0.00'
    };

    res.json({
      students,
      summary,
      status_breakdown: breakdownResult.rows
    });
  } catch (error) {
    console.error('Error fetching student progress:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getFinancialSummary = async (req, res) => {
  try {
    const { date_range: dateRange = 'month' } = req.query;
    const filters = ['s.is_deleted = false', 'u.is_deleted = false'];
    const params = [];

    addDateRangeFilter(filters, params, 's.created_at', dateRange);
    const whereClause = filters.join(' AND ');

    const summaryQuery = `
      SELECT
        COUNT(*)::int AS total_students,
        COUNT(CASE WHEN s.is_paid = true THEN 1 END)::int AS paid_students,
        COUNT(CASE WHEN s.is_paid = false AND s.trial_end_date >= NOW() THEN 1 END)::int AS active_trials,
        COUNT(CASE WHEN s.is_paid = false AND s.trial_end_date BETWEEN NOW() AND NOW() + INTERVAL '7 days' THEN 1 END)::int AS trial_ending_soon,
        COUNT(CASE WHEN u.sign_up_status = 'pending_approval' THEN 1 END)::int AS pending_approval_students,
        ROUND(
          COALESCE(
            COUNT(CASE WHEN s.is_paid = true THEN 1 END)::numeric
            / NULLIF(COUNT(*), 0)
            * 100,
            0
          ),
          1
        ) AS conversion_rate
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE ${whereClause}
    `;

    const statusBreakdownQuery = `
      SELECT COALESCE(u.sign_up_status, 'unknown') AS status, COUNT(*)::int AS count
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE ${whereClause}
      GROUP BY u.sign_up_status
      ORDER BY count DESC
    `;

    const [summaryResult, breakdownResult] = await Promise.all([
      db.query(summaryQuery, params),
      db.query(statusBreakdownQuery, params)
    ]);

    res.json({
      summary: summaryResult.rows[0],
      status_breakdown: breakdownResult.rows
    });
  } catch (error) {
    console.error('Error fetching student lifecycle summary:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getEnrollmentStats,
  getRevenueStats,
  getTeacherPerformance,
  getCoursePopularity,
  getStudentProgress,
  getFinancialSummary
};