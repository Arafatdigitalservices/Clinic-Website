import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Download, Loader2 } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { createAppointment } from '../services/clinicApi';
import { VALIDATION_LIMITS, VALIDATION_PATTERNS } from '../lib/validation';

const TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:30 AM',
  '01:30 PM',
  '03:00 PM',
  '04:30 PM',
];

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface ConfirmedReceipt {
  bookingRef: string;
  patientName: string;
  patientEmail: string;
  departmentName: string;
  doctorName: string;
  preferredDate: string;
  preferredTime: string;
  emailNotice: string;
}

interface BookingFormProps {
  compact?: boolean;
}

export const BookingForm: React.FC<BookingFormProps> = ({ compact = false }) => {
  const { services, doctors, bookingPreselect, clearBookingPreselect, showToast, settings } = useClinic();
  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [doctorId, setDoctorId] = useState<string>('');
  const [preferredDate, setPreferredDate] = useState<string>(getTodayDateString());
  const [preferredTime, setPreferredTime] = useState<string>('10:00 AM');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string>('');
  const [receipt, setReceipt] = useState<ConfirmedReceipt | null>(null);

  useEffect(() => {
    if (bookingPreselect.doctorId) {
      const matchedDoc = doctors.find((d) => d.id === bookingPreselect.doctorId);
      if (matchedDoc) {
        setDepartmentId(matchedDoc.departmentId);
        setDoctorId(matchedDoc.id);
        clearBookingPreselect();
        return;
      }
    }
    if (bookingPreselect.departmentId) {
      setDepartmentId(bookingPreselect.departmentId);
      const firstDoc = doctors.find(
        (d) => d.departmentId === bookingPreselect.departmentId && d.available
      );
      if (firstDoc) setDoctorId(firstDoc.id);
      clearBookingPreselect();
      return;
    }
    if (!departmentId && activeServices.length > 0) {
      const defaultDept = activeServices[0].id;
      setDepartmentId(defaultDept);
      const firstDoc = doctors.find((d) => d.departmentId === defaultDept && d.available);
      if (firstDoc) setDoctorId(firstDoc.id);
    }
  }, [activeServices, doctors, bookingPreselect, clearBookingPreselect, departmentId]);

  const departmentDoctors = useMemo(() => {
    const filtered = doctors.filter((d) => d.available && (!departmentId || d.departmentId === departmentId));
    return filtered.length > 0 ? filtered : doctors.filter((d) => d.available);
  }, [doctors, departmentId]);

  const handleDepartmentChange = (nextDeptId: string) => {
    setDepartmentId(nextDeptId);
    const matched = doctors.find((d) => d.departmentId === nextDeptId && d.available);
    if (matched) {
      setDoctorId(matched.id);
    } else if (doctors.length > 0) {
      setDoctorId(doctors[0].id);
    }
  };

  const downloadIcs = (data: ConfirmedReceipt) => {
    const cleanDate = data.preferredDate.replace(/-/g, '');
    const [timePart, meridiem] = data.preferredTime.split(' ');
    const [rawHour, rawMin] = timePart.split(':').map(Number);
    let hour24 = rawHour;
    if (meridiem === 'PM' && hour24 < 12) hour24 += 12;
    if (meridiem === 'AM' && hour24 === 12) hour24 = 0;
    const startHour = String(hour24).padStart(2, '0');
    const startMin = String(rawMin || 0).padStart(2, '0');
    const endHour = String((hour24 + 1) % 24).padStart(2, '0');

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MediCare Premium Clinic//Appointment//EN',
      'BEGIN:VEVENT',
      `UID:${data.bookingRef}@medicareclinicny.com`,
      `DTSTART:${cleanDate}T${startHour}${startMin}00`,
      `DTEND:${cleanDate}T${endHour}${startMin}00`,
      `SUMMARY:Appointment Request (${data.bookingRef}) - ${data.doctorName}`,
      `DESCRIPTION:Department: ${data.departmentName}\\nClinic: ${settings.clinicName}\\nStatus: Pending Clinic Confirmation`,
      `LOCATION:${settings.address}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.bookingRef}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = patientName.trim();
    const cleanEmail = patientEmail.trim();
    const cleanPhone = patientPhone.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < VALIDATION_LIMITS.patientName.min) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!VALIDATION_PATTERNS.email.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!VALIDATION_PATTERNS.phone.test(cleanPhone)) {
      setFormError('Please enter a valid phone number (7–25 digits/symbols).');
      return;
    }
    const selectedService = services.find((s) => s.id === departmentId);
    const selectedDoctor = doctors.find((d) => d.id === doctorId);
    if (!selectedService || !selectedDoctor) {
      setFormError('Please select both a medical department and a specialist.');
      return;
    }
    if (!VALIDATION_PATTERNS.date.test(preferredDate) || preferredDate < getTodayDateString()) {
      setFormError('Please select today or a future appointment date.');
      return;
    }
    if (!preferredTime) {
      setFormError('Please choose a preferred appointment time slot.');
      return;
    }
    if (cleanMessage.length > VALIDATION_LIMITS.appointmentMessage) {
      setFormError(`Additional notes must be under ${VALIDATION_LIMITS.appointmentMessage} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      const saved = await createAppointment({
        patientName: cleanName,
        patientEmail: cleanEmail,
        patientPhone: cleanPhone,
        departmentId: selectedService.id,
        departmentName: selectedService.name,
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name,
        preferredDate,
        preferredTime,
        message: cleanMessage,
      });

      let emailNotice = 'Your request is recorded in our clinic queue for confirmation.';
      try {
        const res = await fetch('/api/notifications/appointment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingRef: saved.bookingRef,
            patientName: cleanName,
            patientEmail: cleanEmail,
            departmentName: selectedService.name,
            doctorName: selectedDoctor.name,
            preferredDate,
            preferredTime,
          }),
        });
        const data = (await res.json()) as { delivered?: boolean };
        if (data.delivered) {
          emailNotice = `A confirmation email has been dispatched to ${cleanEmail}.`;
        }
      } catch {
        // Notification endpoint is optional; Firestore record is already persisted.
      }

      setReceipt({
        bookingRef: saved.bookingRef,
        patientName: cleanName,
        patientEmail: cleanEmail,
        departmentName: selectedService.name,
        doctorName: selectedDoctor.name,
        preferredDate,
        preferredTime,
        emailNotice,
      });
      setPatientName('');
      setPatientEmail('');
      setPatientPhone('');
      setMessage('');
      showToast(`Appointment request ${saved.bookingRef} submitted.`, 'success');
    } catch {
      setFormError('Unable to save appointment request right now. Please try again or call reception.');
      showToast('Failed to submit appointment request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="h-11 w-11 rounded-xl bg-[#DDF5FF] text-[#0958D9] flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#0958D9]">Appointment Request Recorded</p>
            <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1">
              Reference {receipt.bookingRef}
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{receipt.emailNotice}</p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-sm">
          <div>
            <dt className="text-slate-500 text-xs">Patient</dt>
            <dd className="font-medium text-slate-900 mt-0.5">{receipt.patientName}</dd>
          </div>
          <div>
            <dt className="text-slate-500 text-xs">Department</dt>
            <dd className="font-medium text-slate-900 mt-0.5">{receipt.departmentName}</dd>
          </div>
          <div>
            <dt className="text-slate-500 text-xs">Requested Specialist</dt>
            <dd className="font-medium text-slate-900 mt-0.5">{receipt.doctorName}</dd>
          </div>
          <div>
            <dt className="text-slate-500 text-xs">Preferred Schedule</dt>
            <dd className="font-medium text-slate-900 mt-0.5 tabular-nums">
              {receipt.preferredDate} · {receipt.preferredTime}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500 text-xs">Current Status</dt>
            <dd className="font-medium text-amber-700 mt-0.5">Pending Clinic Confirmation</dd>
          </div>
        </dl>

        <div className="mt-6 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => downloadIcs(receipt)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            Add to Calendar (.ics)
          </button>
          <button
            type="button"
            onClick={() => setReceipt(null)}
            className="px-4 py-2.5 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] transition-colors"
          >
            Book Another Appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
    >
      {!compact && (
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Patient & Appointment Details
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Submit your preferred specialist and time. Our care coordinator confirms all requests promptly.
          </p>
        </div>
      )}

      {formError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="appt-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            Patient Full Name
          </label>
          <input
            id="appt-name"
            type="text"
            required
            maxLength={VALIDATION_LIMITS.patientName.max}
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            placeholder="e.g., Jordan Taylor"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
          />
        </div>

        <div>
          <label htmlFor="appt-email" className="block text-sm font-medium text-slate-700 mb-1.5">
            Email Address
          </label>
          <input
            id="appt-email"
            type="email"
            required
            maxLength={VALIDATION_LIMITS.email.max}
            value={patientEmail}
            onChange={(e) => setPatientEmail(e.target.value)}
            placeholder="jordan@example.com"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
          />
        </div>

        <div>
          <label htmlFor="appt-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
            Phone Number
          </label>
          <input
            id="appt-phone"
            type="tel"
            required
            maxLength={VALIDATION_LIMITS.patientPhone.max}
            value={patientPhone}
            onChange={(e) => setPatientPhone(e.target.value)}
            placeholder="+1 (212) 555-0140"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="appt-department" className="block text-sm font-medium text-slate-700 mb-1.5">
            Medical Department
          </label>
          <select
            id="appt-department"
            value={departmentId}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
          >
            {activeServices.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="appt-doctor" className="block text-sm font-medium text-slate-700 mb-1.5">
            Preferred Specialist
          </label>
          <select
            id="appt-doctor"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
          >
            {departmentDoctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} · {doc.specialization}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="appt-date" className="block text-sm font-medium text-slate-700 mb-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              Preferred Date
            </span>
          </label>
          <input
            id="appt-date"
            type="date"
            required
            min={getTodayDateString()}
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 tabular-nums"
          />
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-2">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            Preferred Time Slot
          </span>
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {TIME_SLOTS.map((slot) => {
            const active = preferredTime === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => setPreferredTime(slot)}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors tabular-nums whitespace-nowrap ${
                  active
                    ? 'bg-[#1677FF] border-[#1677FF] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="appt-message" className="block text-sm font-medium text-slate-700 mb-1.5">
          Reason for Visit or Additional Notes (Optional)
        </label>
        <textarea
          id="appt-message"
          rows={compact ? 2 : 3}
          maxLength={VALIDATION_LIMITS.appointmentMessage}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Briefly describe symptoms, insurance questions, or preferred follow-up method..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
        />
      </div>

      <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs text-slate-500">
          For urgent medical emergencies, please dial 911 immediately.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting Request...
            </>
          ) : (
            'Request Appointment'
          )}
        </button>
      </div>
    </form>
  );
};
