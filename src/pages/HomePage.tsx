import React from 'react';
import { ArrowRight, Clock, MapPin, Phone, Star } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { BookingForm } from '../components/BookingForm';
import { DoctorPortrait } from '../components/DoctorPortrait';
import { ServiceIcon } from '../components/ServiceIcon';
import { BUILTIN_FACILITY_IMAGE, BUILTIN_HERO_IMAGE } from '../data/defaultClinicData';
import { isSafeImageUrl } from '../lib/validation';

export const HomePage: React.FC = () => {
  const { settings, services, doctors, testimonials, navigate } = useClinic();

  const featuredServices = services.filter((s) => s.active).slice(0, 6);
  const featuredDoctors = doctors.filter((d) => d.available).slice(0, 4);
  const featuredTestimonials = testimonials.slice(0, 3);

  const heroImg = isSafeImageUrl(settings.heroImageUrl) ? settings.heroImageUrl : BUILTIN_HERO_IMAGE;
  const facilityImg = isSafeImageUrl(settings.facilityImageUrl)
    ? settings.facilityImageUrl
    : BUILTIN_FACILITY_IMAGE;

  const primaryColor = settings.primaryColor || '#1677FF';
  const accentColor = settings.accentColor || '#DDF5FF';

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#F5FAFF] via-[#DDF5FF]/30 to-white border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium" style={{ color: primaryColor }}>
                {settings.heroBadge}
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight text-slate-900 leading-[1.08] mt-3 [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mt-5 max-w-xl">
                {settings.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('booking')}
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('services')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  {settings.heroSecondaryCta}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={heroImg}
                  alt={`${settings.clinicName} reception and consultation space`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Clinical Strip below hero split */}
          <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                {services.filter((s) => s.active).length}
              </p>
              <p className="text-sm text-slate-600 mt-1">Medical Specialties</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                24-Hour
              </p>
              <p className="text-sm text-slate-600 mt-1">On-Site Diagnostic Results</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                4.9 / 5
              </p>
              <p className="text-sm text-slate-600 mt-1">Patient Care Satisfaction</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                Mon – Sat
              </p>
              <p className="text-sm text-slate-600 mt-1">Extended Midtown Hours</p>
            </div>
          </div>
        </div>
      </section>

      {/* About the Clinic */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={facilityImg}
                  alt="Private consultation and diagnostic imaging suite"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-medium" style={{ color: primaryColor }}>
                About {settings.clinicName}
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-2 [text-wrap:balance]">
                {settings.aboutTitle}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed mt-4">{settings.aboutIntro}</p>

              <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                {settings.whyChooseUs.slice(0, 4).map((reason, idx) => (
                  <li key={idx} className="py-2.5 px-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
                    {reason}
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  style={{ color: primaryColor }}
                  className="inline-flex items-center gap-2 text-sm font-medium hover:opacity-80 transition-opacity"
                >
                  Read our story and clinical standards
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Medical Services */}
      <section className="py-16 lg:py-20 bg-slate-50/70 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-medium" style={{ color: primaryColor }}>
                Clinical Departments
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-1.5">
                Featured Medical Services
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('services')}
              style={{ color: primaryColor }}
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:opacity-80 whitespace-nowrap"
            >
              View all {services.filter((s) => s.active).length} departments
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredServices.map((service, idx) => (
              <article
                key={service.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-[#1677FF]/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div
                      className="h-10 w-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: accentColor, color: primaryColor }}
                    >
                      <ServiceIcon iconName={service.iconName} className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-slate-900 mt-4">
                    {service.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {service.category} · {service.durationMinutes} min · ${service.consultationFee}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed mt-3">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => navigate('booking', { departmentId: service.id })}
                    style={{ color: primaryColor }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium hover:opacity-80"
                  >
                    Book {service.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Specialist Doctors */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-medium" style={{ color: primaryColor }}>
                Medical Team
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-1.5">
                Meet Our Specialist Doctors
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('doctors')}
              style={{ color: primaryColor }}
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:opacity-80 whitespace-nowrap"
            >
              View all {doctors.length} specialists
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredDoctors.map((doc) => (
              <article
                key={doc.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <DoctorPortrait
                    name={doc.name}
                    departmentName={doc.departmentName}
                    imageUrl={doc.imageUrl}
                    className="aspect-[3/4]"
                  />
                  <div className="p-5">
                    <h3 className="font-display text-lg font-semibold text-slate-900">{doc.name}</h3>
                    <p className="text-sm font-medium mt-0.5" style={{ color: primaryColor }}>
                      {doc.specialization}
                    </p>
                    <p className="text-xs text-slate-500 mt-2 tabular-nums">
                      {doc.departmentName} · {doc.experienceYears} yrs exp
                    </p>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{doc.qualifications}</p>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => navigate('booking', { doctorId: doc.id, departmentId: doc.departmentId })}
                    className="w-full py-2 px-4 rounded-lg border border-slate-200 text-sm font-medium text-slate-800 hover:border-[#1677FF] hover:text-[#1677FF] transition-colors"
                  >
                    Book Consultation
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Patient Testimonials */}
      {featuredTestimonials.length > 0 && (
        <section className="py-16 lg:py-20 bg-slate-50/70 border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium" style={{ color: primaryColor }}>
                Patient Outcomes
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-1.5">
                Trusted by New York Patients & Families
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredTestimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-amber-500" aria-label={`${item.rating} out of 5 stars`}>
                      {Array.from({ length: Math.min(5, Math.max(1, item.rating)) }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed mt-4">“{item.quote}”</p>
                  </div>

                  <footer className="mt-6 pt-4 border-t border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">{item.patientName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.patientContext}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Appointment Booking & Hours Strip */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-sm font-medium" style={{ color: primaryColor }}>
                  Online Scheduling
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-900 mt-1.5 [text-wrap:balance]">
                  Request Your Appointment Online
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mt-3">
                  Choose your medical department, preferred physician, and time slot. Our clinic desk
                  confirms every appointment directly.
                </p>
              </div>

              <div
                className="border rounded-2xl p-6 space-y-4"
                style={{ backgroundColor: '#F5FAFF', borderColor: accentColor }}
              >
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Clinic Opening Hours & Location
                </h3>
                <div className="space-y-2.5 text-sm text-slate-700 tabular-nums">
                  <p className="flex items-start gap-2.5">
                    <Clock className="h-4 w-4 mt-0.5 shrink-0" style={{ color: primaryColor }} />
                    <span>
                      {settings.hoursWeekdays}
                      <br />
                      {settings.hoursSaturday}
                      <br />
                      {settings.hoursSunday}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0" style={{ color: primaryColor }} />
                    <span>{settings.address}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                    <a href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`} className="hover:underline">
                      {settings.phone}
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <BookingForm compact />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
