<script lang="ts">
  import { ArrowUp, Square } from "@lucide/svelte";
  import type { ExecutionMode, ModelDescriptor } from "#lib/agent/types";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";

  interface Props {
    models?: ModelDescriptor[];
    selectedModelId?: string;
    mode?: ExecutionMode;
    isRunning?: boolean;
    placeholder?: string;
    onModelChange?: (modelId: string) => void;
    onModeChange?: (mode: ExecutionMode) => void;
    onSubmit: (prompt: string, mode: ExecutionMode) => void;
    onStop?: () => void;
  }

  let {
    models = [],
    selectedModelId = "",
    mode = $bindable<ExecutionMode>("plan"),
    isRunning = false,
    placeholder,
    onModelChange,
    onModeChange,
    onSubmit,
    onStop,
  }: Props = $props();

  let prompt = $state("");
  const uid = $props.id();
  const textareaId = `${uid}-composer-input`;
  const agentSelectId = `${uid}-agent-select`;

  let resolvedPlaceholder = $derived(placeholder ?? t("composer.placeholder"));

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
  <label for={textareaId} class="sr-only">{t("composer.label")}</label>
  <textarea
    id={textareaId}
    bind:value={prompt}
    onkeydown={handleKeydown}
    placeholder={resolvedPlaceholder}
    rows={2}
    class="composer-textarea resize-none border-0 bg-transparent p-1 text-base leading-relaxed text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none sm:text-[15px]"
  ></textarea>

  <div
    class="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2"
  >
    <div class="flex flex-wrap items-center gap-2">
      {#if models.length > 0}
        <label for={agentSelectId} class="sr-only">{t("model.selectModel")}</label>
        <select
          id={agentSelectId}
          value={selectedModelId}
          onchange={(e) => onModelChange?.(e.currentTarget.value)}
          disabled={isRunning}
          class="h-10 rounded-md border border-border bg-subtle/60 py-0 pr-7 pl-2.5 text-base font-medium text-ink focus:border-brand focus:ring-0 focus:outline-none disabled:opacity-60 sm:h-8 sm:text-[13px]"
        >
          {#each models as model (model.id)}
            <option value={model.id}>{model.displayName}</option>
          {/each}
        </select>
      {/if}

      <fieldset
        class="inline-flex rounded-lg border border-border bg-subtle/60 p-0.5"
        aria-label={t("composer.executionMode")}
      >
        <legend class="sr-only">{t("composer.executionMode")}</legend>
        {#each modes as item (item.value)}
          <label
            class={[
              "cursor-pointer rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors sm:py-1",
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
          <span>{t("composer.stop")}</span>
        </Button>
      {:else}
        <Button
          type="submit"
          variant="default"
          size="sm"
          disabled={prompt.trim().length === 0}
          aria-label={t("composer.sendAria")}
        >
          <ArrowUp class="h-4 w-4" />
          <span>{t("composer.send")}</span>
        </Button>
      {/if}
    </div>
  </div>
</form>
