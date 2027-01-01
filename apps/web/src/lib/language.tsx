import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { uiText, type Language, type UiTextKey } from "@/lib/uiText";

export { LANGUAGES, type Language } from "@/lib/uiText";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: UiTextKey, vars?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t(key, vars) {
        let text: string = uiText[language][key];
        if (!vars) {
          return text;
        }
        for (const [name, value] of Object.entries(vars)) {
          text = text.replaceAll(`{${name}}`, String(value));
        }
        return text;
      },
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error("useLanguage must be used within LanguageProvider.");
  }
  return value;
}
