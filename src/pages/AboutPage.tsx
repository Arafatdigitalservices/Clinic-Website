import React from 'react';
import { ArrowRight, Building2, CheckCircle2, Compass, Shield } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { DoctorPortrait } from '../components/DoctorPortrait';
import { BUILTIN_FACILITY_IMAGE } from '../data/defaultClinicData';
import { isSafeImageUrl } from '../lib/validation';

export const AboutPage: React.FC = () => {
  const { settings, doctors, navigate } = useClinic();
  const facilityImg = isSafeImageUrl(settings.facilityImageUrl)
    ? settings.facilityImageUrl
    : BUILTIN_FACILITY_IMAGE;
  const primaryColor = settings.primaryColor || '#1677FF';
  const accentColor = settings.accentColor || '#DDF5FF';

  return (
    <div className="bg-white">
      {/* Intro Header */}
      <section className="bg-gradient-to-b from-[#F5FAFF] to-white border-b border-slate-200/80 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium" style={{ color: primaryColor }}>
              About {settings.clinicName}
            </p>
            <h1 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] font-bold tracking-tight text-slate-900 mt-2 [text-wrap:balance]">
              {settings.aboutTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mt-5">
              {settings.aboutIntro}
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-8">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center mb-4"
              style={{ backgroundColor: accentColor, color: primaryColor }}
            >
              <Compass className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">Our Mission</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-3">{settings.mission}</p>
          </div>

          <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-8">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center mb-4"
              style={{ backgroundColor: accentColor, color: primaryColor }}
            >
              <Shield className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">Our Vision</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-3">{settings.vision}</p>
          </div>
        </div>
      </section>

      {/* Facilities & Why Choose Us */}
      <section className="py-16 bg-slate-50/70 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: primaryColor }}>
              <Building2 className="h-4 w-4" />
              <span>Clinic Facilities</span>
            </div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-2">
              Designed for Clinical Precision & Calm
            </h2>
            <p className="text-base text-slate-600 leading-relaxed mt-4">{settings.facilitiesSummary}</p>

            <h3 className="font-display text-lg font-semibold text-slate-900 mt-8 mb-3">
              Why Patients Choose Us
            </h3>
            <ul className="space-y-2.5">
              {settings.whyChooseUs.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: primaryColor }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <img
                src={facilityImg}
                alt={`${settings.clinicName} consultation room and diagnostic suite`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Medical Team Preview */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-medium" style={{ color: primaryColor }}>
              Leadership & Specialists
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-1.5">
              Our Medical Team
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('doctors')}
            style={{ color: primaryColor }}
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:opacity-80"
          >
            View full directory
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {doctors.slice(0, 4).map((doc) => (
            <div key={doc.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <DoctorPortrait
                name={doc.name}
                departmentName={doc.departmentName}
                imageUrl={doc.imageUrl}
                className="aspect-[3/4]"
              />
              <div className="p-5">
                <h3 className="font-display text-lg font-semibold text-slate-900">{doc.name}</h3>
                <p className="text-sm mt-0.5" style={{ color: primaryColor }}>
                  {doc.specialization}
                </p>
                <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                  {doc.qualifications} · {doc.experienceYears} yrs
                </p>
              </div>
            </div>
          ))}
        </div>

        <div
          className="mt-12 rounded-2xl border p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          style={{ backgroundColor: '#F5FAFF', borderColor: accentColor }}
        >
          <div>
            <h3 className="font-display text-xl font-semibold text-slate-900">
              Ready to schedule your visit?
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Same-week appointments are available across all nine specialties.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('booking')}
            style={{ backgroundColor: primaryColor }}
            className="px-6 py-3 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Book Appointment
          </button>
        </div>
      </section>
    </div>
  );
};
