<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { Menu, Server } from "@lucide/svelte";
  import { getWorkspaceContext } from "#lib/agent/store.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import StatusDot from "#lib/components/ui/StatusDot.svelte";

  const store = getWorkspaceContext();

  function startWithAgent(agentId: string) {
    store.selectedAgentId = agentId;
    const thread = store.createThread(agentId);
    void goto(resolve("/c/[threadId]", { threadId: thread.id }));
  }
</script>

<main class="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
  <header class="flex h-13 shrink-0 items-center gap-3 border-b border-border bg-surface/80 px-4">
    <button
      type="button"
      onclick={() => {
        store.mobileSidebarOpen = true;
      }}
      class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink lg:hidden"
      aria-label="打开会话导航"
    >
      <Menu class="h-4 w-4" />
    </button>
    <h1 class="text-sm font-semibold text-ink">Agent 目录与 MCP 连接</h1>
  </header>

  <div class="flex-1 overflow-y-auto p-6">
    <div class="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 class="text-lg font-semibold text-ink">已部署的 Agent 实例</h2>
        <p class="mt-1 text-sm text-ink-muted">
          查看每个后端 Agent 暴露的工具权限、模型路由以及已挂载的 MCP Server 状态。
        </p>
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
                    ? "在线"
                    : agent.status === "busy"
                      ? "运行中"
                      : "离线"}
                />
              </div>

              <p class="mt-3 text-sm leading-relaxed text-ink-muted">{agent.description}</p>

              <div class="mt-4 space-y-2 border-t border-border pt-3 text-[13px]">
                <div class="font-medium text-ink">授权工具</div>
                <div class="font-mono text-ink-muted">{agent.tools.join(" · ")}</div>
              </div>

              <div class="mt-3 space-y-1.5 text-[13px]">
                <div class="font-medium text-ink">MCP Servers</div>
                <ul class="space-y-1">
                  {#each agent.mcpServers as mcp (mcp.name)}
                    <li class="flex items-center justify-between text-ink-muted">
                      <span class="inline-flex items-center gap-1.5 font-mono">
                        <Server class="h-3.5 w-3.5" />
                        <span>{mcp.name}</span>
                      </span>
                      <span class="tabular-nums">{mcp.toolCount} 工具 · {mcp.status}</span>
                    </li>
                  {/each}
                </ul>
              </div>
            </div>

            <div class="mt-5 flex items-center justify-between border-t border-border pt-4">
              <span class="truncate font-mono text-[13px] text-ink-muted">{agent.endpoint}</span>
              <Button variant="primary" size="sm" onclick={() => startWithAgent(agent.id)}>
                使用此 Agent 新建会话
              </Button>
            </div>
          </section>
        {/each}
      </div>
    </div>
  </div>
</main>
