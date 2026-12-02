import React from 'react';
import {
  Activity,
  Baby,
  Bone,
  HeartPulse,
  Microscope,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

interface ServiceIconProps {
  iconName: string;
  className?: string;
}

export const ServiceIcon: React.FC<ServiceIconProps> = ({ iconName, className = 'h-5 w-5' }) => {
  switch (iconName) {
    case 'Smile':
      return <Smile className={className} />;
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Baby':
      return <Baby className={className} />;
    case 'Bone':
      return <Bone className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Activity':
      return <Activity className={className} />;
    case 'Microscope':
      return <Microscope className={className} />;
    case 'Stethoscope':
    default:
      return <Stethoscope className={className} />;
  }
};
