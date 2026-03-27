const bcrypt = require('bcrypt');
const db = require('../config/db');
const { ensureRbacSchema } = require('../services/rbac');

const ALLOWED_LEGACY_ROLES = new Set(['admin', 'teacher', 'student']);

const mapLegacyRoleToRbacKey = (legacyRole) => {
  if (legacyRole === 'admin') return 'admin';
  if (legacyRole === 'teacher') return 'teacher';
  return 'student';
};

const normalizeAssignments = (input, fallbackRole) => {
  const incoming = Array.isArray(input) ? input : [];

  const normalized = incoming
    .map((item) => ({
      role_key: String(item?.role_key || '').trim(),
      branch_id: item?.branch_id ? Number(item.branch_id) : null,
      is_primary: Boolean(item?.is_primary)
    }))
    .filter((item) => item.role_key);

  if (normalized.length > 0) {
    if (!normalized.some((item) => item.is_primary)) {
      normalized[0].is_primary = true;
    }
    return normalized;
  }

  return [{ role_key: mapLegacyRoleToRbacKey(fallbackRole), branch_id: null, is_primary: true }];
};

const createStudentProfileIfMissing = async (userId) => {
  const existing = await db.query('SELECT id FROM public.students WHERE user_id = $1 LIMIT 1', [userId]);
  if (existing.rows.length > 0) return;

  const studentId = `STU${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await db.query(
    `
      INSERT INTO public.students (user_id, student_id)
      VALUES ($1, $2)
    `,
    [userId, studentId]
  );
};

const createTeacherProfileIfMissing = async (userId) => {
  const existing = await db.query('SELECT id FROM public.teachers WHERE user_id = $1 LIMIT 1', [userId]);
  if (existing.rows.length > 0) return;

  const teacherId = `TCH${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await db.query(
    `
      INSERT INTO public.teachers (user_id, teacher_id, application_status)
      VALUES ($1, $2, 'pending')
    `,
    [userId, teacherId]
  );
};

const ensureLegacyProfile = async (userId, role) => {
  if (role === 'student') {
    await createStudentProfileIfMissing(userId);
  }

  if (role === 'teacher') {
    await createTeacherProfileIfMissing(userId);
  }
};

const deactivateActiveAssignments = async (userId) => {
  await db.query(
    `
      UPDATE public.user_role_assignments
      SET active_to = NOW(), updated_at = NOW()
      WHERE user_id = $1
        AND active_to IS NULL
    `,
    [userId]
  );
};

const insertAssignments = async (userId, assignments, assignedBy) => {
  for (const assignment of assignments) {
    const roleResult = await db.query(
      'SELECT id FROM public.roles WHERE key = $1 AND is_active = true LIMIT 1',
      [assignment.role_key]
    );

    if (roleResult.rows.length === 0) {
      throw new Error(`Unknown role key: ${assignment.role_key}`);
    }

    if (assignment.branch_id) {
      const branchResult = await db.query(
        'SELECT id FROM public.branches WHERE id = $1 AND is_active = true LIMIT 1',
        [assignment.branch_id]
      );

      if (branchResult.rows.length === 0) {
        throw new Error(`Invalid branch_id: ${assignment.branch_id}`);
      }
    }

    await db.query(
      `
        INSERT INTO public.user_role_assignments (
          user_id,
          role_id,
          branch_id,
          assigned_by,
          is_primary,
          active_from,
          active_to
        )
        VALUES ($1, $2, $3, $4, $5, NOW(), NULL)
      `,
      [
        userId,
        roleResult.rows[0].id,
        assignment.branch_id,
        assignedBy || null,
        Boolean(assignment.is_primary)
      ]
    );
  }
};

const getAccessReferenceData = async (req, res) => {
  try {
    await ensureRbacSchema();

    const [rolesResult, permissionsResult, branchesResult] = await Promise.all([
      db.query('SELECT id, key, name, description FROM public.roles WHERE is_active = true ORDER BY name'),
      db.query('SELECT id, key, name, module, description FROM public.permissions WHERE is_active = true ORDER BY module, key'),
      db.query('SELECT id, name, code, description FROM public.branches WHERE is_active = true ORDER BY name')
    ]);

    res.json({
      roles: rolesResult.rows,
      permissions: permissionsResult.rows,
      branches: branchesResult.rows
    });
  } catch (error) {
    console.error('Error fetching access reference data:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getUsersAccessList = async (req, res) => {
  try {
    await ensureRbacSchema();

    const [usersResult, assignmentsResult] = await Promise.all([
      db.query(`
        SELECT id, email, first_name, last_name, role, status, sign_up_status, created_at
        FROM public.users
        WHERE is_deleted = false
        ORDER BY created_at DESC
      `),
      db.query(`
        SELECT
          ura.user_id,
          ura.id AS assignment_id,
          ura.branch_id,
          ura.is_primary,
          ura.active_from,
          ura.active_to,
          r.key AS role_key,
          r.name AS role_name,
          b.name AS branch_name,
          b.code AS branch_code
        FROM public.user_role_assignments ura
        JOIN public.roles r ON r.id = ura.role_id
        LEFT JOIN public.branches b ON b.id = ura.branch_id
        WHERE ura.active_to IS NULL OR ura.active_to > NOW()
        ORDER BY ura.user_id, ura.is_primary DESC, ura.created_at DESC
      `)
    ]);

    const assignmentsByUserId = assignmentsResult.rows.reduce((acc, row) => {
      const key = row.user_id;
      if (!acc[key]) acc[key] = [];
      acc[key].push(row);
      return acc;
    }, {});

    const users = usersResult.rows.map((user) => ({
      ...user,
      assignments: assignmentsByUserId[user.id] || []
    }));

    res.json({ users });
  } catch (error) {
    console.error('Error fetching users access list:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createAccessUser = async (req, res) => {
  try {
    await ensureRbacSchema();

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const first_name = String(req.body?.first_name || '').trim();
    const last_name = String(req.body?.last_name || '').trim();
    const legacyRoleRaw = String(req.body?.legacy_role || 'admin').trim();

    if (!email || !password || !first_name || !last_name) {
      return res.status(400).json({ message: 'Email, password, first name and last name are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    const legacyRole = ALLOWED_LEGACY_ROLES.has(legacyRoleRaw) ? legacyRoleRaw : 'admin';
    const assignments = normalizeAssignments(req.body?.assignments, legacyRole);

    const requestedAdminRole = assignments.some((a) => a.role_key === 'admin');
    if (requestedAdminRole && req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can assign admin role' });
    }

    const existing = await db.query('SELECT id FROM public.users WHERE LOWER(email) = $1 LIMIT 1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await db.query('BEGIN');
    try {
      const createUserResult = await db.query(
        `
          INSERT INTO public.users (email, password, role, first_name, last_name)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id, email, role, first_name, last_name, created_at
        `,
        [email, hashedPassword, legacyRole, first_name, last_name]
      );

      const user = createUserResult.rows[0];
      await ensureLegacyProfile(user.id, legacyRole);
      await insertAssignments(user.id, assignments, req.user?.id || null);

      await db.query('COMMIT');

      res.status(201).json({
        message: 'User created successfully',
        user
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Error creating access user:', error);

    if (error.message && (error.message.startsWith('Unknown role key:') || error.message.startsWith('Invalid branch_id:'))) {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: 'Server error' });
  }
};

const updateUserAccess = async (req, res) => {
  try {
    await ensureRbacSchema();

    const userId = Number(req.params.id);
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    const userResult = await db.query('SELECT id, role FROM public.users WHERE id = $1 LIMIT 1', [userId]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUserRole = userResult.rows[0].role;
    const isAdminUser = currentUserRole === 'admin';

    if (isAdminUser) {
      return res.status(403).json({ message: 'Admin role is immutable and cannot be modified.' });
    }

    const legacyRoleRaw = req.body?.legacy_role ? String(req.body.legacy_role).trim() : userResult.rows[0].role;
    const legacyRole = ALLOWED_LEGACY_ROLES.has(legacyRoleRaw) ? legacyRoleRaw : userResult.rows[0].role;
    const assignments = normalizeAssignments(req.body?.assignments, legacyRole);

    const requestedAdminRole = assignments.some((a) => a.role_key === 'admin');
    if (requestedAdminRole && req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can assign admin role' });
    }

    await db.query('BEGIN');
    try {
      await db.query('UPDATE public.users SET role = $1, updated_at = NOW() WHERE id = $2', [legacyRole, userId]);
      await ensureLegacyProfile(userId, legacyRole);

      await deactivateActiveAssignments(userId);
      await insertAssignments(userId, assignments, req.user?.id || null);

      await db.query('COMMIT');

      res.json({ message: 'User access updated successfully' });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Error updating user access:', error);

    if (error.message && (error.message.startsWith('Unknown role key:') || error.message.startsWith('Invalid branch_id:'))) {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: 'Server error' });
  }
};

const createBranch = async (req, res) => {
  try {
    await ensureRbacSchema();

    const name = String(req.body?.name || '').trim();
    const code = String(req.body?.code || '').trim().toUpperCase();
    const description = String(req.body?.description || '').trim();

    if (!name || !code) {
      return res.status(400).json({ message: 'Branch name and code are required' });
    }

    const result = await db.query(
      `
        INSERT INTO public.branches (name, code, description)
        VALUES ($1, $2, $3)
        ON CONFLICT (code)
        DO UPDATE SET
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          is_active = true,
          updated_at = NOW()
        RETURNING *
      `,
      [name, code, description || null]
    );

    res.status(201).json({ message: 'Branch saved successfully', branch: result.rows[0] });
  } catch (error) {
    console.error('Error creating branch:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getAccessReferenceData,
  getUsersAccessList,
  createAccessUser,
  updateUserAccess,
  createBranch
};
