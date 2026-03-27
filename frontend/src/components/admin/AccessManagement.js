import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import '../styles/AccessManagement.css';

const DEFAULT_CREATE_FORM = {
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  legacy_role: 'admin',
  role_keys: ['admin'],
  branch_id: ''
};

const DEFAULT_BRANCH_FORM = {
  name: '',
  code: '',
  description: ''
};

const AccessManagement = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [branches, setBranches] = useState([]);

  const [createForm, setCreateForm] = useState(DEFAULT_CREATE_FORM);
  const [branchForm, setBranchForm] = useState(DEFAULT_BRANCH_FORM);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [editRoleKeys, setEditRoleKeys] = useState(['admin']);
  const [editLegacyRole, setEditLegacyRole] = useState('admin');
  const [editBranchId, setEditBranchId] = useState('');

  const roleOptions = useMemo(() => roles.map((role) => role.key), [roles]);

  const loadAccessData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [referenceResult, usersResult] = await Promise.all([
        api.get('/admin/access/reference'),
        api.get('/admin/access/users')
      ]);

      const nextRoles = referenceResult.data?.roles || [];
      const nextBranches = referenceResult.data?.branches || [];
      const nextUsers = usersResult.data?.users || [];

      setRoles(nextRoles);
      setBranches(nextBranches);
      setUsers(nextUsers);

      const defaultRoleKey = nextRoles[0]?.key || 'admin';
      setCreateForm((prev) => ({ ...prev, role_keys: prev.role_keys?.length ? prev.role_keys : [defaultRoleKey] }));
      setEditRoleKeys([defaultRoleKey]);

      if (nextUsers.length > 0 && !selectedUserId) {
        const firstUserId = String(nextUsers[0].id);
        setSelectedUserId(firstUserId);
      }
    } catch (requestError) {
      console.error('Error loading access data:', requestError);
      setError(requestError.response?.data?.message || 'Failed to load access management data.');
    } finally {
      setLoading(false);
    }
  }, [selectedUserId]);

  useEffect(() => {
    loadAccessData();
  }, [loadAccessData]);

  const selectedUser = useMemo(
    () => users.find((user) => String(user.id) === String(selectedUserId)),
    [users, selectedUserId]
  );

  const isSelectedUserAdmin = selectedUser?.role === 'admin';
  const editableRoleOptions = useMemo(
    () => isSelectedUserAdmin ? [] : roleOptions,
    [roleOptions, isSelectedUserAdmin]
  );

  useEffect(() => {
    if (!selectedUser) return;

    if (isSelectedUserAdmin) {
      setEditRoleKeys([]);
      setEditLegacyRole('admin');
      setEditBranchId('');
      return;
    }

    const primaryAssignment = selectedUser.assignments?.find((item) => item.is_primary) || selectedUser.assignments?.[0];
    const assignmentRoleKeys = (selectedUser.assignments || []).map((item) => item.role_key);
    setEditRoleKeys(assignmentRoleKeys.length > 0 ? assignmentRoleKeys : [primaryAssignment?.role_key || roleOptions[0] || 'admin']);
    setEditLegacyRole(selectedUser.role || 'admin');
    setEditBranchId(primaryAssignment?.branch_id ? String(primaryAssignment.branch_id) : '');
  }, [selectedUser, roleOptions, isSelectedUserAdmin]);

  const handleCreateInputChange = (event) => {
    const { name, value } = event.target;
    setCreateForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateRolesChange = (event) => {
    const values = Array.from(event.target.selectedOptions).map((option) => option.value);
    setCreateForm((prev) => ({ ...prev, role_keys: values.length > 0 ? values : [roleOptions[0] || 'admin'] }));
  };

  const handleEditRolesChange = (event) => {
    const values = Array.from(event.target.selectedOptions).map((option) => option.value);
    setEditRoleKeys(values.length > 0 ? values : [roleOptions[0] || 'admin']);
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      await api.post('/admin/access/users', {
        email: createForm.email,
        password: createForm.password,
        first_name: createForm.first_name,
        last_name: createForm.last_name,
        legacy_role: createForm.legacy_role,
        assignments: (createForm.role_keys || []).map((roleKey, index) => ({
          role_key: roleKey,
          branch_id: createForm.branch_id ? Number(createForm.branch_id) : null,
          is_primary: index === 0
        }))
      });

      setCreateForm((prev) => ({ ...DEFAULT_CREATE_FORM, role_keys: prev.role_keys?.length ? prev.role_keys : ['admin'] }));
      setNotice('User created and access assigned.');
      await loadAccessData();
    } catch (requestError) {
      console.error('Error creating user:', requestError);
      setError(requestError.response?.data?.message || 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUserAccess = async (event) => {
    event.preventDefault();

    if (!selectedUserId) {
      setError('Select a user first.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await api.put(`/admin/access/users/${selectedUserId}`, {
        legacy_role: editLegacyRole,
        assignments: editRoleKeys.map((roleKey, index) => ({
          role_key: roleKey,
          branch_id: editBranchId ? Number(editBranchId) : null,
          is_primary: index === 0
        }))
      });

      setNotice('User role assignment updated.');
      await loadAccessData();
    } catch (requestError) {
      console.error('Error updating user access:', requestError);
      setError(requestError.response?.data?.message || 'Failed to update user access.');
    } finally {
      setSaving(false);
    }
  };

  const handleBranchInputChange = (event) => {
    const { name, value } = event.target;
    setBranchForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateBranch = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      await api.post('/admin/access/branches', branchForm);
      setBranchForm(DEFAULT_BRANCH_FORM);
      setNotice('Branch created or updated.');
      await loadAccessData();
    } catch (requestError) {
      console.error('Error creating branch:', requestError);
      setError(requestError.response?.data?.message || 'Failed to save branch.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="access-management-container">
        <div className="access-loading">Loading access controls...</div>
      </div>
    );
  }

  return (
    <div className="access-management-container">
      <header className="access-header">
        <h1>User Access Management</h1>
        <p>Create users, assign roles, and prepare branch-level ownership changes.</p>
      </header>

      {error ? <div className="access-banner error">{error}</div> : null}
      {notice ? <div className="access-banner success">{notice}</div> : null}

      <section className="access-grid">
        <article className="access-card">
          <h3>Create User</h3>
          <form onSubmit={handleCreateUser} className="access-form">
            <input name="first_name" value={createForm.first_name} onChange={handleCreateInputChange} placeholder="First name" required />
            <input name="last_name" value={createForm.last_name} onChange={handleCreateInputChange} placeholder="Last name" required />
            <input name="email" type="email" value={createForm.email} onChange={handleCreateInputChange} placeholder="Email" required />
            <input name="password" type="password" value={createForm.password} onChange={handleCreateInputChange} placeholder="Temporary password" minLength={8} required />

            <label>Legacy Portal Role</label>
            <select name="legacy_role" value={createForm.legacy_role} onChange={handleCreateInputChange}>
              <option value="admin">admin</option>
              <option value="teacher">teacher</option>
              <option value="student">student</option>
            </select>

            <label>RBAC Role</label>
            <select name="role_keys" value={createForm.role_keys} onChange={handleCreateRolesChange} multiple>
              {roleOptions.map((roleKey) => (
                <option key={roleKey} value={roleKey}>{roleKey}</option>
              ))}
            </select>

            <label>Branch (optional)</label>
            <select name="branch_id" value={createForm.branch_id} onChange={handleCreateInputChange}>
              <option value="">Global</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>
              ))}
            </select>

            <button type="submit" disabled={saving}>Create User</button>
          </form>
        </article>

        <article className="access-card">
          <h3>Update User Access</h3>
          {isSelectedUserAdmin ? (
            <div className="admin-immutable-notice">
              <p>⚠️ Admin users are immutable and cannot be modified. This is a security requirement.</p>
            </div>
          ) : (
            <form onSubmit={handleUpdateUserAccess} className="access-form">
              <label>User</label>
              <select value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)}>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>{user.first_name} {user.last_name} - {user.email} {user.role === 'admin' ? '(Admin)' : ''}</option>
                ))}
              </select>

              <label>Legacy Portal Role</label>
              <select value={editLegacyRole} onChange={(event) => setEditLegacyRole(event.target.value)}>
                <option value="admin">admin</option>
                <option value="teacher">teacher</option>
                <option value="student">student</option>
              </select>

              <label>RBAC Role</label>
              <select value={editRoleKeys} onChange={handleEditRolesChange} multiple>
                {editableRoleOptions.map((roleKey) => (
                  <option key={roleKey} value={roleKey}>{roleKey}</option>
                ))}
              </select>

              <label>Branch (optional)</label>
              <select value={editBranchId} onChange={(event) => setEditBranchId(event.target.value)}>
                <option value="">Global</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>
                ))}
              </select>

              <button type="submit" disabled={saving || !selectedUserId}>Update Access</button>
            </form>
          )}

          {selectedUser ? (
            <div className="selected-user-meta">
              <h4>Current Assignments {selectedUser.role === 'admin' && <span className="admin-badge">IMMUTABLE</span>}</h4>
              <ul>
                {(selectedUser.assignments || []).map((assignment) => (
                  <li key={assignment.assignment_id}>
                    {assignment.role_key}
                    {assignment.branch_code ? ` - ${assignment.branch_code}` : ' - GLOBAL'}
                    {assignment.is_primary ? ' (primary)' : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>

        <article className="access-card">
          <h3>Add Branch</h3>
          <form onSubmit={handleCreateBranch} className="access-form">
            <input name="name" value={branchForm.name} onChange={handleBranchInputChange} placeholder="Branch name" required />
            <input name="code" value={branchForm.code} onChange={handleBranchInputChange} placeholder="Code (e.g. SYDNEY)" required />
            <input name="description" value={branchForm.description} onChange={handleBranchInputChange} placeholder="Description" />
            <button type="submit" disabled={saving}>Save Branch</button>
          </form>

          <div className="branch-list">
            <h4>Active Branches</h4>
            <ul>
              {branches.map((branch) => (
                <li key={branch.id}>{branch.name} ({branch.code})</li>
              ))}
            </ul>
          </div>
        </article>
      </section>
    </div>
  );
};

export default AccessManagement;
