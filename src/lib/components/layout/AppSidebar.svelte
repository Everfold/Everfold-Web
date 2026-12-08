<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import {
    Activity,
    Archive,
    Ellipsis,
    Languages,
    Pencil,
    Pin,
    PinOff,
    Plus,
    Search,
    Server,
    Settings,
    Trash2,
    X,
  } from "@lucide/svelte";
  import { loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { SemanticStatus, Thread } from "#lib/agent/types";
  import SessionDialogs from "#lib/components/layout/SessionDialogs.svelte";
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

  let openMenuThreadId = $state<string | null>(null);
  let renameTarget = $state<Thread | null>(null);
  let deleteTarget = $state<Thread | null>(null);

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

  let activeThreads = $derived(
    [...store.threads]
      .filter((item) => !item.isArchived)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );
  let pinnedThreads = $derived(activeThreads.filter((item) => item.isPinned));
  let recentThreads = $derived(activeThreads.filter((item) => !item.isPinned));
  let currentPath = $derived(page.url.pathname);

  function handleWindowClick() {
    if (openMenuThreadId !== null) {
      openMenuThreadId = null;
    }
  }
</script>

<svelte:window onclick={handleWindowClick} />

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

  <div class="space-y-2 p-3">
    <div class="flex items-center gap-2">
      <a
        href={resolve("/search")}
        onclick={onCloseMobile}
        class={[
          "flex min-h-10 flex-1 items-center justify-between rounded-lg border px-2.5 text-sm transition-colors",
          currentPath === resolve("/search")
            ? "border-brand bg-brand-soft text-ink"
            : "border-border bg-subtle/50 text-ink-muted hover:border-border-strong hover:text-ink",
        ]}
      >
        <span class="flex items-center gap-2">
          <Search class="h-3.5 w-3.5 shrink-0" />
          <span>{t("sidebar.searchSessions")}</span>
        </span>
        <kbd
          class="hidden rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-muted lg:inline-block"
        >
          {t("sidebar.searchShortcut")}
        </kbd>
      </a>

      <Button
        variant="default"
        size="icon"
        aria-label={t("sidebar.newThread")}
        title={t("sidebar.newThread")}
        class="h-10 w-10 shrink-0"
        onclick={() => {
          onNewThread();
          onCloseMobile?.();
        }}
      >
        <Plus class="h-4 w-4" />
      </Button>
    </div>
  </div>

  {#snippet threadRow(thread: Thread)}
    {@const href = resolve("/c/[threadId]", { threadId: thread.id })}
    {@const active = currentPath === href}
    {@const status = getThreadStatus(thread)}
    {@const menuOpen = openMenuThreadId === thread.id}
    <li
      class={[
        "group relative flex items-center gap-1 rounded-lg pr-1 transition-colors",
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
        onclick={(event) => {
          event.stopPropagation();
          openMenuThreadId = menuOpen ? null : thread.id;
        }}
        aria-label={t("sidebar.threadActions", { title: thread.title })}
        aria-expanded={menuOpen}
        class="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded text-ink-muted opacity-100 transition-opacity hover:bg-surface hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-brand lg:h-7 lg:w-7 lg:[@media(hover:hover)]:opacity-0 lg:[@media(hover:hover)]:group-hover:opacity-100"
      >
        <Ellipsis class="h-4 w-4" />
      </button>

      {#if menuOpen}
        <div
          role="menu"
          tabindex="-1"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => {
            if (e.key === "Escape") openMenuThreadId = null;
          }}
          class="absolute top-full right-1 z-50 mt-1 w-40 rounded-xl border border-border bg-elevated p-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onclick={() => {
              store.setThreadPinned(thread.id, !thread.isPinned);
              openMenuThreadId = null;
            }}
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-subtle"
          >
            {#if thread.isPinned}
              <PinOff class="h-3.5 w-3.5 text-ink-muted" />
              <span>{t("sidebar.unpinThread")}</span>
            {:else}
              <Pin class="h-3.5 w-3.5 text-ink-muted" />
              <span>{t("sidebar.pinThread")}</span>
            {/if}
          </button>

          <button
            type="button"
            role="menuitem"
            onclick={() => {
              renameTarget = thread;
              openMenuThreadId = null;
            }}
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-subtle"
          >
            <Pencil class="h-3.5 w-3.5 text-ink-muted" />
            <span>{t("sidebar.renameThread")}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onclick={() => {
              store.setThreadArchived(thread.id, true);
              openMenuThreadId = null;
            }}
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-subtle"
          >
            <Archive class="h-3.5 w-3.5 text-ink-muted" />
            <span>{t("sidebar.archiveThread")}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onclick={() => {
              deleteTarget = thread;
              openMenuThreadId = null;
            }}
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-status-danger hover:bg-status-danger/10"
          >
            <Trash2 class="h-3.5 w-3.5" />
            <span>{t("sidebar.deleteThread")}</span>
          </button>
        </div>
      {/if}
    </li>
  {/snippet}

  <div class="flex-1 overflow-y-auto px-2 pb-3">
    {#if pinnedThreads.length > 0}
      <div class="px-2 py-1.5 text-[13px] font-medium text-ink-muted">
        {t("sidebar.pinnedThreads")}
      </div>
      <ul class="mb-2 space-y-0.5">
        {#each pinnedThreads as thread (thread.id)}
          {@render threadRow(thread)}
        {/each}
      </ul>
    {/if}

    <div class="px-2 py-1.5 text-[13px] font-medium text-ink-muted">
      {t("sidebar.recentThreads")}
    </div>

    {#if activeThreads.length === 0}
      <p class="px-2 py-4 text-[13px] text-ink-muted">{t("sidebar.emptyThreads")}</p>
    {:else}
      <ul class="space-y-0.5">
        {#each recentThreads as thread (thread.id)}
          {@render threadRow(thread)}
        {/each}
      </ul>
    {/if}

    {#if store.archivedCount > 0}
      <div class="mt-3 border-t border-border/70 pt-2">
        <a
          href={resolve("/archived")}
          onclick={onCloseMobile}
          class={[
            "flex min-h-11 items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:min-h-0",
            currentPath === resolve("/archived")
              ? "bg-subtle text-ink"
              : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
          ]}
        >
          <span class="flex items-center gap-2">
            <Archive class="h-4 w-4 shrink-0" />
            <span>{t("sidebar.archivedThreads")}</span>
          </span>
          <span class="text-[12px] text-ink-muted tabular-nums">{store.archivedCount}</span>
        </a>
      </div>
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

<SessionDialogs
  {renameTarget}
  {deleteTarget}
  onCloseRename={() => {
    renameTarget = null;
  }}
  onConfirmRename={(newTitle: string) => {
    if (renameTarget) {
      store.renameThread(renameTarget.id, newTitle);
      renameTarget = null;
    }
  }}
  onCloseDelete={() => {
    deleteTarget = null;
  }}
  onConfirmDelete={() => {
    if (deleteTarget) {
      store.deleteThread(deleteTarget.id);
      deleteTarget = null;
    }
  }}
/>
