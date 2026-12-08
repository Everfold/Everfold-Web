<script lang="ts">
  import { resolve } from "$app/paths";
  import { Archive, Check, ChevronRight, Menu } from "@lucide/svelte";
  import { RadioGroup, Separator } from "bits-ui";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import { Button } from "#lib/components/ui/button";
  import { Switch } from "#lib/components/ui/switch";
  import { i18n, t, type LocalePreference } from "#lib/i18n/index.svelte";
  import { preferences, type AnimationSpeed, type ChatTextSize } from "#lib/preferences.svelte";
  import { theme, type ThemePreference } from "#lib/theme.svelte";

  const store = getWorkspaceContext();
  const uid = $props.id();

  const collapseSwitchId = `${uid}-auto-collapse`;
  const runningTraceSwitchId = `${uid}-expand-running`;
  const completedTraceSwitchId = `${uid}-expand-completed`;

  let detectedLocaleName = $derived(
    i18n.resolvedLocale === "zh-CN"
      ? "简体中文"
      : i18n.resolvedLocale === "zh-Hant"
        ? "繁體中文"
        : "English",
  );

  let languageOptions = $derived<{ value: LocalePreference; label: string; hint?: string }[]>([
    {
      value: "system",
      label: t("settings.languageSystem"),
      hint: detectedLocaleName,
    },
    {
      value: "zh-CN",
      label: t("settings.languageZhHans"),
    },
    {
      value: "zh-Hant",
      label: t("settings.languageZhHant"),
    },
    {
      value: "en",
      label: t("settings.languageEn"),
    },
  ]);

  let themeOptions = $derived<{ value: ThemePreference; label: string; hint?: string }[]>([
    {
      value: "system",
      label: t("settings.themeSystem"),
      hint: theme.resolvedScheme === "dark" ? t("settings.schemeDark") : t("settings.schemeLight"),
    },
    {
      value: "light",
      label: t("settings.themeLight"),
    },
    {
      value: "dark",
      label: t("settings.themeDark"),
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
    class="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:h-13"
  >
    <button
      type="button"
      onclick={() => {
        store.mobileSidebarOpen = true;
      }}
      class="-ml-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
      aria-label={t("home.openNav")}
    >
      <Menu class="h-4 w-4" />
    </button>
    <h1 class="text-sm font-semibold text-ink">{t("settings.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-3xl space-y-5">
      <section class="rounded-xl border border-border bg-surface p-5 shadow-card">
        <h2 class="text-base font-semibold text-ink">{t("settings.languageTitle")}</h2>

        <RadioGroup.Root
          value={i18n.preference}
          onValueChange={(next: string) => i18n.setPreference(next as LocalePreference)}
          aria-label={t("settings.languageTitle")}
          class="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {#each languageOptions as opt (opt.value)}
            <RadioGroup.Item
              value={opt.value}
              class="flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] data-[state=checked]:border-border-strong data-[state=checked]:bg-subtle/70 data-[state=checked]:shadow-mini data-[state=unchecked]:border-border data-[state=unchecked]:bg-canvas/50 data-[state=unchecked]:hover:border-border-strong data-[state=unchecked]:hover:bg-surface"
            >
              {#snippet children({ checked }: { checked: boolean })}
                <div class="min-w-0">
                  <div class="text-sm font-medium text-ink">{opt.label}</div>
                  {#if opt.hint}
                    <div class="mt-0.5 text-[12px] text-ink-muted">{opt.hint}</div>
                  {/if}
                </div>
                {#if checked}
                  <Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
                {/if}
              {/snippet}
            </RadioGroup.Item>
          {/each}
        </RadioGroup.Root>
      </section>

      <section class="space-y-5 rounded-xl border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 class="text-base font-semibold text-ink">{t("settings.themeTitle")}</h2>

          <RadioGroup.Root
            value={theme.preference}
            onValueChange={(next: string) => theme.setPreference(next as ThemePreference)}
            aria-label={t("settings.themeTitle")}
            class="mt-4 grid gap-2.5 sm:grid-cols-3"
          >
            {#each themeOptions as opt (opt.value)}
              <RadioGroup.Item
                value={opt.value}
                class="flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] data-[state=checked]:border-border-strong data-[state=checked]:bg-subtle/70 data-[state=checked]:shadow-mini data-[state=unchecked]:border-border data-[state=unchecked]:bg-canvas/50 data-[state=unchecked]:hover:border-border-strong data-[state=unchecked]:hover:bg-surface"
              >
                {#snippet children({ checked }: { checked: boolean })}
                  <div class="min-w-0">
                    <div class="text-sm font-medium text-ink">{opt.label}</div>
                    {#if opt.hint}
                      <div class="mt-0.5 text-[12px] text-ink-muted">{opt.hint}</div>
                    {/if}
                  </div>
                  {#if checked}
                    <Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
                  {/if}
                {/snippet}
              </RadioGroup.Item>
            {/each}
          </RadioGroup.Root>
        </div>

        <Separator.Root class="h-px bg-border" />

        <div>
          <h3 class="text-sm font-semibold text-ink">{t("settings.motionTitle")}</h3>

          <RadioGroup.Root
            value={preferences.animationSpeed}
            onValueChange={(next: string) =>
              preferences.update({ animationSpeed: next as AnimationSpeed })}
            aria-label={t("settings.motionTitle")}
            class="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-subtle p-1 shadow-mini-inset sm:grid-cols-4"
          >
            {#each motionOptions as opt (opt.value)}
              <RadioGroup.Item
                value={opt.value}
                class="flex min-h-9 cursor-pointer items-center justify-center rounded-[8px] px-3 py-1.5 text-sm font-medium text-ink-muted transition-all outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-mini"
              >
                {opt.label}
              </RadioGroup.Item>
            {/each}
          </RadioGroup.Root>
        </div>
      </section>

      <section class="space-y-5 rounded-xl border border-border bg-surface p-5 shadow-card">
        <h2 class="text-base font-semibold text-ink">{t("settings.sessionsTitle")}</h2>

        <Separator.Root class="h-px bg-border" />

        <div class="space-y-3">
          <div class="text-sm font-medium text-ink">{t("settings.textSizeTitle")}</div>

          <RadioGroup.Root
            value={preferences.chatTextSize}
            onValueChange={(next: string) =>
              preferences.update({ chatTextSize: next as ChatTextSize })}
            aria-label={t("settings.textSizeTitle")}
            class="grid grid-cols-2 gap-1 rounded-xl bg-subtle p-1 shadow-mini-inset sm:grid-cols-4"
          >
            {#each textSizeOptions as opt (opt.value)}
              <RadioGroup.Item
                value={opt.value}
                class="flex min-h-9 cursor-pointer items-center justify-center rounded-[8px] px-3 py-1.5 text-sm font-medium text-ink-muted transition-all outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-mini"
              >
                {opt.label}
              </RadioGroup.Item>
            {/each}
          </RadioGroup.Root>

          <div
            class="rounded-xl border border-border bg-canvas/70 px-3.5 py-2.5 text-ink-muted shadow-mini-inset"
          >
            <p class="chat-scaled-text leading-relaxed">{t("settings.textSizePreview")}</p>
          </div>
        </div>

        <div class="divide-y divide-border rounded-xl border border-border bg-canvas/40">
          <div class="flex items-center justify-between gap-4 px-4 py-3.5">
            <label for={collapseSwitchId} class="cursor-pointer text-sm font-medium text-ink">
              {t("settings.autoCollapseTitle")}
            </label>
            <Switch
              id={collapseSwitchId}
              checked={preferences.autoCollapseLongMessages}
              onCheckedChange={(checked: boolean) =>
                preferences.update({ autoCollapseLongMessages: checked })}
            />
          </div>

          <div class="flex items-center justify-between gap-4 px-4 py-3.5">
            <label for={runningTraceSwitchId} class="cursor-pointer text-sm font-medium text-ink">
              {t("settings.expandRunningTitle")}
            </label>
            <Switch
              id={runningTraceSwitchId}
              checked={preferences.expandRunningActionTraces}
              onCheckedChange={(checked: boolean) =>
                preferences.update({ expandRunningActionTraces: checked })}
            />
          </div>

          <div class="flex items-center justify-between gap-4 px-4 py-3.5">
            <label for={completedTraceSwitchId} class="cursor-pointer text-sm font-medium text-ink">
              {t("settings.expandCompletedTitle")}
            </label>
            <Switch
              id={completedTraceSwitchId}
              checked={preferences.expandCompletedActionTraces}
              onCheckedChange={(checked: boolean) =>
                preferences.update({ expandCompletedActionTraces: checked })}
            />
          </div>
        </div>

        <a
          href={resolve("/archived")}
          class="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-canvas/60 px-4 py-3 shadow-mini transition-all hover:border-border-strong hover:bg-surface"
        >
          <div class="flex items-center gap-3">
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink"
            >
              <Archive class="h-4 w-4" />
            </span>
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

      <section class="rounded-xl border border-border bg-surface p-5 shadow-card">
        <h2 class="text-base font-semibold text-ink">{t("settings.aboutTitle")}</h2>

        <dl
          class="mt-4 divide-y divide-border rounded-xl border border-border bg-canvas/50 text-[13px]"
        >
          <div class="flex items-center justify-between gap-3 px-4 py-2.5">
            <dt class="text-ink-muted">{t("settings.aboutVersionLabel")}</dt>
            <dd class="font-mono text-ink">0.2.0</dd>
          </div>
          <div class="flex items-center justify-between gap-3 px-4 py-2.5">
            <dt class="text-ink-muted">{t("settings.aboutHostingLabel")}</dt>
            <dd class="font-mono text-ink">{t("settings.aboutHostingValue")}</dd>
          </div>
          <div class="flex items-center justify-between gap-3 px-4 py-2.5">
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
