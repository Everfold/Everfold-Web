<script lang="ts">
  import { ArrowUp, FileText, Maximize2, Paperclip, Pause, Play, Square, X } from "@lucide/svelte";
  import { RadioGroup } from "bits-ui";
  import type {
    ExecutionMode,
    LoopState,
    ModelDescriptor,
    ReasoningEffort,
    SessionAttachment,
  } from "#lib/agent/types";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";
  import FullscreenComposerDialog from "./FullscreenComposerDialog.svelte";
  import ModelEffortPopover from "./ModelEffortPopover.svelte";

  interface Props {
    models?: ModelDescriptor[];
    selectedModelId?: string;
    reasoningEffort?: ReasoningEffort;
    mode?: ExecutionMode;
    loopState?: LoopState;
    isRunning?: boolean;
    placeholder?: string;
    onModelEffortChange?: (modelId: string, effort?: ReasoningEffort) => void;
    onModeChange?: (mode: ExecutionMode) => void;
    onSubmit: (prompt: string, mode: ExecutionMode, attachments?: SessionAttachment[]) => void;
    onPause?: () => void;
    onResume?: (steeringMessage?: string, attachments?: SessionAttachment[]) => void;
    onStop?: () => void;
  }

  let {
    models = [],
    selectedModelId = "",
    reasoningEffort,
    mode = $bindable<ExecutionMode>("plan"),
    loopState = "idle",
    isRunning = false,
    placeholder,
    onModelEffortChange,
    onModeChange,
    onSubmit,
    onPause,
    onResume,
    onStop,
  }: Props = $props();

  let prompt = $state("");
  let attachments = $state<SessionAttachment[]>([]);
  let fullscreenOpen = $state(false);
  let dragOver = $state(false);

  const uid = $props.id();
  const textareaId = `${uid}-composer-input`;
  const fileInputId = `${uid}-file-input`;

  let effectiveRunning = $derived(
    isRunning || loopState === "planning" || loopState === "executing_action",
  );
  let isPaused = $derived(loopState === "paused");
  let hasContent = $derived(prompt.trim().length > 0 || attachments.length > 0);

  let resolvedPlaceholder = $derived(
    placeholder ?? (isPaused ? t("composer.pausedPlaceholder") : t("composer.placeholder")),
  );

  const modes: { value: ExecutionMode; label: string }[] = [
    { value: "chat", label: "Chat" },
    { value: "plan", label: "Plan" },
    { value: "auto", label: "Auto" },
  ];

  function addFiles(files: FileList | File[]) {
    const next: SessionAttachment[] = [];
    for (const file of Array.from(files)) {
      const mimeType = file.type || "application/octet-stream";
      const previewUrl = mimeType.startsWith("image/") ? URL.createObjectURL(file) : undefined;
      next.push({
        id: `att-${crypto.randomUUID().slice(0, 8)}`,
        displayName: file.name,
        mimeType,
        sizeBytes: file.size,
        previewUrl,
      });
    }
    attachments = [...attachments, ...next];
  }

  function removeAttachment(attachmentId: string) {
    const target = attachments.find((a) => a.id === attachmentId);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    attachments = attachments.filter((a) => a.id !== attachmentId);
  }

  function formatSize(bytes?: number): string {
    if (bytes === undefined) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function submitCurrent() {
    const trimmed = prompt.trim();
    if (isPaused) {
      const currentAttachments = attachments.length > 0 ? [...attachments] : undefined;
      prompt = "";
      attachments = [];
      onResume?.(trimmed || undefined, currentAttachments);
      return;
    }
    if (!hasContent || effectiveRunning) return;
    const currentAttachments = attachments.length > 0 ? [...attachments] : undefined;
    prompt = "";
    attachments = [];
    onSubmit(trimmed, mode, currentAttachments);
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (event.isComposing || event.keyCode === 229) {
        return;
      }
      if (isPaused || (!effectiveRunning && hasContent)) {
        submitCurrent();
      }
    }
  }

  function handlePaste(event: ClipboardEvent) {
    const files = event.clipboardData?.files;
    if (files && files.length > 0) {
      addFiles(files);
    }
  }

  function handleFormSubmit(event: SubmitEvent) {
    event.preventDefault();
    submitCurrent();
  }
</script>

<form
  onsubmit={handleFormSubmit}
  ondragover={(e) => {
    e.preventDefault();
    dragOver = true;
  }}
  ondragleave={() => {
    dragOver = false;
  }}
  ondrop={(e) => {
    e.preventDefault();
    dragOver = false;
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  }}
  class={[
    "rounded-2xl border bg-surface p-3 shadow-card transition-all focus-within:border-ink/30 focus-within:ring-2 focus-within:ring-ring",
    dragOver ? "border-ink bg-subtle/60" : "border-border-strong/70",
  ]}
>
  {#if attachments.length > 0}
    <div class="mb-2 flex flex-wrap gap-2">
      {#each attachments as item (item.id)}
        <span
          class="inline-flex max-w-full items-center gap-2 rounded-lg border border-border bg-subtle/60 px-2.5 py-1 text-[12px] text-ink shadow-mini"
        >
          {#if item.previewUrl}
            <img
              src={item.previewUrl}
              alt={item.displayName}
              class="h-5 w-5 shrink-0 rounded object-cover"
            />
          {:else}
            <FileText class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
          {/if}
          <span class="max-w-44 truncate">{item.displayName}</span>
          {#if item.sizeBytes !== undefined}
            <span class="shrink-0 text-[11px] text-ink-muted tabular-nums">
              {formatSize(item.sizeBytes)}
            </span>
          {/if}
          <button
            type="button"
            onclick={() => removeAttachment(item.id)}
            aria-label={t("composer.removeAttachment", { name: item.displayName })}
            class="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-ink-muted hover:bg-surface hover:text-ink"
          >
            <X class="h-3 w-3" />
          </button>
        </span>
      {/each}
    </div>
  {/if}

  <div class="flex items-start gap-1.5">
    <div class="min-w-0 flex-1">
      <label for={textareaId} class="sr-only">{t("composer.label")}</label>
      <textarea
        id={textareaId}
        bind:value={prompt}
        onkeydown={handleKeydown}
        onpaste={handlePaste}
        placeholder={resolvedPlaceholder}
        rows={2}
        class="composer-textarea resize-none border-0 bg-transparent p-1 text-base leading-relaxed text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none sm:text-[15px]"
      ></textarea>
    </div>

    <button
      type="button"
      onclick={() => {
        fullscreenOpen = true;
      }}
      aria-label={t("composer.expand")}
      title={t("composer.expand")}
      class="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-transparent text-ink-muted transition-all hover:border-border hover:bg-subtle/60 hover:text-ink active:scale-[0.96]"
    >
      <Maximize2 class="h-3.5 w-3.5" />
    </button>
  </div>

  <div
    class="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5"
  >
    <div class="flex flex-wrap items-center gap-2">
      <input
        id={fileInputId}
        type="file"
        multiple
        class="sr-only"
        onchange={(e) => {
          if (e.currentTarget.files?.length) {
            addFiles(e.currentTarget.files);
            e.currentTarget.value = "";
          }
        }}
      />
      <label
        for={fileInputId}
        aria-label={t("composer.attach")}
        title={t("composer.attach")}
        class="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-surface text-ink-muted shadow-mini transition-all hover:border-border-strong hover:bg-subtle/60 hover:text-ink active:scale-[0.98] sm:h-8 sm:w-8"
      >
        <Paperclip class="h-3.5 w-3.5" />
      </label>

      {#if models.length > 0}
        <ModelEffortPopover
          {models}
          {selectedModelId}
          {reasoningEffort}
          disabled={effectiveRunning}
          onSelect={(mId: string, eff?: ReasoningEffort) => onModelEffortChange?.(mId, eff)}
        />
      {/if}

      <RadioGroup.Root
        value={mode}
        onValueChange={(next: string) => {
          const nextMode = next as ExecutionMode;
          mode = nextMode;
          onModeChange?.(nextMode);
        }}
        aria-label={t("composer.executionMode")}
        class="inline-flex rounded-[9px] bg-subtle p-0.5 shadow-mini-inset"
      >
        {#each modes as item (item.value)}
          <RadioGroup.Item
            value={item.value}
            class="cursor-pointer rounded-[7px] px-2.5 py-1.5 text-[13px] font-medium text-ink-muted transition-all outline-none hover:text-ink data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-mini sm:py-1"
          >
            {item.label}
          </RadioGroup.Item>
        {/each}
      </RadioGroup.Root>
    </div>

    <div class="flex items-center gap-2">
      {#if effectiveRunning}
        {#if onPause}
          <Button type="button" variant="secondary" size="sm" onclick={onPause}>
            <Pause class="h-3.5 w-3.5" />
            <span>{t("composer.pause")}</span>
          </Button>
        {/if}
        <Button type="button" variant="secondary" size="sm" onclick={onStop}>
          <Square class="h-3.5 w-3.5 fill-current" />
          <span>{t("composer.stop")}</span>
        </Button>
      {:else if isPaused}
        <Button type="button" variant="default" size="sm" onclick={submitCurrent}>
          <Play class="h-3.5 w-3.5" />
          <span>{hasContent ? t("composer.sendAndResume") : t("composer.resume")}</span>
        </Button>
        <Button type="button" variant="secondary" size="sm" onclick={onStop}>
          <Square class="h-3.5 w-3.5 fill-current" />
          <span>{t("composer.stop")}</span>
        </Button>
      {:else}
        <Button
          type="submit"
          variant="default"
          size="sm"
          disabled={!hasContent}
          aria-label={t("composer.sendAria")}
        >
          <ArrowUp class="h-4 w-4" />
          <span>{t("composer.send")}</span>
        </Button>
      {/if}
    </div>
  </div>
</form>

<FullscreenComposerDialog
  open={fullscreenOpen}
  {prompt}
  {attachments}
  {models}
  {selectedModelId}
  {reasoningEffort}
  {mode}
  {loopState}
  placeholder={resolvedPlaceholder}
  onPromptChange={(value: string) => {
    prompt = value;
  }}
  onAddFiles={addFiles}
  onRemoveAttachment={removeAttachment}
  {onModelEffortChange}
  onModeChange={(nextMode: ExecutionMode) => {
    mode = nextMode;
    onModeChange?.(nextMode);
  }}
  onSubmitAction={submitCurrent}
  {onPause}
  onResumeAction={submitCurrent}
  {onStop}
  onClose={() => {
    fullscreenOpen = false;
  }}
/>
