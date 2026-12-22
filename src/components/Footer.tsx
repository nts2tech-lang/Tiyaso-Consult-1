import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICAL_LIST } from '../data/catalog';
import type { RoutePath } from '../types/advisory';
import { preloadAdminDashboard } from '../utils/lazyChunks';
import { buildWhatsAppUrl } from '../utils/seo';
import { validateSafeUrl } from '../utils/validators';
import { BrandLogo } from './BrandLogo';
import { NewsletterSignup } from './NewsletterSignup';

export function Footer() {
  const { navigate, siteConfig } = useAdvisory();
  const { isHindi, t, getVerticalCopy } = useLanguage();

  const socialLinks = [
    { label: 'LinkedIn', href: siteConfig.linkedinUrl },
    { label: 'X / Twitter', href: siteConfig.twitterUrl },
    { label: 'Facebook', href: siteConfig.facebookUrl },
    { label: 'Instagram', href: siteConfig.instagramUrl },
    { label: 'YouTube', href: siteConfig.youtubeUrl },
  ].filter((item) => item.href && validateSafeUrl(item.href));

  return (
    <footer className="bg-[#061229] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-8 lg:pb-12 border-b border-slate-800">
          {/* Brand & Mission */}
          <div className="lg:col-span-4 space-y-3 sm:space-y-4">
            <div className="inline-flex items-center">
              <BrandLogo
                surface="dark"
                logoDataUrl={siteConfig.logoDataUrl}
                alt={siteConfig.brandName}
                width={208}
                height={100}
                className="h-10 sm:h-12 w-auto object-contain max-w-[195px] sm:max-w-[220px]"
              />
            </div>
            <p className="text-[13px] sm:text-sm text-slate-300 leading-relaxed max-w-sm">
              {siteConfig.footerTagline}
            </p>
            <div className="space-y-1">
              <p className="text-xs text-[#E0A82E] font-medium">
                {siteConfig.poweredBy}
              </p>
              <p className="text-xs text-slate-400 tabular-nums">
                CIN:{' '}
                <span className="text-slate-200 font-medium tracking-wide">
                  U70200DC2026PTC472567
                </span>
              </p>
            </div>
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-400">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#E0A82E] transition-colors py-1"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Mobile 2-col compact link pairing, desktop 3+2 columns */}
          <div className="grid grid-cols-2 gap-6 lg:contents">
            {/* Four Business Verticals */}
            <div className="lg:col-span-3 space-y-2.5 sm:space-y-3">
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                {t('footer.verticalsHeading')}
              </h3>
              <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm">
                {VERTICAL_LIST.map((v) => {
                  const vCopy = getVerticalCopy(v.slug);
                  return (
                    <li key={v.slug}>
                      <a
                        href={`/services/${v.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/services/${v.slug}` as RoutePath);
                        }}
                        className="text-slate-300 hover:text-[#E0A82E] transition-colors text-left leading-snug inline-block"
                      >
                        <span className="lg:hidden">{v.indexLabel}. {vCopy.shortTitle}</span>
                        <span className="hidden lg:inline">{v.indexLabel}. {vCopy.title}</span>
                      </a>
                    </li>
                  );
                })}
                <li>
                  <a
                    href="/services/digital-india"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/services/digital-india');
                    }}
                    className="text-slate-300 hover:text-[#E0A82E] transition-colors text-left leading-snug inline-block"
                  >
                    <span className="lg:hidden">05. Digital India</span>
                    <span className="hidden lg:inline">05. Digital India — Complete Setup</span>
                  </a>
                </li>
              </ul>
            </div>

            {/* Firm Links & Contact */}
            <div className="lg:col-span-2 space-y-2.5 sm:space-y-3">
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                {t('footer.companyHeading')}
              </h3>
              <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm">
                {(
                  [
                    { label: t('nav.home'), to: '/' },
                    { label: t('nav.about'), to: '/about' },
                    { label: t('nav.services'), to: '/services' },
                    { label: t('nav.packages'), to: '/packages' },
                    { label: t('nav.shop'), to: '/shop' },
                    { label: t('footer.csrLink'), to: '/contact', hash: 'csr-donor' },
                    { label: t('nav.blog'), to: '/blog' },
                    { label: t('nav.contact'), to: '/contact' },
                  ] as { label: string; to: RoutePath; hash?: string }[]
                ).map((link) => (
                  <li key={`${link.to}-${link.hash || 'base'}`}>
                    <a
                      href={link.hash ? `${link.to}#${link.hash}` : link.to}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(link.to, link.hash);
                      }}
                      className="text-slate-300 hover:text-[#E0A82E] transition-colors inline-block"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter & Office */}
          <div className="lg:col-span-3 space-y-4">
            <NewsletterSignup
              heading={isHindi ? t('footer.newsletterHeading') : siteConfig.newsletterHeading}
            />

            <div className="pt-1 space-y-2 text-xs text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#E0A82E] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{siteConfig.officeAddress}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#E0A82E] shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
                  className="tabular-nums hover:text-[#E0A82E]"
                >
                  {siteConfig.contactPhone}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#E0A82E] shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="hover:text-[#E0A82E] truncate"
                >
                  {siteConfig.contactEmail}
                </a>
              </div>
              {(() => {
                const waUrl = buildWhatsAppUrl(
                  siteConfig.whatsappNumber || siteConfig.contactPhone,
                  'Hello TiyaSo Advisory Consultation, I would like to enquire about your consulting services.'
                );
                if (!waUrl) return null;
                return (
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-3.5 h-3.5 text-[#E0A82E] shrink-0" aria-hidden="true" />
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#E0A82E]"
                    >
                      {t('footer.whatsappDesk')}
                    </a>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        <div className="pt-5 sm:pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-[11px] sm:text-xs text-slate-400">
          <p>{siteConfig.copyrightText}</p>
          <nav
            aria-label="Legal policies and portal"
            className="flex flex-wrap items-center gap-x-3 gap-y-1"
          >
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy-policy');
              }}
              className="text-slate-300 hover:text-[#E0A82E] transition-colors"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <a
              href="/terms-and-conditions"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms-and-conditions');
              }}
              className="text-slate-300 hover:text-[#E0A82E] transition-colors"
            >
              Terms &amp; Conditions
            </a>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <a
              href="/admin"
              rel="nofollow"
              onMouseEnter={preloadAdminDashboard}
              onFocus={preloadAdminDashboard}
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="text-slate-300 hover:text-[#E0A82E] transition-colors"
            >
              {t('footer.adminPortal')}
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
