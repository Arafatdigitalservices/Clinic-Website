import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarCheck,
  Check,
  Copy,
  Globe,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MessageSquareQuote,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import {
  deleteAppointment,
  deleteContactMessage,
  deleteDoctor,
  deleteMediaAsset,
  deleteService,
  deleteTestimonial,
  getAppointmentById,
  saveDoctor,
  saveService,
  saveTestimonial,
  updateAppointmentStatus,
  updateContactMessageStatus,
  uploadMediaAsset,
} from '../services/clinicApi';
import {
  AdminTab,
  Appointment,
  AppointmentStatus,
  Doctor,
  MediaCategory,
  MessageStatus,
  ServiceItem,
  Testimonial,
} from '../types/clinic';
import { DoctorPortrait } from '../components/DoctorPortrait';
import { AdminAuthScreen } from '../components/admin/AdminAuthScreen';
import {
  AdminActivityLogsTab,
  AdminOverviewTab,
  AdminRecoveryAndDocsTab,
} from '../components/admin/AdminOverviewAndLogs';
import { AdminWebsiteControlTab } from '../components/admin/AdminWebsiteControlTab';
import { AdminUsersRolesTab } from '../components/admin/AdminUsersRolesTab';
import { isSafeImageUrl, VALIDATION_LIMITS } from '../lib/validation';

const SERVICE_ICONS = [
  'Stethoscope',
  'Smile',
  'HeartPulse',
  'Sparkles',
  'Baby',
  'Bone',
  'ShieldCheck',
  'Activity',
  'Microscope',
];

async function compressImageFile(file: File): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxDim = 900;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = 'image/jpeg';
        let quality = 0.82;
        let dataUrl = canvas.toDataURL(mimeType, quality);
        while (dataUrl.length > 420000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL(mimeType, quality);
        }
        if (dataUrl.length > VALIDATION_LIMITS.mediaUrl) {
          reject(new Error('Image remains too large after compression. Choose a smaller image.'));
          return;
        }
        resolve({ dataUrl, mimeType });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    userRole,
    isBootstrappedSuperAdmin,
    isSuperAdmin,
    isClinicAdminOrAbove,
    isEditorOrAbove,
    logout,
    isDatabaseSeeded,
    seeding,
    triggerSeedDatabase,
    services,
    doctors,
    adminTestimonials,
    appointments,
    contactMessages,
    mediaAssets,
    showToast,
  } = useClinic();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Appointments state
  const [apptFilter, setApptFilter] = useState<'all' | AppointmentStatus>('all');
  const [apptSearch, setApptSearch] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [lookupId, setLookupId] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookedUpAppt, setLookedUpAppt] = useState<Appointment | null>(null);

  // Doctors editor state
  const [doctorFormOpen, setDoctorFormOpen] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | undefined>(undefined);
  const [doctorDraft, setDoctorDraft] = useState<Omit<Doctor, 'id' | 'createdAt' | 'updatedAt'>>({
    name: '',
    specialization: '',
    departmentId: services[0]?.id ?? 'general-medicine',
    departmentName: services[0]?.name ?? 'General Medicine',
    qualifications: '',
    experienceYears: 5,
    consultationFee: 180,
    consultationDays: 'Mon – Fri',
    consultationHours: '9:00 AM – 5:00 PM',
    bio: '',
    languages: 'English',
    imageUrl: '',
    available: true,
    featured: false,
  });

  // Services editor state
  const [serviceFormOpen, setServiceFormOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | undefined>(undefined);
  const [serviceDraft, setServiceDraft] = useState<
    Omit<ServiceItem, 'id' | 'slug' | 'createdAt' | 'updatedAt'>
  >({
    name: '',
    category: 'Specialty Care',
    shortDescription: '',
    fullDescription: '',
    durationMinutes: 30,
    consultationFee: 180,
    iconName: 'Stethoscope',
    imageUrl: '',
    featured: true,
    active: true,
    displayOrder: services.length + 1,
  });

  // Testimonials editor state
  const [testimonialFormOpen, setTestimonialFormOpen] = useState(false);
  const [editingTestimonialId, setEditingTestimonialId] = useState<string | undefined>(undefined);
  const [testimonialDraft, setTestimonialDraft] = useState<
    Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'>
  >({
    patientName: '',
    patientContext: '',
    departmentName: services[0]?.name ?? 'General Medicine',
    quote: '',
    rating: 5,
    published: true,
  });

  // Messages filter
  const [msgFilter, setMsgFilter] = useState<'all' | MessageStatus>('all');

  // Media Upload state
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCategory, setMediaCategory] = useState<MediaCategory>('clinic');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [busyAction, setBusyAction] = useState(false);

  const actorRole = userRole ?? 'EDITOR';

  const displayedAppointments = useMemo(() => {
    if (isBootstrappedSuperAdmin) {
      return appointments;
    }
    return lookedUpAppt ? [lookedUpAppt] : [];
  }, [appointments, isBootstrappedSuperAdmin, lookedUpAppt]);

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return displayedAppointments.filter((a) => {
      const matchesStatus = apptFilter === 'all' || a.status === apptFilter;
      const matchesQuery =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.bookingRef.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        a.departmentName.toLowerCase().includes(q) ||
        a.patientEmail.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [displayedAppointments, apptFilter, apptSearch]);

  const filteredMessages = useMemo(() => {
    return contactMessages.filter((m) => msgFilter === 'all' || m.status === msgFilter);
  }, [contactMessages, msgFilter]);

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1677FF]" />
      </div>
    );
  }

  if (!user || !user.emailVerified || !isEditorOrAbove) {
    return <AdminAuthScreen />;
  }

  const handleLookupAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupId.trim();
    if (!trimmed) return;
    setLookupLoading(true);
    try {
      const found = await getAppointmentById(trimmed);
      if (!found) {
        setLookedUpAppt(null);
        showToast('No appointment found with that Document ID.', 'info');
      } else {
        setLookedUpAppt(found);
        showToast(`Loaded appointment ${found.bookingRef}.`, 'success');
      }
    } catch {
      showToast('Unable to look up appointment ID.', 'error');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleAppointmentDecision = async (appt: Appointment, nextStatus: AppointmentStatus) => {
    setBusyAction(true);
    try {
      const note = editingNoteId === appt.id ? noteDraft : appt.adminNotes;
      await updateAppointmentStatus(
        appt,
        nextStatus,
        note,
        appt.preferredDate,
        appt.preferredTime,
        actorRole
      );
      if (lookedUpAppt && lookedUpAppt.id === appt.id) {
        setLookedUpAppt({ ...appt, status: nextStatus, adminNotes: note });
      }
      setEditingNoteId(null);
      showToast(`Appointment ${appt.bookingRef} marked as ${nextStatus}.`, 'success');
    } catch {
      showToast('Failed to update appointment.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    setBusyAction(true);
    try {
      await deleteAppointment(id, actorRole);
      if (lookedUpAppt?.id === id) {
        setLookedUpAppt(null);
      }
      showToast('Appointment deleted.', 'info');
    } catch {
      showToast('Unable to delete appointment.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const openNewDoctor = () => {
    setEditingDoctorId(undefined);
    const defaultDept = services[0];
    setDoctorDraft({
      name: '',
      specialization: '',
      departmentId: defaultDept?.id ?? 'general-medicine',
      departmentName: defaultDept?.name ?? 'General Medicine',
      qualifications: '',
      experienceYears: 8,
      consultationFee: 180,
      consultationDays: 'Mon – Fri',
      consultationHours: '9:00 AM – 5:00 PM',
      bio: '',
      languages: 'English',
      imageUrl: '',
      available: true,
      featured: false,
    });
    setDoctorFormOpen(true);
  };

  const openEditDoctor = (doc: Doctor) => {
    setEditingDoctorId(doc.id);
    setDoctorDraft({
      name: doc.name,
      specialization: doc.specialization,
      departmentId: doc.departmentId,
      departmentName: doc.departmentName,
      qualifications: doc.qualifications,
      experienceYears: doc.experienceYears,
      consultationFee: doc.consultationFee,
      consultationDays: doc.consultationDays,
      consultationHours: doc.consultationHours,
      bio: doc.bio,
      languages: doc.languages,
      imageUrl: doc.imageUrl,
      available: doc.available,
      featured: doc.featured,
    });
    setDoctorFormOpen(true);
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorDraft.name.trim() || !doctorDraft.specialization.trim() || !doctorDraft.bio.trim()) {
      showToast('Please complete all required doctor fields.', 'error');
      return;
    }
    setBusyAction(true);
    try {
      if (!isDatabaseSeeded && isSuperAdmin) {
        await triggerSeedDatabase();
      }
      await saveDoctor(doctorDraft, editingDoctorId, actorRole);
      setDoctorFormOpen(false);
      showToast(editingDoctorId ? 'Doctor profile updated.' : 'Doctor added.', 'success');
    } catch {
      showToast('Failed to save doctor profile.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const openNewService = () => {
    setEditingServiceId(undefined);
    setServiceDraft({
      name: '',
      category: 'Specialty Care',
      shortDescription: '',
      fullDescription: '',
      durationMinutes: 30,
      consultationFee: 180,
      iconName: 'Stethoscope',
      imageUrl: '',
      featured: true,
      active: true,
      displayOrder: services.length + 1,
    });
    setServiceFormOpen(true);
  };

  const openEditService = (svc: ServiceItem) => {
    setEditingServiceId(svc.id);
    setServiceDraft({
      name: svc.name,
      category: svc.category,
      shortDescription: svc.shortDescription,
      fullDescription: svc.fullDescription,
      durationMinutes: svc.durationMinutes,
      consultationFee: svc.consultationFee,
      iconName: svc.iconName,
      imageUrl: svc.imageUrl,
      featured: svc.featured,
      active: svc.active,
      displayOrder: svc.displayOrder,
    });
    setServiceFormOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceDraft.name.trim() || serviceDraft.shortDescription.trim().length < 10) {
      showToast('Please enter a service name and description (at least 10 characters).', 'error');
      return;
    }
    setBusyAction(true);
    try {
      await saveService(serviceDraft, editingServiceId, actorRole);
      setServiceFormOpen(false);
      showToast(editingServiceId ? 'Service updated.' : 'Service added.', 'success');
    } catch {
      showToast('Failed to save medical service.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const openNewTestimonial = () => {
    setEditingTestimonialId(undefined);
    setTestimonialDraft({
      patientName: '',
      patientContext: '',
      departmentName: services[0]?.name ?? 'General Medicine',
      quote: '',
      rating: 5,
      published: true,
    });
    setTestimonialFormOpen(true);
  };

  const openEditTestimonial = (item: Testimonial) => {
    setEditingTestimonialId(item.id);
    setTestimonialDraft({
      patientName: item.patientName,
      patientContext: item.patientContext,
      departmentName: item.departmentName,
      quote: item.quote,
      rating: item.rating,
      published: item.published,
    });
    setTestimonialFormOpen(true);
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testimonialDraft.patientName.trim() || testimonialDraft.quote.trim().length < 10) {
      showToast('Please enter patient name and testimonial quote (min 10 chars).', 'error');
      return;
    }
    setBusyAction(true);
    try {
      await saveTestimonial(testimonialDraft, editingTestimonialId, actorRole);
      setTestimonialFormOpen(false);
      showToast('Testimonial saved.', 'success');
    } catch {
      showToast('Failed to save testimonial.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file (PNG, JPG, WebP).', 'error');
      return;
    }
    setUploadingMedia(true);
    try {
      const { dataUrl, mimeType } = await compressImageFile(file);
      const title = mediaTitle.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 80);
      await uploadMediaAsset(
        {
          title,
          category: mediaCategory,
          url: dataUrl,
          mimeType,
        },
        actorRole
      );
      setMediaTitle('');
      e.target.value = '';
      showToast('Image uploaded to clinic media library.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to upload image.', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const unreadMessagesCount = contactMessages.filter((m) => m.status === 'unread').length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
    visible: boolean;
  }[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'website',
      label: 'Website Control',
      icon: <Globe className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'appointments',
      label: 'Appointments',
      icon: <CalendarCheck className="h-4 w-4" />,
      count: isBootstrappedSuperAdmin ? pendingCount : undefined,
      visible: isClinicAdminOrAbove,
    },
    {
      id: 'doctors',
      label: 'Doctors',
      icon: <Users className="h-4 w-4" />,
      visible: isClinicAdminOrAbove,
    },
    {
      id: 'services',
      label: 'Services',
      icon: <Stethoscope className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'testimonials',
      label: 'Testimonials',
      icon: <MessageSquareQuote className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <Mail className="h-4 w-4" />,
      count: isBootstrappedSuperAdmin ? unreadMessagesCount : undefined,
      visible: isClinicAdminOrAbove,
    },
    {
      id: 'media',
      label: 'Media Library',
      icon: <ImageIcon className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'roles',
      label: 'Users & Roles',
      icon: <ShieldCheck className="h-4 w-4" />,
      visible: isSuperAdmin,
    },
    {
      id: 'activity',
      label: 'Activity Logs',
      icon: <Activity className="h-4 w-4" />,
      visible: true,
    },
    {
      id: 'recovery',
      label: 'Setup & Recovery',
      icon: <KeyRound className="h-4 w-4" />,
      visible: true,
    },
  ];

  const visibleNavItems = navItems.filter((item) => item.visible);
  const currentAllowed = visibleNavItems.some((item) => item.id === activeTab);
  const resolvedTab: AdminTab = currentAllowed ? activeTab : 'overview';
  const activeLabel = visibleNavItems.find((n) => n.id === resolvedTab)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0">
        <div className="p-4 lg:p-6 border-b border-slate-200 flex items-center justify-between lg:block">
          <div>
            <p className="font-display text-base font-semibold text-slate-900">
              {isSuperAdmin ? 'Super Admin Console' : isClinicAdminOrAbove ? 'Clinic Admin' : 'Content Editor'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[200px]">{user.email}</p>
            <p className="text-[11px] font-mono text-[#0958D9] mt-1">{actorRole}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {visibleNavItems.map((item) => {
            const active = resolvedTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#DDF5FF]/70 text-[#0958D9]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="text-xs font-mono tabular-nums text-[#0958D9]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 mt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Top Breadcrumb Bar */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-slate-500">
            <span>{isSuperAdmin ? 'Super Admin' : 'Staff Console'}</span>
            <span className="mx-2">/</span>
            <span className="font-medium text-slate-900">{activeLabel}</span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
            {isBootstrappedSuperAdmin && (
              <>
                <span>{appointments.length} Appointments</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{doctors.length} Doctors</span>
            <span aria-hidden="true">·</span>
            <span>{services.length} Services</span>
          </div>
        </div>

        <div className="p-6 max-w-6xl space-y-6">
          {!isDatabaseSeeded && isSuperAdmin && (
            <div className="bg-[#F5FAFF] border border-[#1677FF]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Initialize Website & Clinic Database
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Save default website settings, branding, SEO tags, 9 medical services, 9 doctors, and testimonials to Firestore so edits persist across sessions.
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void triggerSeedDatabase()}
                className="px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {seeding ? 'Initializing...' : 'Initialize Database'}
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {resolvedTab === 'overview' && (
            <AdminOverviewTab onNavigateTab={(tab) => setActiveTab(tab)} />
          )}

          {/* WEBSITE CONTROL TAB */}
          {resolvedTab === 'website' && <AdminWebsiteControlTab />}

          {/* APPOINTMENTS TAB */}
          {resolvedTab === 'appointments' && isClinicAdminOrAbove && (
            <div className="space-y-4">
              {!isBootstrappedSuperAdmin && (
                <form
                  onSubmit={handleLookupAppointment}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Appointment Record Lookup
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Bulk patient list queries are restricted to Primary Super Admins. Enter an Appointment Document ID to review, approve, reject, or annotate a patient request.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={lookupId}
                      onChange={(e) => setLookupId(e.target.value)}
                      placeholder="Paste Firestore Appointment ID..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] disabled:opacity-60"
                    >
                      {lookupLoading ? 'Searching...' : 'Load Appointment'}
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative max-w-sm w-full">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={apptSearch}
                    onChange={(e) => setApptSearch(e.target.value)}
                    placeholder="Search patient, ref code, or doctor..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  {(['all', 'pending', 'accepted', 'rejected'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setApptFilter(status)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                        apptFilter === status
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {filteredAppointments.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="font-display text-base font-semibold text-slate-900">
                    {isBootstrappedSuperAdmin
                      ? 'No appointment requests found'
                      : 'Enter an Appointment Document ID above to inspect a booking'}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    {isBootstrappedSuperAdmin
                      ? 'Submitted patient bookings will appear here in real time.'
                      : 'Authorized Clinic Admins can load and update individual patient bookings by ID.'}
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                          <th className="py-3 px-4">Ref</th>
                          <th className="py-3 px-4">Patient</th>
                          <th className="py-3 px-4">Department & Doctor</th>
                          <th className="py-3 px-4">Requested Slot</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredAppointments.map((appt) => (
                          <React.Fragment key={appt.id}>
                            <tr className="hover:bg-slate-50/70">
                              <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                                {appt.bookingRef}
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="font-medium text-slate-900">{appt.patientName}</p>
                                <p className="text-xs text-slate-500">{appt.patientEmail}</p>
                                <p className="text-xs text-slate-500 tabular-nums">{appt.patientPhone}</p>
                                {appt.message && (
                                  <p className="text-xs text-slate-600 mt-1 max-w-xs">“{appt.message}”</p>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="font-medium text-slate-900">{appt.departmentName}</p>
                                <p className="text-xs text-slate-600">{appt.doctorName}</p>
                              </td>
                              <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                                <p className="text-slate-900">{appt.preferredDate}</p>
                                <p className="text-xs text-slate-500">{appt.preferredTime}</p>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`text-xs font-semibold capitalize ${
                                    appt.status === 'accepted'
                                      ? 'text-emerald-700'
                                      : appt.status === 'rejected'
                                        ? 'text-red-700'
                                        : 'text-amber-700'
                                  }`}
                                >
                                  {appt.status}
                                </span>
                                {appt.adminNotes && (
                                  <p className="text-xs text-slate-500 mt-0.5 max-w-[160px] truncate">
                                    {appt.adminNotes}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleAppointmentDecision(appt, 'accepted')}
                                    title="Accept appointment"
                                    className="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 inline-flex items-center gap-1"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleAppointmentDecision(appt, 'rejected')}
                                    title="Reject appointment"
                                    className="px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-700 text-xs font-medium hover:bg-red-50 hover:text-red-700 hover:border-red-200 inline-flex items-center gap-1"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingNoteId(editingNoteId === appt.id ? null : appt.id);
                                      setNoteDraft(appt.adminNotes);
                                    }}
                                    title="Add coordinator note"
                                    className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleDeleteAppointment(appt.id)}
                                    title="Delete appointment"
                                    className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {editingNoteId === appt.id && (
                              <tr className="bg-slate-50">
                                <td colSpan={6} className="px-4 py-3">
                                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <input
                                      type="text"
                                      maxLength={VALIDATION_LIMITS.adminNotes}
                                      value={noteDraft}
                                      onChange={(e) => setNoteDraft(e.target.value)}
                                      placeholder="Coordinator note (e.g., Confirmed room 4B, requested fasting labs)..."
                                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => void handleAppointmentDecision(appt, appt.status)}
                                      className="px-3 py-1.5 rounded-lg bg-[#1677FF] text-white text-xs font-medium"
                                    >
                                      Save Note
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DOCTORS TAB */}
          {resolvedTab === 'doctors' && isClinicAdminOrAbove && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Manage Specialist Doctors
                </h2>
                <button
                  type="button"
                  onClick={openNewDoctor}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9]"
                >
                  <Plus className="h-4 w-4" />
                  Add Doctor
                </button>
              </div>

              {doctorFormOpen && (
                <form
                  onSubmit={handleSaveDoctor}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {editingDoctorId ? 'Edit Doctor Profile' : 'Add New Doctor'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setDoctorFormOpen(false)}
                      className="text-slate-500 hover:text-slate-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={doctorDraft.name}
                        onChange={(e) => setDoctorDraft({ ...doctorDraft, name: e.target.value })}
                        placeholder="Dr. Maya Lin"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Specialization Title</label>
                      <input
                        type="text"
                        required
                        value={doctorDraft.specialization}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, specialization: e.target.value })
                        }
                        placeholder="Attending Cardiologist"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                      <select
                        value={doctorDraft.departmentId}
                        onChange={(e) => {
                          const svc = services.find((s) => s.id === e.target.value);
                          setDoctorDraft({
                            ...doctorDraft,
                            departmentId: e.target.value,
                            departmentName: svc?.name ?? '',
                          });
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Qualifications</label>
                      <input
                        type="text"
                        required
                        value={doctorDraft.qualifications}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, qualifications: e.target.value })
                        }
                        placeholder="MD, FACC, Columbia University"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Experience (Years)</label>
                      <input
                        type="number"
                        min={0}
                        max={70}
                        value={doctorDraft.experienceYears}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, experienceYears: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Consultation Fee ($)</label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={doctorDraft.consultationFee}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, consultationFee: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Consultation Days</label>
                      <input
                        type="text"
                        required
                        value={doctorDraft.consultationDays}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, consultationDays: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Consultation Hours</label>
                      <input
                        type="text"
                        required
                        value={doctorDraft.consultationHours}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, consultationHours: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Languages</label>
                      <input
                        type="text"
                        required
                        value={doctorDraft.languages}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, languages: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Portrait Image (Select from Media Library or enter URL)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            setDoctorDraft({ ...doctorDraft, imageUrl: e.target.value });
                          }
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="">Choose from Media Library...</option>
                        {mediaAssets.map((m) => (
                          <option key={m.id} value={m.url}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={doctorDraft.imageUrl}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, imageUrl: e.target.value })
                        }
                        placeholder="Optional image URL (leave blank for monogram portrait)"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Biography</label>
                    <textarea
                      rows={3}
                      required
                      minLength={10}
                      value={doctorDraft.bio}
                      onChange={(e) => setDoctorDraft({ ...doctorDraft, bio: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-6 text-sm">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={doctorDraft.available}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, available: e.target.checked })
                        }
                      />
                      Accepting Patients
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={doctorDraft.featured}
                        onChange={(e) =>
                          setDoctorDraft({ ...doctorDraft, featured: e.target.checked })
                        }
                      />
                      Featured on Home
                    </label>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setDoctorFormOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction}
                      className="px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9]"
                    >
                      {busyAction ? 'Saving...' : 'Save Doctor'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4"
                  >
                    <DoctorPortrait
                      name={doc.name}
                      departmentName={doc.departmentName}
                      imageUrl={doc.imageUrl}
                      className="w-20 h-24 rounded-lg shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{doc.name}</p>
                      <p className="text-xs text-[#0958D9]">{doc.specialization}</p>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {doc.departmentName} · {doc.experienceYears} yrs · ${doc.consultationFee}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditDoctor(doc)}
                          className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void deleteDoctor(doc.id, actorRole).then(() =>
                              showToast('Doctor removed.', 'info')
                            )
                          }
                          className="px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SERVICES TAB */}
          {resolvedTab === 'services' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Manage Medical Services
                </h2>
                <button
                  type="button"
                  onClick={openNewService}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9]"
                >
                  <Plus className="h-4 w-4" />
                  Add Service
                </button>
              </div>

              {serviceFormOpen && (
                <form
                  onSubmit={handleSaveService}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {editingServiceId ? 'Edit Medical Service' : 'Add Medical Service'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setServiceFormOpen(false)}
                      className="text-slate-500 hover:text-slate-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Service Name</label>
                      <input
                        type="text"
                        required
                        value={serviceDraft.name}
                        onChange={(e) => setServiceDraft({ ...serviceDraft, name: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                      <input
                        type="text"
                        required
                        value={serviceDraft.category}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, category: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Icon</label>
                      <select
                        value={serviceDraft.iconName}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, iconName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        {SERVICE_ICONS.map((icon) => (
                          <option key={icon} value={icon}>
                            {icon}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Duration (Minutes)</label>
                      <input
                        type="number"
                        min={5}
                        max={480}
                        value={serviceDraft.durationMinutes}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, durationMinutes: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Consultation Fee ($)</label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={serviceDraft.consultationFee}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, consultationFee: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Display Order</label>
                      <input
                        type="number"
                        min={1}
                        value={serviceDraft.displayOrder}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, displayOrder: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Short Description</label>
                    <input
                      type="text"
                      required
                      minLength={10}
                      maxLength={300}
                      value={serviceDraft.shortDescription}
                      onChange={(e) =>
                        setServiceDraft({ ...serviceDraft, shortDescription: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Description</label>
                    <textarea
                      rows={3}
                      required
                      minLength={10}
                      maxLength={1500}
                      value={serviceDraft.fullDescription}
                      onChange={(e) =>
                        setServiceDraft({ ...serviceDraft, fullDescription: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-6 text-sm">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={serviceDraft.active}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, active: e.target.checked })
                        }
                      />
                      Active Department
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={serviceDraft.featured}
                        onChange={(e) =>
                          setServiceDraft({ ...serviceDraft, featured: e.target.checked })
                        }
                      />
                      Featured on Home
                    </label>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setServiceFormOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction}
                      className="px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9]"
                    >
                      Save Service
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4">Service</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Fee</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {services.map((svc) => (
                      <tr key={svc.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-slate-900">{svc.name}</td>
                        <td className="py-3 px-4 text-slate-600">{svc.category}</td>
                        <td className="py-3 px-4 text-slate-600 tabular-nums">{svc.durationMinutes} min</td>
                        <td className="py-3 px-4 text-slate-900 tabular-nums">${svc.consultationFee}</td>
                        <td className="py-3 px-4 text-xs font-medium">
                          <span className={svc.active ? 'text-emerald-700' : 'text-slate-500'}>
                            {svc.active ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditService(svc)}
                            className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 mr-2"
                          >
                            Edit
                          </button>
                          {isClinicAdminOrAbove && (
                            <button
                              type="button"
                              onClick={() =>
                                void deleteService(svc.id, actorRole).then(() =>
                                  showToast('Service deleted.', 'info')
                                )
                              }
                              className="px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TESTIMONIALS TAB */}
          {resolvedTab === 'testimonials' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Manage Patient Testimonials
                </h2>
                <button
                  type="button"
                  onClick={openNewTestimonial}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9]"
                >
                  <Plus className="h-4 w-4" />
                  Add Testimonial
                </button>
              </div>

              {testimonialFormOpen && (
                <form
                  onSubmit={handleSaveTestimonial}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Patient Name</label>
                      <input
                        type="text"
                        required
                        value={testimonialDraft.patientName}
                        onChange={(e) =>
                          setTestimonialDraft({ ...testimonialDraft, patientName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Patient Context</label>
                      <input
                        type="text"
                        required
                        value={testimonialDraft.patientContext}
                        onChange={(e) =>
                          setTestimonialDraft({ ...testimonialDraft, patientContext: e.target.value })
                        }
                        placeholder="Cardiology Patient · Midtown"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Rating (1–5)</label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={testimonialDraft.rating}
                        onChange={(e) =>
                          setTestimonialDraft({ ...testimonialDraft, rating: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Quote</label>
                    <textarea
                      rows={3}
                      required
                      minLength={10}
                      value={testimonialDraft.quote}
                      onChange={(e) =>
                        setTestimonialDraft({ ...testimonialDraft, quote: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={testimonialDraft.published}
                      onChange={(e) =>
                        setTestimonialDraft({ ...testimonialDraft, published: e.target.checked })
                      }
                    />
                    Published on Website
                  </label>
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setTestimonialFormOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium"
                    >
                      Save Testimonial
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {adminTestimonials.map((t) => (
                  <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className={t.published ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                          {t.published ? 'Published' : 'Draft'}
                        </span>
                        <span className="tabular-nums">{t.rating} / 5</span>
                      </div>
                      <p className="text-sm text-slate-700 mt-3 leading-relaxed">“{t.quote}”</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{t.patientName}</p>
                        <p className="text-xs text-slate-500">{t.patientContext}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditTestimonial(t)}
                          className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700"
                        >
                          Edit
                        </button>
                        {isClinicAdminOrAbove && (
                          <button
                            type="button"
                            onClick={() =>
                              void deleteTestimonial(t.id, actorRole).then(() =>
                                showToast('Testimonial removed.', 'info')
                              )
                            }
                            className="px-2.5 py-1 rounded-md border border-red-200 text-xs font-medium text-red-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONTACT MESSAGES TAB */}
          {resolvedTab === 'messages' && isClinicAdminOrAbove && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Website Contact Messages
                </h2>
                {isBootstrappedSuperAdmin && (
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(['all', 'unread', 'read', 'archived'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setMsgFilter(status)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                          msgFilter === status
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!isBootstrappedSuperAdmin ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="font-display text-base font-semibold text-slate-900">
                    Super Admin Inbox Restriction
                  </p>
                  <p className="text-sm text-slate-500 mt-1 max-w-lg mx-auto">
                    Bulk patient contact inquiries are restricted by Firestore Security Rules to Primary Super Admins.
                  </p>
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="font-display text-base font-semibold text-slate-900">No messages</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Messages submitted from the Contact page appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMessages.map((msg) => (
                    <div key={msg.id} className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{msg.subject}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {msg.senderName} · {msg.senderEmail}
                            {msg.senderPhone ? ` · ${msg.senderPhone}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-medium capitalize ${
                              msg.status === 'unread' ? 'text-[#0958D9]' : 'text-slate-500'
                            }`}
                          >
                            {msg.status}
                          </span>
                          {msg.status !== 'read' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateContactMessageStatus(msg.id, 'read', actorRole).then(() =>
                                  showToast('Marked as read.', 'info')
                                )
                              }
                              className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700"
                            >
                              Mark Read
                            </button>
                          )}
                          {msg.status !== 'archived' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateContactMessageStatus(msg.id, 'archived', actorRole).then(() =>
                                  showToast('Message archived.', 'info')
                                )
                              }
                              className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-medium text-slate-700"
                            >
                              Archive
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void deleteContactMessage(msg.id, actorRole).then(() =>
                                showToast('Message deleted.', 'info')
                              )
                            }
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600"
                            title="Delete message"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 mt-3 leading-relaxed">{msg.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MEDIA LIBRARY TAB */}
          {resolvedTab === 'media' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Upload & Manage Clinic Images
                </h2>
                <p className="text-xs text-slate-500">
                  Uploaded photos are automatically optimized and stored in Firestore so they can be assigned to banners, logo, doctor profiles, or clinic sections.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Image Title</label>
                    <input
                      type="text"
                      value={mediaTitle}
                      onChange={(e) => setMediaTitle(e.target.value)}
                      placeholder="e.g., Cardiology Wing"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                    <select
                      value={mediaCategory}
                      onChange={(e) => setMediaCategory(e.target.value as MediaCategory)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="clinic">Clinic Facility</option>
                      <option value="doctor">Doctor Portrait</option>
                      <option value="service">Medical Service</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                  <div>
                    <label className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] cursor-pointer">
                      <Upload className="h-4 w-4" />
                      <span>{uploadingMedia ? 'Uploading...' : 'Select Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingMedia}
                        onChange={(e) => void handleUploadImage(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mediaAssets.map((asset) => {
                  const isBuiltin = asset.id.startsWith('builtin-');
                  return (
                    <div key={asset.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="aspect-[16/10] bg-slate-100">
                        {isSafeImageUrl(asset.url) && (
                          <img
                            src={asset.url}
                            alt={asset.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-4 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{asset.title}</p>
                          <p className="text-xs text-slate-500 capitalize">
                            {asset.category} {isBuiltin ? '· Built-in' : '· Uploaded'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(asset.url);
                              showToast('Image URL copied to clipboard.', 'info');
                            }}
                            title="Copy image URL"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {!isBuiltin && isClinicAdminOrAbove && (
                            <button
                              type="button"
                              onClick={() =>
                                void deleteMediaAsset(asset.id, actorRole).then(() =>
                                  showToast('Image deleted.', 'info')
                                )
                              }
                              title="Delete uploaded image"
                              className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* USERS & ROLES TAB */}
          {resolvedTab === 'roles' && isSuperAdmin && <AdminUsersRolesTab />}

          {/* ACTIVITY LOGS TAB */}
          {resolvedTab === 'activity' && <AdminActivityLogsTab />}

          {/* SETUP & RECOVERY TAB */}
          {resolvedTab === 'recovery' && <AdminRecoveryAndDocsTab />}
        </div>
      </div>
    </div>
  );
};
