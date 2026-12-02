import React, { useState } from 'react';
import { CheckCircle2, Clock, Loader2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { ClinicMap } from '../components/ClinicMap';
import { createContactMessage } from '../services/clinicApi';
import { isSafeExternalUrl, VALIDATION_LIMITS, VALIDATION_PATTERNS } from '../lib/validation';

export const ContactPage: React.FC = () => {
  const { settings, showToast } = useClinic();
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  const cleanWhatsapp = settings.whatsapp.replace(/[^\d]/g, '');

  const socialLinks = [
    { label: 'Facebook', url: settings.socialFacebook },
    { label: 'Instagram', url: settings.socialInstagram },
    { label: 'LinkedIn', url: settings.socialLinkedin },
  ].filter((item) => isSafeExternalUrl(item.url));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = senderName.trim();
    const cleanEmail = senderEmail.trim();
    const cleanPhone = senderPhone.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < VALIDATION_LIMITS.patientName.min) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!VALIDATION_PATTERNS.email.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanPhone && !VALIDATION_PATTERNS.phone.test(cleanPhone)) {
      setErrorMsg('Please enter a valid phone number or leave it blank.');
      return;
    }
    if (cleanSubject.length < VALIDATION_LIMITS.contactSubject.min) {
      setErrorMsg('Please enter a subject.');
      return;
    }
    if (cleanMessage.length < VALIDATION_LIMITS.contactMessage.min) {
      setErrorMsg('Please write a message of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await createContactMessage({
        senderName: cleanName,
        senderEmail: cleanEmail,
        senderPhone: cleanPhone,
        subject: cleanSubject,
        message: cleanMessage,
      });
      setSent(true);
      setSenderName('');
      setSenderEmail('');
      setSenderPhone('');
      setSubject('');
      setMessage('');
      showToast('Your message has been sent to our clinic team.', 'success');
    } catch {
      setErrorMsg('Unable to send message right now. Please call us directly.');
      showToast('Failed to send contact message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-gradient-to-b from-[#F5FAFF] to-white border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#0958D9]">Midtown South, Manhattan</p>
            <h1 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] font-bold tracking-tight text-slate-900 mt-2">
              Contact & Location
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mt-4">
              Reach our front desk for appointment inquiries, medical records, insurance verification,
              or directions to our Midtown Manhattan clinic.
            </p>
          </div>
        </div>
      </section>

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Clinic Info + Map */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Clinic Information
              </h2>

              <div className="space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#1677FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Address</p>
                    <p className="text-slate-600 mt-0.5">{settings.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[#1677FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Telephone</p>
                    <a
                      href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
                      className="text-slate-600 hover:text-[#1677FF] mt-0.5 inline-block tabular-nums"
                    >
                      {settings.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-[#1677FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Email</p>
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-slate-600 hover:text-[#1677FF] mt-0.5 inline-block"
                    >
                      {settings.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#1677FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Opening Hours</p>
                    <div className="text-slate-600 mt-0.5 space-y-0.5 tabular-nums">
                      <p>{settings.hoursWeekdays}</p>
                      <p>{settings.hoursSaturday}</p>
                      <p>{settings.hoursSunday}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                {cleanWhatsapp && (
                  <a
                    href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                      `Hello ${settings.clinicName}, I have a question.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1677FF] text-white text-xs font-medium hover:bg-[#0958D9] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Message on WhatsApp
                  </a>
                )}

                {socialLinks.length > 0 && (
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                    {socialLinks.map((social) => (
                      <a
                        key={social.label}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#1677FF] underline underline-offset-4"
                      >
                        {social.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <ClinicMap
              clinicName={settings.clinicName}
              address={settings.address}
              phone={settings.phone}
              lat={settings.lat}
              lng={settings.lng}
            />
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-6">
            {sent ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8">
                <div className="h-11 w-11 rounded-xl bg-[#DDF5FF] text-[#0958D9] flex items-center justify-center mb-4">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  Message Received
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Thank you for contacting {settings.clinicName}. Our patient support team reviews
                  inquiries throughout clinical hours and will reply promptly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 px-5 py-2.5 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9]"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="border-b border-slate-200 pb-4">
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Send Us a Message
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Questions about insurance, referrals, or upcoming visits? Write to our desk.
                  </p>
                </div>

                {errorMsg && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={VALIDATION_LIMITS.patientName.max}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={VALIDATION_LIMITS.email.max}
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Phone Number (Optional)
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      maxLength={VALIDATION_LIMITS.patientPhone.max}
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="+1 (212) 555-0100"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20 tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      maxLength={VALIDATION_LIMITS.contactSubject.max}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Insurance or general inquiry"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    maxLength={VALIDATION_LIMITS.contactMessage.max}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our clinic team assist you?"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] disabled:opacity-60 transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Message...
                    </>
                  ) : (
                    'Send Message'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
