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
  import { DropdownMenu, Separator, Tooltip } from "bits-ui";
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
</script>

{#if mobileOpen}
  <button
    type="button"
    aria-label={t("sidebar.closeSidebar")}
    onclick={onCloseMobile}
    class="fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] lg:hidden"
  ></button>
{/if}

<aside
  class={[
    "fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col border-r border-border bg-sidebar transition-transform duration-200 lg:static lg:translate-x-0",
    mobileOpen ? "translate-x-0" : "-translate-x-full",
  ]}
  aria-label={t("sidebar.navLabel")}
>
  <div class="flex items-center justify-between px-4 py-3.5">
    <a
      href={resolve("/")}
      onclick={onCloseMobile}
      class="flex items-center gap-2.5 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        class="flex size-7 items-center justify-center rounded-[8px] border border-border bg-surface shadow-mini"
      >
        <svg
          viewBox="0 0 24 24"
          class="h-4 w-4 shrink-0 text-ink"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
          <path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" />
        </svg>
      </span>
      <span class="text-base font-semibold tracking-tight">{t("app.brand")}</span>
    </a>

    <button
      type="button"
      onclick={onCloseMobile}
      class="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-surface hover:text-ink lg:hidden lg:h-8 lg:w-8"
      aria-label={t("sidebar.collapseNav")}
    >
      <X class="h-4 w-4" />
    </button>
  </div>

  <Separator.Root class="h-px bg-border" />

  <div class="p-3">
    <div class="flex items-center gap-2">
      <a
        href={resolve("/search")}
        onclick={onCloseMobile}
        class={[
          "flex min-h-10 flex-1 items-center justify-between rounded-[9px] border px-2.5 text-sm shadow-mini transition-all sm:min-h-9",
          currentPath === resolve("/search")
            ? "border-border-strong bg-surface text-ink"
            : "border-border bg-surface/80 text-ink-muted hover:border-border-strong hover:bg-surface hover:text-ink",
        ]}
      >
        <span class="flex items-center gap-2">
          <Search class="h-3.5 w-3.5 shrink-0" />
          <span>{t("sidebar.searchSessions")}</span>
        </span>
        <kbd
          class="hidden rounded-md border border-border bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink-muted lg:inline-block"
        >
          {t("sidebar.searchShortcut")}
        </kbd>
      </a>

      <Tooltip.Root>
        <Tooltip.Trigger>
          {#snippet child({ props }: { props: Record<string, unknown> })}
            <Button
              {...props}
              variant="default"
              size="icon"
              aria-label={t("sidebar.newThread")}
              class="h-10 w-10 shrink-0 sm:h-9 sm:w-9"
              onclick={() => {
                onNewThread();
                onCloseMobile?.();
              }}
            >
              <Plus class="h-4 w-4" />
            </Button>
          {/snippet}
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            class="bits-popover z-50 rounded-lg border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-ink shadow-popover"
          >
            {t("sidebar.newThread")}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </div>
  </div>

  {#snippet threadRow(thread: Thread)}
    {@const href = resolve("/c/[threadId]", { threadId: thread.id })}
    {@const active = currentPath === href}
    {@const status = getThreadStatus(thread)}
    <li
      class={[
        "group relative flex items-center gap-1 rounded-[9px] border pr-1 transition-all",
        active
          ? "border-border bg-surface text-ink shadow-mini"
          : "border-transparent text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
      ]}
    >
      <a
        {href}
        onclick={onCloseMobile}
        class="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-0"
      >
        {#if status}
          <StatusDot {status} />
        {/if}
        <span class="truncate">{thread.title}</span>
      </a>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          aria-label={t("sidebar.threadActions", { title: thread.title })}
          class="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted opacity-100 transition-opacity hover:bg-subtle hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-subtle data-[state=open]:opacity-100 lg:h-7 lg:w-7 lg:[@media(hover:hover)]:opacity-0 lg:[@media(hover:hover)]:group-hover:opacity-100"
        >
          <Ellipsis class="h-4 w-4" />
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            sideOffset={6}
            align="end"
            class="bits-popover z-50 w-44 rounded-xl border border-border bg-elevated p-1 shadow-popover outline-none"
          >
            <DropdownMenu.Item
              onSelect={() => {
                store.setThreadPinned(thread.id, !thread.isPinned);
              }}
              class="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-ink outline-none select-none data-[highlighted]:bg-subtle"
            >
              {#if thread.isPinned}
                <PinOff class="h-3.5 w-3.5 text-ink-muted" />
                <span>{t("sidebar.unpinThread")}</span>
              {:else}
                <Pin class="h-3.5 w-3.5 text-ink-muted" />
                <span>{t("sidebar.pinThread")}</span>
              {/if}
            </DropdownMenu.Item>

            <DropdownMenu.Item
              onSelect={() => {
                renameTarget = thread;
              }}
              class="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-ink outline-none select-none data-[highlighted]:bg-subtle"
            >
              <Pencil class="h-3.5 w-3.5 text-ink-muted" />
              <span>{t("sidebar.renameThread")}</span>
            </DropdownMenu.Item>

            <DropdownMenu.Item
              onSelect={() => {
                store.setThreadArchived(thread.id, true);
              }}
              class="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-ink outline-none select-none data-[highlighted]:bg-subtle"
            >
              <Archive class="h-3.5 w-3.5 text-ink-muted" />
              <span>{t("sidebar.archiveThread")}</span>
            </DropdownMenu.Item>

            <DropdownMenu.Separator class="my-1 h-px bg-border" />

            <DropdownMenu.Item
              onSelect={() => {
                deleteTarget = thread;
              }}
              class="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-status-danger outline-none select-none data-[highlighted]:bg-status-danger/10"
            >
              <Trash2 class="h-3.5 w-3.5" />
              <span>{t("sidebar.deleteThread")}</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </li>
  {/snippet}

  <div class="flex-1 overflow-y-auto px-2.5 pb-3">
    {#if pinnedThreads.length > 0}
      <div class="px-2 py-1.5 text-[12px] font-medium text-ink-muted">
        {t("sidebar.pinnedThreads")}
      </div>
      <ul class="mb-2 space-y-0.5">
        {#each pinnedThreads as thread (thread.id)}
          {@render threadRow(thread)}
        {/each}
      </ul>
    {/if}

    <div class="px-2 py-1.5 text-[12px] font-medium text-ink-muted">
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
      <Separator.Root class="my-2.5 h-px bg-border" />
      <a
        href={resolve("/archived")}
        onclick={onCloseMobile}
        class={[
          "flex min-h-11 items-center justify-between rounded-[9px] border px-2.5 py-2 text-sm font-medium transition-all lg:min-h-0",
          currentPath === resolve("/archived")
            ? "border-border bg-surface text-ink shadow-mini"
            : "border-transparent text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
        ]}
      >
        <span class="flex items-center gap-2">
          <Archive class="h-4 w-4 shrink-0" />
          <span>{t("sidebar.archivedThreads")}</span>
        </span>
        <span class="text-[12px] text-ink-muted tabular-nums">{store.archivedCount}</span>
      </a>
    {/if}
  </div>

  <Separator.Root class="h-px bg-border" />

  <nav
    class="space-y-0.5 p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))]"
    aria-label={t("sidebar.systemNav")}
  >
    <a
      href={resolve("/nodes")}
      onclick={onCloseMobile}
      class={[
        "flex min-h-11 items-center gap-2.5 rounded-[9px] border px-2.5 py-2 text-sm font-medium transition-all lg:min-h-0",
        currentPath === resolve("/nodes")
          ? "border-border bg-surface text-ink shadow-mini"
          : "border-transparent text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
      ]}
    >
      <Server class="h-4 w-4 shrink-0" />
      <span>{t("sidebar.nodes")}</span>
    </a>

    <a
      href={resolve("/runs")}
      onclick={onCloseMobile}
      class={[
        "flex min-h-11 items-center justify-between rounded-[9px] border px-2.5 py-2 text-sm font-medium transition-all lg:min-h-0",
        currentPath === resolve("/runs")
          ? "border-border bg-surface text-ink shadow-mini"
          : "border-transparent text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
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
          "flex min-h-11 flex-1 items-center gap-2.5 rounded-[9px] border px-2.5 py-2 text-sm font-medium transition-all lg:min-h-0",
          currentPath === resolve("/settings")
            ? "border-border bg-surface text-ink shadow-mini"
            : "border-transparent text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
        ]}
      >
        <Settings class="h-4 w-4 shrink-0" />
        <span>{t("sidebar.settings")}</span>
      </a>

      <Tooltip.Root>
        <Tooltip.Trigger
          type="button"
          onclick={() => i18n.toggleLocale()}
          aria-label={t("sidebar.switchLanguage")}
          class="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[9px] border border-border bg-surface px-2.5 text-[13px] font-medium text-ink-muted shadow-mini transition-all hover:border-border-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-ring lg:h-8 lg:px-2"
        >
          <Languages class="h-3.5 w-3.5 shrink-0" />
          <span>
            {i18n.resolvedLocale === "zh-CN"
              ? "简"
              : i18n.resolvedLocale === "zh-Hant"
                ? "繁"
                : "EN"}
          </span>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            class="bits-popover z-50 rounded-lg border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-ink shadow-popover"
          >
            {t("sidebar.switchLanguage")}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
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
