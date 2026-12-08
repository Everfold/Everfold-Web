<script lang="ts">
  import { resolve } from "$app/paths";
  import { Archive, FolderGit2, Menu, RotateCcw, Server, Trash2 } from "@lucide/svelte";
  import { LOOP_STATE_KEYS, loopStateToSemanticStatus } from "#lib/agent/labels";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { Thread } from "#lib/agent/types";
  import SessionDialogs from "#lib/components/layout/SessionDialogs.svelte";
  import { Button } from "#lib/components/ui/button";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();

  let deleteTarget = $state<Thread | null>(null);

  let archivedThreads = $derived(
    [...store.threads]
      .filter((item) => item.isArchived)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );

  function latestPreview(thread: Thread): string {
    for (let i = thread.messages.length - 1; i >= 0; i--) {
      const msg = thread.messages[i];
      const textBlock = msg.blocks.find((b) => b.type === "text");
      if (textBlock && textBlock.type === "text") {
        return textBlock.markdown.replaceAll("\n", " ").slice(0, 140);
      }
    }
    return "";
  }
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
    <h1 class="text-sm font-semibold text-ink">{t("archived.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 class="text-lg font-semibold text-ink">
          {t("archived.heading", { count: archivedThreads.length })}
        </h2>
      </div>

      {#if archivedThreads.length === 0}
        <div
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-10 text-center shadow-card"
        >
          <span
            class="flex size-11 items-center justify-center rounded-xl border border-border bg-subtle/70 text-ink-muted shadow-mini-inset"
          >
            <Archive class="h-5 w-5" />
          </span>
          <p class="mt-3 text-sm font-medium text-ink">{t("archived.emptyTitle")}</p>
        </div>
      {:else}
        <div class="space-y-3">
          {#each archivedThreads as thread (thread.id)}
            {@const preview = latestPreview(thread)}
            <article
              class="rounded-xl border border-border bg-surface p-4 shadow-card transition-all hover:border-border-strong"
            >
              <div class="flex flex-wrap items-start justify-between gap-2">
                <a
                  href={resolve("/c/[threadId]", { threadId: thread.id })}
                  class="min-w-0 flex-1 text-base font-semibold text-ink hover:text-brand hover:underline"
                >
                  {thread.title}
                </a>
                <StatusDot
                  status={loopStateToSemanticStatus(thread.loopState)}
                  showLabel
                  label={t(LOOP_STATE_KEYS[thread.loopState])}
                  class="shrink-0"
                />
              </div>

              {#if preview}
                <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">
                  {preview}
                </p>
              {/if}

              <div
                class="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"
              >
                <div class="flex flex-wrap items-center gap-3 text-[12px] text-ink-muted">
                  <span class="inline-flex items-center gap-1">
                    <Server class="h-3.5 w-3.5" />
                    <span>{thread.runtimeContext.nodeName}</span>
                  </span>
                  {#if thread.runtimeContext.workspaceName}
                    <span class="inline-flex items-center gap-1">
                      <FolderGit2 class="h-3.5 w-3.5" />
                      <span>{thread.runtimeContext.workspaceName}</span>
                    </span>
                  {/if}
                </div>

                <div class="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="text-status-danger hover:text-status-danger"
                    onclick={() => {
                      deleteTarget = thread;
                    }}
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                    <span>{t("archived.delete")}</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onclick={() => store.setThreadArchived(thread.id, false)}
                  >
                    <RotateCcw class="h-3.5 w-3.5" />
                    <span>{t("archived.restore")}</span>
                  </Button>
                </div>
              </div>
            </article>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</main>

<SessionDialogs
  renameTarget={null}
  {deleteTarget}
  onCloseRename={() => {}}
  onConfirmRename={() => {}}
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
