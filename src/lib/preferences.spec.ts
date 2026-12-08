import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES, PreferencesController } from "./preferences.svelte";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe("PreferencesController", () => {
  let dataset: Record<string, string>;
  let storage: Storage;

  beforeEach(() => {
    dataset = {};
    storage = createMemoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("document", {
      documentElement: {
        dataset,
      },
    });
    vi.stubGlobal("window", {
      addEventListener: () => {},
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads defaults, updates DOM dataset attributes, persists, and resets", () => {
    const controller = new PreferencesController();
    expect(controller.chatTextSize).toBe(DEFAULT_PREFERENCES.chatTextSize);
    expect(controller.animationSpeed).toBe("default");
    expect(controller.expandRunningActionTraces).toBe(true);
    expect(controller.expandCompletedActionTraces).toBe(false);
    expect(dataset.textSize).toBe("medium");
    expect(dataset.motionSpeed).toBe("default");

    controller.update({
      chatTextSize: "large",
      animationSpeed: "fast",
      autoCollapseLongMessages: false,
      expandCompletedActionTraces: true,
    });

    expect(dataset.textSize).toBe("large");
    expect(dataset.motionSpeed).toBe("fast");
    expect(controller.autoCollapseLongMessages).toBe(false);
    expect(controller.expandCompletedActionTraces).toBe(true);

    const reloaded = new PreferencesController();
    expect(reloaded.chatTextSize).toBe("large");
    expect(reloaded.animationSpeed).toBe("fast");

    reloaded.reset();
    expect(reloaded.chatTextSize).toBe("medium");
    expect(dataset.motionSpeed).toBe("default");
    expect(storage.getItem("everfold:prefs")).toBeNull();
  });
});
