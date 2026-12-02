import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export const WhatsAppButton: React.FC = () => {
  const { settings, currentPage } = useClinic();
  if (currentPage === 'admin') return null;

  const cleanDigits = settings.whatsapp.replace(/[^\d]/g, '');
  if (!cleanDigits) return null;

  const message = encodeURIComponent(
    `Hello ${settings.clinicName}, I would like to inquire about an appointment.`
  );
  const href = `https://wa.me/${cleanDigits}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with clinic reception on WhatsApp"
      title="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 h-12 w-12 rounded-full bg-[#1677FF] text-white shadow-lg hover:bg-[#0958D9] transition-transform duration-150 hover:scale-105 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
    >
      <MessageCircle className="h-5 w-5" />
    </a>
  );
};
