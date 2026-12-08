export type ChatTextSize = "small" | "medium" | "large" | "extra_large";
export type AnimationSpeed = "default" | "fast" | "slow" | "off";

export interface AppPreferences {
  chatTextSize: ChatTextSize;
  animationSpeed: AnimationSpeed;
  autoCollapseLongMessages: boolean;
  expandRunningActionTraces: boolean;
  expandCompletedActionTraces: boolean;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  chatTextSize: "medium",
  animationSpeed: "default",
  autoCollapseLongMessages: true,
  expandRunningActionTraces: true,
  expandCompletedActionTraces: false,
};

const STORAGE_KEY = "everfold:prefs";

function isChatTextSize(value: unknown): value is ChatTextSize {
  return value === "small" || value === "medium" || value === "large" || value === "extra_large";
}

function isAnimationSpeed(value: unknown): value is AnimationSpeed {
  return value === "default" || value === "fast" || value === "slow" || value === "off";
}

function parseStoredPreferences(raw: string | null): AppPreferences {
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...DEFAULT_PREFERENCES };
    const record = parsed as Record<string, unknown>;
    return {
      chatTextSize: isChatTextSize(record.chatTextSize)
        ? record.chatTextSize
        : DEFAULT_PREFERENCES.chatTextSize,
      animationSpeed: isAnimationSpeed(record.animationSpeed)
        ? record.animationSpeed
        : DEFAULT_PREFERENCES.animationSpeed,
      autoCollapseLongMessages:
        typeof record.autoCollapseLongMessages === "boolean"
          ? record.autoCollapseLongMessages
          : DEFAULT_PREFERENCES.autoCollapseLongMessages,
      expandRunningActionTraces:
        typeof record.expandRunningActionTraces === "boolean"
          ? record.expandRunningActionTraces
          : DEFAULT_PREFERENCES.expandRunningActionTraces,
      expandCompletedActionTraces:
        typeof record.expandCompletedActionTraces === "boolean"
          ? record.expandCompletedActionTraces
          : DEFAULT_PREFERENCES.expandCompletedActionTraces,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

function syncDocumentAttributes(prefs: AppPreferences): void {
  if (typeof document === "undefined" || !document.documentElement) return;
  document.documentElement.dataset.textSize = prefs.chatTextSize;
  document.documentElement.dataset.motionSpeed = prefs.animationSpeed;
}

export class PreferencesController {
  #state = $state<AppPreferences>(this.#loadInitial());

  constructor() {
    syncDocumentAttributes(this.#state);

    if (typeof window !== "undefined") {
      window.addEventListener("storage", (event: StorageEvent) => {
        if (event.key !== STORAGE_KEY) return;
        this.#state = parseStoredPreferences(event.newValue);
        syncDocumentAttributes(this.#state);
      });
    }
  }

  #loadInitial(): AppPreferences {
    try {
      if (typeof localStorage !== "undefined") {
        return parseStoredPreferences(localStorage.getItem(STORAGE_KEY));
      }
    } catch {
      // Ignore storage read failure
    }
    return { ...DEFAULT_PREFERENCES };
  }

  get chatTextSize(): ChatTextSize {
    return this.#state.chatTextSize;
  }

  get animationSpeed(): AnimationSpeed {
    return this.#state.animationSpeed;
  }

  get autoCollapseLongMessages(): boolean {
    return this.#state.autoCollapseLongMessages;
  }

  get expandRunningActionTraces(): boolean {
    return this.#state.expandRunningActionTraces;
  }

  get expandCompletedActionTraces(): boolean {
    return this.#state.expandCompletedActionTraces;
  }

  update(patch: Partial<AppPreferences>): void {
    this.#state = { ...this.#state, ...patch };
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#state));
      }
    } catch {
      // Ignore storage write errors
    }
    syncDocumentAttributes(this.#state);
  }

  reset(): void {
    this.#state = { ...DEFAULT_PREFERENCES };
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage remove errors
    }
    syncDocumentAttributes(this.#state);
  }
}

export const preferences = new PreferencesController();
