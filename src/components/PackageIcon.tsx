import {
  Award,
  Briefcase,
  Compass,
  Crown,
  GraduationCap,
  HeartHandshake,
  Layers,
  Megaphone,
  Monitor,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { PackageIconKey } from '../types/advisory';

export const PACKAGE_ICON_OPTIONS: Array<{
  key: PackageIconKey;
  label: string;
}> = [
  { key: 'briefcase', label: 'Briefcase (Business)' },
  { key: 'trending', label: 'Growth Chart' },
  { key: 'crown', label: 'Crown (Flagship)' },
  { key: 'heart', label: 'NGO & Social Impact' },
  { key: 'shield', label: 'Compliance Shield' },
  { key: 'award', label: 'Institutional Award' },
  { key: 'graduation', label: 'Education / Preschool' },
  { key: 'sparkles', label: 'Turnkey Launch' },
  { key: 'megaphone', label: 'Campaign Outreach' },
  { key: 'compass', label: 'Strategy Compass' },
  { key: 'layers', label: 'Structured Tier' },
  { key: 'target', label: 'War Room / Target' },
  { key: 'monitor', label: 'Digital Setup / Display' },
];

export function PackageIcon({
  icon,
  className = 'w-5 h-5',
}: {
  icon: PackageIconKey | string;
  className?: string;
}) {
  switch (icon) {
    case 'trending':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'heart':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'graduation':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'target':
      return <Target className={className} aria-hidden="true" />;
    case 'monitor':
      return <Monitor className={className} aria-hidden="true" />;
    case 'briefcase':
    default:
      return <Briefcase className={className} aria-hidden="true" />;
  }
}
