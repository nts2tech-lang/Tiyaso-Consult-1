import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import type { VerticalSlug } from '../types/advisory';
import {
  HERO_SLIDE_COPY,
  LANGUAGE_STORAGE_KEY,
  VERTICAL_COPY,
  translate,
  type LanguageCode,
  type LocalizedHeroSlideCopy,
  type LocalizedVerticalCopy,
  type TranslationKey,
} from '../utils/i18n';

interface LanguageContextValue {
  language: LanguageCode;
  isHindi: boolean;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  getVerticalCopy: (slug: VerticalSlug) => LocalizedVerticalCopy;
  getHeroSlideCopy: (slideId: string) => LocalizedHeroSlideCopy | undefined;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = 'en-IN';
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(LANGUAGE_STORAGE_KEY);
      } catch {
        // Ignore storage errors in restricted environments
      }
    }
  }, []);

  const setLanguage = useCallback((_next: LanguageCode) => {
    // Translation disabled — site remains in English
  }, []);

  const toggleLanguage = useCallback(() => {
    // Translation disabled — site remains in English
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate('en', key, vars),
    []
  );

  const getVerticalCopy = useCallback(
    (slug: VerticalSlug) => VERTICAL_COPY.en[slug],
    []
  );

  const getHeroSlideCopy = useCallback(
    (slideId: string) => HERO_SLIDE_COPY.en[slideId],
    []
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language: 'en',
      isHindi: false,
      setLanguage,
      toggleLanguage,
      t,
      getVerticalCopy,
      getHeroSlideCopy,
    }),
    [setLanguage, toggleLanguage, t, getVerticalCopy, getHeroSlideCopy]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
