import { type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isBootstrappedEmail,
  OperationType,
  provisionSecondaryAuthUser,
} from '../lib/firebase';
import {
  DEFAULT_DOCTORS,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
  DEFAULT_WEBSITE_SETTINGS,
} from '../data/defaultClinicData';
import {
  generateBookingRef,
  isSafeHexColor,
  sanitizeString,
  slugify,
  VALIDATION_LIMITS,
} from '../lib/validation';
import {
  ActivityLog,
  Appointment,
  AppointmentStatus,
  ContactMessage,
  Doctor,
  MediaAsset,
  MediaCategory,
  MessageStatus,
  NavLinkItem,
  RoleInvite,
  ServiceItem,
  Testimonial,
  UserProfile,
  UserRoleRecord,
  UserRoleType,
  WebsiteSettings,
} from '../types/clinic';

function mergeSettingsWithDefaults(raw: Partial<WebsiteSettings>): WebsiteSettings {
  const validNavLinks =
    Array.isArray(raw.navLinks) && raw.navLinks.length > 0
      ? raw.navLinks
      : DEFAULT_WEBSITE_SETTINGS.navLinks;

  return {
    ...DEFAULT_WEBSITE_SETTINGS,
    ...raw,
    id: 'main',
    primaryColor: isSafeHexColor(raw.primaryColor || '')
      ? (raw.primaryColor as string)
      : DEFAULT_WEBSITE_SETTINGS.primaryColor,
    accentColor: isSafeHexColor(raw.accentColor || '')
      ? (raw.accentColor as string)
      : DEFAULT_WEBSITE_SETTINGS.accentColor,
    whyChooseUs:
      Array.isArray(raw.whyChooseUs) && raw.whyChooseUs.length > 0
        ? raw.whyChooseUs
        : DEFAULT_WEBSITE_SETTINGS.whyChooseUs,
    navLinks: validNavLinks,
  };
}

export async function resolveUserProfileAndRole(firebaseUser: User): Promise<{
  role: UserRoleType | null;
  profile: UserProfile | null;
  roleRecord: UserRoleRecord | null;
}> {
  if (!firebaseUser.email || !firebaseUser.emailVerified) {
    return { role: null, profile: null, roleRecord: null };
  }

  const email = firebaseUser.email.trim().toLowerCase();
  const displayName = sanitizeString(
    firebaseUser.displayName || email.split('@')[0] || 'Clinic Staff',
    VALIDATION_LIMITS.fullName.max
  );
  const safeDisplayName = displayName.length >= 2 ? displayName : 'Clinic Staff';

  let existingProfile: UserProfile | null = null;
  try {
    const profileSnap = await getDoc(doc(db, 'profiles', firebaseUser.uid));
    if (profileSnap.exists()) {
      existingProfile = profileSnap.data() as UserProfile;
    } else {
      const profilePayload = {
        uid: firebaseUser.uid,
        email,
        fullName: safeDisplayName,
        phone: sanitizeString(firebaseUser.phoneNumber || '', 30),
        avatarUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'profiles', firebaseUser.uid), profilePayload);
      existingProfile = {
        uid: firebaseUser.uid,
        email,
        fullName: safeDisplayName,
        phone: '',
        avatarUrl: '',
      };
    }
  } catch {
    // Profile provisioning may be deferred if auth token just refreshed
  }

  if (isBootstrappedEmail(email)) {
    let roleRecord: UserRoleRecord | null = null;
    try {
      const roleSnap = await getDoc(doc(db, 'user_roles', firebaseUser.uid));
      if (roleSnap.exists()) {
        roleRecord = roleSnap.data() as UserRoleRecord;
      } else {
        const superRolePayload = {
          uid: firebaseUser.uid,
          email,
          fullName: safeDisplayName,
          role: 'SUPER_ADMIN' as UserRoleType,
          active: true,
          assignedBy: 'system-bootstrap',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'user_roles', firebaseUser.uid), superRolePayload);
        roleRecord = {
          uid: firebaseUser.uid,
          email,
          fullName: safeDisplayName,
          role: 'SUPER_ADMIN',
          active: true,
          assignedBy: 'system-bootstrap',
        };
      }
    } catch {
      roleRecord = {
        uid: firebaseUser.uid,
        email,
        fullName: safeDisplayName,
        role: 'SUPER_ADMIN',
        active: true,
        assignedBy: 'system-bootstrap',
      };
    }
    return { role: 'SUPER_ADMIN', profile: existingProfile, roleRecord };
  }

  try {
    const roleSnap = await getDoc(doc(db, 'user_roles', firebaseUser.uid));
    if (roleSnap.exists()) {
      const record = roleSnap.data() as UserRoleRecord;
      if (record.active) {
        return { role: record.role, profile: existingProfile, roleRecord: record };
      }
      return { role: null, profile: existingProfile, roleRecord: record };
    }
  } catch {
    // Role document does not exist or permission check fell through
  }

  try {
    const inviteSnap = await getDoc(doc(db, 'role_invites', email));
    if (inviteSnap.exists()) {
      const invite = inviteSnap.data() as Omit<RoleInvite, 'id'>;
      const newRoleRecord = {
        uid: firebaseUser.uid,
        email,
        fullName: invite.fullName || safeDisplayName,
        role: invite.role,
        active: true,
        assignedBy: invite.assignedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'user_roles', firebaseUser.uid), newRoleRecord);
      return {
        role: invite.role,
        profile: existingProfile,
        roleRecord: {
          uid: firebaseUser.uid,
          email,
          fullName: invite.fullName || safeDisplayName,
          role: invite.role,
          active: true,
          assignedBy: invite.assignedBy,
        },
      };
    }
  } catch {
    // No matching invite
  }

  return { role: null, profile: existingProfile, roleRecord: null };
}

export async function logAdminActivity(input: {
  actorRole: UserRoleType;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return;

  try {
    const newRef = doc(collection(db, 'activity_logs'));
    await setDoc(newRef, {
      actorUid: user.uid,
      actorEmail: sanitizeString(user.email.toLowerCase(), VALIDATION_LIMITS.email.max),
      actorRole: input.actorRole,
      action: sanitizeString(input.action, VALIDATION_LIMITS.activityAction.max),
      targetCollection: sanitizeString(input.targetCollection, 60),
      targetId: sanitizeString(input.targetId || '-', 128),
      summary: sanitizeString(input.summary, VALIDATION_LIMITS.activitySummary.max),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging is non-blocking so primary DB operations never fail on audit lag
  }
}

export function subscribeWebsiteSettings(
  onData: (settings: WebsiteSettings | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'website_settings', 'main');
  return onSnapshot(
    ref,
    async (snapshot) => {
      if (snapshot.exists()) {
        onData(mergeSettingsWithDefaults(snapshot.data() as Partial<WebsiteSettings>));
      } else {
        try {
          const legacySnap = await getDoc(doc(db, 'clinic_settings', 'main'));
          if (legacySnap.exists()) {
            onData(mergeSettingsWithDefaults(legacySnap.data() as Partial<WebsiteSettings>));
            return;
          }
        } catch {
          // Ignore legacy check errors
        }
        onData(null);
      }
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, 'website_settings/main');
    }
  );
}

export function subscribeServices(
  onData: (services: ServiceItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'services'), orderBy('displayOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ServiceItem, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'services');
    }
  );
}

export function subscribeDoctors(
  onData: (doctors: Doctor[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'doctors'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Doctor, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'doctors');
    }
  );
}

export function subscribePublishedTestimonials(
  onData: (testimonials: Testimonial[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'testimonials'), where('published', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Testimonial, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'testimonials');
    }
  );
}

export function subscribeAllTestimonials(
  onData: (testimonials: Testimonial[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'testimonials'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Testimonial, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'testimonials');
    }
  );
}

export function subscribeAppointments(
  onData: (appointments: Appointment[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'appointments'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Appointment, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'appointments');
    }
  );
}

export function subscribeContactMessages(
  onData: (messages: ContactMessage[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ContactMessage, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'contact_messages');
    }
  );
}

export function subscribeMediaAssets(
  onData: (media: MediaAsset[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'media'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MediaAsset, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'media');
    }
  );
}

export function subscribeUserRoles(
  onData: (roles: UserRoleRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'user_roles'), orderBy('email', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as UserRoleRecord),
        uid: d.id,
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'user_roles');
    }
  );
}

export function subscribeRoleInvites(
  onData: (invites: RoleInvite[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'role_invites'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<RoleInvite, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'role_invites');
    }
  );
}

export function subscribeProfiles(
  onData: (profiles: UserProfile[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'profiles'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as UserProfile),
        uid: d.id,
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'profiles');
    }
  );
}

export function subscribeActivityLogs(
  options: { actorUidOnly?: string },
  onData: (logs: ActivityLog[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = options.actorUidOnly
    ? query(
        collection(db, 'activity_logs'),
        where('actorUid', '==', options.actorUidOnly),
        limit(40)
      )
    : query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(60));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ActivityLog, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'activity_logs');
    }
  );
}

export async function seedDefaultClinicData(actorRole: UserRoleType = 'SUPER_ADMIN'): Promise<void> {
  try {
    const existingWebsiteSettings = await getDoc(doc(db, 'website_settings', 'main'));
    const existingLegacySettings = await getDoc(doc(db, 'clinic_settings', 'main'));
    const existingServices = await getDocs(collection(db, 'services'));

    const batch1 = writeBatch(db);
    if (!existingWebsiteSettings.exists()) {
      const base = existingLegacySettings.exists()
        ? mergeSettingsWithDefaults(existingLegacySettings.data() as Partial<WebsiteSettings>)
        : DEFAULT_WEBSITE_SETTINGS;
      const { id: _id, ...settingsBody } = base;
      batch1.set(doc(db, 'website_settings', 'main'), {
        ...settingsBody,
        updatedAt: serverTimestamp(),
      });
    }

    if (existingServices.empty) {
      for (const service of DEFAULT_SERVICES) {
        const { id, ...body } = service;
        batch1.set(doc(db, 'services', id), {
          ...body,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch1.commit();

    const existingDoctors = await getDocs(collection(db, 'doctors'));
    const existingTestimonials = await getDocs(collection(db, 'testimonials'));
    const batch2 = writeBatch(db);

    if (existingDoctors.empty) {
      for (const doctor of DEFAULT_DOCTORS) {
        const { id, ...body } = doctor;
        batch2.set(doc(db, 'doctors', id), {
          ...body,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (existingTestimonials.empty) {
      for (const item of DEFAULT_TESTIMONIALS) {
        const { id, ...body } = item;
        batch2.set(doc(db, 'testimonials', id), {
          ...body,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch2.commit();

    await logAdminActivity({
      actorRole,
      action: 'SEED_DATABASE',
      targetCollection: 'website_settings',
      targetId: 'main',
      summary: 'Initialized clinic website settings, services, doctors, and testimonials',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'website_settings/seed');
  }
}

export async function getAppointmentById(id: string): Promise<Appointment | null> {
  try {
    const snap = await getDoc(doc(db, 'appointments', id.trim()));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Appointment, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `appointments/${id}`);
  }
}

export async function createAppointment(input: {
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
}): Promise<{ id: string; bookingRef: string }> {
  const newRef = doc(collection(db, 'appointments'));
  const bookingRef = generateBookingRef();
  const payload = {
    bookingRef,
    patientName: sanitizeString(input.patientName, VALIDATION_LIMITS.patientName.max),
    patientEmail: sanitizeString(input.patientEmail, VALIDATION_LIMITS.email.max),
    patientPhone: sanitizeString(input.patientPhone, VALIDATION_LIMITS.patientPhone.max),
    departmentId: input.departmentId.trim(),
    departmentName: sanitizeString(input.departmentName, 100),
    doctorId: input.doctorId.trim(),
    doctorName: sanitizeString(input.doctorName, 100),
    preferredDate: input.preferredDate.trim(),
    preferredTime: sanitizeString(input.preferredTime, 20),
    message: sanitizeString(input.message, VALIDATION_LIMITS.appointmentMessage),
    status: 'pending' as AppointmentStatus,
    adminNotes: '',
    patientUid: auth.currentUser?.uid ?? '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(newRef, payload);
    return { id: newRef.id, bookingRef };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${newRef.id}`);
  }
}

export async function updateAppointmentStatus(
  appointment: Appointment,
  status: AppointmentStatus,
  adminNotes: string,
  preferredDate?: string,
  preferredTime?: string,
  actorRole: UserRoleType = 'CLINIC_ADMIN'
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  try {
    await updateDoc(doc(db, 'appointments', appointment.id), {
      status,
      adminNotes: sanitizeString(adminNotes, VALIDATION_LIMITS.adminNotes),
      preferredDate: preferredDate ?? appointment.preferredDate,
      preferredTime: preferredTime ?? appointment.preferredTime,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorRole,
      action: `APPOINTMENT_${status.toUpperCase()}`,
      targetCollection: 'appointments',
      targetId: appointment.id,
      summary: `Marked ${appointment.bookingRef} (${appointment.patientName}) as ${status}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppointment(
  id: string,
  actorRole: UserRoleType = 'CLINIC_ADMIN'
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'appointments', id));
    await logAdminActivity({
      actorRole,
      action: 'DELETE_APPOINTMENT',
      targetCollection: 'appointments',
      targetId: id,
      summary: `Deleted appointment record ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${id}`);
  }
}

export async function saveDoctor(
  doctor: Omit<Doctor, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string,
  actorRole: UserRoleType = 'CLINIC_ADMIN'
): Promise<string> {
  const targetId = id || `doc-${Date.now()}`;
  const path = `doctors/${targetId}`;
  const cleanPayload = {
    name: sanitizeString(doctor.name, VALIDATION_LIMITS.doctorName.max),
    specialization: sanitizeString(doctor.specialization, VALIDATION_LIMITS.specialization.max),
    departmentId: doctor.departmentId.trim(),
    departmentName: sanitizeString(doctor.departmentName, 100),
    qualifications: sanitizeString(doctor.qualifications, VALIDATION_LIMITS.qualifications.max),
    experienceYears: Math.max(0, Math.min(70, Number(doctor.experienceYears) || 0)),
    consultationFee: Math.max(0, Math.min(10000, Number(doctor.consultationFee) || 0)),
    consultationDays: sanitizeString(doctor.consultationDays, VALIDATION_LIMITS.consultationSchedule.max),
    consultationHours: sanitizeString(doctor.consultationHours, VALIDATION_LIMITS.consultationSchedule.max),
    bio: sanitizeString(doctor.bio, VALIDATION_LIMITS.bio.max),
    languages: sanitizeString(doctor.languages, VALIDATION_LIMITS.languages.max),
    imageUrl: sanitizeString(doctor.imageUrl, VALIDATION_LIMITS.mediaUrl),
    available: Boolean(doctor.available),
    featured: Boolean(doctor.featured),
    updatedAt: serverTimestamp(),
  };

  try {
    if (id) {
      await updateDoc(doc(db, 'doctors', id), cleanPayload);
    } else {
      await setDoc(doc(db, 'doctors', targetId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    await logAdminActivity({
      actorRole,
      action: id ? 'UPDATE_DOCTOR' : 'CREATE_DOCTOR',
      targetCollection: 'doctors',
      targetId,
      summary: `${id ? 'Updated' : 'Added'} specialist ${cleanPayload.name} (${cleanPayload.departmentName})`,
    });
    return targetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteDoctor(id: string, actorRole: UserRoleType = 'CLINIC_ADMIN'): Promise<void> {
  try {
    await deleteDoc(doc(db, 'doctors', id));
    await logAdminActivity({
      actorRole,
      action: 'DELETE_DOCTOR',
      targetCollection: 'doctors',
      targetId: id,
      summary: `Removed doctor profile ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `doctors/${id}`);
  }
}

export async function saveService(
  service: Omit<ServiceItem, 'id' | 'slug' | 'createdAt' | 'updatedAt'>,
  id?: string,
  actorRole: UserRoleType = 'EDITOR'
): Promise<string> {
  const computedSlug = slugify(service.name) || `service-${Date.now()}`;
  const targetId = id || computedSlug;
  const path = `services/${targetId}`;

  const cleanPayload = {
    name: sanitizeString(service.name, VALIDATION_LIMITS.serviceName.max),
    slug: computedSlug,
    category: sanitizeString(service.category, VALIDATION_LIMITS.serviceCategory.max),
    shortDescription: sanitizeString(service.shortDescription, VALIDATION_LIMITS.shortDescription.max),
    fullDescription: sanitizeString(service.fullDescription, VALIDATION_LIMITS.fullDescription.max),
    durationMinutes: Math.max(5, Math.min(480, Number(service.durationMinutes) || 30)),
    consultationFee: Math.max(0, Math.min(10000, Number(service.consultationFee) || 0)),
    iconName: sanitizeString(service.iconName || 'Stethoscope', 40),
    imageUrl: sanitizeString(service.imageUrl || '', VALIDATION_LIMITS.mediaUrl),
    featured: Boolean(service.featured),
    active: Boolean(service.active),
    displayOrder: Number(service.displayOrder) || 1,
    updatedAt: serverTimestamp(),
  };

  try {
    if (id) {
      await updateDoc(doc(db, 'services', id), cleanPayload);
    } else {
      await setDoc(doc(db, 'services', targetId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    await logAdminActivity({
      actorRole,
      action: id ? 'UPDATE_SERVICE' : 'CREATE_SERVICE',
      targetCollection: 'services',
      targetId,
      summary: `${id ? 'Updated' : 'Created'} medical service ${cleanPayload.name}`,
    });
    return targetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteService(id: string, actorRole: UserRoleType = 'CLINIC_ADMIN'): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
    await logAdminActivity({
      actorRole,
      action: 'DELETE_SERVICE',
      targetCollection: 'services',
      targetId: id,
      summary: `Deleted medical service ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function saveTestimonial(
  testimonial: Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string,
  actorRole: UserRoleType = 'EDITOR'
): Promise<string> {
  const targetId = id || `test-${Date.now()}`;
  const path = `testimonials/${targetId}`;
  const cleanPayload = {
    patientName: sanitizeString(testimonial.patientName, VALIDATION_LIMITS.patientName.max),
    patientContext: sanitizeString(testimonial.patientContext, 120),
    departmentName: sanitizeString(testimonial.departmentName, 100),
    quote: sanitizeString(testimonial.quote, VALIDATION_LIMITS.testimonialQuote.max),
    rating: Math.max(1, Math.min(5, Number(testimonial.rating) || 5)),
    published: Boolean(testimonial.published),
    updatedAt: serverTimestamp(),
  };

  try {
    if (id) {
      await updateDoc(doc(db, 'testimonials', id), cleanPayload);
    } else {
      await setDoc(doc(db, 'testimonials', targetId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    await logAdminActivity({
      actorRole,
      action: id ? 'UPDATE_TESTIMONIAL' : 'CREATE_TESTIMONIAL',
      targetCollection: 'testimonials',
      targetId,
      summary: `${id ? 'Updated' : 'Added'} testimonial by ${cleanPayload.patientName}`,
    });
    return targetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteTestimonial(id: string, actorRole: UserRoleType = 'CLINIC_ADMIN'): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testimonials', id));
    await logAdminActivity({
      actorRole,
      action: 'DELETE_TESTIMONIAL',
      targetCollection: 'testimonials',
      targetId: id,
      summary: `Removed testimonial ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
  }
}

export async function updateWebsiteSettings(
  settings: Omit<WebsiteSettings, 'id' | 'updatedAt'>,
  mode: 'full' | 'content' = 'full',
  actorRole: UserRoleType = 'SUPER_ADMIN'
): Promise<void> {
  const cleanWhy = settings.whyChooseUs
    .map((item) => sanitizeString(item, VALIDATION_LIMITS.whyChooseUsItemMax))
    .filter((item) => item.length > 0)
    .slice(0, VALIDATION_LIMITS.whyChooseUsMaxItems);

  const cleanNavLinks: NavLinkItem[] = (
    settings.navLinks && settings.navLinks.length > 0
      ? settings.navLinks
      : DEFAULT_WEBSITE_SETTINGS.navLinks
  )
    .slice(0, VALIDATION_LIMITS.navMaxLinks)
    .map((item) => ({
      label: sanitizeString(item.label || 'Link', VALIDATION_LIMITS.navLabel),
      route: item.route,
      visible: Boolean(item.visible),
    }));

  const contentFields = {
    clinicName: sanitizeString(settings.clinicName, VALIDATION_LIMITS.clinicName.max),
    tagline: sanitizeString(settings.tagline, VALIDATION_LIMITS.tagline.max),
    heroBadge: sanitizeString(settings.heroBadge, VALIDATION_LIMITS.heroBadge),
    heroHeadline: sanitizeString(settings.heroHeadline, VALIDATION_LIMITS.heroHeadline.max),
    heroSubtitle: sanitizeString(settings.heroSubtitle, VALIDATION_LIMITS.heroSubtitle.max),
    heroPrimaryCta: sanitizeString(settings.heroPrimaryCta, VALIDATION_LIMITS.heroCta.max),
    heroSecondaryCta: sanitizeString(settings.heroSecondaryCta, VALIDATION_LIMITS.heroCta.max),
    heroImageUrl: sanitizeString(settings.heroImageUrl, VALIDATION_LIMITS.mediaUrl),
    announcementBanner: sanitizeString(settings.announcementBanner, VALIDATION_LIMITS.announcementBanner),
    announcementActive: Boolean(settings.announcementActive),
    aboutTitle: sanitizeString(settings.aboutTitle, VALIDATION_LIMITS.aboutTitle.max),
    aboutIntro: sanitizeString(settings.aboutIntro, VALIDATION_LIMITS.aboutIntro.max),
    mission: sanitizeString(settings.mission, VALIDATION_LIMITS.mission.max),
    vision: sanitizeString(settings.vision, VALIDATION_LIMITS.vision.max),
    facilitiesSummary: sanitizeString(settings.facilitiesSummary, VALIDATION_LIMITS.facilitiesSummary.max),
    whyChooseUs: cleanWhy.length > 0 ? cleanWhy : DEFAULT_WEBSITE_SETTINGS.whyChooseUs,
    facilityImageUrl: sanitizeString(settings.facilityImageUrl, VALIDATION_LIMITS.mediaUrl),
    updatedAt: serverTimestamp(),
  };

  const fullPayload = {
    ...contentFields,
    logoUrl: sanitizeString(settings.logoUrl || '', VALIDATION_LIMITS.mediaUrl),
    primaryColor: isSafeHexColor(settings.primaryColor)
      ? settings.primaryColor.trim()
      : DEFAULT_WEBSITE_SETTINGS.primaryColor,
    accentColor: isSafeHexColor(settings.accentColor)
      ? settings.accentColor.trim()
      : DEFAULT_WEBSITE_SETTINGS.accentColor,
    address: sanitizeString(settings.address, VALIDATION_LIMITS.address.max),
    city: sanitizeString(settings.city, VALIDATION_LIMITS.city.max),
    phone: sanitizeString(settings.phone, VALIDATION_LIMITS.phone.max),
    whatsapp: sanitizeString(settings.whatsapp, VALIDATION_LIMITS.phone.max),
    email: sanitizeString(settings.email, VALIDATION_LIMITS.email.max),
    hoursWeekdays: sanitizeString(settings.hoursWeekdays, VALIDATION_LIMITS.hours),
    hoursSaturday: sanitizeString(settings.hoursSaturday, VALIDATION_LIMITS.hours),
    hoursSunday: sanitizeString(settings.hoursSunday, VALIDATION_LIMITS.hours),
    lat: Number(settings.lat) || DEFAULT_WEBSITE_SETTINGS.lat,
    lng: Number(settings.lng) || DEFAULT_WEBSITE_SETTINGS.lng,
    socialFacebook: sanitizeString(settings.socialFacebook, VALIDATION_LIMITS.socialUrl),
    socialInstagram: sanitizeString(settings.socialInstagram, VALIDATION_LIMITS.socialUrl),
    socialLinkedin: sanitizeString(settings.socialLinkedin, VALIDATION_LIMITS.socialUrl),
    socialTwitter: sanitizeString(settings.socialTwitter || '', VALIDATION_LIMITS.socialUrl),
    seoTitle: sanitizeString(settings.seoTitle || DEFAULT_WEBSITE_SETTINGS.seoTitle, VALIDATION_LIMITS.seoTitle.max),
    seoDescription: sanitizeString(
      settings.seoDescription || DEFAULT_WEBSITE_SETTINGS.seoDescription,
      VALIDATION_LIMITS.seoDescription.max
    ),
    ogTitle: sanitizeString(settings.ogTitle || '', VALIDATION_LIMITS.seoTitle.max),
    ogDescription: sanitizeString(settings.ogDescription || '', VALIDATION_LIMITS.seoDescription.max),
    navLinks: cleanNavLinks,
    footerDescription: sanitizeString(
      settings.footerDescription || DEFAULT_WEBSITE_SETTINGS.footerDescription,
      VALIDATION_LIMITS.footerDescription
    ),
    footerCopyright: sanitizeString(
      settings.footerCopyright || DEFAULT_WEBSITE_SETTINGS.footerCopyright,
      VALIDATION_LIMITS.footerCopyright
    ),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'website_settings', 'main');
    if (mode === 'content') {
      await updateDoc(ref, contentFields);
    } else {
      await setDoc(ref, fullPayload);
    }
    await logAdminActivity({
      actorRole,
      action: mode === 'content' ? 'UPDATE_WEBSITE_CONTENT' : 'UPDATE_WEBSITE_SETTINGS',
      targetCollection: 'website_settings',
      targetId: 'main',
      summary:
        mode === 'content'
          ? 'Updated homepage hero, banners, and About Us copy'
          : 'Updated full website branding, SEO, navigation, and clinic settings',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'website_settings/main');
  }
}

export async function createContactMessage(input: {
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  subject: string;
  message: string;
}): Promise<string> {
  const newRef = doc(collection(db, 'contact_messages'));
  try {
    await setDoc(newRef, {
      senderName: sanitizeString(input.senderName, VALIDATION_LIMITS.patientName.max),
      senderEmail: sanitizeString(input.senderEmail, VALIDATION_LIMITS.email.max),
      senderPhone: sanitizeString(input.senderPhone, VALIDATION_LIMITS.patientPhone.max),
      subject: sanitizeString(input.subject, VALIDATION_LIMITS.contactSubject.max),
      message: sanitizeString(input.message, VALIDATION_LIMITS.contactMessage.max),
      status: 'unread' as MessageStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_messages/${newRef.id}`);
  }
}

export async function updateContactMessageStatus(
  id: string,
  status: MessageStatus,
  actorRole: UserRoleType = 'CLINIC_ADMIN'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorRole,
      action: `MESSAGE_${status.toUpperCase()}`,
      targetCollection: 'contact_messages',
      targetId: id,
      summary: `Marked contact inquiry ${id} as ${status}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${id}`);
  }
}

export async function deleteContactMessage(
  id: string,
  actorRole: UserRoleType = 'CLINIC_ADMIN'
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
    await logAdminActivity({
      actorRole,
      action: 'DELETE_CONTACT_MESSAGE',
      targetCollection: 'contact_messages',
      targetId: id,
      summary: `Deleted contact message ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contact_messages/${id}`);
  }
}

export async function uploadMediaAsset(
  input: {
    title: string;
    category: MediaCategory;
    url: string;
    mimeType: string;
  },
  actorRole: UserRoleType = 'EDITOR'
): Promise<string> {
  const newRef = doc(collection(db, 'media'));
  try {
    await setDoc(newRef, {
      title: sanitizeString(input.title, VALIDATION_LIMITS.mediaTitle.max),
      category: input.category,
      url: sanitizeString(input.url, VALIDATION_LIMITS.mediaUrl),
      mimeType: sanitizeString(input.mimeType, 60),
      createdAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorRole,
      action: 'UPLOAD_MEDIA',
      targetCollection: 'media',
      targetId: newRef.id,
      summary: `Uploaded ${input.category} media asset "${sanitizeString(input.title, 80)}"`,
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${newRef.id}`);
  }
}

export async function deleteMediaAsset(id: string, actorRole: UserRoleType = 'CLINIC_ADMIN'): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', id));
    await logAdminActivity({
      actorRole,
      action: 'DELETE_MEDIA',
      targetCollection: 'media',
      targetId: id,
      summary: `Deleted media asset ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${id}`);
  }
}

export async function createStaffRoleOrAccount(input: {
  email: string;
  fullName: string;
  role: UserRoleType;
  password?: string;
}): Promise<{ mode: 'account_created' | 'invite_created'; uid?: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('Authentication required to manage user roles.');
  }

  const normalizedEmail = sanitizeString(input.email.toLowerCase(), VALIDATION_LIMITS.email.max);
  const cleanName = sanitizeString(input.fullName, VALIDATION_LIMITS.fullName.max);
  const assignedBy = sanitizeString(currentUser.email.toLowerCase(), VALIDATION_LIMITS.assignedBy);

  if (isBootstrappedEmail(normalizedEmail) && input.role !== 'SUPER_ADMIN') {
    throw new Error('Protected developer Super Admin accounts cannot be downgraded.');
  }

  const inviteId = normalizedEmail;

  try {
    await setDoc(doc(db, 'role_invites', inviteId), {
      email: normalizedEmail,
      fullName: cleanName,
      role: input.role,
      assignedBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `role_invites/${inviteId}`);
  }

  if (input.password && input.password.length >= 8) {
    const created = await provisionSecondaryAuthUser(normalizedEmail, input.password, cleanName);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'profiles', created.uid), {
        uid: created.uid,
        email: normalizedEmail,
        fullName: cleanName,
        phone: '',
        avatarUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'user_roles', created.uid), {
        uid: created.uid,
        email: normalizedEmail,
        fullName: cleanName,
        role: input.role,
        active: true,
        assignedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      await logAdminActivity({
        actorRole: 'SUPER_ADMIN',
        action: 'CREATE_STAFF_ACCOUNT',
        targetCollection: 'user_roles',
        targetId: created.uid,
        summary: `Provisioned ${input.role} account for ${normalizedEmail}`,
      });
      return { mode: 'account_created', uid: created.uid };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `user_roles/${created.uid}`);
    }
  }

  await logAdminActivity({
    actorRole: 'SUPER_ADMIN',
    action: 'CREATE_ROLE_INVITE',
    targetCollection: 'role_invites',
    targetId: inviteId,
    summary: `Invited ${normalizedEmail} as ${input.role}`,
  });

  return { mode: 'invite_created' };
}

export async function updateUserRoleRecord(
  record: UserRoleRecord,
  newRole: UserRoleType,
  active: boolean
): Promise<void> {
  if (isBootstrappedEmail(record.email)) {
    throw new Error('Protected developer Super Admin accounts cannot be modified or deactivated.');
  }

  try {
    await updateDoc(doc(db, 'user_roles', record.uid), {
      role: newRole,
      active,
      assignedBy: sanitizeString(auth.currentUser?.email || 'super-admin', VALIDATION_LIMITS.assignedBy),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorRole: 'SUPER_ADMIN',
      action: 'UPDATE_USER_ROLE',
      targetCollection: 'user_roles',
      targetId: record.uid,
      summary: `Updated ${record.email} to ${newRole} (${active ? 'active' : 'suspended'})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `user_roles/${record.uid}`);
  }
}

export async function removeUserRoleRecord(record: UserRoleRecord): Promise<void> {
  if (isBootstrappedEmail(record.email)) {
    throw new Error('Protected developer Super Admin accounts cannot be removed.');
  }

  try {
    await deleteDoc(doc(db, 'user_roles', record.uid));
    const inviteId = record.email.trim().toLowerCase();
    try {
      await deleteDoc(doc(db, 'role_invites', inviteId));
    } catch {
      // Optional cleanup
    }
    await logAdminActivity({
      actorRole: 'SUPER_ADMIN',
      action: 'REMOVE_USER_ROLE',
      targetCollection: 'user_roles',
      targetId: record.uid,
      summary: `Revoked administrative role for ${record.email}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `user_roles/${record.uid}`);
  }
}

export async function deleteRoleInvite(inviteId: string, email: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'role_invites', inviteId));
    await logAdminActivity({
      actorRole: 'SUPER_ADMIN',
      action: 'DELETE_ROLE_INVITE',
      targetCollection: 'role_invites',
      targetId: inviteId,
      summary: `Removed pending role invite for ${email}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `role_invites/${inviteId}`);
  }
}
