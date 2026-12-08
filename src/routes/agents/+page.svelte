<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { Menu, Server } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import { Button } from "#lib/components/ui/button";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";
  import { t } from "#lib/i18n/index.svelte";

  const store = getWorkspaceContext();

  function startWithAgent(agentId: string) {
    store.selectedAgentId = agentId;
    const thread = store.createThread(agentId);
    void goto(resolve("/c/[threadId]", { threadId: thread.id }));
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
    <h1 class="text-sm font-semibold text-ink">{t("agents.pageTitle")}</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6">
    <div class="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 class="text-lg font-semibold text-ink">{t("agents.heading")}</h2>
        <p class="mt-1 text-sm text-ink-muted">{t("agents.subheading")}</p>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        {#each store.agents as agent (agent.id)}
          <section
            class="flex flex-col justify-between rounded-xl border border-border bg-surface p-5"
          >
            <div>
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h3 class="text-base font-semibold text-ink">{agent.name}</h3>
                  <div class="mt-0.5 font-mono text-[13px] text-ink-muted">{agent.model}</div>
                </div>
                <StatusDot
                  status={agent.status === "online"
                    ? "success"
                    : agent.status === "busy"
                      ? "running"
                      : "error"}
                  showLabel
                  label={agent.status === "online"
                    ? t("status.online")
                    : agent.status === "busy"
                      ? t("status.running")
                      : t("status.offline")}
                />
              </div>

              <p class="mt-3 text-sm leading-relaxed text-ink-muted">{agent.description}</p>

              <div class="mt-4 space-y-2 border-t border-border pt-3 text-[13px]">
                <div class="font-medium text-ink">{t("agents.toolsLabel")}</div>
                <div class="font-mono text-ink-muted">{agent.tools.join(" · ")}</div>
              </div>

              <div class="mt-3 space-y-1.5 text-[13px]">
                <div class="font-medium text-ink">{t("agents.mcpLabel")}</div>
                <ul class="space-y-1">
                  {#each agent.mcpServers as mcp (mcp.name)}
                    <li class="flex flex-wrap items-center justify-between gap-2 text-ink-muted">
                      <span class="inline-flex items-center gap-1.5 font-mono">
                        <Server class="h-3.5 w-3.5" />
                        <span>{mcp.name}</span>
                      </span>
                      <span class="tabular-nums">
                        {t("agents.mcpToolsCount", { count: mcp.toolCount, status: mcp.status })}
                      </span>
                    </li>
                  {/each}
                </ul>
              </div>
            </div>

            <div
              class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"
            >
              <span class="min-w-0 truncate font-mono text-[13px] text-ink-muted">
                {agent.endpoint}
              </span>
              <Button
                variant="default"
                size="sm"
                class="shrink-0"
                onclick={() => startWithAgent(agent.id)}
              >
                {t("agents.startWithAgent")}
              </Button>
            </div>
          </section>
        {/each}
      </div>
    </div>
  </div>
</main>
