import React, { createContext, useContext, useState } from 'react';
import { AdminDict, adminEn } from './admin-en';
import { adminZh } from './admin-zh';

export type AdminLang = 'zh' | 'en';

const STORAGE_KEY = 'mpm_admin_lang';

function readInitialLang(): AdminLang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'zh';
}

interface AdminI18nContextValue {
  lang: AdminLang;
  setLang: (next: AdminLang) => void;
  t: AdminDict;
}

const AdminI18nContext = createContext<AdminI18nContextValue>({
  lang: 'zh',
  setLang: () => {},
  t: adminZh,
});

export const AdminI18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AdminLang>(readInitialLang);

  const setLang = (next: AdminLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <AdminI18nContext.Provider
      value={{
        lang,
        setLang,
        t: lang === 'zh' ? adminZh : adminEn,
      }}
    >
      {children}
    </AdminI18nContext.Provider>
  );
};

export function useAdminI18n(): AdminI18nContextValue {
  return useContext(AdminI18nContext);
}

export const AdminLangToggle: React.FC = () => {
  const { lang, setLang } = useAdminI18n();

  return (
    <div
      role="group"
      aria-label="后台语言切换 / Admin Language Switcher"
      className="inline-flex items-center rounded-lg border border-[#D4AF37]/35 bg-[#16191D] p-0.5 text-[11px] font-bold"
    >
      <button
        type="button"
        onClick={() => setLang('zh')}
        className={`rounded-md px-2.5 py-1 transition ${
          lang === 'zh'
            ? 'bg-gradient-to-r from-[#DFBD69] to-[#B8860B] text-[#0B0D0E] shadow-sm'
            : 'text-zinc-300 hover:text-white'
        }`}
      >
        中
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-md px-2.5 py-1 transition ${
          lang === 'en'
            ? 'bg-gradient-to-r from-[#DFBD69] to-[#B8860B] text-[#0B0D0E] shadow-sm'
            : 'text-zinc-300 hover:text-white'
        }`}
      >
        EN
      </button>
    </div>
  );
};
