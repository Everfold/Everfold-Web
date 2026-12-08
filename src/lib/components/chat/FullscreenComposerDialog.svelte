<script lang="ts">
  import { ArrowUp, Minimize2, Paperclip, Pause, Play, Square } from "@lucide/svelte";
  import { Dialog, RadioGroup } from "bits-ui";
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
</script>

<Dialog.Root
  {open}
  onOpenChange={(nextOpen: boolean) => {
    if (!nextOpen) onClose();
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="bits-overlay fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
    <Dialog.Content
      aria-label={t("composer.fullscreenTitle")}
      onOpenAutoFocus={(e: Event) => {
        e.preventDefault();
      }}
      class="bits-dialog fixed inset-3 z-50 mx-auto flex max-w-4xl flex-col rounded-2xl border border-border bg-surface p-4 shadow-popover outline-none sm:inset-6 sm:p-5"
    >
      <div class="flex items-center justify-between gap-3 border-b border-border pb-3">
        <Dialog.Title class="text-sm font-semibold text-ink">
          {t("composer.fullscreenTitle")}
        </Dialog.Title>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onclick={onClose}
          aria-label={t("composer.collapseFullscreen")}
          class="h-9 w-9"
        >
          <Minimize2 class="h-4 w-4" />
        </Button>
      </div>

      {#if attachments.length > 0}
        <div class="mt-3 flex flex-wrap gap-2">
          {#each attachments as item (item.id)}
            <span
              class="inline-flex max-w-full items-center gap-2 rounded-lg border border-border bg-subtle/60 px-2.5 py-1 text-[12px] text-ink shadow-mini"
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
            class="inline-flex h-8 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-surface px-2.5 text-ink-muted shadow-mini transition-all hover:border-border-strong hover:bg-subtle/60 hover:text-ink active:scale-[0.98]"
          >
            <Paperclip class="h-3.5 w-3.5" />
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

          <RadioGroup.Root
            value={mode}
            onValueChange={(next: string) => onModeChange(next as ExecutionMode)}
            aria-label={t("composer.executionMode")}
            class="inline-flex rounded-[9px] bg-subtle p-0.5 shadow-mini-inset"
          >
            {#each modes as item (item.value)}
              <RadioGroup.Item
                value={item.value}
                class="cursor-pointer rounded-[7px] px-2.5 py-1 text-[13px] font-medium text-ink-muted transition-all outline-none hover:text-ink data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-mini"
              >
                {item.label}
              </RadioGroup.Item>
            {/each}
          </RadioGroup.Root>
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
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
