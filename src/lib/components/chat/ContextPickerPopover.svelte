<script lang="ts">
  import { resolve } from "$app/paths";
  import { Check, ChevronDown, FolderGit2, Search, Server } from "@lucide/svelte";
  import { Popover, Separator } from "bits-ui";
  import { WORKSPACE_CAPABILITY_KEYS, WORKSPACE_PERMISSION_KEYS } from "#lib/agent/labels";
  import type { NodeDescriptor } from "#lib/agent/types";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { Switch } from "#lib/components/ui/switch";
  import { t } from "#lib/i18n/index.svelte";

  interface Props {
    nodes: NodeDescriptor[];
    selectedNodeId: string;
    selectedWorkspaceId?: string;
    onSelect: (nodeId: string, workspaceId?: string) => void;
  }

  let { nodes, selectedNodeId, selectedWorkspaceId, onSelect }: Props = $props();

  const uid = $props.id();
  const onlineSwitchId = `${uid}-online-only`;

  let open = $state(false);
  let query = $state("");
  let onlineOnly = $state(false);

  let selectedNode = $derived(nodes.find((n) => n.id === selectedNodeId) ?? nodes[0]);
  let selectedWorkspace = $derived(
    selectedNode?.workspaces.find((w) => w.id === selectedWorkspaceId),
  );

  let triggerLabel = $derived(
    selectedWorkspace
      ? `${selectedNode?.name ?? ""} · ${selectedWorkspace.name}`
      : (selectedNode?.name ?? t("home.selectContext")),
  );

  let filteredNodes = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return nodes
      .filter((node) => !onlineOnly || node.status === "online")
      .map((node) => {
        if (!q) return node;
        const nodeMatches =
          node.name.toLowerCase().includes(q) || node.platform.toLowerCase().includes(q);
        const matchingWorkspaces = node.workspaces.filter(
          (ws) => ws.name.toLowerCase().includes(q) || ws.fileScope.toLowerCase().includes(q),
        );
        if (nodeMatches) return node;
        if (matchingWorkspaces.length > 0) {
          return { ...node, workspaces: matchingWorkspaces };
        }
        return null;
      })
      .filter((n): n is NodeDescriptor => n !== null);
  });
</script>

<Popover.Root bind:open>
  <Popover.Trigger
    aria-label={t("home.selectContext")}
    class="inline-flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-[9px] border border-border-strong/80 bg-surface px-3 py-1.5 text-[13px] font-medium text-ink shadow-mini transition-all hover:border-border-strong hover:bg-subtle/50 active:scale-[0.99]"
  >
    <Server class="h-3.5 w-3.5 shrink-0 text-ink" />
    <span class="truncate">{triggerLabel}</span>
    <ChevronDown
      class={["h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform", open && "rotate-180"]}
    />
  </Popover.Trigger>

  <Popover.Portal>
    <Popover.Content
      sideOffset={8}
      align="start"
      collisionPadding={12}
      aria-label={t("context.pickerTitle")}
      class="bits-popover z-50 w-[min(92vw,420px)] rounded-2xl border border-border bg-elevated p-3.5 shadow-popover outline-none"
    >
      <div class="flex items-center justify-between gap-2 pb-2.5">
        <span class="text-sm font-semibold text-ink">{t("context.pickerTitle")}</span>
        <a
          href={resolve("/nodes")}
          onclick={() => {
            open = false;
          }}
          class="text-[12px] font-medium text-ink underline-offset-4 hover:underline"
        >
          {t("context.manageNodes")}
        </a>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 pb-2.5">
        <div class="relative flex flex-1 items-center">
          <Search class="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="search"
            bind:value={query}
            placeholder={t("context.searchPlaceholder")}
            class="h-9 w-full rounded-[9px] border border-border-strong/80 bg-canvas pr-2.5 pl-8 text-base text-ink shadow-mini-inset placeholder:text-ink-muted focus:border-ink/40 focus:ring-2 focus:ring-ring focus:outline-none sm:h-8 sm:text-[13px]"
          />
        </div>

        <div class="inline-flex items-center gap-2">
          <Switch
            id={onlineSwitchId}
            checked={onlineOnly}
            onCheckedChange={(checked: boolean) => {
              onlineOnly = checked;
            }}
            class="h-5 w-9"
          />
          <label for={onlineSwitchId} class="cursor-pointer text-[12px] font-medium text-ink">
            {t("context.onlineOnly")}
          </label>
        </div>
      </div>

      <Separator.Root class="mb-2.5 h-px bg-border" />

      {#if filteredNodes.length === 0}
        <p class="py-6 text-center text-[13px] text-ink-muted">{t("context.noMatch")}</p>
      {:else}
        <div class="max-h-72 space-y-3 overflow-y-auto pr-1">
          {#each filteredNodes as node (node.id)}
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2 px-1 text-[12px]">
                <div class="flex items-center gap-1.5 font-medium text-ink">
                  <StatusDot
                    status={node.status === "online"
                      ? "success"
                      : node.status === "degraded"
                        ? "waiting"
                        : "error"}
                  />
                  <span>{node.name}</span>
                </div>
                <span class="font-mono text-ink-muted">
                  {node.platform}{#if node.latencyMs !== undefined}
                    · {t("context.latencyMs", { ms: node.latencyMs })}{/if}
                </span>
              </div>

              {#if node.workspaces.length === 0}
                <button
                  type="button"
                  onclick={() => {
                    onSelect(node.id, undefined);
                    open = false;
                  }}
                  class={[
                    "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-[13px] transition-all",
                    selectedNodeId === node.id && !selectedWorkspaceId
                      ? "border-border-strong bg-subtle text-ink shadow-mini"
                      : "border-border bg-canvas/50 text-ink-muted hover:border-border-strong hover:text-ink",
                  ]}
                >
                  <span>{t("context.noWorkspace")}</span>
                  {#if selectedNodeId === node.id && !selectedWorkspaceId}
                    <Check class="h-3.5 w-3.5 text-ink" />
                  {/if}
                </button>
              {:else}
                <div class="space-y-1.5">
                  {#each node.workspaces as ws (ws.id)}
                    {@const active = selectedNodeId === node.id && selectedWorkspaceId === ws.id}
                    <button
                      type="button"
                      onclick={() => {
                        onSelect(node.id, ws.id);
                        open = false;
                      }}
                      class={[
                        "w-full cursor-pointer rounded-xl border p-2.5 text-left transition-all",
                        active
                          ? "border-border-strong bg-subtle shadow-mini"
                          : "border-border bg-canvas/50 hover:border-border-strong hover:bg-surface",
                      ]}
                    >
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex min-w-0 items-center gap-1.5">
                          <FolderGit2 class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                          <span class="truncate text-[13px] font-medium text-ink">{ws.name}</span>
                        </div>
                        <div class="flex shrink-0 items-center gap-1.5">
                          <span
                            class="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] text-ink-muted"
                          >
                            {t(WORKSPACE_PERMISSION_KEYS[ws.permissionLevel])}
                          </span>
                          {#if active}
                            <Check class="h-3.5 w-3.5 text-ink" />
                          {/if}
                        </div>
                      </div>
                      <div class="mt-1 truncate font-mono text-[11px] text-ink-muted">
                        {ws.fileScope}
                      </div>
                      {#if ws.capabilities.length > 0}
                        <div class="mt-1.5 flex flex-wrap gap-1">
                          {#each ws.capabilities as cap (cap)}
                            <span
                              class="rounded-md border border-border/60 bg-surface/80 px-1.5 py-0.5 text-[11px] text-ink-muted"
                            >
                              {t(WORKSPACE_CAPABILITY_KEYS[cap])}
                            </span>
                          {/each}
                        </div>
                      {/if}
                    </button>
                  {/each}
                </div>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
