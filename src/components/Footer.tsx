import React from 'react';
import { useClinic } from '../context/ClinicContext';
import { isSafeExternalUrl, isSafeImageUrl } from '../lib/validation';

export const Footer: React.FC = () => {
  const { navigate, settings } = useClinic();

  const socialLinks = [
    { label: 'Facebook', url: settings.socialFacebook },
    { label: 'Instagram', url: settings.socialInstagram },
    { label: 'LinkedIn', url: settings.socialLinkedin },
    { label: 'X / Twitter', url: settings.socialTwitter },
  ].filter((item) => isSafeExternalUrl(item.url));

  const visibleNavLinks = settings.navLinks.filter((item) => item.visible && item.route !== 'admin');

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5">
              {isSafeImageUrl(settings.logoUrl) && (
                <img
                  src={settings.logoUrl}
                  alt={`${settings.clinicName} logo`}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-lg object-contain bg-white p-0.5 shrink-0"
                />
              )}
              <p className="font-display text-lg font-semibold text-white">{settings.clinicName}</p>
            </div>
            <p className="text-sm text-[#DDF5FF] mt-1">{settings.tagline}</p>
            <p className="text-sm text-slate-400 mt-4 leading-relaxed">
              {settings.footerDescription}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-4">Navigation</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => navigate('home')} className="hover:text-white transition-colors">
                  Home
                </button>
              </li>
              {visibleNavLinks.map((item) => (
                <li key={`${item.route}-${item.label}`}>
                  <button
                    type="button"
                    onClick={() => navigate(item.route)}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => navigate('booking')} className="hover:text-white transition-colors">
                  Book Appointment
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-4">Clinic Hours</h2>
            <ul className="space-y-2.5 text-sm text-slate-400 tabular-nums">
              <li>{settings.hoursWeekdays}</li>
              <li>{settings.hoursSaturday}</li>
              <li>{settings.hoursSunday}</li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white mb-4">Contact</h2>
            <div className="space-y-2.5 text-sm text-slate-400">
              <p>{settings.address}</p>
              <p className="tabular-nums">
                <a href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`} className="hover:text-white transition-colors">
                  {settings.phone}
                </a>
              </p>
              <p>
                <a href={`mailto:${settings.email}`} className="hover:text-white transition-colors">
                  {settings.email}
                </a>
              </p>
              {socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-slate-300 hover:text-white underline underline-offset-4 transition-colors"
                    >
                      {social.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {settings.footerCopyright}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigate('admin')} className="hover:text-white transition-colors">
              Super Admin & Staff Portal
            </button>
            <span aria-hidden="true">·</span>
            <span>Medical Emergencies: Dial 911</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
