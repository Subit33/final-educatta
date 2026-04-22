const db = require('../config/db');

const ensureTeacherMilestoneSubmissionsTable = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS public.teacher_milestone_submissions (
      id SERIAL PRIMARY KEY,
      uuid UUID NOT NULL DEFAULT gen_random_uuid(),
      teacher_id INTEGER NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
      milestone_id INTEGER NOT NULL REFERENCES public.milestones(id) ON DELETE CASCADE,
      activity_id TEXT NOT NULL,
      submission_type TEXT NOT NULL,
      file_path TEXT,
      file_name TEXT,
      file_mime_type TEXT,
      file_size INTEGER,
      expiry_month INTEGER,
      expiry_year INTEGER,
      response_data JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT teacher_milestone_submissions_uuid_key UNIQUE (uuid),
      CONSTRAINT teacher_milestone_submissions_teacher_milestone_activity_key UNIQUE (teacher_id, milestone_id, activity_id)
    )
  `);

  await db.query('ALTER TABLE public.teacher_milestone_submissions ADD COLUMN IF NOT EXISTS response_data JSONB');
};

const saveWwccSubmission = async ({
  teacherId,
  milestoneId,
  activityId,
  filePath,
  fileName,
  fileMimeType,
  fileSize,
  expiryMonth,
  expiryYear
}) => {
  await ensureTeacherMilestoneSubmissionsTable();

  const result = await db.query(
    `
      INSERT INTO public.teacher_milestone_submissions (
        teacher_id,
        milestone_id,
        activity_id,
        submission_type,
        file_path,
        file_name,
        file_mime_type,
        file_size,
        expiry_month,
        expiry_year,
        updated_at
      )
      VALUES ($1, $2, $3, 'wwcc', $4, $5, $6, $7, $8, $9, NOW())
      ON CONFLICT (teacher_id, milestone_id, activity_id)
      DO UPDATE SET
        file_path = EXCLUDED.file_path,
        file_name = EXCLUDED.file_name,
        file_mime_type = EXCLUDED.file_mime_type,
        file_size = EXCLUDED.file_size,
        expiry_month = EXCLUDED.expiry_month,
        expiry_year = EXCLUDED.expiry_year,
        submission_type = EXCLUDED.submission_type,
        updated_at = NOW()
      RETURNING *
    `,
    [teacherId, milestoneId, activityId, filePath, fileName, fileMimeType, fileSize, expiryMonth, expiryYear]
  );

  return result.rows[0] || null;
};

const saveAtarSubmission = async ({
  teacherId,
  milestoneId,
  activityId,
  filePath,
  fileName,
  fileMimeType,
  fileSize
}) => {
  await ensureTeacherMilestoneSubmissionsTable();

  const result = await db.query(
    `
      INSERT INTO public.teacher_milestone_submissions (
        teacher_id,
        milestone_id,
        activity_id,
        submission_type,
        file_path,
        file_name,
        file_mime_type,
        file_size,
        expiry_month,
        expiry_year,
        updated_at
      )
      VALUES ($1, $2, $3, 'atar_transcript', $4, $5, $6, $7, NULL, NULL, NOW())
      ON CONFLICT (teacher_id, milestone_id, activity_id)
      DO UPDATE SET
        file_path = EXCLUDED.file_path,
        file_name = EXCLUDED.file_name,
        file_mime_type = EXCLUDED.file_mime_type,
        file_size = EXCLUDED.file_size,
        expiry_month = EXCLUDED.expiry_month,
        expiry_year = EXCLUDED.expiry_year,
        submission_type = EXCLUDED.submission_type,
        updated_at = NOW()
      RETURNING *
    `,
    [teacherId, milestoneId, activityId, filePath, fileName, fileMimeType, fileSize]
  );

  return result.rows[0] || null;
};

const saveTfnSubmission = async ({
  teacherId,
  milestoneId,
  activityId,
  tfnNumber
}) => {
  await ensureTeacherMilestoneSubmissionsTable();

  const result = await db.query(
    `
      INSERT INTO public.teacher_milestone_submissions (
        teacher_id,
        milestone_id,
        activity_id,
        submission_type,
        response_data,
        updated_at
      )
      VALUES ($1, $2, $3, 'tfn', $4::jsonb, NOW())
      ON CONFLICT (teacher_id, milestone_id, activity_id)
      DO UPDATE SET
        response_data = EXCLUDED.response_data,
        submission_type = EXCLUDED.submission_type,
        updated_at = NOW()
      RETURNING *
    `,
    [teacherId, milestoneId, activityId, JSON.stringify({ tfnNumber })]
  );

  return result.rows[0] || null;
};

const saveEmploymentContractSubmission = async ({
  teacherId,
  milestoneId,
  activityId,
  signerName,
  signatureMode,
  typedSignature,
  drawnSignatureDataUrl,
  acknowledged,
  scrolledToEnd,
  signedAt
}) => {
  await ensureTeacherMilestoneSubmissionsTable();

  const result = await db.query(
    `
      INSERT INTO public.teacher_milestone_submissions (
        teacher_id,
        milestone_id,
        activity_id,
        submission_type,
        response_data,
        updated_at
      )
      VALUES ($1, $2, $3, 'employment_contract', $4::jsonb, NOW())
      ON CONFLICT (teacher_id, milestone_id, activity_id)
      DO UPDATE SET
        response_data = EXCLUDED.response_data,
        submission_type = EXCLUDED.submission_type,
        updated_at = NOW()
      RETURNING *
    `,
    [
      teacherId,
      milestoneId,
      activityId,
      JSON.stringify({
        signerName,
        signatureMode,
        typedSignature,
        drawnSignatureDataUrl,
        acknowledged: Boolean(acknowledged),
        scrolledToEnd: Boolean(scrolledToEnd),
        signedAt
      })
    ]
  );

  return result.rows[0] || null;
};

module.exports = {
  ensureTeacherMilestoneSubmissionsTable,
  saveWwccSubmission,
  saveAtarSubmission,
  saveTfnSubmission,
  saveEmploymentContractSubmission
};