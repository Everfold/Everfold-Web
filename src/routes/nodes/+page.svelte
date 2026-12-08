<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { FolderGit2, Menu, Plus, Server } from "@lucide/svelte";
  import {
    NODE_CAPABILITY_KEYS,
    WORKSPACE_CAPABILITY_KEYS,
    WORKSPACE_PERMISSION_KEYS,
  } from "#lib/agent/labels";
  import { buildRuntimeContext, getWorkspaceContext } from "#lib/agent/store.svelte";
  import type { NodeDescriptor, WorkspaceDescriptor } from "#lib/agent/types";
  import { Button } from "#lib/components/ui/button";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();

  function startInWorkspace(node: NodeDescriptor, workspace: WorkspaceDescriptor) {
    store.selectDraftContext(node.id, workspace.id);
    const thread = store.createThread({
      runtimeContext: buildRuntimeContext(node, workspace),
    });
    void goto(resolve("/c/[threadId]", { threadId: thread.id }));
  }
</script>

<main class="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
  <header
    class="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:h-13"
  >
    <div class="flex items-center gap-2.5">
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
      <h1 class="text-sm font-semibold text-ink">{t("nodes.pageTitle")}</h1>
    </div>

    <span
      class="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-1 shadow-mini"
    >
      <StatusDot
        status="success"
        showLabel
        label={store.hostedMode === "authority"
          ? t("status.authorityOnline")
          : t("status.demoPreview")}
      />
    </span>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 class="text-lg font-semibold text-ink">{t("nodes.heading")}</h2>
      </div>

      <div class="space-y-4">
        {#each store.nodes as node (node.id)}
          <section class="rounded-xl border border-border bg-surface p-5 shadow-card">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <Server class="h-4 w-4 shrink-0 text-ink" />
                  <h3 class="text-base font-semibold text-ink">{node.name}</h3>
                  {#each node.roles as role (role)}
                    <span
                      class="rounded-md border border-border bg-subtle px-2 py-0.5 text-[12px] font-medium text-ink"
                    >
                      {role === "authority" ? t("nodes.roleAuthority") : t("nodes.roleWorker")}
                    </span>
                  {/each}
                  {#if node.isLocalDevice}
                    <span
                      class="rounded-md border border-border bg-surface px-2 py-0.5 text-[12px] font-medium text-ink shadow-mini"
                    >
                      {t("nodes.localDevice")}
                    </span>
                  {/if}
                </div>
                <div class="font-mono text-[13px] text-ink-muted">
                  {node.platform}{#if node.latencyMs !== undefined}
                    · {t("context.latencyMs", { ms: node.latencyMs })}{/if}
                </div>
              </div>

              <StatusDot
                status={node.status === "online"
                  ? "success"
                  : node.status === "degraded"
                    ? "waiting"
                    : "error"}
                showLabel
                label={node.status === "online"
                  ? t("status.online")
                  : node.status === "degraded"
                    ? t("status.degraded")
                    : t("status.offline")}
              />
            </div>

            <div class="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
              <span class="mr-1 text-[13px] font-medium text-ink-muted">
                {t("nodes.capabilitiesLabel")}:
              </span>
              {#each node.capabilities as cap (cap)}
                <span
                  class="rounded border border-border bg-subtle/60 px-2 py-0.5 font-mono text-[12px] text-ink-muted"
                >
                  {t(NODE_CAPABILITY_KEYS[cap])}
                </span>
              {/each}
            </div>

            <div class="mt-4 space-y-2.5 border-t border-border pt-4">
              <div class="text-[13px] font-medium text-ink">
                {t("nodes.workspacesLabel", { count: node.workspaces.length })}
              </div>

              {#if node.workspaces.length === 0}
                <p class="text-[13px] text-ink-muted">{t("nodes.noWorkspaces")}</p>
              {:else}
                <div class="grid gap-3 md:grid-cols-2">
                  {#each node.workspaces as ws (ws.id)}
                    <div
                      class="flex flex-col justify-between rounded-xl border border-border bg-canvas/60 p-3.5 transition-colors hover:border-border-strong hover:bg-surface"
                    >
                      <div>
                        <div class="flex items-start justify-between gap-2">
                          <div class="flex min-w-0 items-center gap-2">
                            <FolderGit2 class="h-4 w-4 shrink-0 text-ink-muted" />
                            <span class="truncate text-sm font-medium text-ink">{ws.name}</span>
                          </div>
                          <span
                            class="shrink-0 rounded border border-border bg-surface px-2 py-0.5 text-[12px] font-medium text-ink-muted"
                          >
                            {t(WORKSPACE_PERMISSION_KEYS[ws.permissionLevel])}
                          </span>
                        </div>

                        <div class="mt-1.5 truncate font-mono text-[12px] text-ink-muted">
                          {ws.fileScope}
                        </div>

                        {#if ws.description}
                          <p class="mt-2 text-[13px] leading-relaxed text-ink-muted">
                            {ws.description}
                          </p>
                        {/if}

                        <div class="mt-2.5 flex flex-wrap gap-1.5">
                          {#each ws.capabilities as wCap (wCap)}
                            <span class="rounded bg-subtle px-2 py-0.5 text-[12px] text-ink-muted">
                              {t(WORKSPACE_CAPABILITY_KEYS[wCap])}
                            </span>
                          {/each}
                        </div>
                      </div>

                      <div class="mt-3 flex justify-end border-t border-border/70 pt-2.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onclick={() => startInWorkspace(node, ws)}
                        >
                          <Plus class="h-3.5 w-3.5" />
                          <span>{t("nodes.startInWorkspace")}</span>
                        </Button>
                      </div>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>
          </section>
        {/each}
      </div>
    </div>
  </div>
</main>
