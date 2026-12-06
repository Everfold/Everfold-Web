import { en } from "./messages/en";
import { zhCN, type MessageKey } from "./messages/zh-CN";

export type Locale = "zh-CN" | "en";
export type LocalePreference = "system" | Locale;
export type { MessageKey };

const STORAGE_KEY = "everfold:locale";

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  "zh-CN": zhCN,
  en,
};

export function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return "zh-CN";
  const lang = (navigator.language || "").toLowerCase();
  if (lang.startsWith("en")) return "en";
  return "zh-CN";
}

function readStoredPreference(): LocalePreference {
  try {
    if (typeof localStorage === "undefined") return "system";
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "zh-CN" || value === "en") {
      return value;
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return "system";
}

function syncDocumentLang(locale: Locale): void {
  if (typeof document === "undefined" || !document.documentElement) return;
  document.documentElement.lang = locale;
}

export class LocaleController {
  preference = $state<LocalePreference>(readStoredPreference());
  #browserLocale = $state<Locale>(detectBrowserLocale());

  resolvedLocale = $derived<Locale>(
    this.preference === "system" ? this.#browserLocale : this.preference,
  );

  constructor() {
    syncDocumentLang(this.resolvedLocale);

    if (typeof window !== "undefined") {
      const onLanguageChange = () => {
        this.#browserLocale = detectBrowserLocale();
        syncDocumentLang(this.resolvedLocale);
      };
      window.addEventListener("languagechange", onLanguageChange);

      const onStorage = (event: StorageEvent) => {
        if (event.key !== STORAGE_KEY) return;
        const next: LocalePreference =
          event.newValue === "zh-CN" || event.newValue === "en" ? event.newValue : "system";
        this.preference = next;
        syncDocumentLang(this.resolvedLocale);
      };
      window.addEventListener("storage", onStorage);
    }
  }

  setPreference(next: LocalePreference): void {
    this.preference = next;
    try {
      if (typeof localStorage !== "undefined") {
        if (next === "system") {
          localStorage.removeItem(STORAGE_KEY);
        } else {
          localStorage.setItem(STORAGE_KEY, next);
        }
      }
    } catch {
      // Ignore storage write errors
    }
    syncDocumentLang(this.resolvedLocale);
  }

  toggleLocale(): void {
    this.setPreference(this.resolvedLocale === "zh-CN" ? "en" : "zh-CN");
  }

  t(key: MessageKey, params?: Record<string, string | number>): string {
    let text = dictionaries[this.resolvedLocale][key];
    if (!params) return text;
    for (const [paramKey, paramValue] of Object.entries(params)) {
      text = text.replaceAll(`{${paramKey}}`, String(paramValue));
    }
    return text;
  }
}

export const i18n = new LocaleController();

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  return i18n.t(key, params);
}
