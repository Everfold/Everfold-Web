<script lang="ts">
  import { Menu } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { HealthCheckResult } from "#lib/agent/client";
  import { Button } from "#lib/components/ui/button";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { i18n, t, type LocalePreference } from "#lib/i18n/index.svelte";
  import { theme, type ThemePreference } from "#lib/theme.svelte";

  const store = getWorkspaceContext();

  let backendMode = $state<"demo" | "remote">(store.config.mode);
  let baseUrl = $state(store.config.baseUrl);
  let healthResult = $state<HealthCheckResult | null>(null);
  let checking = $state(false);
  let savedTip = $state(false);

  let languageOptions = $derived<{ value: LocalePreference; label: string; hint: string }[]>([
    {
      value: "system",
      label: t("settings.languageSystem"),
      hint: t("settings.languageSystemHint", {
        locale: i18n.resolvedLocale === "zh-CN" ? "简体中文" : "English",
      }),
    },
    {
      value: "zh-CN",
      label: t("settings.languageZh"),
      hint: t("settings.languageZhHint"),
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

  async function saveAndTest(e: SubmitEvent) {
    e.preventDefault();
    checking = true;
    savedTip = false;
    try {
      await store.updateConfig({
        mode: backendMode,
        baseUrl: baseUrl.trim() || "/api/v1",
      });
      healthResult = await store.checkHealth();
      savedTip = true;
    } finally {
      checking = false;
    }
  }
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
    <div class="mx-auto max-w-3xl space-y-8">
      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">{t("settings.languageTitle")}</h2>
        <p class="mt-1 text-sm text-ink-muted">{t("settings.languageDesc")}</p>

        <fieldset class="mt-4 grid gap-2.5 sm:grid-cols-3" aria-label={t("settings.languageTitle")}>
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

      <section class="rounded-xl border border-border bg-surface p-5">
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
      </section>

      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">{t("settings.backendTitle")}</h2>
        <p class="mt-1 text-sm text-ink-muted">{t("settings.backendDesc")}</p>

        <form onsubmit={saveAndTest} class="mt-4 space-y-4">
          <fieldset class="grid gap-2.5 sm:grid-cols-2" aria-label={t("settings.backendTitle")}>
            <legend class="sr-only">{t("settings.backendTitle")}</legend>
            <label
              class={[
                "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                backendMode === "demo"
                  ? "border-brand bg-brand-soft"
                  : "border-border bg-canvas/50 hover:border-border-strong",
              ]}
            >
              <input
                type="radio"
                name="backend-mode"
                value="demo"
                checked={backendMode === "demo"}
                onchange={() => {
                  backendMode = "demo";
                }}
                class="sr-only"
              />
              <span class="text-sm font-medium text-ink">{t("settings.modeDemo")}</span>
              <span class="mt-1 text-[13px] text-ink-muted">{t("settings.modeDemoDesc")}</span>
            </label>

            <label
              class={[
                "flex cursor-pointer flex-col rounded-lg border p-3 transition-colors",
                backendMode === "remote"
                  ? "border-brand bg-brand-soft"
                  : "border-border bg-canvas/50 hover:border-border-strong",
              ]}
            >
              <input
                type="radio"
                name="backend-mode"
                value="remote"
                checked={backendMode === "remote"}
                onchange={() => {
                  backendMode = "remote";
                }}
                class="sr-only"
              />
              <span class="text-sm font-medium text-ink">{t("settings.modeRemote")}</span>
              <span class="mt-1 text-[13px] text-ink-muted">{t("settings.modeRemoteDesc")}</span>
            </label>
          </fieldset>

          <div>
            <label for="backend-base-url" class="block text-sm font-medium text-ink">
              {t("settings.baseUrlLabel")}
            </label>
            <input
              id="backend-base-url"
              type="text"
              bind:value={baseUrl}
              placeholder="/api/v1"
              class="mt-1.5 w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-base text-ink focus:border-brand focus:outline-none sm:text-sm"
            />
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="default" disabled={checking}>
              {checking ? t("settings.testing") : t("settings.saveAndTest")}
            </Button>

            {#if healthResult}
              <StatusDot
                status={healthResult.ok ? "success" : "error"}
                showLabel
                label={`${healthResult.message} (${healthResult.latencyMs}ms)`}
              />
            {:else if savedTip}
              <span class="text-[13px] text-ink-muted">{t("settings.configSaved")}</span>
            {/if}
          </div>
        </form>

        <div class="mt-5 border-t border-border pt-4">
          <h3 class="text-sm font-semibold text-ink">{t("settings.contractTitle")}</h3>
          <div class="mt-2 overflow-x-auto rounded-lg border border-border bg-code">
            <table class="w-full border-collapse text-left text-[13px]">
              <tbody class="divide-y divide-border font-mono">
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap text-brand">GET</td>
                  <td class="px-3 py-2 whitespace-nowrap text-ink">/agents, /health</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">{t("settings.contractAgents")}</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap text-brand">POST</td>
                  <td class="px-3 py-2 whitespace-nowrap text-ink">/threads/:id/runs</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">{t("settings.contractRuns")}</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap text-brand">GET</td>
                  <td class="px-3 py-2 whitespace-nowrap text-ink">/runs/:id/events?after_seq=0</td>
                  <td class="px-3 py-2 font-sans text-ink-muted">{t("settings.contractEvents")}</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap text-brand">POST</td>
                  <td class="px-3 py-2 whitespace-nowrap text-ink">
                    /approvals/:id, /runs/:id/cancel
                  </td>
                  <td class="px-3 py-2 font-sans text-ink-muted">
                    {t("settings.contractApprovals")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="text-base font-semibold text-ink">{t("settings.localDataTitle")}</h2>
        <p class="mt-1 text-sm text-ink-muted">{t("settings.localDataDesc")}</p>
        <div class="mt-4">
          <Button variant="secondary" onclick={() => store.resetDemoData()}>
            {t("settings.resetDemo")}
          </Button>
        </div>
      </section>
    </div>
  </div>
</main>
