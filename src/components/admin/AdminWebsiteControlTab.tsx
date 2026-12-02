import React, { useEffect, useState } from 'react';
import { Globe, Lock, Plus, Search, Trash2 } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { updateWebsiteSettings } from '../../services/clinicApi';
import { PageRoute, WebsiteSettings } from '../../types/clinic';
import { isSafeHexColor, VALIDATION_LIMITS } from '../../lib/validation';

type WebsiteSubTab = 'homepage' | 'about' | 'branding' | 'contact' | 'seo_nav';

export const AdminWebsiteControlTab: React.FC = () => {
  const { settings, mediaAssets, isSuperAdmin, userRole, showToast } = useClinic();
  const [subTab, setSubTab] = useState<WebsiteSubTab>('homepage');
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState<Omit<WebsiteSettings, 'id' | 'updatedAt'>>(() => {
    const { id: _id, updatedAt: _u, ...rest } = settings;
    return rest;
  });

  useEffect(() => {
    const { id: _id, updatedAt: _u, ...rest } = settings;
    setDraft(rest);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuperAdmin) {
      if (!isSafeHexColor(draft.primaryColor) || !isSafeHexColor(draft.accentColor)) {
        showToast('Brand colors must be valid 6-digit hex values (e.g., #1677FF).', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const mode = isSuperAdmin ? 'full' : 'content';
      await updateWebsiteSettings(draft, mode, userRole || 'EDITOR');
      showToast(
        mode === 'full'
          ? 'All website settings, branding, SEO, navigation, and clinic info saved.'
          : 'Homepage, banner, and About Us content saved.',
        'success'
      );
    } catch {
      showToast('Unable to update website settings. Verify your role permissions.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const subTabs: { id: WebsiteSubTab; label: string; superOnly?: boolean }[] = [
    { id: 'homepage', label: 'Homepage & Banners' },
    { id: 'about', label: 'About Us & Facilities' },
    { id: 'branding', label: 'Logo & Colors', superOnly: true },
    { id: 'contact', label: 'Contact, Hours & Social', superOnly: true },
    { id: 'seo_nav', label: 'SEO, Navigation & Footer', superOnly: true },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Globe className="h-5 w-5 text-[#1677FF]" />
              Complete Website Control
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSuperAdmin
                ? 'Full Super Admin control over every headline, banner, logo, service intro, SEO tag, nav link, and footer.'
                : 'Editor access: you can modify Homepage banners and About Us content. Branding, Contact, SEO, and Navigation require Super Admin.'}
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving Changes...' : isSuperAdmin ? 'Publish Website Settings' : 'Save Content Changes'}
          </button>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
          {subTabs.map((tab) => {
            const locked = tab.superOnly && !isSuperAdmin;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#DDF5FF] text-[#0958D9]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {locked && <Lock className="h-3 w-3 text-slate-400" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* SUB-TAB 1: HOMEPAGE & BANNERS */}
        {subTab === 'homepage' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Clinic Name</label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.clinicName.max}
                  value={draft.clinicName}
                  onChange={(e) => setDraft({ ...draft, clinicName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.tagline.max}
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hero Eyebrow Label</label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.heroBadge}
                  value={draft.heroBadge}
                  onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hero Headline</label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.heroHeadline.max}
                  value={draft.heroHeadline}
                  onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hero Subtitle</label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={VALIDATION_LIMITS.heroSubtitle.max}
                value={draft.heroSubtitle}
                onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Primary CTA Button Text</label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.heroCta.max}
                  value={draft.heroPrimaryCta}
                  onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Secondary CTA Button Text</label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.heroCta.max}
                  value={draft.heroSecondaryCta}
                  onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hero Banner Image</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setDraft({ ...draft, heroImageUrl: e.target.value });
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
                  value={draft.heroImageUrl}
                  onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">
                  Top Website Announcement Banner
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={draft.announcementActive}
                    onChange={(e) => setDraft({ ...draft, announcementActive: e.target.checked })}
                  />
                  Show Announcement Strip
                </label>
              </div>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.announcementBanner}
                value={draft.announcementBanner}
                onChange={(e) => setDraft({ ...draft, announcementBanner: e.target.value })}
                placeholder="e.g., Weekend Flu & Pediatric Wellness Clinics now open Saturdays 9 AM – 4 PM."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* SUB-TAB 2: ABOUT US & FACILITIES */}
        {subTab === 'about' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">About Section Headline</label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.aboutTitle.max}
                value={draft.aboutTitle}
                onChange={(e) => setDraft({ ...draft, aboutTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">About Us Introduction</label>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={VALIDATION_LIMITS.aboutIntro.max}
                value={draft.aboutIntro}
                onChange={(e) => setDraft({ ...draft, aboutIntro: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Clinic Mission</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={VALIDATION_LIMITS.mission.max}
                  value={draft.mission}
                  onChange={(e) => setDraft({ ...draft, mission: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Clinic Vision</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={VALIDATION_LIMITS.vision.max}
                  value={draft.vision}
                  onChange={(e) => setDraft({ ...draft, vision: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Facilities Overview</label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={VALIDATION_LIMITS.facilitiesSummary.max}
                value={draft.facilitiesSummary}
                onChange={(e) => setDraft({ ...draft, facilitiesSummary: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Why Choose Us Highlights (one per line, max 6)
              </label>
              <textarea
                rows={4}
                value={draft.whyChooseUs.join('\n')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    whyChooseUs: e.target.value.split('\n').slice(0, VALIDATION_LIMITS.whyChooseUsMaxItems),
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Facility Image</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setDraft({ ...draft, facilityImageUrl: e.target.value });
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
                  value={draft.facilityImageUrl}
                  onChange={(e) => setDraft({ ...draft, facilityImageUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: LOGO & BRANDING */}
        {subTab === 'branding' && (
          <div className="space-y-5">
            {!isSuperAdmin && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                Branding, logo, and theme color overrides are locked to Super Admin accounts.
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Clinic Logo Image (Select from Media Library or enter URL; leave empty for wordmark)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  disabled={!isSuperAdmin}
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setDraft({ ...draft, logoUrl: e.target.value });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs disabled:opacity-60"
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
                  disabled={!isSuperAdmin}
                  value={draft.logoUrl}
                  onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                  placeholder="Optional logo image URL"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
                {isSuperAdmin && draft.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, logoUrl: '' })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Primary Brand Color (Default: #1677FF)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    disabled={!isSuperAdmin}
                    value={isSafeHexColor(draft.primaryColor) ? draft.primaryColor : '#1677FF'}
                    onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                    className="h-10 w-14 rounded border border-slate-300 cursor-pointer disabled:opacity-60"
                  />
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    maxLength={7}
                    value={draft.primaryColor}
                    onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Soft Accent Color (Default: #DDF5FF)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    disabled={!isSuperAdmin}
                    value={isSafeHexColor(draft.accentColor) ? draft.accentColor : '#DDF5FF'}
                    onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                    className="h-10 w-14 rounded border border-slate-300 cursor-pointer disabled:opacity-60"
                  />
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    maxLength={7}
                    value={draft.accentColor}
                    onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: CONTACT, HOURS & SOCIAL */}
        {subTab === 'contact' && (
          <div className="space-y-4">
            {!isSuperAdmin && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                Contact numbers, clinic address, map coordinates, and social links are restricted to Super Admin.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.address}
                  onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City / Region</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.whatsapp}
                  onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Public Clinic Email</label>
                <input
                  type="email"
                  disabled={!isSuperAdmin}
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Map Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    disabled={!isSuperAdmin}
                    value={draft.lat}
                    onChange={(e) => setDraft({ ...draft, lat: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Map Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    disabled={!isSuperAdmin}
                    value={draft.lng}
                    onChange={(e) => setDraft({ ...draft, lng: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Weekday Hours</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.hoursWeekdays}
                  onChange={(e) => setDraft({ ...draft, hoursWeekdays: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Saturday Hours</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.hoursSaturday}
                  onChange={(e) => setDraft({ ...draft, hoursSaturday: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sunday Hours</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={draft.hoursSunday}
                  onChange={(e) => setDraft({ ...draft, hoursSunday: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facebook URL</label>
                <input
                  type="url"
                  disabled={!isSuperAdmin}
                  value={draft.socialFacebook}
                  onChange={(e) => setDraft({ ...draft, socialFacebook: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Instagram URL</label>
                <input
                  type="url"
                  disabled={!isSuperAdmin}
                  value={draft.socialInstagram}
                  onChange={(e) => setDraft({ ...draft, socialInstagram: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
                <input
                  type="url"
                  disabled={!isSuperAdmin}
                  value={draft.socialLinkedin}
                  onChange={(e) => setDraft({ ...draft, socialLinkedin: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">X / Twitter URL</label>
                <input
                  type="url"
                  disabled={!isSuperAdmin}
                  value={draft.socialTwitter}
                  onChange={(e) => setDraft({ ...draft, socialTwitter: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 5: SEO, NAVIGATION & FOOTER */}
        {subTab === 'seo_nav' && (
          <div className="space-y-6">
            {!isSuperAdmin && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                SEO metadata, site navigation, and footer templates can only be modified by a Super Admin.
              </div>
            )}

            {/* SEO Fields */}
            <div className="space-y-4">
              <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Search className="h-4 w-4 text-[#1677FF]" />
                SEO Titles & OpenGraph Meta Descriptions
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SEO Page Title</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    maxLength={VALIDATION_LIMITS.seoTitle.max}
                    value={draft.seoTitle}
                    onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Social Share (OG) Title</label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    maxLength={VALIDATION_LIMITS.seoTitle.max}
                    value={draft.ogTitle}
                    onChange={(e) => setDraft({ ...draft, ogTitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Meta Description</label>
                  <textarea
                    rows={2}
                    disabled={!isSuperAdmin}
                    maxLength={VALIDATION_LIMITS.seoDescription.max}
                    value={draft.seoDescription}
                    onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Social Share (OG) Description</label>
                  <textarea
                    rows={2}
                    disabled={!isSuperAdmin}
                    maxLength={VALIDATION_LIMITS.seoDescription.max}
                    value={draft.ogDescription}
                    onChange={(e) => setDraft({ ...draft, ogDescription: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            {/* Navigation Menu Editor */}
            <div className="space-y-3 border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Website Navigation Menu (Max 8 items)
                </h3>
                {isSuperAdmin && draft.navLinks.length < 8 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        navLinks: [...draft.navLinks, { label: 'Services', route: 'services', visible: true }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1677FF] hover:text-[#0958D9]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Link
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {draft.navLinks.map((nav, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                  >
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      maxLength={VALIDATION_LIMITS.navLabel}
                      value={nav.label}
                      onChange={(e) => {
                        const next = [...draft.navLinks];
                        next[idx] = { ...nav, label: e.target.value };
                        setDraft({ ...draft, navLinks: next });
                      }}
                      className="col-span-5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                      placeholder="Menu label"
                    />
                    <select
                      disabled={!isSuperAdmin}
                      value={nav.route}
                      onChange={(e) => {
                        const next = [...draft.navLinks];
                        next[idx] = { ...nav, route: e.target.value as PageRoute };
                        setDraft({ ...draft, navLinks: next });
                      }}
                      className="col-span-4 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                    >
                      <option value="home">Home</option>
                      <option value="about">About</option>
                      <option value="services">Services</option>
                      <option value="doctors">Doctors</option>
                      <option value="booking">Booking</option>
                      <option value="contact">Contact</option>
                      <option value="admin">Admin</option>
                    </select>
                    <label className="col-span-2 inline-flex items-center justify-center gap-1.5 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        disabled={!isSuperAdmin}
                        checked={nav.visible}
                        onChange={(e) => {
                          const next = [...draft.navLinks];
                          next[idx] = { ...nav, visible: e.target.checked };
                          setDraft({ ...draft, navLinks: next });
                        }}
                      />
                      Visible
                    </label>
                    <div className="col-span-1 text-right">
                      {isSuperAdmin && draft.navLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = draft.navLinks.filter((_, i) => i !== idx);
                            setDraft({ ...draft, navLinks: next });
                          }}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Editor */}
            <div className="space-y-3 border-t border-slate-200 pt-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">Footer Content</h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Footer Description</label>
                <textarea
                  rows={2}
                  disabled={!isSuperAdmin}
                  maxLength={VALIDATION_LIMITS.footerDescription}
                  value={draft.footerDescription}
                  onChange={(e) => setDraft({ ...draft, footerDescription: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Footer Copyright Text</label>
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  maxLength={VALIDATION_LIMITS.footerCopyright}
                  value={draft.footerCopyright}
                  onChange={(e) => setDraft({ ...draft, footerCopyright: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
};
