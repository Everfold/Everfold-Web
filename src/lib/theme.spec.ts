import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeController } from "./theme.svelte";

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

describe("ThemeController", () => {
  let metaContent = "light dark";
  let storage: Storage;

  beforeEach(() => {
    metaContent = "light dark";
    storage = createMemoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("document", {
      querySelector: (selector: string) => {
        if (selector === 'meta[name="color-scheme"]') {
          return {
            setAttribute: (_name: string, val: string) => {
              metaContent = val;
            },
            getAttribute: () => metaContent,
          };
        }
        return null;
      },
    });
    vi.stubGlobal("window", {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
      }),
      addEventListener: () => {},
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults to system when localStorage is empty", () => {
    const controller = new ThemeController();
    expect(controller.preference).toBe("system");
    expect(controller.resolvedScheme).toBe("light");
  });

  it("persists dark and light overrides and clears storage when reverting to system", () => {
    const controller = new ThemeController();

    controller.setPreference("dark");
    expect(storage.getItem("color-scheme")).toBe("dark");
    expect(metaContent).toBe("dark");
    expect(controller.resolvedScheme).toBe("dark");

    controller.setPreference("light");
    expect(storage.getItem("color-scheme")).toBe("light");
    expect(metaContent).toBe("light");
    expect(controller.resolvedScheme).toBe("light");

    controller.setPreference("system");
    expect(storage.getItem("color-scheme")).toBeNull();
    expect(metaContent).toBe("light dark");
  });
});
