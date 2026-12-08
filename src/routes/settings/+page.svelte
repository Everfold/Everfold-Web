<script lang="ts">
  import { resolve } from "$app/paths";
  import { Archive, ChevronRight, Menu } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import { Button } from "#lib/components/ui/button";
  import { i18n, t, type LocalePreference } from "#lib/i18n/index.svelte";
  import { preferences, type AnimationSpeed, type ChatTextSize } from "#lib/preferences.svelte";
  import { theme, type ThemePreference } from "#lib/theme.svelte";

  const store = getWorkspaceContext();

  let detectedLocaleName = $derived(
    i18n.resolvedLocale === "zh-CN"
      ? "简体中文"
      : i18n.resolvedLocale === "zh-Hant"
        ? "繁體中文"
        : "English",
  );

  let languageOptions = $derived<{ value: LocalePreference; label: string; hint: string }[]>([
    {
      value: "system",
      label: t("settings.languageSystem"),
      hint: t("settings.languageSystemHint", { locale: detectedLocaleName }),
    },
    {
      value: "zh-CN",
      label: t("settings.languageZhHans"),
      hint: t("settings.languageZhHansHint"),
    },
    {
      value: "zh-Hant",
      label: t("settings.languageZhHant"),
      hint: t("settings.languageZhHantHint"),
    },
    {
      value: "en",
      label: t("settings.languageEn"),
      hint: t("settings.languageEnHint"),
    },
  ]);

  let themeOptions = $derived<{ value: ThemePreference; label: string; hint: string }[]>([
    {
      value: "system",
      label: t("settings.themeSystem"),
      hint: t("settings.themeSystemHint", {
        scheme:
          theme.resolvedScheme === "dark" ? t("settings.schemeDark") : t("settings.schemeLight"),
      }),
    },
    {
      value: "light",
      label: t("settings.themeLight"),
      hint: t("settings.themeLightHint"),
    },
    {
      value: "dark",
      label: t("settings.themeDark"),
      hint: t("settings.themeDarkHint"),
    },
  ]);

  let motionOptions = $derived<{ value: AnimationSpeed; label: string }[]>([
    { value: "default", label: t("settings.motionDefault") },
    { value: "fast", label: t("settings.motionFast") },
    { value: "slow", label: t("settings.motionSlow") },
    { value: "off", label: t("settings.motionOff") },
  ]);

  let textSizeOptions = $derived<{ value: ChatTextSize; label: string }[]>([
    { value: "small", label: t("settings.textSizeSmall") },
    { value: "medium", label: t("settings.textSizeMedium") },
    { value: "large", label: t("settings.textSizeLarge") },
    { value: "extra_large", label: t("settings.textSizeExtraLarge") },
  ]);
</script>

<main class="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
  <header
    class="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface/80 px-4 lg:h-13"
  >
    <button
      type="button"
      onclick={() => {
        store.mobileSidebarOpen = true;
      }}
      class="-ml-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
      aria-label={t("home.openNav")}
    >
      <Menu class="h-4 w-4" />
    </button>
    <h1 class="text-sm font-semibold text-ink">{t("settings.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-3xl space-y-6">
      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">{t("settings.languageTitle")}</h2>
        <p class="mt-1 text-sm text-ink-muted">{t("settings.languageDesc")}</p>

        <fieldset
          class="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
          aria-label={t("settings.languageTitle")}
        >
          <legend class="sr-only">{t("settings.languageTitle")}</legend>
          {#each languageOptions as opt (opt.value)}
            <label
              class={[
                "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                i18n.preference === opt.value
                  ? "border-brand bg-brand-soft"
                  : "border-border bg-canvas/50 hover:border-border-strong",
              ]}
            >
              <input
                type="radio"
                name="locale-preference"
                value={opt.value}
                checked={i18n.preference === opt.value}
                onchange={() => i18n.setPreference(opt.value)}
                class="sr-only"
              />
              <span class="text-sm font-medium text-ink">{opt.label}</span>
              <span class="mt-1 text-[13px] text-ink-muted">{opt.hint}</span>
            </label>
          {/each}
        </fieldset>
      </section>

      <section class="space-y-5 rounded-xl border border-border bg-surface p-5">
        <div>
          <h2 class="text-base font-semibold text-ink">{t("settings.themeTitle")}</h2>
          <p class="mt-1 text-sm text-ink-muted">{t("settings.themeDesc")}</p>

          <fieldset class="mt-4 grid gap-2.5 sm:grid-cols-3" aria-label={t("settings.themeTitle")}>
            <legend class="sr-only">{t("settings.themeTitle")}</legend>
            {#each themeOptions as opt (opt.value)}
              <label
                class={[
                  "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                  theme.preference === opt.value
                    ? "border-brand bg-brand-soft"
                    : "border-border bg-canvas/50 hover:border-border-strong",
                ]}
              >
                <input
                  type="radio"
                  name="theme-preference"
                  value={opt.value}
                  checked={theme.preference === opt.value}
                  onchange={() => theme.setPreference(opt.value)}
                  class="sr-only"
                />
                <span class="text-sm font-medium text-ink">{opt.label}</span>
                <span class="mt-1 text-[13px] text-ink-muted">{opt.hint}</span>
              </label>
            {/each}
          </fieldset>
        </div>

        <div class="border-t border-border pt-4">
          <h3 class="text-sm font-semibold text-ink">{t("settings.motionTitle")}</h3>
          <p class="mt-1 text-[13px] text-ink-muted">{t("settings.motionDesc")}</p>

          <fieldset
            class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
            aria-label={t("settings.motionTitle")}
          >
            <legend class="sr-only">{t("settings.motionTitle")}</legend>
            {#each motionOptions as opt (opt.value)}
              <label
                class={[
                  "flex min-h-10 cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                  preferences.animationSpeed === opt.value
                    ? "border-brand bg-brand-soft text-ink"
                    : "border-border bg-canvas/50 text-ink-muted hover:border-border-strong hover:text-ink",
                ]}
              >
                <input
                  type="radio"
                  name="motion-speed"
                  value={opt.value}
                  checked={preferences.animationSpeed === opt.value}
                  onchange={() => preferences.update({ animationSpeed: opt.value })}
                  class="sr-only"
                />
                <span>{opt.label}</span>
              </label>
            {/each}
          </fieldset>
        </div>
      </section>

      <section class="space-y-5 rounded-xl border border-border bg-surface p-5">
        <div>
          <h2 class="text-base font-semibold text-ink">{t("settings.sessionsTitle")}</h2>
          <p class="mt-1 text-sm text-ink-muted">{t("settings.sessionsDesc")}</p>
        </div>

        <div class="space-y-3 border-t border-border pt-4">
          <div class="text-sm font-medium text-ink">{t("settings.textSizeTitle")}</div>
          <fieldset
            class="grid grid-cols-2 gap-2 sm:grid-cols-4"
            aria-label={t("settings.textSizeTitle")}
          >
            <legend class="sr-only">{t("settings.textSizeTitle")}</legend>
            {#each textSizeOptions as opt (opt.value)}
              <label
                class={[
                  "flex min-h-10 cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                  preferences.chatTextSize === opt.value
                    ? "border-brand bg-brand-soft text-ink"
                    : "border-border bg-canvas/50 text-ink-muted hover:border-border-strong hover:text-ink",
                ]}
              >
                <input
                  type="radio"
                  name="chat-text-size"
                  value={opt.value}
                  checked={preferences.chatTextSize === opt.value}
                  onchange={() => preferences.update({ chatTextSize: opt.value })}
                  class="sr-only"
                />
                <span>{opt.label}</span>
              </label>
            {/each}
          </fieldset>

          <div class="rounded-lg border border-border bg-canvas/60 px-3.5 py-2.5 text-ink-muted">
            <p class="chat-scaled-text leading-relaxed">{t("settings.textSizePreview")}</p>
          </div>
        </div>

        <div class="divide-y divide-border rounded-xl border border-border">
          <label class="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
            <div>
              <div class="text-sm font-medium text-ink">{t("settings.autoCollapseTitle")}</div>
              <div class="mt-0.5 text-[13px] text-ink-muted">{t("settings.autoCollapseDesc")}</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.autoCollapseLongMessages}
              onchange={(e) =>
                preferences.update({ autoCollapseLongMessages: e.currentTarget.checked })}
              class="h-4 w-4 rounded border-border text-brand focus:ring-brand"
            />
          </label>

          <label class="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
            <div>
              <div class="text-sm font-medium text-ink">{t("settings.expandRunningTitle")}</div>
              <div class="mt-0.5 text-[13px] text-ink-muted">{t("settings.expandRunningDesc")}</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.expandRunningActionTraces}
              onchange={(e) =>
                preferences.update({ expandRunningActionTraces: e.currentTarget.checked })}
              class="h-4 w-4 rounded border-border text-brand focus:ring-brand"
            />
          </label>

          <label class="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
            <div>
              <div class="text-sm font-medium text-ink">{t("settings.expandCompletedTitle")}</div>
              <div class="mt-0.5 text-[13px] text-ink-muted">
                {t("settings.expandCompletedDesc")}
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.expandCompletedActionTraces}
              onchange={(e) =>
                preferences.update({ expandCompletedActionTraces: e.currentTarget.checked })}
              class="h-4 w-4 rounded border-border text-brand focus:ring-brand"
            />
          </label>
        </div>

        <a
          href={resolve("/archived")}
          class="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-canvas/50 px-4 py-3 transition-colors hover:border-border-strong hover:bg-subtle/60"
        >
          <div class="flex items-center gap-3">
            <Archive class="h-4 w-4 shrink-0 text-brand" />
            <div>
              <div class="text-sm font-medium text-ink">{t("settings.archivedEntryTitle")}</div>
              <div class="text-[13px] text-ink-muted">
                {store.archivedCount === 0
                  ? t("settings.archivedEntryEmpty")
                  : t("settings.archivedEntryCount", { count: store.archivedCount })}
              </div>
            </div>
          </div>
          <ChevronRight class="h-4 w-4 shrink-0 text-ink-muted" />
        </a>
      </section>

      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">{t("settings.aboutTitle")}</h2>
        <p class="mt-1 text-sm leading-relaxed text-ink-muted">{t("settings.aboutDesc")}</p>

        <dl
          class="mt-4 divide-y divide-border rounded-lg border border-border bg-canvas/50 text-[13px]"
        >
          <div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt class="text-ink-muted">{t("settings.aboutVersionLabel")}</dt>
            <dd class="font-mono text-ink">0.2.0</dd>
          </div>
          <div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt class="text-ink-muted">{t("settings.aboutHostingLabel")}</dt>
            <dd class="font-mono text-ink">{t("settings.aboutHostingValue")}</dd>
          </div>
          <div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <dt class="text-ink-muted">{t("settings.aboutLicenseLabel")}</dt>
            <dd class="font-mono text-ink">Apache 2.0</dd>
          </div>
        </dl>

        <div class="mt-4">
          <Button variant="secondary" onclick={() => store.resetDemoData()}>
            {t("settings.resetDemo")}
          </Button>
        </div>
      </section>
    </div>
  </div>
</main>
