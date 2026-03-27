-- RBAC + branch-scoped access schema

CREATE TABLE IF NOT EXISTS public.branches (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roles (
  id SERIAL PRIMARY KEY,
  key VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id SERIAL PRIMARY KEY,
  key VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  description TEXT,
  module VARCHAR(80),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id INTEGER NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_role_assignments_active_unique
ON public.user_role_assignments (user_id, role_id, COALESCE(branch_id, 0))
WHERE active_to IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_role_assignments_user_active
ON public.user_role_assignments (user_id, active_to);

CREATE INDEX IF NOT EXISTS idx_user_role_assignments_branch_active
ON public.user_role_assignments (branch_id, active_to);

INSERT INTO public.roles (key, name, description, is_system, is_active)
VALUES
  ('super_admin', 'Super Admin', 'Full platform access', true, true),
  ('admin', 'Admin', 'Administrative access', true, true),
  ('branch_manager', 'Branch Manager', 'Branch scoped administrative access', true, true),
  ('teacher', 'Teacher', 'Teacher portal access', true, true),
  ('student', 'Student', 'Student portal access', true, true)
ON CONFLICT (key) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = true,
  updated_at = NOW();

INSERT INTO public.permissions (key, name, description, module, is_active)
VALUES
  ('*', 'All Permissions', 'Wildcard permission for full access', 'system', true),
  ('admin.access', 'Admin Access', 'Access admin area', 'admin', true),
  ('users.read', 'View Users', 'View user list and role assignments', 'users', true),
  ('users.create', 'Create Users', 'Create users from admin portal', 'users', true),
  ('users.assign_roles', 'Assign Roles', 'Assign and update user roles', 'users', true),
  ('roles.read', 'View Roles', 'View available RBAC roles', 'roles', true),
  ('permissions.read', 'View Permissions', 'View permission catalog', 'permissions', true),
  ('branches.read', 'View Branches', 'View branch directory', 'branches', true),
  ('branches.create', 'Create Branches', 'Create branches', 'branches', true),
  ('teacher.portal.access', 'Teacher Portal Access', 'Access teacher portal', 'teacher', true),
  ('student.portal.access', 'Student Portal Access', 'Access student portal', 'student', true)
ON CONFLICT (key) DO UPDATE
SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  module = EXCLUDED.module,
  is_active = true,
  updated_at = NOW();

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key = '*'
WHERE r.key = 'super_admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key = ANY(ARRAY[
  'admin.access',
  'users.read',
  'users.create',
  'users.assign_roles',
  'roles.read',
  'permissions.read',
  'branches.read',
  'branches.create'
])
WHERE r.key = 'admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key = ANY(ARRAY[
  'admin.access',
  'users.read',
  'users.assign_roles',
  'roles.read',
  'permissions.read',
  'branches.read'
])
WHERE r.key = 'branch_manager'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key = 'teacher.portal.access'
WHERE r.key = 'teacher'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key = 'student.portal.access'
WHERE r.key = 'student'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Backfill legacy users into role assignments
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
);
