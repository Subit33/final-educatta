const db = require('../config/db');

const ensureTeacherMilestoneProgressReviewColumns = async () => {
  await db.query(`
    ALTER TABLE public.teacher_milestone_progress
    ADD COLUMN IF NOT EXISTS admin_redo_required BOOLEAN NOT NULL DEFAULT false
  `);

  await db.query(`
    ALTER TABLE public.teacher_milestone_progress
    ADD COLUMN IF NOT EXISTS admin_review_note TEXT
  `);

  await db.query(`
    ALTER TABLE public.teacher_milestone_progress
    ADD COLUMN IF NOT EXISTS admin_reviewed_at TIMESTAMPTZ
  `);
};

module.exports = {
  ensureTeacherMilestoneProgressReviewColumns
};