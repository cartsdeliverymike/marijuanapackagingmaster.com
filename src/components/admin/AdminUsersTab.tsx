import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  History,
  KeyRound,
  Loader2,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  createAdminUserApi,
  deleteAdminUserApi,
  resetAdminUserPasswordApi,
  updateAdminUserApi,
} from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import {
  ALL_ADMIN_PERMISSIONS,
  AdminPermission,
  AdminRole,
  AdminUser,
  AuditLogEntry,
  ROLE_PERMISSION_PRESETS,
} from '../../types/cms';

interface AdminUsersTabProps {
  currentUser: AdminUser;
  users: AdminUser[];
  auditLogs: AuditLogEntry[];
  onRefresh: () => Promise<void>;
}

interface UserDraft {
  id?: string;
  name: string;
  username: string;
  email: string;
  password: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isActive: boolean;
}

const EMPTY_DRAFT: UserDraft = {
  name: '',
  username: '',
  email: '',
  password: '',
  role: 'sales_rep',
  permissions: [...ROLE_PERMISSION_PRESETS.sales_rep],
  isActive: true,
};

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({
  currentUser,
  users,
  auditLogs,
  onRefresh,
}) => {
  const { t } = useAdminI18n();
  const [editing, setEditing] = useState<UserDraft | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const roleLabels: Record<AdminRole, string> = {
    super_admin: t.shell.roleSuperAdmin,
    sales_rep: t.shell.roleSalesRep,
    content_editor: t.shell.roleContentEditor,
  };

  const rolePresets: { role: AdminRole; title: string; desc: string }[] = [
    {
      role: 'super_admin',
      title: t.users.roleSuperAdminTitle,
      desc: t.users.roleSuperAdminDesc,
    },
    {
      role: 'sales_rep',
      title: t.users.roleSalesRepTitle,
      desc: t.users.roleSalesRepDesc,
    },
    {
      role: 'content_editor',
      title: t.users.roleContentEditorTitle,
      desc: t.users.roleContentEditorDesc,
    },
  ];

  const openCreateModal = () => {
    setErrorMsg(null);
    setEditing({ ...EMPTY_DRAFT, permissions: [...ROLE_PERMISSION_PRESETS.sales_rep] });
  };

  const openEditModal = (u: AdminUser) => {
    setErrorMsg(null);
    setEditing({
      id: u.id,
      name: u.name,
      username: u.username,
      email: u.email,
      password: '',
      role: u.role,
      permissions: [...u.permissions],
      isActive: u.isActive,
    });
  };

  const selectRolePreset = (role: AdminRole) => {
    setEditing((prev) =>
      prev
        ? {
            ...prev,
            role,
            permissions: [...ROLE_PERMISSION_PRESETS[role]],
          }
        : prev
    );
  };

  const togglePermission = (perm: AdminPermission) => {
    setEditing((prev) => {
      if (!prev) return prev;
      const exists = prev.permissions.includes(perm);
      const nextPerms = exists
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm];
      return { ...prev, permissions: nextPerms };
    });
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 4000);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanEmail = editing.email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address or leave it blank.');
      return;
    }
    setErrorMsg(null);
    setSaving(true);
    try {
      if (editing.id) {
        await updateAdminUserApi(editing.id, {
          name: editing.name.trim(),
          username: editing.username.trim(),
          email: cleanEmail,
          role: editing.role,
          permissions: editing.permissions,
          isActive: editing.isActive,
        });
      } else {
        await createAdminUserApi({
          name: editing.name.trim(),
          username: editing.username.trim(),
          email: cleanEmail,
          password: editing.password,
          role: editing.role,
          permissions: editing.permissions,
          isActive: editing.isActive,
        });
      }
      setEditing(null);
      await onRefresh();
      showToast(t.users.saveUserBtn);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save user.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: AdminUser) => {
    setErrorMsg(null);
    try {
      await updateAdminUserApi(u.id, { isActive: !u.isActive });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      await resetAdminUserPasswordApi(resetTarget.id, newPassword);
      setResetTarget(null);
      setNewPassword('');
      await onRefresh();
      showToast(t.users.resetPwBtn);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u: AdminUser) => {
    const accountLabel = u.email ? `@${u.username} / ${u.email}` : `@${u.username}`;
    if (!window.confirm(`${t.users.confirmDeletePrefix} "${u.name}" (${accountLabel})?`)) return;
    setErrorMsg(null);
    try {
      await deleteAdminUserApi(u.id);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete user failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/25 bg-[#0B0D0E] px-5 py-4 text-white">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-bold text-[#DFBD69]">
            <ShieldCheck className="h-4 w-4" />
            <span>RBAC MULTI-USER &amp; HYBRID MODULE PERMISSIONS</span>
          </div>
          <h2 className="mt-0.5 font-heading text-lg font-bold tracking-[-0.02em] text-white">
            {t.users.pageTitle} ({users.length})
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">{t.users.pageDesc}</p>
        </div>

        <button
          type="button"
          data-testid="add-user-btn"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          <span>{t.users.addUserBtn}</span>
        </button>
      </div>

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {errorMsg && !editing && !resetTarget && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <AlertTriangle className="h-4 w-4 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Staff Accounts Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
            <thead className="bg-[#0B0D0E] text-[11px] font-bold uppercase tracking-wider text-[#DFBD69]">
              <tr>
                <th className="px-4 py-3">{t.users.colName}</th>
                <th className="px-4 py-3">{t.users.colAccount}</th>
                <th className="px-4 py-3">{t.users.colRole}</th>
                <th className="px-4 py-3">{t.users.colPermissions}</th>
                <th className="px-4 py-3">{t.users.colStatus}</th>
                <th className="px-4 py-3">{t.users.colLastLogin}</th>
                <th className="px-4 py-3 text-right">{t.users.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => {
                const isSelf = u.id === currentUser.id;
                return (
                  <tr
                    key={u.id}
                    data-testid={`user-row-${u.username}`}
                    className="transition hover:bg-[#FAFAFA]"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#0B0D0E]">{u.name}</div>
                      {isSelf && (
                        <span className="mt-0.5 inline-block rounded bg-[#FDF9EC] px-1.5 py-0.5 text-[10px] font-bold text-[#9A7209]">
                          YOU
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#0B0D0E]">@{u.username}</div>
                      {u.email ? (
                        <div className="text-[11px] text-zinc-600">{u.email}</div>
                      ) : (
                        <div className="text-[11px] italic text-zinc-400">
                          {t.users.noEmailBound}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          u.role === 'super_admin'
                            ? 'bg-[#0B0D0E] text-[#DFBD69]'
                            : u.role === 'sales_rep'
                            ? 'bg-sky-500/15 text-sky-800'
                            : 'bg-emerald-500/15 text-emerald-800'
                        }`}
                      >
                        <Shield className="h-3 w-3" />
                        {roleLabels[u.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {u.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="rounded-md border border-zinc-200 bg-[#FAFAFA] px-2 py-0.5 text-[10.5px] font-semibold text-zinc-700"
                          >
                            {t.users.permLabels[perm]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => void handleToggleActive(u)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          u.isActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                        } disabled:cursor-not-allowed disabled:opacity-75`}
                      >
                        {u.isActive ? (
                          <UserCheck className="h-3 w-3" />
                        ) : (
                          <UserX className="h-3 w-3" />
                        )}
                        {u.isActive ? t.users.statusActive : t.users.statusDisabled}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-[11px] tabular-nums text-zinc-500">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString()
                        : t.users.neverSignedIn}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0B0D0E] hover:border-[#0B0D0E]"
                        >
                          <Edit3 className="h-3 w-3 text-[#9A7209]" />
                          <span>{t.users.editBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMsg(null);
                            setNewPassword('');
                            setResetTarget(u);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 hover:border-[#0B0D0E]"
                        >
                          <KeyRound className="h-3 w-3" />
                          <span>{t.users.resetPwBtn}</span>
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            data-testid={`delete-user-${u.username}`}
                            onClick={() => void handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Trail */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 border-b border-zinc-100 pb-3">
          <History className="h-4 w-4 text-[#9A7209]" />
          <h3 className="font-heading text-sm font-bold text-[#0B0D0E]">
            {t.users.auditLogTitle} ({auditLogs.length})
          </h3>
        </div>
        {auditLogs.length === 0 ? (
          <div className="py-6 text-center text-xs text-zinc-500">{t.users.emptyLogs}</div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            <table className="min-w-full divide-y divide-zinc-100 text-left text-xs">
              <thead className="bg-[#FAFAFA] text-[10.5px] font-bold uppercase text-zinc-500">
                <tr>
                  <th className="px-3 py-2">{t.users.auditActor}</th>
                  <th className="px-3 py-2">{t.users.auditAction}</th>
                  <th className="px-3 py-2">{t.users.auditTarget}</th>
                  <th className="px-3 py-2">{t.users.auditTime}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {auditLogs.slice(0, 30).map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2 font-bold text-[#0B0D0E]">
                      {log.actorName}{' '}
                      <span className="ml-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                        {roleLabels[log.actorRole] || log.actorRole}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#9A7209]">{log.action}</td>
                    <td className="max-w-xs truncate px-3 py-2 text-zinc-600">{log.target}</td>
                    <td className="px-3 py-2 tabular-nums text-zinc-400">
                      {new Date(log.at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Staff Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#FAFAFA] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0B0D0E] px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#DFBD69]" />
                <h3 className="font-heading text-base font-bold text-white">
                  {editing.id ? t.users.modalEditTitle : t.users.modalCreateTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/15 p-1.5 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="flex-1 space-y-5 overflow-y-auto p-6">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs font-bold text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-semibold text-zinc-700">
                    {t.users.fieldName}
                  </span>
                  <input
                    type="text"
                    required
                    data-testid="user-input-name"
                    value={editing.name}
                    onChange={(e) =>
                      setEditing((p) => (p ? { ...p, name: e.target.value } : p))
                    }
                    placeholder={t.users.fieldNamePh}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs font-bold"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-zinc-700">
                    {t.users.fieldUsername}
                  </span>
                  <input
                    type="text"
                    required
                    data-testid="user-input-username"
                    value={editing.username}
                    onChange={(e) =>
                      setEditing((p) => (p ? { ...p, username: e.target.value } : p))
                    }
                    placeholder={t.users.fieldUsernamePh}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-zinc-700">
                    {t.users.fieldEmail}
                  </span>
                  <input
                    type="email"
                    data-testid="user-input-email"
                    value={editing.email}
                    onChange={(e) =>
                      setEditing((p) => (p ? { ...p, email: e.target.value } : p))
                    }
                    placeholder={t.users.fieldEmailPh}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                  />
                </label>

                {!editing.id && (
                  <label className="block">
                    <span className="text-[11px] font-semibold text-zinc-700">
                      {t.users.fieldPassword}
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      data-testid="user-input-password"
                      value={editing.password}
                      onChange={(e) =>
                        setEditing((p) => (p ? { ...p, password: e.target.value } : p))
                      }
                      placeholder={t.users.fieldPasswordPh}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                    />
                  </label>
                )}
              </div>

              {/* Step 1: 3 Preset Role Templates */}
              <div className="rounded-xl border border-[#D4AF37]/35 bg-white p-4">
                <div className="text-xs font-bold text-[#0B0D0E]">{t.users.presetRoleLabel}</div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {rolePresets.map((preset) => {
                    const selected = editing.role === preset.role;
                    return (
                      <button
                        key={preset.role}
                        type="button"
                        data-testid={`role-preset-${preset.role}`}
                        onClick={() => selectRolePreset(preset.role)}
                        className={`rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[#DFBD69] bg-[#0B0D0E] text-white shadow-gold'
                            : 'border-zinc-200 bg-[#FAFAFA] text-[#0B0D0E] hover:border-[#D4AF37]/60'
                        }`}
                      >
                        <div
                          className={`text-xs font-bold ${
                            selected ? 'text-[#DFBD69]' : 'text-[#0B0D0E]'
                          }`}
                        >
                          {preset.title}
                        </div>
                        <div
                          className={`mt-1 text-[11px] leading-snug ${
                            selected ? 'text-zinc-300' : 'text-zinc-500'
                          }`}
                        >
                          {preset.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: 6 Individual Module Permissions */}
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <div className="text-xs font-bold text-[#0B0D0E]">{t.users.modulePermsLabel}</div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {ALL_ADMIN_PERMISSIONS.map((perm) => {
                    const checked =
                      editing.role === 'super_admin' || editing.permissions.includes(perm);
                    return (
                      <label
                        key={perm}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                          checked
                            ? 'border-emerald-500/40 bg-emerald-50/40'
                            : 'border-zinc-200 bg-[#FAFAFA]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          data-testid={`perm-toggle-${perm}`}
                          checked={checked}
                          disabled={editing.role === 'super_admin'}
                          onChange={() => togglePermission(perm)}
                          className="mt-0.5 h-4 w-4 accent-[#B8860B]"
                        />
                        <div>
                          <div className="text-xs font-bold text-[#0B0D0E]">
                            {t.users.permLabels[perm]}
                          </div>
                          <div className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                            {t.users.permDescs[perm]}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0B0D0E]">
                  <input
                    type="checkbox"
                    checked={editing.isActive}
                    disabled={editing.id === currentUser.id}
                    onChange={(e) =>
                      setEditing((p) => (p ? { ...p, isActive: e.target.checked } : p))
                    }
                    className="h-4 w-4 accent-[#B8860B]"
                  />
                  <span>{t.users.activeAccountCheckbox}</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
                  >
                    {t.users.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    data-testid="save-user-btn"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-2 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105 disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{t.users.saveUserBtn}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="reset-password-modal"
          onClick={() => setResetTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0B0D0E] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#DFBD69]" />
                <h3 className="font-heading text-sm font-bold text-white">
                  {t.users.resetModalTitle}: {resetTarget.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg border border-white/15 p-1 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-4 p-5">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs font-bold text-rose-800">
                  {errorMsg}
                </div>
              )}
              <label className="block">
                <span className="text-[11px] font-semibold text-zinc-700">
                  {t.users.newPasswordLabel}
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
                >
                  {t.users.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-2 text-xs font-bold text-[#0B0D0E]"
                >
                  {t.users.confirmResetBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
