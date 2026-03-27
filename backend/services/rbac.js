const db = require('../config/db');

const SYSTEM_ROLES = [
  { key: 'super_admin', name: 'Super Admin', description: 'Full platform access' },
  { key: 'admin', name: 'Admin', description: 'Administrative access' },
  { key: 'branch_manager', name: 'Branch Manager', description: 'Branch scoped administrative access' },
  { key: 'teacher', name: 'Teacher', description: 'Teacher portal access' },
  { key: 'student', name: 'Student', description: 'Student portal access' }
];

const SYSTEM_PERMISSIONS = [
  { key: '*', name: 'All Permissions', description: 'Wildcard permission for full access', module: 'system' },
  { key: 'admin.access', name: 'Admin Access', description: 'Access admin area', module: 'admin' },
  { key: 'users.read', name: 'View Users', description: 'View user list and role assignments', module: 'users' },
  { key: 'users.create', name: 'Create Users', description: 'Create users from admin portal', module: 'users' },
  { key: 'users.assign_roles', name: 'Assign Roles', description: 'Assign and update user roles', module: 'users' },
  { key: 'roles.read', name: 'View Roles', description: 'View available RBAC roles', module: 'roles' },
  { key: 'permissions.read', name: 'View Permissions', description: 'View permission catalog', module: 'permissions' },
  { key: 'branches.read', name: 'View Branches', description: 'View branch directory', module: 'branches' },
  { key: 'branches.create', name: 'Create Branches', description: 'Create branches', module: 'branches' },
  { key: 'teacher.portal.access', name: 'Teacher Portal Access', description: 'Access teacher portal', module: 'teacher' },
  { key: 'student.portal.access', name: 'Student Portal Access', description: 'Access student portal', module: 'student' }
];

const ROLE_PERMISSION_MAP = {
  super_admin: ['*'],
  admin: [
    'admin.access',
    'users.read',
    'users.create',
    'users.assign_roles',
    'roles.read',
    'permissions.read',
    'branches.read',
    'branches.create'
  ],
  branch_manager: [
    'admin.access',
    'users.read',
    'users.assign_roles',
    'roles.read',
    'permissions.read',
    'branches.read'
  ],
  teacher: ['teacher.portal.access'],
  student: ['student.portal.access']
};

const LEGACY_ROLE_PERMISSION_MAP = {
  admin: ROLE_PERMISSION_MAP.admin,
  teacher: ROLE_PERMISSION_MAP.teacher,
  student: ROLE_PERMISSION_MAP.student
};

let initPromise = null;

const ensureRbacSchema = async () => {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    await db.query(`
      CREATE TABLE IF NOT EXISTS public.branches (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        code VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS public.roles (
        id SERIAL PRIMARY KEY,
        key VARCHAR(80) NOT NULL UNIQUE,
        name VARCHAR(120) NOT NULL,
        description TEXT,
        is_system BOOLEAN NOT NULL DEFAULT true,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS public.permissions (
        id SERIAL PRIMARY KEY,
        key VARCHAR(120) NOT NULL UNIQUE,
        name VARCHAR(140) NOT NULL,
        description TEXT,
        module VARCHAR(80),
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS public.role_permissions (
        role_id INTEGER NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
        permission_id INTEGER NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        PRIMARY KEY (role_id, permission_id)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS public.user_role_assignments (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        role_id INTEGER NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
        branch_id INTEGER REFERENCES public.branches(id) ON DELETE SET NULL,
        assigned_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
        is_primary BOOLEAN NOT NULL DEFAULT false,
        active_from TIMESTAMP NOT NULL DEFAULT NOW(),
        active_to TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);

    await db.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_user_role_assignments_active_unique
      ON public.user_role_assignments (user_id, role_id, COALESCE(branch_id, 0))
      WHERE active_to IS NULL
    `);

    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_user_role_assignments_user_active
      ON public.user_role_assignments (user_id, active_to)
    `);

    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_user_role_assignments_branch_active
      ON public.user_role_assignments (branch_id, active_to)
    `);

    for (const role of SYSTEM_ROLES) {
      await db.query(
        `
          INSERT INTO public.roles (key, name, description, is_system, is_active)
          VALUES ($1, $2, $3, true, true)
          ON CONFLICT (key)
          DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            is_active = true,
            updated_at = NOW()
        `,
        [role.key, role.name, role.description]
      );
    }

    for (const permission of SYSTEM_PERMISSIONS) {
      await db.query(
        `
          INSERT INTO public.permissions (key, name, description, module, is_active)
          VALUES ($1, $2, $3, $4, true)
          ON CONFLICT (key)
          DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            module = EXCLUDED.module,
            is_active = true,
            updated_at = NOW()
        `,
        [permission.key, permission.name, permission.description, permission.module]
      );
    }

    for (const [roleKey, permissionKeys] of Object.entries(ROLE_PERMISSION_MAP)) {
      await db.query(
        `
          INSERT INTO public.role_permissions (role_id, permission_id)
          SELECT r.id, p.id
          FROM public.roles r
          JOIN public.permissions p ON p.key = ANY($2)
          WHERE r.key = $1
          ON CONFLICT (role_id, permission_id) DO NOTHING
        `,
        [roleKey, permissionKeys]
      );
    }

    await syncLegacyUserRoleAssignments();
  })();

  return initPromise;
};

const syncLegacyUserRoleAssignments = async () => {
  await db.query(`
    INSERT INTO public.user_role_assignments (user_id, role_id, branch_id, assigned_by, is_primary)
    SELECT u.id, r.id, NULL, NULL, true
    FROM public.users u
    JOIN public.roles r ON r.key =
      CASE
        WHEN u.role = 'admin' THEN 'admin'
        WHEN u.role = 'teacher' THEN 'teacher'
        ELSE 'student'
      END
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.user_role_assignments ura
      WHERE ura.user_id = u.id
        AND ura.role_id = r.id
        AND ura.branch_id IS NULL
        AND ura.active_to IS NULL
    )
  `);
};

const getUserPermissionKeys = async (user) => {
  await ensureRbacSchema();

  const userId = Number(user?.id);
  if (!Number.isFinite(userId)) {
    return new Set();
  }

  const result = await db.query(
    `
      SELECT DISTINCT p.key AS permission_key, r.key AS role_key
      FROM public.user_role_assignments ura
      JOIN public.roles r ON r.id = ura.role_id
      LEFT JOIN public.role_permissions rp ON rp.role_id = r.id
      LEFT JOIN public.permissions p ON p.id = rp.permission_id
      WHERE ura.user_id = $1
        AND (ura.active_from IS NULL OR ura.active_from <= NOW())
        AND (ura.active_to IS NULL OR ura.active_to > NOW())
        AND r.is_active = true
    `,
    [userId]
  );

  const permissionKeys = new Set();

  result.rows.forEach((row) => {
    if (row.permission_key) {
      permissionKeys.add(row.permission_key);
    }
    if (row.role_key === 'super_admin') {
      permissionKeys.add('*');
    }
  });

  if (permissionKeys.size === 0 && user?.role && LEGACY_ROLE_PERMISSION_MAP[user.role]) {
    LEGACY_ROLE_PERMISSION_MAP[user.role].forEach((key) => permissionKeys.add(key));
  }

  return permissionKeys;
};

const userHasPermission = async (user, permissionKey) => {
  if (!permissionKey) {
    return false;
  }

  const permissionKeys = await getUserPermissionKeys(user);
  return permissionKeys.has('*') || permissionKeys.has(permissionKey);
};

module.exports = {
  ensureRbacSchema,
  syncLegacyUserRoleAssignments,
  getUserPermissionKeys,
  userHasPermission,
  LEGACY_ROLE_PERMISSION_MAP
};
