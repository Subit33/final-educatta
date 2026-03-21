-- Payment-gated student enrollment flow
-- Run this SQL against your database (educatta_db).

BEGIN;

ALTER TABLE public.course_offerings
  ADD COLUMN IF NOT EXISTS enrollment_fee numeric(10,2),
  ADD COLUMN IF NOT EXISTS currency character varying(10) DEFAULT 'AUD';

CREATE TABLE IF NOT EXISTS public.student_payments (
  id serial PRIMARY KEY,
  student_id integer NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  course_offering_id integer NOT NULL REFERENCES public.course_offerings(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL,
  currency character varying(10) NOT NULL DEFAULT 'AUD',
  status character varying(20) NOT NULL DEFAULT 'pending',
  provider character varying(30) DEFAULT 'manual',
  provider_payment_id text,
  checkout_session_id text,
  paid_at timestamp with time zone,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT student_payments_status_check CHECK (
    status IN ('pending', 'paid', 'failed', 'refunded', 'cancelled')
  )
);

CREATE INDEX IF NOT EXISTS idx_student_payments_student_id
  ON public.student_payments(student_id);

CREATE INDEX IF NOT EXISTS idx_student_payments_offering_id
  ON public.student_payments(course_offering_id);

CREATE INDEX IF NOT EXISTS idx_student_payments_status
  ON public.student_payments(status);

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_sign_up_status_check;

ALTER TABLE public.users
  ADD CONSTRAINT users_sign_up_status_check CHECK (
    sign_up_status IN (
      'pending',
      'interview_scheduled',
      'interview_completed',
      'active',
      'trial',
      'paid',
      'inactive',
      'pending_approval',
      'payment_pending',
      'trial_expired'
    )
  );

COMMIT;
