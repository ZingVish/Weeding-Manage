'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Languages } from 'lucide-react';

export type Language = 'en' | 'hi';

interface LanguageContextValue {
  lang: Language;
  isHi: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  isHi: false,
  setLang: () => {},
  toggleLang: () => {},
});

const STORAGE_KEY = 'wedding_app_lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'hi' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  function setLang(next: Language) {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  function toggleLang() {
    setLang(lang === 'en' ? 'hi' : 'en');
  }

  return (
    <LanguageContext.Provider
      value={{ lang, isHi: lang === 'hi', setLang, toggleLang }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export function LanguageToggle({
  variant = 'hero',
}: {
  variant?: 'hero' | 'light';
}) {
  const { lang, setLang } = useLanguage();

  const wrapperClass =
    variant === 'hero'
      ? 'inline-flex items-center gap-0.5 border border-[#D4BA7A]/45 bg-[#0B221B]/75 p-0.5 backdrop-blur-sm'
      : 'inline-flex items-center gap-0.5 border border-[#927741]/35 bg-[#FDFBF4] p-0.5';

  return (
    <div
      role="group"
      aria-label="Language switch"
      className={wrapperClass}
    >
      <Languages
        className={`mx-1.5 h-3.5 w-3.5 ${
          variant === 'hero' ? 'text-[#D4BA7A]' : 'text-[#927741]'
        }`}
      />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition cursor-pointer ${
          lang === 'en'
            ? variant === 'hero'
              ? 'bg-[#D4BA7A] text-[#0B221B]'
              : 'bg-[#183D32] text-[#FDFBF4]'
            : variant === 'hero'
              ? 'text-[#EFE4BE]/80 hover:text-white'
              : 'text-[#3D3A34]/70 hover:text-[#183D32]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        className={`px-2 py-1 text-[10px] font-semibold tracking-wide transition cursor-pointer ${
          lang === 'hi'
            ? variant === 'hero'
              ? 'bg-[#D4BA7A] text-[#0B221B]'
              : 'bg-[#183D32] text-[#FDFBF4]'
            : variant === 'hero'
              ? 'text-[#EFE4BE]/80 hover:text-white'
              : 'text-[#3D3A34]/70 hover:text-[#183D32]'
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}
