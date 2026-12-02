import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { isSafeImageUrl } from '../lib/validation';
import { PageRoute } from '../types/clinic';

export const Header: React.FC = () => {
  const { currentPage, navigate, settings } = useClinic();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleLinks = settings.navLinks.filter((item) => item.visible);
  const primaryColor = settings.primaryColor || '#1677FF';

  const handleNav = (route: PageRoute) => {
    setMobileOpen(false);
    navigate(route);
  };

  return (
    <div className="sticky top-0 z-40">
      {settings.announcementActive && settings.announcementBanner.trim() && (
        <div
          className="border-b border-slate-200/80 px-4 py-2 text-center text-xs sm:text-sm font-medium text-slate-800"
          style={{ backgroundColor: settings.accentColor || '#DDF5FF' }}
        >
          <span>{settings.announcementBanner}</span>
        </div>
      )}

      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand / Logo */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNav('home');
            }}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1677FF] rounded"
          >
            {isSafeImageUrl(settings.logoUrl) && (
              <img
                src={settings.logoUrl}
                alt={`${settings.clinicName} logo`}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-lg object-contain border border-slate-200 bg-white shrink-0"
              />
            )}
            <span>{settings.clinicName}</span>
          </a>

          {/* Zone 2: Dynamic Single-line Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {visibleLinks.map((item) => {
              const active = currentPage === item.route;
              return (
                <a
                  key={`${item.route}-${item.label}`}
                  href={`#${item.route}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.route);
                  }}
                  aria-current={active ? 'page' : undefined}
                  style={active ? { color: primaryColor, borderColor: primaryColor } : undefined}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1677FF] ${
                    active
                      ? 'text-[#1677FF] border-[#1677FF]'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('booking')}
              style={{ backgroundColor: primaryColor }}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
            >
              Book Appointment
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center h-11 w-11 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-1">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPage === 'home' ? 'bg-[#DDF5FF]/60 text-[#0958D9]' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Home
            </button>
            {visibleLinks.map((item) => (
              <button
                key={`${item.route}-${item.label}`}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  currentPage === item.route
                    ? 'bg-[#DDF5FF]/60 text-[#0958D9]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleNav('booking')}
                style={{ backgroundColor: primaryColor }}
                className="w-full py-2.5 px-4 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Book Appointment
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
};
