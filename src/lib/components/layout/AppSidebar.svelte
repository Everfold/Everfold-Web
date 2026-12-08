<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { Activity, Languages, Plus, Server, Settings, Trash2, X } from "@lucide/svelte";
  import { loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { SemanticStatus, Thread } from "#lib/agent/types";
  import { Button } from "#lib/components/ui/button";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { i18n, t } from "#lib/i18n/index.svelte";

  interface Props {
    mobileOpen?: boolean;
    onCloseMobile?: () => void;
    onNewThread: () => void;
  }

  let { mobileOpen = false, onCloseMobile, onNewThread }: Props = $props();
  const store = getWorkspaceContext();

  function getThreadStatus(thread: Thread): SemanticStatus | null {
    if (
      thread.activeRunId ||
      thread.loopState === "planning" ||
      thread.loopState === "executing_action" ||
      thread.loopState === "paused" ||
      thread.loopState === "awaiting_input"
    ) {
      return loopStateToSemanticStatus(thread.loopState);
    }
    const hasPending = thread.messages.some((m) =>
      m.blocks.some((b) => b.type === "approval" && b.status === "pending"),
    );
    return hasPending ? "waiting" : null;
  }

  let sortedThreads = $derived(
    [...store.threads]
      .filter((tItem) => !tItem.isArchived)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );

  let currentPath = $derived(page.url.pathname);
</script>

{#if mobileOpen}
  <button
    type="button"
    aria-label={t("sidebar.closeSidebar")}
    onclick={onCloseMobile}
    class="fixed inset-0 z-30 bg-black/40 lg:hidden"
  ></button>
{/if}

<aside
  class={[
    "fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col border-r border-border bg-surface transition-transform duration-200 lg:static lg:translate-x-0",
    mobileOpen ? "translate-x-0" : "-translate-x-full",
  ]}
  aria-label={t("sidebar.navLabel")}
>
  <div class="flex items-center justify-between border-b border-border px-4 py-3.5">
    <a
      href={resolve("/")}
      onclick={onCloseMobile}
      class="flex items-center gap-2.5 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <svg
        viewBox="0 0 24 24"
        class="h-6 w-6 shrink-0 text-brand"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
        <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
      </svg>
      <span class="text-base font-semibold tracking-tight">{t("app.brand")}</span>
    </a>

    <button
      type="button"
      onclick={onCloseMobile}
      class="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden lg:h-8 lg:w-8"
      aria-label={t("sidebar.collapseNav")}
    >
      <X class="h-4 w-4" />
    </button>
  </div>

  <div class="p-3">
    <Button
      variant="default"
      class="w-full justify-start"
      onclick={() => {
        onNewThread();
        onCloseMobile?.();
      }}
    >
      <Plus class="h-4 w-4" />
      <span>{t("sidebar.newThread")}</span>
    </Button>
  </div>

  <div class="flex-1 overflow-y-auto px-2 pb-3">
    <div class="px-2 py-1.5 text-[13px] font-medium text-ink-muted">
      {t("sidebar.recentThreads")}
    </div>

    {#if sortedThreads.length === 0}
      <p class="px-2 py-4 text-[13px] text-ink-muted">{t("sidebar.emptyThreads")}</p>
    {:else}
      <ul class="space-y-0.5">
        {#each sortedThreads as thread (thread.id)}
          {@const href = resolve("/c/[threadId]", { threadId: thread.id })}
          {@const active = currentPath === href}
          {@const status = getThreadStatus(thread)}
          <li
            class={[
              "group flex items-center gap-1 rounded-lg pr-1 transition-colors",
              active ? "bg-subtle text-ink" : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
            ]}
          >
            <a
              {href}
              onclick={onCloseMobile}
              class="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:min-h-0"
            >
              {#if status}
                <StatusDot {status} />
              {/if}
              <span class="truncate">{thread.title}</span>
            </a>

            <button
              type="button"
              onclick={() => store.deleteThread(thread.id)}
              aria-label={t("sidebar.deleteThread", { title: thread.title })}
              class="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded text-ink-muted opacity-100 transition-opacity hover:bg-surface hover:text-status-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-brand lg:h-7 lg:w-7 lg:[@media(hover:hover)]:opacity-0 lg:[@media(hover:hover)]:group-hover:opacity-100"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <nav
    class="border-t border-border p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]"
    aria-label={t("sidebar.systemNav")}
  >
    <a
      href={resolve("/nodes")}
      onclick={onCloseMobile}
      class={[
        "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:min-h-0",
        currentPath === resolve("/nodes")
          ? "bg-subtle text-ink"
          : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
      ]}
    >
      <Server class="h-4 w-4 shrink-0" />
      <span>{t("sidebar.nodes")}</span>
    </a>

    <a
      href={resolve("/runs")}
      onclick={onCloseMobile}
      class={[
        "flex min-h-11 items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:min-h-0",
        currentPath === resolve("/runs")
          ? "bg-subtle text-ink"
          : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
      ]}
    >
      <span class="flex items-center gap-2.5">
        <Activity class="h-4 w-4 shrink-0" />
        <span>{t("sidebar.runs")}</span>
      </span>
      {#if store.pendingApprovals.length > 0}
        <span
          class="inline-flex min-w-5 items-center justify-center rounded-full bg-status-waiting px-1.5 py-0.5 text-[12px] font-semibold text-white tabular-nums"
        >
          {store.pendingApprovals.length}
        </span>
      {/if}
    </a>

    <div class="flex items-center gap-1">
      <a
        href={resolve("/settings")}
        onclick={onCloseMobile}
        class={[
          "flex min-h-11 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:min-h-0",
          currentPath === resolve("/settings")
            ? "bg-subtle text-ink"
            : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
        ]}
      >
        <Settings class="h-4 w-4 shrink-0" />
        <span>{t("sidebar.settings")}</span>
      </a>

      <button
        type="button"
        onclick={() => i18n.toggleLocale()}
        aria-label={t("sidebar.switchLanguage")}
        title={t("sidebar.switchLanguage")}
        class="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-subtle/60 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand lg:h-8 lg:px-2"
      >
        <Languages class="h-3.5 w-3.5 shrink-0" />
        <span>
          {i18n.resolvedLocale === "zh-CN" ? "简" : i18n.resolvedLocale === "zh-Hant" ? "繁" : "EN"}
        </span>
      </button>
    </div>
  </nav>
</aside>
