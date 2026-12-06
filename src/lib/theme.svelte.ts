export type ThemePreference = "system" | "light" | "dark";
export type ResolvedScheme = "light" | "dark";

const STORAGE_KEY = "color-scheme";

function readStoredPreference(): ThemePreference {
  try {
    if (typeof localStorage === "undefined") return "system";
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark") {
      return value;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return "system";
}

function readSystemDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function syncMetaColorScheme(preference: ThemePreference): void {
  if (typeof document === "undefined") return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) return;
  const content = preference === "system" ? "light dark" : preference;
  meta.setAttribute("content", content);
}

export class ThemeController {
  preference = $state<ThemePreference>(readStoredPreference());
  #systemDark = $state<boolean>(readSystemDark());

  resolvedScheme = $derived<ResolvedScheme>(
    this.preference === "system" ? (this.#systemDark ? "dark" : "light") : this.preference,
  );

  constructor() {
    if (typeof window !== "undefined") {
      if (typeof window.matchMedia === "function") {
        const media = window.matchMedia("(prefers-color-scheme: dark)");
        this.#systemDark = media.matches;
        const onMediaChange = (event: MediaQueryListEvent) => {
          this.#systemDark = event.matches;
        };
        media.addEventListener("change", onMediaChange);
      }

      const onStorage = (event: StorageEvent) => {
        if (event.key !== STORAGE_KEY) return;
        const next =
          event.newValue === "light" || event.newValue === "dark" ? event.newValue : "system";
        this.preference = next;
        syncMetaColorScheme(next);
      };
      window.addEventListener("storage", onStorage);
    }
  }

  setPreference(next: ThemePreference): void {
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
    syncMetaColorScheme(next);
  }
}

export const theme = new ThemeController();
