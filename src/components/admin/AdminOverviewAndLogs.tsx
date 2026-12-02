import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  Mail,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { OWNER_SUPER_ADMIN_EMAIL, PRIMARY_SUPER_ADMIN_EMAIL } from '../../lib/firebase';
import { AdminTab } from '../../types/clinic';

interface OverviewProps {
  onNavigateTab: (tab: AdminTab) => void;
}

function formatTimestamp(ts: unknown): string {
  if (!ts || typeof ts !== 'object' || !('toDate' in ts)) return 'Just now';
  try {
    const date = (ts as { toDate: () => Date }).toDate();
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recent';
  }
}

export const AdminOverviewTab: React.FC<OverviewProps> = ({ onNavigateTab }) => {
  const {
    userRole,
    isBootstrappedSuperAdmin,
    isSuperAdmin,
    isClinicAdminOrAbove,
    appointments,
    doctors,
    services,
    contactMessages,
    activityLogs,
    userRoles,
  } = useClinic();

  const totalAppointments = appointments.length;
  const pendingAppointments = appointments.filter((a) => a.status === 'pending').length;
  const confirmedAppointments = appointments.filter((a) => a.status === 'accepted').length;
  const unreadMessages = contactMessages.filter((m) => m.status === 'unread').length;

  const kpis = [
    {
      label: 'Total Appointments',
      value: isBootstrappedSuperAdmin ? totalAppointments : 'ID Lookup',
      sub: isBootstrappedSuperAdmin ? 'All recorded requests' : 'Direct booking reference mode',
      icon: <CalendarCheck className="h-4 w-4 text-[#1677FF]" />,
      tab: 'appointments' as AdminTab,
      visible: isClinicAdminOrAbove,
    },
    {
      label: 'Pending Appointments',
      value: isBootstrappedSuperAdmin ? pendingAppointments : '—',
      sub: 'Awaiting coordinator review',
      icon: <Clock className="h-4 w-4 text-amber-600" />,
      tab: 'appointments' as AdminTab,
      visible: isClinicAdminOrAbove,
    },
    {
      label: 'Confirmed Appointments',
      value: isBootstrappedSuperAdmin ? confirmedAppointments : '—',
      sub: 'Approved patient visits',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
      tab: 'appointments' as AdminTab,
      visible: isClinicAdminOrAbove,
    },
    {
      label: 'Total Doctors',
      value: doctors.length,
      sub: `${doctors.filter((d) => d.available).length} accepting patients`,
      icon: <Users className="h-4 w-4 text-[#1677FF]" />,
      tab: 'doctors' as AdminTab,
      visible: isClinicAdminOrAbove,
    },
    {
      label: 'Total Services',
      value: services.length,
      sub: `${services.filter((s) => s.active).length} active specialties`,
      icon: <Stethoscope className="h-4 w-4 text-[#1677FF]" />,
      tab: 'services' as AdminTab,
      visible: true,
    },
    {
      label: 'New Contact Messages',
      value: isBootstrappedSuperAdmin ? unreadMessages : '—',
      sub: isBootstrappedSuperAdmin ? `${contactMessages.length} total inquiries` : 'Inbox restricted to Super Admin',
      icon: <Mail className="h-4 w-4 text-[#1677FF]" />,
      tab: 'messages' as AdminTab,
      visible: isClinicAdminOrAbove,
    },
  ];

  const recentLogs = activityLogs.slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0958D9]">
            Active Role: {userRole?.replace('_', ' ') || 'STAFF'}
          </p>
          <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
            Clinic Operations & Website Control Overview
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {isSuperAdmin
              ? 'Full website, branding, SEO, navigation, clinical operations, and role administration unlocked.'
              : isClinicAdminOrAbove
                ? 'Clinical operations, doctor management, appointments, services, and media unlocked.'
                : 'Website copy, banners, services, testimonials, and media asset editing unlocked.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => onNavigateTab('roles')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#1677FF]" />
              Users & Roles ({userRoles.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('website')}
            className="px-3.5 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] inline-flex items-center gap-1.5"
          >
            <Globe className="h-3.5 w-3.5" />
            Website Control
          </button>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis
          .filter((item) => item.visible)
          .map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigateTab(item.tab)}
              className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1677FF]/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">{item.label}</span>
                {item.icon}
              </div>
              <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                {item.value}
              </p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-slate-500">{item.sub}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </div>
            </button>
          ))}
      </div>

      {/* Recent Activities */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#1677FF]" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Activities
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('activity')}
            className="text-xs font-medium text-[#1677FF] hover:text-[#0958D9]"
          >
            View All Logs
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            Administrative actions across appointments, doctors, services, roles, and website
            settings will appear here in real time.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">{log.summary}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {log.actorEmail} · {log.actorRole} · {log.action}
                  </p>
                </div>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  {formatTimestamp(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminActivityLogsTab: React.FC = () => {
  const { activityLogs, isBootstrappedSuperAdmin } = useClinic();
  const [filterRole, setFilterRole] = useState<'ALL' | 'SUPER_ADMIN' | 'CLINIC_ADMIN' | 'EDITOR'>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter((log) => {
      const roleOk = filterRole === 'ALL' || log.actorRole === filterRole;
      const queryOk =
        !q ||
        log.summary.toLowerCase().includes(q) ||
        log.actorEmail.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q);
      return roleOk && queryOk;
    });
  }, [activityLogs, filterRole, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Security & Activity Audit Logs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isBootstrappedSuperAdmin
              ? 'Append-only audit trail across all Super Admin, Clinic Admin, and Editor actions.'
              : 'Showing your verified account audit trail.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by action or actor..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs w-52"
          />
          <select
            value={filterRole}
            onChange={(e) =>
              setFilterRole(e.target.value as 'ALL' | 'SUPER_ADMIN' | 'CLINIC_ADMIN' | 'EDITOR')
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="ALL">All Roles</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="CLINIC_ADMIN">Clinic Admin</option>
            <option value="EDITOR">Editor</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">No activity logs recorded yet</p>
          <p className="text-sm text-slate-500 mt-1">
            Any changes made to appointments, doctors, services, roles, or site content are logged automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatTimestamp(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-800">{log.actorEmail}</td>
                    <td className="py-3 px-4 text-xs font-mono text-[#0958D9] whitespace-nowrap">
                      {log.actorRole}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminRecoveryAndDocsTab: React.FC = () => {
  const { user, sendResetPassword } = useClinic();
  const [sendingReset, setSendingReset] = useState(false);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Developer Ownership, Security Architecture & Account Recovery
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Reference guide for RBAC database enforcement, Super Admin continuity, and Firebase Email/Password authentication setup.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-700 leading-relaxed">
        <div className="space-y-3 border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1677FF]" />
            Protected Developer Ownership
          </h3>
          <p className="text-xs text-slate-600">
            Super Admin accounts (<span className="font-mono">{PRIMARY_SUPER_ADMIN_EMAIL}</span> and{' '}
            <span className="font-mono">{OWNER_SUPER_ADMIN_EMAIL}</span>) are separated from public{' '}
            <span className="font-mono">website_settings</span> and hard-protected in Firestore Security
            Rules. Clinic admins and editors cannot overwrite, suspend, or remove developer Super Admin access.
          </p>
        </div>

        <div className="space-y-3 border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#1677FF]" />
            Super Admin Password Reset & Recovery
          </h3>
          <p className="text-xs text-slate-600">
            You can dispatch a secure password reset email at any time from the login screen or right here.
            Backup Super Admin access is also available via Google Sign-In with a verified developer email.
          </p>
          {user?.email && (
            <button
              type="button"
              disabled={sendingReset}
              onClick={async () => {
                setSendingReset(true);
                await sendResetPassword(user.email!);
                setSendingReset(false);
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              {sendingReset ? 'Sending...' : `Send Password Reset to ${user.email}`}
            </button>
          )}
        </div>

        <div className="space-y-2 border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900">RBAC Role Matrix (Server-Enforced)</h3>
          <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
            <li>
              <strong className="text-slate-800">SUPER_ADMIN:</strong> Full website, branding, logo, SEO, navigation, footer, clinical data, and role management.
            </li>
            <li>
              <strong className="text-slate-800">CLINIC_ADMIN:</strong> Appointments (accept/reject), doctors, services, testimonials, contact messages, media library.
            </li>
            <li>
              <strong className="text-slate-800">EDITOR:</strong> Homepage headlines/banners, About Us content, services copy, testimonials, and media uploads.
            </li>
          </ul>
        </div>

        <div className="space-y-2 border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900">Enable Email/Password Sign-In in Firebase Console</h3>
          <ol className="space-y-1.5 text-xs text-slate-600 list-decimal pl-4">
            <li>Open Firebase Console for your provisioned project.</li>
            <li>Navigate to <strong>Authentication → Sign-in method</strong>.</li>
            <li>Enable <strong>Email/Password</strong> and click Save.</li>
            <li>On first use with <span className="font-mono">{PRIMARY_SUPER_ADMIN_EMAIL}</span>, use the <strong>First Setup</strong> tab to create a password & verify your email (or sign in immediately with Google).</li>
          </ol>
        </div>
      </div>
    </div>
  );
};
