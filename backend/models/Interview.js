const db = require('../config/db');

class Interview {
  static async createStudentInterview(interviewData) {
    const { student_id, event_uri, start_time, end_time } = interviewData;
    const query = `
      INSERT INTO public.student_interviews (student_id, event_uri, start_time, end_time)
      VALUES ($1, $2, $3, $4) RETURNING *
    `;
    const values = [student_id, event_uri, start_time, end_time];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async getPendingStudentInterviews() {
    const query = `
      SELECT si.*, u.email, u.first_name, u.last_name 
      FROM public.student_interviews si
      JOIN public.students s ON si.student_id = s.id
      JOIN public.users u ON s.user_id = u.id
      WHERE si.status = 'scheduled'
    `;
    const result = await db.query(query);
    return result.rows;
  }

  static async updateInterviewStatus(interviewId, status) {
    const query = `
      UPDATE public.student_interviews 
      SET status = $1, updated_at = NOW()
      WHERE id = $2 RETURNING *
    `;
    const values = [status, interviewId];
    const result = await db.query(query, values);
    return result.rows[0];
  }
}

module.exports = Interview;