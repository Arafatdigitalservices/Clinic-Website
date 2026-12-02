import React, { useState } from 'react';
import { isSafeImageUrl } from '../lib/validation';

interface DoctorPortraitProps {
  name: string;
  departmentName: string;
  imageUrl?: string;
  className?: string;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export const DoctorPortrait: React.FC<DoctorPortraitProps> = ({
  name,
  departmentName,
  imageUrl,
  className = 'aspect-[3/4]',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const validUrl = imageUrl && isSafeImageUrl(imageUrl) && !imgFailed ? imageUrl : '';

  if (validUrl) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={validUrl}
          alt={`${name} — ${departmentName}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#F0F7FF] via-[#DDF5FF]/55 to-slate-100 flex flex-col items-center justify-center p-6 text-center ${className}`}
      aria-label={`${name} — ${departmentName}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="w-20 h-20 text-[#1677FF]/20 mb-3"
        fill="none"
      >
        <circle cx="60" cy="60" r="56" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M60 32V88M32 60H88"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="h-16 w-16 rounded-full bg-white border border-slate-200/90 flex items-center justify-center font-display text-lg font-semibold text-[#0958D9] shadow-xs">
        {getInitials(name)}
      </div>
      <p className="mt-3 text-xs font-medium text-slate-600">{departmentName}</p>
    </div>
  );
};
