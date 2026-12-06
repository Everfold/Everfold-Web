<script lang="ts">
  import { ArrowUp, Square } from "@lucide/svelte";
  import type { AgentProfile, ExecutionMode } from "#lib/agent/types";
  import Button from "#lib/components/ui/Button.svelte";

  interface Props {
    agents?: AgentProfile[];
    selectedAgentId?: string;
    mode?: ExecutionMode;
    isRunning?: boolean;
    placeholder?: string;
    onAgentChange?: (agentId: string) => void;
    onModeChange?: (mode: ExecutionMode) => void;
    onSubmit: (prompt: string, mode: ExecutionMode) => void;
    onStop?: () => void;
  }

  let {
    agents = [],
    selectedAgentId = "",
    mode = $bindable<ExecutionMode>("plan"),
    isRunning = false,
    placeholder = "描述任务目标、贴入日志或代码路径（Enter 发送，Shift+Enter 换行）…",
    onAgentChange,
    onModeChange,
    onSubmit,
    onStop,
  }: Props = $props();

  let prompt = $state("");
  const uid = $props.id();
  const textareaId = `${uid}-composer-input`;
  const agentSelectId = `${uid}-agent-select`;

  const modes: { value: ExecutionMode; label: string }[] = [
    { value: "chat", label: "Chat" },
    { value: "plan", label: "Plan" },
    { value: "auto", label: "Auto" },
  ];

  function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (event.isComposing || event.keyCode === 229) {
        return;
      }
      if (!isRunning && prompt.trim().length > 0) {
        event.currentTarget.form?.requestSubmit();
      }
    }
  }

  function handleFormSubmit(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || isRunning) return;
    prompt = "";
    onSubmit(trimmed, mode);
  }
</script>

<form
  onsubmit={handleFormSubmit}
  class="rounded-2xl border border-border bg-surface p-3 shadow-xs focus-within:border-border-strong"
>
  <label for={textareaId} class="sr-only">向 Agent 发送指令</label>
  <textarea
    id={textareaId}
    bind:value={prompt}
    onkeydown={handleKeydown}
    {placeholder}
    rows={2}
    class="composer-textarea resize-none border-0 bg-transparent p-1 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none"
  ></textarea>

  <div
    class="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2"
  >
    <div class="flex flex-wrap items-center gap-2">
      {#if agents.length > 0}
        <label for={agentSelectId} class="sr-only">选择 Agent</label>
        <select
          id={agentSelectId}
          value={selectedAgentId}
          onchange={(e) => onAgentChange?.(e.currentTarget.value)}
          disabled={isRunning}
          class="h-8 rounded-md border border-border bg-subtle/60 py-0 pr-7 pl-2.5 text-[13px] font-medium text-ink focus:border-accent focus:ring-0 focus:outline-none disabled:opacity-60"
        >
          {#each agents as agent (agent.id)}
            <option value={agent.id}>{agent.name}</option>
          {/each}
        </select>
      {/if}

      <fieldset
        class="inline-flex rounded-lg border border-border bg-subtle/60 p-0.5"
        aria-label="执行模式"
      >
        <legend class="sr-only">执行模式</legend>
        {#each modes as item (item.value)}
          <label
            class={[
              "cursor-pointer rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors",
              mode === item.value
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-muted hover:text-ink",
            ]}
          >
            <input
              type="radio"
              name={`${uid}-mode`}
              value={item.value}
              checked={mode === item.value}
              onchange={() => {
                mode = item.value;
                onModeChange?.(item.value);
              }}
              class="sr-only"
            />
            <span>{item.label}</span>
          </label>
        {/each}
      </fieldset>
    </div>

    <div class="flex items-center gap-2">
      {#if isRunning}
        <Button variant="secondary" size="sm" onclick={onStop}>
          <Square class="h-3.5 w-3.5 fill-current" />
          <span>停止</span>
        </Button>
      {:else}
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={prompt.trim().length === 0}
          aria-label="发送指令"
        >
          <ArrowUp class="h-4 w-4" />
          <span>发送</span>
        </Button>
      {/if}
    </div>
  </div>
</form>
