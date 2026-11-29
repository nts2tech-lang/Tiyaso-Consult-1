import {
  Briefcase,
  CalendarPlus,
  FileText,
  Home,
  PhoneCall,
} from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import type { RoutePath } from '../types/advisory';

export function MobileBottomNav() {
  const { route, navigate, openBookingModal } = useAdvisory();
  const { t } = useLanguage();

  const isServicesActive =
    route === '/services' || route.startsWith('/services/');

  const tabs: {
    id: string;
    label: string;
    active: boolean;
    icon: React.ComponentType<{ className?: string }>;
    onPress: () => void;
    primary?: boolean;
  }[] = [
    {
      id: 'home',
      label: t('nav.home'),
      active: route === '/',
      icon: Home,
      onPress: () => navigate('/' as RoutePath),
    },
    {
      id: 'services',
      label: t('nav.servicesShort'),
      active: isServicesActive,
      icon: Briefcase,
      onPress: () => navigate('/services' as RoutePath),
    },
    {
      id: 'book',
      label: t('nav.bookShort'),
      active: false,
      icon: CalendarPlus,
      onPress: () => openBookingModal(),
      primary: true,
    },
    {
      id: 'blog',
      label: t('nav.insights'),
      active: route === '/blog' || route.startsWith('/blog/'),
      icon: FileText,
      onPress: () => navigate('/blog' as RoutePath),
    },
    {
      id: 'contact',
      label: t('nav.contactShort'),
      active: route === '/contact',
      icon: PhoneCall,
      onPress: () => navigate('/contact' as RoutePath),
    },
  ];

  return (
    <nav
      aria-label="Mobile App Navigation"
      data-testid="mobile-bottom-nav"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#081021]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(6,18,41,0.08)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          if (tab.primary) {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onPress}
                aria-label="Book a consultation"
                className="flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded-xl"
              >
                <span className="w-11 h-8 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] inline-flex items-center justify-center shadow-sm">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="text-[10px] font-semibold leading-none text-[#0B2559] dark:text-[#E0A82E] whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onPress}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded-xl ${
                tab.active
                  ? 'text-[#0B2559] dark:text-[#E0A82E]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full bg-[#C8921F]"
                />
              )}
              <Icon
                className={`w-5 h-5 ${tab.active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                aria-hidden="true"
              />
              <span
                className={`text-[10px] leading-none whitespace-nowrap ${
                  tab.active ? 'font-semibold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
