import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleController, detectBrowserLocale } from "./index.svelte";
import { en } from "./messages/en";
import { zhCN, type MessageKey } from "./messages/zh-CN";
import { zhHant } from "./messages/zh-Hant";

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

describe("i18n catalogs & LocaleController", () => {
  let storage: Storage;
  let docLang = "zh-CN";

  beforeEach(() => {
    docLang = "zh-CN";
    storage = createMemoryStorage();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("navigator", { language: "en-US" });
    vi.stubGlobal("document", {
      documentElement: {
        get lang() {
          return docLang;
        },
        set lang(value: string) {
          docLang = value;
        },
      },
    });
    vi.stubGlobal("window", {
      addEventListener: () => {},
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps zh-CN, zh-Hant, and en dictionaries complete with non-empty strings", () => {
    const zhKeys = Object.keys(zhCN) as MessageKey[];
    const zhHantKeys = Object.keys(zhHant) as MessageKey[];
    const enKeys = Object.keys(en) as MessageKey[];

    expect(zhHantKeys.sort()).toEqual([...zhKeys].sort());
    expect(enKeys.sort()).toEqual([...zhKeys].sort());
    for (const key of zhKeys) {
      expect(zhCN[key].trim().length).toBeGreaterThan(0);
      expect(zhHant[key].trim().length).toBeGreaterThan(0);
      expect(en[key].trim().length).toBeGreaterThan(0);
    }
  });

  it("detects zh-TW/zh-HK as zh-Hant and cycles 3-way locale switching cleanly", () => {
    vi.stubGlobal("navigator", { language: "zh-TW" });
    expect(detectBrowserLocale()).toBe("zh-Hant");

    vi.stubGlobal("navigator", { language: "en-US" });
    const controller = new LocaleController();
    expect(controller.preference).toBe("system");
    expect(controller.resolvedLocale).toBe("en");
    expect(docLang).toBe("en");
    expect(controller.t("chat.reasoningDone", { seconds: "1.40" })).toBe("Reasoned for 1.40s");

    controller.setPreference("zh-CN");
    expect(storage.getItem("everfold:locale")).toBe("zh-CN");
    expect(docLang).toBe("zh-CN");
    expect(controller.t("chat.reasoningDone", { seconds: "1.40" })).toBe("已完成推理 (1.40s)");

    controller.toggleLocale();
    expect(controller.resolvedLocale).toBe("zh-Hant");
    expect(storage.getItem("everfold:locale")).toBe("zh-Hant");
    expect(docLang).toBe("zh-Hant");

    controller.toggleLocale();
    expect(controller.resolvedLocale).toBe("en");
    expect(storage.getItem("everfold:locale")).toBe("en");
    expect(docLang).toBe("en");

    controller.toggleLocale();
    expect(controller.resolvedLocale).toBe("zh-CN");

    controller.setPreference("system");
    expect(storage.getItem("everfold:locale")).toBeNull();
    expect(controller.resolvedLocale).toBe("en");
  });
});
