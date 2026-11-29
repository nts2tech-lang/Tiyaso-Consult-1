import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { VerticalSlug } from '../types/advisory';
import {
  HERO_SLIDE_COPY,
  LANGUAGE_STORAGE_KEY,
  VERTICAL_COPY,
  applyLanguageToDocument,
  getNextLanguage,
  isValidLanguageCode,
  persistLanguagePreference,
  readStoredLanguage,
  resolveInitialLanguage,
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
  const [language, setLanguageState] = useState<LanguageCode>(() =>
    resolveInitialLanguage(readStoredLanguage())
  );

  useEffect(() => {
    applyLanguageToDocument(language);
  }, [language]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LANGUAGE_STORAGE_KEY) return;
      if (isValidLanguageCode(event.newValue)) {
        setLanguageState(event.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    persistLanguagePreference(next);
    applyLanguageToDocument(next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = getNextLanguage(prev);
      persistLanguagePreference(next);
      applyLanguageToDocument(next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(language, key, vars),
    [language]
  );

  const getVerticalCopy = useCallback(
    (slug: VerticalSlug) => VERTICAL_COPY[language][slug] ?? VERTICAL_COPY.en[slug],
    [language]
  );

  const getHeroSlideCopy = useCallback(
    (slideId: string) =>
      HERO_SLIDE_COPY[language][slideId] ?? HERO_SLIDE_COPY.en[slideId],
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isHindi: language === 'hi',
      setLanguage,
      toggleLanguage,
      t,
      getVerticalCopy,
      getHeroSlideCopy,
    }),
    [language, setLanguage, toggleLanguage, t, getVerticalCopy, getHeroSlideCopy]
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
