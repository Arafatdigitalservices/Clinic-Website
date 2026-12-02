export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'doctors'
  | 'booking'
  | 'contact'
  | 'admin';

export type AppointmentStatus = 'pending' | 'accepted' | 'rejected';
export type MessageStatus = 'unread' | 'read' | 'archived';
export type MediaCategory = 'clinic' | 'doctor' | 'service' | 'general';

export type UserRoleType = 'SUPER_ADMIN' | 'CLINIC_ADMIN' | 'EDITOR';

export type AdminTab =
  | 'overview'
  | 'appointments'
  | 'doctors'
  | 'services'
  | 'testimonials'
  | 'website'
  | 'messages'
  | 'media'
  | 'roles'
  | 'activity'
  | 'recovery';

export interface NavLinkItem {
  label: string;
  route: PageRoute;
  visible: boolean;
}

export interface WebsiteSettings {
  id: string;
  clinicName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  heroBadge: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  announcementBanner: string;
  announcementActive: boolean;
  aboutTitle: string;
  aboutIntro: string;
  mission: string;
  vision: string;
  facilitiesSummary: string;
  whyChooseUs: string[];
  facilityImageUrl: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  hoursWeekdays: string;
  hoursSaturday: string;
  hoursSunday: string;
  lat: number;
  lng: number;
  socialFacebook: string;
  socialInstagram: string;
  socialLinkedin: string;
  socialTwitter: string;
  seoTitle: string;
  seoDescription: string;
  ogTitle: string;
  ogDescription: string;
  navLinks: NavLinkItem[];
  footerDescription: string;
  footerCopyright: string;
  updatedAt?: unknown;
}

export type ClinicSettings = WebsiteSettings;

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  avatarUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserRoleRecord {
  uid: string;
  email: string;
  fullName: string;
  role: UserRoleType;
  active: boolean;
  assignedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleInvite {
  id: string;
  email: string;
  fullName: string;
  role: UserRoleType;
  assignedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: UserRoleType;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface ServiceItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number;
  consultationFee: number;
  iconName: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  departmentId: string;
  departmentName: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: number;
  consultationDays: string;
  consultationHours: string;
  bio: string;
  languages: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Appointment {
  id: string;
  bookingRef: string;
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
  status: AppointmentStatus;
  adminNotes: string;
  patientUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Testimonial {
  id: string;
  patientName: string;
  patientContext: string;
  departmentName: string;
  quote: string;
  rating: number;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAsset {
  id: string;
  title: string;
  category: MediaCategory;
  url: string;
  mimeType: string;
  createdAt?: unknown;
}
