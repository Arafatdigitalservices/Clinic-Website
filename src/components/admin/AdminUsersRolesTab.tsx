import React, { useState } from 'react';
import { Lock, Plus, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import {
  createStaffRoleOrAccount,
  deleteRoleInvite,
  removeUserRoleRecord,
  updateUserRoleRecord,
} from '../../services/clinicApi';
import { isBootstrappedEmail } from '../../lib/firebase';
import { UserRoleRecord, UserRoleType } from '../../types/clinic';

export const AdminUsersRolesTab: React.FC = () => {
  const { isSuperAdmin, userRoles, roleInvites, showToast } = useClinic();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRoleType>('CLINIC_ADMIN');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isSuperAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
        <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Super Admin Authority Required
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Only Super Admin accounts can create, modify, suspend, or remove administrator and editor accounts.
        </p>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password && password.length < 8) {
      showToast('If supplying a password, use at least 8 characters.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createStaffRoleOrAccount({
        fullName,
        email,
        role,
        password: password || undefined,
      });
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('CLINIC_ADMIN');
      showToast(
        result.mode === 'account_created'
          ? 'Staff account provisioned and verification email sent.'
          : 'Role invite created. Staff member will receive access upon verified sign-in.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to assign role.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (record: UserRoleRecord, nextRole: UserRoleType) => {
    try {
      await updateUserRoleRecord(record, nextRole, record.active);
      showToast(`Updated ${record.email} to ${nextRole}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to change role.', 'error');
    }
  };

  const handleToggleActive = async (record: UserRoleRecord) => {
    try {
      await updateUserRoleRecord(record, record.role, !record.active);
      showToast(
        `${record.email} ${!record.active ? 'activated' : 'suspended'}.`,
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  };

  const handleRemove = async (record: UserRoleRecord) => {
    try {
      await removeUserRoleRecord(record);
      showToast(`Revoked administrative role for ${record.email}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to revoke role.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Administrator / Editor Form */}
      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#1677FF]" />
            Create Staff Account or Role Invite
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign SUPER_ADMIN, CLINIC_ADMIN, or EDITOR permissions. Leave password blank to send a Google/First-Setup invite, or enter an initial password to provision their Firebase login immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dr. Claire Bennett"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@medicareclinicny.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRoleType)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="CLINIC_ADMIN">CLINIC_ADMIN (Operations)</option>
              <option value="EDITOR">EDITOR (Website Content)</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN (Full System)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Initial Password (Optional)
            </label>
            <input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ chars (or leave blank)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] disabled:opacity-60"
          >
            {submitting ? 'Provisioning...' : password ? 'Create Account & Assign Role' : 'Create Role Invite'}
          </button>
        </div>
      </form>

      {/* Active Role Assignments */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1677FF]" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Active Staff & Administrator Accounts
            </h3>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{userRoles.length} accounts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assigned By</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {userRoles.map((record) => {
                const protectedDev = isBootstrappedEmail(record.email);
                return (
                  <tr key={record.uid} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{record.fullName}</p>
                      <p className="text-xs text-slate-500">{record.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      {protectedDev ? (
                        <span className="text-xs font-mono font-semibold text-[#0958D9]">
                          SUPER_ADMIN (Protected Owner)
                        </span>
                      ) : (
                        <select
                          value={record.role}
                          onChange={(e) =>
                            void handleRoleChange(record, e.target.value as UserRoleType)
                          }
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono"
                        >
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                          <option value="CLINIC_ADMIN">CLINIC_ADMIN</option>
                          <option value="EDITOR">EDITOR</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          record.active ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {record.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">{record.assignedBy}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {protectedDev ? (
                        <span className="text-xs text-slate-400">System Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(record)}
                            className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {record.active ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemove(record)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                            title="Revoke role"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Email Invites */}
      {roleInvites.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#1677FF]" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Pre-Authorized Role Invites
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {roleInvites.map((invite) => (
              <div key={invite.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-slate-900">
                    {invite.fullName} <span className="text-slate-500 font-normal">({invite.email})</span>
                  </p>
                  <p className="text-xs text-[#0958D9] font-mono">
                    {invite.role} · invited by {invite.assignedBy}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteRoleInvite(invite.id, invite.email);
                    showToast(`Removed invite for ${invite.email}.`, 'info');
                  }}
                  className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
