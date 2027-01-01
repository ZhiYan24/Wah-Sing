import { Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { LANGUAGES, useLanguage, type Language } from "@/lib/language";

const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  "zh-Hant": "繁體中文",
  "zh-Hans": "简体中文",
};

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handlePointerDown);
    }
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="rounded-full p-1"
        aria-label={t("language")}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Globe className="size-5" aria-hidden />
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-2 w-36 overflow-hidden rounded-lg border border-[#DDDDDD] bg-white py-1 text-[#252525] shadow-lg">
          {LANGUAGES.map((option) => {
            const selected = option === language;
            return (
              <button
                key={option}
                type="button"
                aria-current={selected ? "true" : undefined}
                className={`block w-full px-3 py-2 text-left text-sm ${
                  selected ? "bg-[#F5F5F5] font-medium text-[#A51F24]" : ""
                }`}
                onClick={() => {
                  setLanguage(option);
                  setOpen(false);
                }}
              >
                {LANGUAGE_LABELS[option]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
