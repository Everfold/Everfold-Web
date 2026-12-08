<script lang="ts">
  import { ArrowUp, Minimize2, Paperclip, Pause, Play, Square } from "@lucide/svelte";
  import type {
    ExecutionMode,
    LoopState,
    ModelDescriptor,
    ReasoningEffort,
    SessionAttachment,
  } from "#lib/agent/types";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";
  import ModelEffortPopover from "./ModelEffortPopover.svelte";

  interface Props {
    open: boolean;
    prompt: string;
    attachments: SessionAttachment[];
    models: ModelDescriptor[];
    selectedModelId: string;
    reasoningEffort?: ReasoningEffort;
    mode: ExecutionMode;
    loopState: LoopState;
    placeholder: string;
    onPromptChange: (value: string) => void;
    onAddFiles: (files: FileList | File[]) => void;
    onRemoveAttachment: (attachmentId: string) => void;
    onModelEffortChange?: (modelId: string, effort?: ReasoningEffort) => void;
    onModeChange: (mode: ExecutionMode) => void;
    onSubmitAction: () => void;
    onPause?: () => void;
    onResumeAction: () => void;
    onStop?: () => void;
    onClose: () => void;
  }

  let {
    open,
    prompt,
    attachments,
    models,
    selectedModelId,
    reasoningEffort,
    mode,
    loopState,
    placeholder,
    onPromptChange,
    onAddFiles,
    onRemoveAttachment,
    onModelEffortChange,
    onModeChange,
    onSubmitAction,
    onPause,
    onResumeAction,
    onStop,
    onClose,
  }: Props = $props();

  const uid = $props.id();
  const fileInputId = `${uid}-fullscreen-file`;

  const modes: { value: ExecutionMode; label: string }[] = [
    { value: "chat", label: "Chat" },
    { value: "plan", label: "Plan" },
    { value: "auto", label: "Auto" },
  ];

  let isRunning = $derived(loopState === "planning" || loopState === "executing_action");
  let isPaused = $derived(loopState === "paused");
  let hasContent = $derived(prompt.trim().length > 0 || attachments.length > 0);

  function focusTextarea(el: HTMLTextAreaElement) {
    queueMicrotask(() => {
      el.focus();
    });
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (open && event.key === "Escape") {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if open}
  <div
    class="fixed inset-0 z-50 flex flex-col bg-canvas/95 p-3 backdrop-blur-xs sm:p-6"
    role="dialog"
    aria-modal="true"
    aria-label={t("composer.fullscreenTitle")}
  >
    <div
      class="mx-auto flex h-full w-full max-w-4xl flex-col rounded-2xl border border-border bg-surface p-4 shadow-xl sm:p-5"
    >
      <div class="flex items-center justify-between gap-3 border-b border-border pb-3">
        <span class="text-sm font-semibold text-ink">{t("composer.fullscreenTitle")}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onclick={onClose}
          aria-label={t("composer.collapseFullscreen")}
          class="h-10 w-10"
        >
          <Minimize2 class="h-4 w-4" />
        </Button>
      </div>

      {#if attachments.length > 0}
        <div class="mt-3 flex flex-wrap gap-2">
          {#each attachments as item (item.id)}
            <span
              class="inline-flex max-w-full items-center gap-2 rounded-lg border border-border bg-subtle/60 px-2.5 py-1 text-[12px] text-ink"
            >
              {#if item.previewUrl}
                <img
                  src={item.previewUrl}
                  alt={item.displayName}
                  class="h-5 w-5 rounded object-cover"
                />
              {/if}
              <span class="truncate">{item.displayName}</span>
              <button
                type="button"
                onclick={() => onRemoveAttachment(item.id)}
                aria-label={t("composer.removeAttachment", { name: item.displayName })}
                class="cursor-pointer text-ink-muted hover:text-ink"
              >
                ×
              </button>
            </span>
          {/each}
        </div>
      {/if}

      <textarea
        {@attach focusTextarea}
        value={prompt}
        oninput={(e) => onPromptChange(e.currentTarget.value)}
        {placeholder}
        class="mt-3 min-h-0 w-full flex-1 resize-none border-0 bg-transparent p-1 text-base leading-relaxed text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none sm:text-[15px]"
      ></textarea>

      <div
        class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"
      >
        <div class="flex flex-wrap items-center gap-2">
          <input
            id={fileInputId}
            type="file"
            multiple
            class="sr-only"
            onchange={(e) => {
              if (e.currentTarget.files?.length) {
                onAddFiles(e.currentTarget.files);
                e.currentTarget.value = "";
              }
            }}
          />
          <label
            for={fileInputId}
            aria-label={t("composer.attach")}
            title={t("composer.attach")}
            class="inline-flex h-8 cursor-pointer items-center justify-center rounded-md px-2.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <Paperclip class="h-4 w-4" />
          </label>

          {#if models.length > 0}
            <ModelEffortPopover
              {models}
              {selectedModelId}
              {reasoningEffort}
              disabled={isRunning}
              onSelect={(mId: string, eff?: ReasoningEffort) => onModelEffortChange?.(mId, eff)}
            />
          {/if}

          <fieldset
            class="inline-flex rounded-lg border border-border bg-subtle/60 p-0.5"
            aria-label={t("composer.executionMode")}
          >
            <legend class="sr-only">{t("composer.executionMode")}</legend>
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
                  name={`${uid}-fullscreen-mode`}
                  value={item.value}
                  checked={mode === item.value}
                  onchange={() => onModeChange(item.value)}
                  class="sr-only"
                />
                <span>{item.label}</span>
              </label>
            {/each}
          </fieldset>
        </div>

        <div class="flex items-center gap-2">
          {#if isRunning}
            <Button type="button" variant="secondary" size="sm" onclick={() => onPause?.()}>
              <Pause class="h-3.5 w-3.5" />
              <span>{t("composer.pause")}</span>
            </Button>
            <Button type="button" variant="secondary" size="sm" onclick={() => onStop?.()}>
              <Square class="h-3.5 w-3.5 fill-current" />
              <span>{t("composer.stop")}</span>
            </Button>
          {:else if isPaused}
            <Button
              type="button"
              variant="default"
              size="sm"
              onclick={() => {
                onResumeAction();
                onClose();
              }}
            >
              <Play class="h-3.5 w-3.5" />
              <span>{hasContent ? t("composer.sendAndResume") : t("composer.resume")}</span>
            </Button>
            <Button type="button" variant="secondary" size="sm" onclick={() => onStop?.()}>
              <Square class="h-3.5 w-3.5 fill-current" />
              <span>{t("composer.stop")}</span>
            </Button>
          {:else}
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={!hasContent}
              onclick={() => {
                onSubmitAction();
                onClose();
              }}
            >
              <ArrowUp class="h-4 w-4" />
              <span>{t("composer.send")}</span>
            </Button>
          {/if}
        </div>
      </div>
    </div>
  </div>
{/if}
