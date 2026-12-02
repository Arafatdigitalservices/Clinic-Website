import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider, isBootstrappedEmail } from '../lib/firebase';
import {
  BUILTIN_MEDIA_ASSETS,
  DEFAULT_DOCTORS,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
  DEFAULT_WEBSITE_SETTINGS,
} from '../data/defaultClinicData';
import {
  resolveUserProfileAndRole,
  seedDefaultClinicData,
  subscribeActivityLogs,
  subscribeAllTestimonials,
  subscribeAppointments,
  subscribeContactMessages,
  subscribeDoctors,
  subscribeMediaAssets,
  subscribeProfiles,
  subscribePublishedTestimonials,
  subscribeRoleInvites,
  subscribeServices,
  subscribeUserRoles,
  subscribeWebsiteSettings,
} from '../services/clinicApi';
import {
  ActivityLog,
  Appointment,
  ContactMessage,
  Doctor,
  MediaAsset,
  PageRoute,
  RoleInvite,
  ServiceItem,
  Testimonial,
  UserProfile,
  UserRoleRecord,
  UserRoleType,
  WebsiteSettings,
} from '../types/clinic';

interface BookingPreselect {
  departmentId?: string;
  doctorId?: string;
}

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  code?: string;
}

interface ClinicContextValue {
  currentPage: PageRoute;
  navigate: (page: PageRoute, preselect?: BookingPreselect) => void;
  bookingPreselect: BookingPreselect;
  clearBookingPreselect: () => void;
  user: User | null;
  authReady: boolean;
  userRole: UserRoleType | null;
  userProfile: UserProfile | null;
  userRoleRecord: UserRoleRecord | null;
  isBootstrappedSuperAdmin: boolean;
  isSuperAdmin: boolean;
  isClinicAdminOrAbove: boolean;
  isEditorOrAbove: boolean;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmail: (email: string, password: string, fullName: string) => Promise<AuthActionResult>;
  sendResetPassword: (email: string) => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
  settings: WebsiteSettings;
  isDatabaseSeeded: boolean;
  services: ServiceItem[];
  doctors: Doctor[];
  testimonials: Testimonial[];
  adminTestimonials: Testimonial[];
  appointments: Appointment[];
  contactMessages: ContactMessage[];
  mediaAssets: MediaAsset[];
  userRoles: UserRoleRecord[];
  roleInvites: RoleInvite[];
  userProfiles: UserProfile[];
  activityLogs: ActivityLog[];
  loadingPublic: boolean;
  seeding: boolean;
  triggerSeedDatabase: () => Promise<void>;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const ClinicContext = createContext<ClinicContextValue | undefined>(undefined);

const VALID_PAGES: PageRoute[] = ['home', 'about', 'services', 'doctors', 'booking', 'contact', 'admin'];

function getInitialPageFromHash(): PageRoute {
  const hash = window.location.hash.replace('#', '').toLowerCase() as PageRoute;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

function formatFirebaseAuthError(error: unknown): { message: string; code?: string } {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '');
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return { message: 'Invalid email address or password.', code };
      case 'auth/email-already-in-use':
        return { message: 'An account with this email already exists. Please sign in instead.', code };
      case 'auth/weak-password':
        return { message: 'Password must be at least 6 characters (use 8+ characters for strong security).', code };
      case 'auth/invalid-email':
        return { message: 'Please enter a valid email address.', code };
      case 'auth/too-many-requests':
        return { message: 'Too many attempts. Please wait a moment before trying again.', code };
      case 'auth/operation-not-allowed':
        return {
          message:
            'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). You can enable it in the console or sign in with Google right now.',
          code,
        };
      default:
        return { message: 'Authentication request failed. Please verify your details.', code };
    }
  }
  return { message: error instanceof Error ? error.message : 'Authentication error occurred.' };
}

function updateMetaTag(selector: string, content: string) {
  const el = document.querySelector(selector);
  if (el && content) {
    el.setAttribute('content', content);
  }
}

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPage] = useState<PageRoute>(getInitialPageFromHash);
  const [bookingPreselect, setBookingPreselect] = useState<BookingPreselect>({});
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userRole, setUserRole] = useState<UserRoleType | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userRoleRecord, setUserRoleRecord] = useState<UserRoleRecord | null>(null);

  const [dbSettings, setDbSettings] = useState<WebsiteSettings | null>(null);
  const [dbServices, setDbServices] = useState<ServiceItem[]>([]);
  const [dbDoctors, setDbDoctors] = useState<Doctor[]>([]);
  const [dbPublishedTestimonials, setDbPublishedTestimonials] = useState<Testimonial[]>([]);
  const [dbAdminTestimonials, setDbAdminTestimonials] = useState<Testimonial[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [dbMediaAssets, setDbMediaAssets] = useState<MediaAsset[]>([]);
  const [userRoles, setUserRoles] = useState<UserRoleRecord[]>([]);
  const [roleInvites, setRoleInvites] = useState<RoleInvite[]>([]);
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const autoSeededRef = useRef(false);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const navigate = useCallback((page: PageRoute, preselect?: BookingPreselect) => {
    setCurrentPage(page);
    if (preselect) {
      setBookingPreselect(preselect);
    }
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearBookingPreselect = useCallback(() => {
    setBookingPreselect({});
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPage(getInitialPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const syncUserState = useCallback(async (firebaseUser: User | null) => {
    setUser(firebaseUser);
    if (firebaseUser) {
      const resolved = await resolveUserProfileAndRole(firebaseUser);
      setUserRole(resolved.role);
      setUserProfile(resolved.profile);
      setUserRoleRecord(resolved.roleRecord);
    } else {
      setUserRole(null);
      setUserProfile(null);
      setUserRoleRecord(null);
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      void syncUserState(firebaseUser);
    });
    return () => unsub();
  }, [syncUserState]);

  useEffect(() => {
    let resolvedSettings = false;
    let resolvedServices = false;
    const markLoaded = () => {
      if (resolvedSettings && resolvedServices) {
        setLoadingPublic(false);
      }
    };

    const unsubSettings = subscribeWebsiteSettings((s) => {
      setDbSettings(s);
      resolvedSettings = true;
      markLoaded();
    });

    const unsubServices = subscribeServices((list) => {
      setDbServices(list);
      resolvedServices = true;
      markLoaded();
    });

    const unsubDoctors = subscribeDoctors((list) => {
      setDbDoctors(list);
    });

    const unsubTestimonials = subscribePublishedTestimonials((list) => {
      setDbPublishedTestimonials(list);
    });

    const unsubMedia = subscribeMediaAssets((list) => {
      setDbMediaAssets(list);
    });

    return () => {
      unsubSettings();
      unsubServices();
      unsubDoctors();
      unsubTestimonials();
      unsubMedia();
    };
  }, []);

  const isBootstrappedSuperAdmin = Boolean(
    user?.emailVerified && isBootstrappedEmail(user?.email)
  );
  const isSuperAdmin = userRole === 'SUPER_ADMIN' || isBootstrappedSuperAdmin;
  const isClinicAdminOrAbove =
    isSuperAdmin || userRole === 'CLINIC_ADMIN';
  const isEditorOrAbove =
    isClinicAdminOrAbove || userRole === 'EDITOR';

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !isEditorOrAbove) {
      setAppointments([]);
      setContactMessages([]);
      setDbAdminTestimonials([]);
      setUserRoles([]);
      setRoleInvites([]);
      setUserProfiles([]);
      setActivityLogs([]);
      return;
    }

    if (isBootstrappedSuperAdmin) {
      const unsubAppts = subscribeAppointments(setAppointments);
      const unsubMsgs = subscribeContactMessages(setContactMessages);
      const unsubAllTestimonials = subscribeAllTestimonials(setDbAdminTestimonials);
      const unsubRoles = subscribeUserRoles(setUserRoles);
      const unsubInvites = subscribeRoleInvites(setRoleInvites);
      const unsubProfiles = subscribeProfiles(setUserProfiles);
      const unsubLogs = subscribeActivityLogs({}, setActivityLogs);

      return () => {
        unsubAppts();
        unsubMsgs();
        unsubAllTestimonials();
        unsubRoles();
        unsubInvites();
        unsubProfiles();
        unsubLogs();
      };
    }

    setAppointments([]);
    setContactMessages([]);
    setDbAdminTestimonials([]);
    setUserRoles([]);
    setRoleInvites([]);
    setUserProfiles([]);
    const unsubOwnLogs = subscribeActivityLogs({ actorUidOnly: user.uid }, setActivityLogs);
    return () => {
      unsubOwnLogs();
    };
  }, [authReady, user, isEditorOrAbove, isBootstrappedSuperAdmin]);

  const settings = dbSettings ?? DEFAULT_WEBSITE_SETTINGS;

  useEffect(() => {
    if (settings.seoTitle) {
      document.title = settings.seoTitle;
    }
    updateMetaTag('meta[name="description"]', settings.seoDescription);
    updateMetaTag('meta[property="og:title"]', settings.ogTitle || settings.seoTitle);
    updateMetaTag('meta[property="og:description"]', settings.ogDescription || settings.seoDescription);
    document.documentElement.style.setProperty('--clinic-primary', settings.primaryColor || '#1677FF');
    document.documentElement.style.setProperty('--clinic-accent', settings.accentColor || '#DDF5FF');
  }, [
    settings.seoTitle,
    settings.seoDescription,
    settings.ogTitle,
    settings.ogDescription,
    settings.primaryColor,
    settings.accentColor,
  ]);

  const triggerSeedDatabase = useCallback(async () => {
    setSeeding(true);
    try {
      await seedDefaultClinicData(userRole || 'SUPER_ADMIN');
      showToast('Website database initialized with default settings, services, doctors, and testimonials.', 'success');
    } catch {
      showToast('Unable to initialize database. Please check Super Admin permissions.', 'error');
    } finally {
      setSeeding(false);
    }
  }, [showToast, userRole]);

  useEffect(() => {
    if (authReady && isSuperAdmin && !loadingPublic && !dbSettings && !autoSeededRef.current) {
      autoSeededRef.current = true;
      void seedDefaultClinicData('SUPER_ADMIN');
    }
  }, [authReady, isSuperAdmin, loadingPublic, dbSettings]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      showToast('Signed in successfully.', 'success');
    } catch {
      showToast('Sign-in was cancelled or blocked by the browser.', 'error');
    }
  }, [showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showToast('Signed in successfully.', 'success');
        return { ok: true };
      } catch (err) {
        const parsed = formatFirebaseAuthError(err);
        showToast(parsed.message, 'error');
        return { ok: false, error: parsed.message, code: parsed.code };
      }
    },
    [showToast]
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string, fullName: string): Promise<AuthActionResult> => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification email send is best-effort
        }
        showToast('Account created. Please check your inbox to verify your email address.', 'success');
        return { ok: true };
      } catch (err) {
        const parsed = formatFirebaseAuthError(err);
        showToast(parsed.message, 'error');
        return { ok: false, error: parsed.message, code: parsed.code };
      }
    },
    [showToast]
  );

  const sendResetPassword = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        showToast('Password reset link sent to your email address.', 'success');
        return { ok: true };
      } catch (err) {
        const parsed = formatFirebaseAuthError(err);
        showToast(parsed.message, 'error');
        return { ok: false, error: parsed.message, code: parsed.code };
      }
    },
    [showToast]
  );

  const resendVerificationEmail = useCallback(async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) {
      return { ok: false, error: 'Please sign in first.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      showToast('Verification email dispatched. Check your inbox and spam folder.', 'success');
      return { ok: true };
    } catch (err) {
      const parsed = formatFirebaseAuthError(err);
      showToast(parsed.message, 'error');
      return { ok: false, error: parsed.message, code: parsed.code };
    }
  }, [showToast]);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    await syncUserState(auth.currentUser);
    if (auth.currentUser.emailVerified) {
      showToast('Email verified and permissions refreshed.', 'success');
    } else {
      showToast('Email still pending verification. Please click the link in your inbox.', 'info');
    }
  }, [syncUserState, showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out.', 'info');
  }, [showToast]);

  const isDatabaseSeeded = Boolean(dbSettings);
  const services = dbServices.length > 0 ? dbServices : DEFAULT_SERVICES;
  const doctors = dbDoctors.length > 0 ? dbDoctors : DEFAULT_DOCTORS;
  const testimonials =
    dbPublishedTestimonials.length > 0
      ? dbPublishedTestimonials
      : dbSettings
        ? []
        : DEFAULT_TESTIMONIALS;
  const adminTestimonials = dbAdminTestimonials.length > 0 ? dbAdminTestimonials : testimonials;
  const mediaAssets = [...dbMediaAssets, ...BUILTIN_MEDIA_ASSETS];

  return (
    <ClinicContext.Provider
      value={{
        currentPage,
        navigate,
        bookingPreselect,
        clearBookingPreselect,
        user,
        authReady,
        userRole,
        userProfile,
        userRoleRecord,
        isBootstrappedSuperAdmin,
        isSuperAdmin,
        isClinicAdminOrAbove,
        isEditorOrAbove,
        isAdmin: isEditorOrAbove,
        isPrimaryAdmin: isBootstrappedSuperAdmin,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendResetPassword,
        resendVerificationEmail,
        refreshAuthUser,
        logout,
        settings,
        isDatabaseSeeded,
        services,
        doctors,
        testimonials,
        adminTestimonials,
        appointments,
        contactMessages,
        mediaAssets,
        userRoles,
        roleInvites,
        userProfiles,
        activityLogs,
        loadingPublic,
        seeding,
        triggerSeedDatabase,
        showToast,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-all ${
                t.type === 'success'
                  ? 'bg-white border-emerald-200 text-emerald-900'
                  : t.type === 'error'
                    ? 'bg-white border-red-200 text-red-900'
                    : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </ClinicContext.Provider>
  );
};

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return ctx;
}
