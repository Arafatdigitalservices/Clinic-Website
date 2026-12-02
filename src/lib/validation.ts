// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules

export const VALIDATION_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  slug: /^[a-z0-9-]+$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  phone: /^[0-9+\-\s()]{7,25}$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  bookingRef: /^MC-[A-Z0-9]{6,10}$/,
  hexColor: /^#[0-9A-Fa-f]{6}$/,
};

export const VALIDATION_LIMITS = {
  clinicName: { min: 2, max: 100 },
  tagline: { min: 2, max: 140 },
  heroBadge: 120,
  heroHeadline: { min: 2, max: 160 },
  heroSubtitle: { min: 10, max: 500 },
  heroCta: { min: 2, max: 50 },
  announcementBanner: 240,
  aboutTitle: { min: 2, max: 160 },
  aboutIntro: { min: 10, max: 1200 },
  mission: { min: 10, max: 800 },
  vision: { min: 10, max: 800 },
  facilitiesSummary: { min: 10, max: 1000 },
  whyChooseUsItemMax: 200,
  whyChooseUsMaxItems: 6,
  address: { min: 5, max: 250 },
  city: { min: 2, max: 100 },
  phone: { min: 7, max: 30 },
  email: { min: 5, max: 120 },
  hours: 80,
  socialUrl: 250,
  seoTitle: { min: 5, max: 120 },
  seoDescription: { min: 10, max: 300 },
  navLabel: 40,
  navRoute: 30,
  navMaxLinks: 8,
  footerDescription: 350,
  footerCopyright: 160,
  fullName: { min: 2, max: 100 },
  assignedBy: 120,
  activityAction: { min: 2, max: 80 },
  activitySummary: { min: 2, max: 300 },
  serviceName: { min: 2, max: 100 },
  serviceSlug: { min: 2, max: 100 },
  serviceCategory: { min: 2, max: 60 },
  shortDescription: { min: 10, max: 300 },
  fullDescription: { min: 10, max: 1500 },
  doctorName: { min: 2, max: 100 },
  specialization: { min: 2, max: 100 },
  qualifications: { min: 2, max: 150 },
  consultationSchedule: { min: 2, max: 120 },
  bio: { min: 10, max: 1500 },
  languages: { min: 2, max: 150 },
  patientName: { min: 2, max: 100 },
  patientPhone: { min: 7, max: 25 },
  appointmentMessage: 1000,
  adminNotes: 500,
  testimonialQuote: { min: 10, max: 800 },
  contactSubject: { min: 2, max: 150 },
  contactMessage: { min: 5, max: 2000 },
  mediaTitle: { min: 2, max: 120 },
  mediaUrl: 500000,
};

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHexColor(value: string): boolean {
  return VALIDATION_PATTERNS.hexColor.test(value.trim());
}

export function emailToSafeId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function generateBookingRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MC-${suffix}`;
}

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}
