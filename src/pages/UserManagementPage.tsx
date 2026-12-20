import React, { useState } from 'react';
import { Plus, Pencil, ShieldAlert } from 'lucide-react';
import { useBank } from '../context/BankContext';
import { DataTable, ColumnDef } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';
import { PermissionKey, RoleId, UserRecord } from '../types';
import {
  createUserAccount,
  updateRolePermissions,
  updateUserAccount,
} from '../services/bankStore';
import { ALL_PERMISSIONS } from '../services/seedData';
import { formatDateTime } from '../utils/formatters';

export function UserManagementPage() {
  const { db, session, can, updateDb, notify } = useBank();
  const [tab, setTab] = useState<'users' | 'roles' | 'logins'>('users');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserRecord | null>(null);

  const [form, setForm] = useState({
    username: '',
    email: '',
    fullName: '',
    roleId: 'employee' as RoleId,
    department: 'Branch Operations',
    status: 'Active' as 'Active' | 'Inactive',
    password: '',
  });

  if (!db) return null;

  if (!can('users.manage')) {
    return (
      <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 mx-auto text-amber-600" />
        <h2 className="font-display text-lg font-bold">Super Admin Access Required</h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          User administration and role permission management are enforced in the application
          service layer. Sign in as a Super Admin to manage users and permissions.
        </p>
      </div>
    );
  }

  const openAdd = () => {
    setEditing(null);
    setForm({
      username: '',
      email: '',
      fullName: '',
      roleId: 'employee',
      department: 'Branch Operations',
      status: 'Active',
      password: '',
    });
    setModalOpen(true);
  };

  const openEdit = (u: UserRecord) => {
    setEditing(u);
    setForm({
      username: u.username,
      email: u.email,
      fullName: u.fullName,
      roleId: u.roleId,
      department: u.department,
      status: u.status,
      password: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const nextDb = await updateUserAccount(db, session, editing.id, {
          fullName: form.fullName,
          email: form.email,
          roleId: form.roleId,
          department: form.department,
          status: form.status,
          newPassword: form.password || undefined,
        });
        updateDb(nextDb);
        notify('success', 'User updated', editing.username);
      } else {
        const nextDb = await createUserAccount(db, session, {
          username: form.username,
          email: form.email,
          fullName: form.fullName,
          roleId: form.roleId,
          department: form.department,
          status: form.status,
          password: form.password,
        });
        updateDb(nextDb);
        notify('success', 'User created', form.username);
      }
      setModalOpen(false);
    } catch (err) {
      notify('error', 'User operation failed', err instanceof Error ? err.message : 'Error.');
    }
  };

  const toggleRolePermission = (roleId: RoleId, perm: PermissionKey) => {
    const role = db.roles.find((r) => r.id === roleId);
    if (!role || roleId === 'super_admin') return;
    const has = role.permissions.includes(perm);
    const nextPerms = has
      ? role.permissions.filter((p) => p !== perm)
      : [...role.permissions, perm];
    try {
      updateDb(updateRolePermissions(db, session, roleId, nextPerms));
      notify('success', 'Permissions updated', `${role.name} updated.`);
    } catch (err) {
      notify('error', 'Update blocked', err instanceof Error ? err.message : 'Error.');
    }
  };

  const columns: ColumnDef<UserRecord>[] = [
    {
      key: 'user',
      header: 'User',
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{r.fullName}</p>
          <p className="text-[11px] font-mono-num text-slate-500">
            @{r.username} · {r.email}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortValue: (r) => r.roleId,
      render: (r) => (
        <span className="text-xs font-medium">
          {db.roles.find((role) => role.id === r.roleId)?.name ?? r.roleId}
        </span>
      ),
    },
    {
      key: 'dept',
      header: 'Department',
      render: (r) => <span className="text-xs">{r.department}</span>,
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (r) => <span className="text-xs font-mono-num">{formatDateTime(r.lastLoginAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusText status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Edit',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => openEdit(r)}
          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1627] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--idrisi-accent)]';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
            Admin Panel & User Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Salted SHA-256 credentials · Service-layer RBAC enforcement · Login history
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0D1627]">
            {(['users', 'roles', 'logins'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  tab === t
                    ? 'bg-white dark:bg-[#1A2842] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t === 'roles' ? 'Permissions' : t === 'logins' ? 'Login History' : 'Users'}
              </button>
            ))}
          </div>
          {tab === 'users' && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Create User
            </button>
          )}
        </div>
      </div>

      {tab === 'users' && (
        <DataTable
          data={db.users}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search name, username, or email..."
          searchFn={(r, q) =>
            [r.fullName, r.username, r.email, r.roleId, r.department].join(' ').toLowerCase().includes(q)
          }
        />
      )}

      {tab === 'roles' && (
        <div className="rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-[#0D1627] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold sticky left-0 bg-slate-50 dark:bg-[#0D1627]">
                  Permission Key
                </th>
                {db.roles.map((r) => (
                  <th key={r.id} className="px-3 py-3 font-semibold text-center whitespace-nowrap">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm}>
                  <td className="px-4 py-2 font-mono-num text-[11px] sticky left-0 bg-white dark:bg-[#111B2E]">
                    {perm}
                  </td>
                  {db.roles.map((r) => {
                    const checked = r.permissions.includes(perm);
                    return (
                      <td key={r.id} className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={r.id === 'super_admin'}
                          onChange={() => toggleRolePermission(r.id, perm)}
                          className="accent-[var(--idrisi-primary)] cursor-pointer disabled:opacity-60"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'logins' && (
        <DataTable
          data={db.loginHistory}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'time',
              header: 'Timestamp',
              render: (r) => <span className="font-mono-num text-xs">{formatDateTime(r.timestamp)}</span>,
            },
            {
              key: 'user',
              header: 'Username',
              render: (r) => <span className="font-mono-num text-xs font-medium">{r.username}</span>,
            },
            {
              key: 'role',
              header: 'Role',
              render: (r) => <span className="text-xs">{r.roleId.replace(/_/g, ' ')}</span>,
            },
            {
              key: 'event',
              header: 'Event',
              render: (r) => <span className="text-xs">{r.event}</span>,
            },
            {
              key: 'status',
              header: 'Outcome',
              render: (r) => <StatusText status={r.status} />,
            },
          ]}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit User — @${editing.username}` : 'Create Branch User'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" form="user-form" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--idrisi-primary)] text-white cursor-pointer">
              Save User
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSave} className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
          </div>
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Username</label>
              <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={inputCls} />
            </div>
          )}
          <div className={editing ? 'col-span-2' : ''}>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Role</label>
            <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value as RoleId })} className={inputCls}>
              {db.roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })} className={inputCls}>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Department</label>
            <input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputCls} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {editing ? 'Reset Password (optional, min 6 chars)' : 'Initial Password (min 6 chars)'}
            </label>
            <input type="password" required={!editing} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
