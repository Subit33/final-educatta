// controllers/reportsController.js
const db = require('../config/db');

// Get enrollment statistics
const getEnrollmentStats = async (req, res) => {
  try {
    const { date_range = 'month', course_id = 'all' } = req.query;
    
    let dateFilter = '';
    if (date_range === 'week') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '7 days'";
    } else if (date_range === 'month') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '30 days'";
    } else if (date_range === 'quarter') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '90 days'";
    } else if (date_range === 'year') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '365 days'";
    }
    
    let courseFilter = '';
    if (course_id !== 'all') {
      courseFilter = `AND c.id = ${course_id}`;
    }
    
    const query = `
      SELECT 
        COUNT(*) as total_enrollments,
        COUNT(CASE WHEN e.status = 'active' THEN 1 END) as active_enrollments,
        COUNT(CASE WHEN e.status = 'completed' THEN 1 END) as completed_enrollments,
        COUNT(CASE WHEN e.status = 'dropped' THEN 1 END) as dropped_enrollments,
        AVG(CASE WHEN e.grade IS NOT NULL THEN 
          CASE 
            WHEN e.grade = 'A' THEN 4
            WHEN e.grade = 'B' THEN 3
            WHEN e.grade = 'C' THEN 2
            WHEN e.grade = 'D' THEN 1
            ELSE 0
          END
        END) as avg_gpa
      FROM public.enrollments e
      JOIN public.course_offerings co ON e.course_offering_id = co.id
      JOIN public.courses c ON co.course_id = c.id
      WHERE e.is_deleted = false
        ${dateFilter}
        ${courseFilter}
    `;
    
    const result = await db.query(query);
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching enrollment stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get revenue statistics
const getRevenueStats = async (req, res) => {
  try {
    const { date_range = 'month' } = req.query;
    
    let dateFilter = '';
    if (date_range === 'week') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '7 days'";
    } else if (date_range === 'month') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '30 days'";
    } else if (date_range === 'quarter') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '90 days'";
    } else if (date_range === 'year') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '365 days'";
    }
    
    const query = `
      SELECT 
        COUNT(*) as total_payments,
        COALESCE(SUM(amount), 0) as total_revenue,
        COALESCE(AVG(amount), 0) as avg_payment,
        COALESCE(MIN(amount), 0) as min_payment,
        COALESCE(MAX(amount), 0) as max_payment
      FROM public.payments
      WHERE status = 'completed'
        AND is_deleted = false
        ${dateFilter}
    `;
    
    const result = await db.query(query);
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching revenue stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get teacher performance
const getTeacherPerformance = async (req, res) => {
  try {
    const { date_range = 'month' } = req.query;
    
    let dateFilter = '';
    if (date_range === 'week') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '7 days'";
    } else if (date_range === 'month') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '30 days'";
    } else if (date_range === 'quarter') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '90 days'";
    } else if (date_range === 'year') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '365 days'";
    }
    
    const query = `
      SELECT 
        t.id,
        t.teacher_id,
        u.first_name,
        u.last_name,
        COUNT(DISTINCT co.id) as classes_taught,
        COUNT(DISTINCT e.student_id) as total_students,
        COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.student_id END) as active_students,
        COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.student_id END) as completed_students,
        AVG(CASE WHEN e.grade IS NOT NULL THEN 
          CASE 
            WHEN e.grade = 'A' THEN 4
            WHEN e.grade = 'B' THEN 3
            WHEN e.grade = 'C' THEN 2
            WHEN e.grade = 'D' THEN 1
            ELSE 0
          END
        END) as avg_student_gpa,
        COALESCE(AVG(
          (
            SELECT AVG(rating)
            FROM public.teacher_ratings tr
            WHERE tr.teacher_id = t.id
            AND tr.created_at >= NOW() - INTERVAL '90 days'
          )
        ), 0) as avg_rating
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      LEFT JOIN public.course_offerings co ON t.id = co.teacher_id
      LEFT JOIN public.enrollments e ON co.id = e.course_offering_id
      WHERE t.is_deleted = false
        ${dateFilter}
      GROUP BY t.id, t.teacher_id, u.first_name, u.last_name
      ORDER BY avg_rating DESC NULLS LAST, total_students DESC
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching teacher performance:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get course popularity
const getCoursePopularity = async (req, res) => {
  try {
    const { date_range = 'month' } = req.query;
    
    let dateFilter = '';
    if (date_range === 'week') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '7 days'";
    } else if (date_range === 'month') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '30 days'";
    } else if (date_range === 'quarter') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '90 days'";
    } else if (date_range === 'year') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '365 days'";
    }
    
    const query = `
      SELECT 
        c.id,
        c.code,
        c.title,
        c.level,
        COUNT(DISTINCT co.id) as total_classes,
        COUNT(DISTINCT e.student_id) as total_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.student_id END) as active_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.student_id END) as completed_enrollments,
        AVG(CASE WHEN e.grade IS NOT NULL THEN 
          CASE 
            WHEN e.grade = 'A' THEN 4
            WHEN e.grade = 'B' THEN 3
            WHEN e.grade = 'C' THEN 2
            WHEN e.grade = 'D' THEN 1
            ELSE 0
          END
        END) as avg_gpa,
        COALESCE(AVG(co.current_enrollment), 0) as avg_class_size
      FROM public.courses c
      LEFT JOIN public.course_offerings co ON c.id = co.course_id
      LEFT JOIN public.enrollments e ON co.id = e.course_offering_id
      WHERE c.is_deleted = false
        AND co.is_deleted = false
        AND e.is_deleted = false
        ${dateFilter}
      GROUP BY c.id, c.code, c.title, c.level
      ORDER BY total_enrollments DESC
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching course popularity:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get student progress
const getStudentProgress = async (req, res) => {
  try {
    const { date_range = 'month' } = req.query;
    
    let dateFilter = '';
    if (date_range === 'week') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '7 days'";
    } else if (date_range === 'month') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '30 days'";
    } else if (date_range === 'quarter') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '90 days'";
    } else if (date_range === 'year') {
      dateFilter = "AND e.created_at >= NOW() - INTERVAL '365 days'";
    }
    
    const query = `
      SELECT 
        s.id,
        s.student_id,
        u.first_name,
        u.last_name,
        COUNT(DISTINCT e.course_offering_id) as total_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.course_offering_id END) as active_enrollments,
        COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.course_offering_id END) as completed_enrollments,
        AVG(CASE WHEN e.grade IS NOT NULL THEN 
          CASE 
            WHEN e.grade = 'A' THEN 4
            WHEN e.grade = 'B' THEN 3
            WHEN e.grade = 'C' THEN 2
            WHEN e.grade = 'D' THEN 1
            ELSE 0
          END
        END) as avg_gpa,
        COALESCE(SUM(
          (
            SELECT COUNT(*)
            FROM public.attendance a
            WHERE a.student_id = s.id
            AND a.status = 'present'
            AND a.date >= NOW() - INTERVAL '30 days'
          )
        ), 0) as attendance_days
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      LEFT JOIN public.enrollments e ON s.id = e.student_id
      WHERE s.is_deleted = false
        AND e.is_deleted = false
        ${dateFilter}
      GROUP BY s.id, s.student_id, u.first_name, u.last_name
      ORDER BY avg_gpa DESC NULLS LAST, completed_enrollments DESC
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching student progress:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get financial summary
const getFinancialSummary = async (req, res) => {
  try {
    const { date_range = 'month' } = req.query;
    
    let dateFilter = '';
    if (date_range === 'week') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '7 days'";
    } else if (date_range === 'month') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '30 days'";
    } else if (date_range === 'quarter') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '90 days'";
    } else if (date_range === 'year') {
      dateFilter = "AND created_at >= NOW() - INTERVAL '365 days'";
    }
    
    const query = `
      SELECT 
        COUNT(*) as total_transactions,
        COALESCE(SUM(CASE WHEN type = 'payment' THEN amount ELSE -amount END), 0) as net_revenue,
        COALESCE(SUM(CASE WHEN type = 'payment' THEN amount END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'refund' THEN amount END), 0) as total_refunds,
        COALESCE(AVG(CASE WHEN type = 'payment' THEN amount END), 0) as avg_payment,
        COALESCE(COUNT(DISTINCT student_id), 0) as paying_students
      FROM public.transactions
      WHERE status = 'completed'
        AND is_deleted = false
        ${dateFilter}
    `;
    
    const result = await db.query(query);
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching financial summary:', error);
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