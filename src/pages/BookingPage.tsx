import React from 'react';
import { Clock, FileText, MapPin, Phone } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { BookingForm } from '../components/BookingForm';

export const BookingPage: React.FC = () => {
  const { settings } = useClinic();

  return (
    <div className="bg-slate-50/50 min-h-screen">
      <section className="bg-gradient-to-b from-[#F5FAFF] to-white border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#0958D9]">Online Scheduling</p>
            <h1 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] font-bold tracking-tight text-slate-900 mt-2">
              Book an Appointment
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mt-4">
              Select your department, preferred specialist, and convenient time window. All appointment
              requests are stored directly in our clinic queue for immediate coordinator review.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <BookingForm />
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Before Your Visit
              </h2>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <FileText className="h-4 w-4 text-[#1677FF] mt-0.5 shrink-0" />
                  <span>Bring a valid photo ID, insurance card, and any recent lab or imaging reports.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-[#1677FF] mt-0.5 shrink-0" />
                  <span>New patients should arrive 10 minutes ahead of their confirmed time slot.</span>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 text-sm text-slate-600">
              <h2 className="font-display text-lg font-semibold text-slate-900">Clinic Desk</h2>
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#1677FF] mt-0.5 shrink-0" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2.5 tabular-nums">
                <Phone className="h-4 w-4 text-[#1677FF] shrink-0" />
                <a href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`} className="hover:text-[#1677FF]">
                  {settings.phone}
                </a>
              </p>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1 tabular-nums">
                <p>{settings.hoursWeekdays}</p>
                <p>{settings.hoursSaturday}</p>
                <p>{settings.hoursSunday}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
