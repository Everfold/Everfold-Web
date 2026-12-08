<script lang="ts">
  import { Check, Copy, Download, Lock, ShieldCheck, X } from "@lucide/svelte";
  import { WORKSPACE_CAPABILITY_KEYS, WORKSPACE_PERMISSION_KEYS } from "#lib/agent/labels";
  import type { Thread } from "#lib/agent/types";
  import CodeBlock from "#lib/components/chat/CodeBlock.svelte";
  import MarkdownRenderer from "#lib/components/chat/MarkdownRenderer.svelte";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";

  interface Props {
    thread: Thread;
    tab: "artifact" | "context" | "logs";
    selectedArtifactId: string | null;
    onTabChange: (tab: "artifact" | "context" | "logs") => void;
    onSelectArtifact: (artifactId: string) => void;
    onClose: () => void;
  }

  let { thread, tab, selectedArtifactId, onTabChange, onSelectArtifact, onClose }: Props = $props();
  let copiedLog = $state(false);

  let artifactList = $derived(Object.values(thread.artifacts));
  let activeArtifact = $derived(
    (selectedArtifactId ? thread.artifacts[selectedArtifactId] : undefined) ?? artifactList[0],
  );

  let diffLines = $derived(
    activeArtifact?.kind === "diff" ? activeArtifact.content.split("\n") : [],
  );

  function downloadArtifact() {
    if (!activeArtifact) return;
    const blob = new Blob([activeArtifact.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = activeArtifact.path?.split("/").pop() ?? `${activeArtifact.title}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copyContent(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copiedLog = true;
      setTimeout(() => {
        copiedLog = false;
      }, 1500);
    } catch {
      copiedLog = false;
    }
  }
</script>

<aside
  class="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l border-border bg-surface shadow-lg sm:w-[430px] lg:static lg:h-full lg:w-full lg:shadow-none"
  aria-label={t("inspector.panelAria")}
>
  <header class="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
    <div class="inline-flex rounded-lg border border-border bg-subtle/60 p-0.5" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={tab === "artifact"}
        onclick={() => onTabChange("artifact")}
        class={[
          "min-h-9 cursor-pointer rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors lg:min-h-0",
          tab === "artifact" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink",
        ]}
      >
        {t("inspector.tabArtifact", { count: artifactList.length })}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "context"}
        onclick={() => onTabChange("context")}
        class={[
          "min-h-9 cursor-pointer rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors lg:min-h-0",
          tab === "context" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink",
        ]}
      >
        {t("inspector.tabContext")}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "logs"}
        onclick={() => onTabChange("logs")}
        class={[
          "min-h-9 cursor-pointer rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors lg:min-h-0",
          tab === "logs" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink",
        ]}
      >
        {t("inspector.tabLogs", { count: thread.eventLog.length })}
      </button>
    </div>

    <Button
      variant="ghost"
      size="icon"
      onclick={onClose}
      aria-label={t("inspector.closeAria")}
      class="h-11 w-11 shrink-0 lg:h-9 lg:w-9"
    >
      <X class="h-4 w-4" />
    </Button>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
    {#if tab === "artifact"}
      {#if !activeArtifact}
        <div
          class="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center"
        >
          <p class="text-sm font-medium text-ink">{t("inspector.emptyTitle")}</p>
          <p class="mt-1 text-[13px] text-ink-muted">{t("inspector.emptyDesc")}</p>
        </div>
      {:else}
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            {#if artifactList.length > 1}
              <label for="artifact-switcher" class="sr-only">{t("inspector.switchArtifact")}</label>
              <select
                id="artifact-switcher"
                value={activeArtifact.id}
                onchange={(e) => onSelectArtifact(e.currentTarget.value)}
                class="h-10 max-w-full rounded-md border border-border bg-subtle/60 py-0 pr-7 pl-2.5 text-base font-medium text-ink focus:border-brand focus:outline-none sm:h-8 sm:max-w-[260px] sm:text-[13px]"
              >
                {#each artifactList as item (item.id)}
                  <option value={item.id}>{item.title}</option>
                {/each}
              </select>
            {:else}
              <div class="min-w-0">
                <div class="truncate text-sm font-semibold text-ink">{activeArtifact.title}</div>
                {#if activeArtifact.path}
                  <div class="truncate font-mono text-[13px] text-ink-muted">
                    {activeArtifact.path}
                  </div>
                {/if}
              </div>
            {/if}

            <Button variant="secondary" size="sm" onclick={downloadArtifact}>
              <Download class="h-3.5 w-3.5" />
              <span>{t("inspector.download")}</span>
            </Button>
          </div>

          {#if activeArtifact.kind === "code"}
            <CodeBlock
              code={activeArtifact.content}
              lang={activeArtifact.language ?? "text"}
              class="my-0"
            />
          {:else if activeArtifact.kind === "diff"}
            <div
              class="overflow-x-auto rounded-lg border border-border bg-code font-mono text-[13px]"
            >
              {#each diffLines as line, idx (idx)}
                {@const lineType = line.startsWith("@@")
                  ? "hunk"
                  : line.startsWith("+")
                    ? "add"
                    : line.startsWith("-")
                      ? "del"
                      : "ctx"}
                <div
                  class={[
                    "flex px-3 py-0.5 leading-relaxed whitespace-pre",
                    lineType === "add" && "bg-status-success/12 text-ink",
                    lineType === "del" && "bg-status-danger/12 text-ink",
                    lineType === "hunk" && "bg-subtle text-ink-muted",
                    lineType === "ctx" && "text-ink-muted",
                  ]}
                >
                  <span
                    class="mr-3 inline-block w-7 shrink-0 text-right tabular-nums opacity-50 select-none"
                  >
                    {idx + 1}
                  </span>
                  <span>{line}</span>
                </div>
              {/each}
            </div>
          {:else if activeArtifact.kind === "markdown"}
            <MarkdownRenderer markdown={activeArtifact.content} />
          {:else if activeArtifact.kind === "html"}
            <div class="space-y-2">
              <div
                class="flex items-center gap-2 rounded-lg border border-border bg-subtle/50 px-3 py-2 text-[13px] text-ink-muted"
              >
                <ShieldCheck class="h-4 w-4 shrink-0 text-brand" />
                <span>{t("inspector.sandboxNotice")}</span>
              </div>
              <iframe
                title={activeArtifact.title}
                sandbox="allow-scripts"
                srcdoc={activeArtifact.content}
                class="h-[380px] w-full rounded-lg border border-border bg-white"
              ></iframe>
            </div>
          {:else}
            <div class="space-y-2">
              <div class="flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onclick={() => copyContent(activeArtifact.content)}
                >
                  {#if copiedLog}
                    <Check class="h-3.5 w-3.5 text-status-success" />
                    <span>{t("inspector.copied")}</span>
                  {:else}
                    <Copy class="h-3.5 w-3.5" />
                    <span>{t("inspector.copyLog")}</span>
                  {/if}
                </Button>
              </div>
              <pre
                class="overflow-x-auto rounded-lg border border-border bg-code p-3 font-mono text-[13px] leading-relaxed text-ink">{activeArtifact.content}</pre>
            </div>
          {/if}
        </div>
      {/if}
    {:else if tab === "context"}
      <div class="space-y-4">
        <div
          class="flex items-start gap-2.5 rounded-lg border border-border bg-subtle/50 px-3 py-2.5 text-[13px] text-ink-muted"
        >
          <Lock class="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          <span>{t("context.lockedNote")}</span>
        </div>

        <dl class="divide-y divide-border rounded-xl border border-border bg-canvas/50 text-[13px]">
          <div class="flex items-center justify-between gap-3 px-4 py-3">
            <dt class="text-ink-muted">{t("context.fieldNode")}</dt>
            <dd class="text-right font-medium text-ink">
              {thread.runtimeContext.nodeName} · {thread.runtimeContext.nodePlatform}
            </dd>
          </div>

          <div class="flex items-center justify-between gap-3 px-4 py-3">
            <dt class="text-ink-muted">{t("context.fieldWorkspace")}</dt>
            <dd class="text-right font-medium text-ink">
              {thread.runtimeContext.workspaceName || t("context.noWorkspace")}
            </dd>
          </div>

          {#if thread.runtimeContext.workspaceFileScope}
            <div class="space-y-1 px-4 py-3">
              <dt class="text-ink-muted">{t("context.fieldScope")}</dt>
              <dd class="font-mono text-[12px] break-all text-ink">
                {thread.runtimeContext.workspaceFileScope}
              </dd>
            </div>
          {/if}

          {#if thread.runtimeContext.workspacePermission}
            <div class="flex items-center justify-between gap-3 px-4 py-3">
              <dt class="text-ink-muted">{t("context.fieldPermission")}</dt>
              <dd>
                <span
                  class="rounded border border-border bg-surface px-2 py-0.5 text-[12px] font-medium text-ink"
                >
                  {t(WORKSPACE_PERMISSION_KEYS[thread.runtimeContext.workspacePermission])}
                </span>
              </dd>
            </div>
          {/if}

          {#if thread.runtimeContext.workspaceCapabilities.length > 0}
            <div class="space-y-2 px-4 py-3">
              <dt class="text-ink-muted">{t("context.fieldCapabilities")}</dt>
              <dd class="flex flex-wrap gap-1.5">
                {#each thread.runtimeContext.workspaceCapabilities as cap (cap)}
                  <span class="rounded bg-subtle px-2 py-0.5 text-[12px] text-ink">
                    {t(WORKSPACE_CAPABILITY_KEYS[cap])}
                  </span>
                {/each}
              </dd>
            </div>
          {/if}
        </dl>
      </div>
    {:else}
      <div class="space-y-2">
        <div class="text-[13px] text-ink-muted">{t("inspector.logsDesc")}</div>
        {#if thread.eventLog.length === 0}
          <p class="py-8 text-center text-sm text-ink-muted">{t("inspector.emptyLogs")}</p>
        {:else}
          <ul class="divide-y divide-border rounded-lg border border-border bg-code/50">
            {#each thread.eventLog as entry (`${entry.seq}-${entry.type}`)}
              <li class="flex items-start gap-3 px-3 py-2 text-[13px]">
                <span class="shrink-0 font-mono text-ink-muted tabular-nums">#{entry.seq}</span>
                <div class="min-w-0 flex-1">
                  <div class="font-mono font-medium text-ink">{entry.type}</div>
                  <div class="text-ink-muted">{entry.summary}</div>
                </div>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  </div>
</aside>
