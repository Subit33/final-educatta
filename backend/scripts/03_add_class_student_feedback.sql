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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_unique_session
ON public.attendance (course_offering_id, student_id, date)
WHERE is_deleted = false;
