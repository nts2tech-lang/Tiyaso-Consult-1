import { useAdvisory } from '../context/AdvisoryContext';
import { VERTICALS } from '../data/catalog';
import type { VerticalSlug } from '../types/advisory';
import { buildWhatsAppUrl } from '../utils/seo';

/**
 * Generates a contextual WhatsApp consultation prefill message tailored to the active route.
 */
export function buildContextualWhatsAppMessage(
  route: string,
  brandName = 'TiyaSo Advisory Consultation'
): string {
  const normalized = (route || '/').trim().toLowerCase();
  if (normalized.startsWith('/services/')) {
    const slug = normalized.replace('/services/', '') as VerticalSlug;
    const vertical = VERTICALS[slug];
    if (vertical) {
      return `Hello ${brandName}, I would like to start an immediate consultation request for ${vertical.title}.`;
    }
  }
  if (normalized === '/packages') {
    return `Hello ${brandName}, I would like pricing and consultation details for your advisory packages.`;
  }
  if (normalized === '/services') {
    return `Hello ${brandName}, I would like to discuss your consulting verticals and book a consultation.`;
  }
  if (normalized === '/blog' || normalized.startsWith('/blog/')) {
    return `Hello ${brandName}, I was reading your advisory insights and would like to schedule a consultation.`;
  }
  return `Hello ${brandName}, I would like to start an immediate consultation request.`;
}

/**
 * Floating WhatsApp quick-contact button positioned in the bottom-right corner.
 * Styled in TiyaSo's corporate navy (#0B2559) and gold (#C8921F / #E0A82E) palette,
 * positioned above the mobile bottom navigation bar on phones, and hidden in `/admin`.
 */
export function FloatingWhatsAppButton() {
  const { route, siteConfig } = useAdvisory();

  if (route === '/admin') return null;

  const phone = siteConfig.whatsappNumber || siteConfig.contactPhone;
  const message = buildContextualWhatsAppMessage(
    route,
    siteConfig.brandName || 'TiyaSo Advisory Consultation'
  );
  const whatsappUrl = buildWhatsAppUrl(phone, message);

  if (!whatsappUrl) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="floating-whatsapp-button"
      aria-label="Start an immediate consultation request on WhatsApp"
      title="Chat with TiyaSo Advisory on WhatsApp"
      className="group fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:right-6 lg:bottom-6 z-40 inline-flex items-center gap-2.5 h-12 sm:h-12 px-3 sm:pl-2.5 sm:pr-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#0F1B33] dark:hover:bg-[#162747] text-white border border-[#C8921F]/75 dark:border-[#E0A82E]/80 shadow-[0_10px_28px_rgba(6,18,41,0.28)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0A82E] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#081021]"
    >
      <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#C8921F] group-hover:bg-[#E0A82E] text-[#061229] inline-flex items-center justify-center shrink-0 transition-colors">
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-4 h-4 sm:w-[18px] sm:h-[18px]"
          aria-hidden="true"
        >
          <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.5 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42Zm-8.46 18.3h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.98 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.23c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.87-9.89 9.87Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
        </svg>
      </span>
      <span className="hidden sm:flex flex-col text-left leading-tight">
        <span className="text-[10px] font-semibold text-[#F0C466] tracking-wide">
          Instant Desk
        </span>
        <span className="text-xs font-semibold text-white whitespace-nowrap">
          WhatsApp Consult
        </span>
      </span>
    </a>
  );
}

export default FloatingWhatsAppButton;
