<script lang="ts">
  import { AlertDialog, Dialog } from "bits-ui";
  import type { Thread } from "#lib/agent/types";
  import { Button } from "#lib/components/ui/button";
  import { t } from "#lib/i18n/index.svelte";

  interface Props {
    renameTarget: Thread | null;
    deleteTarget: Thread | null;
    onCloseRename: () => void;
    onConfirmRename: (title: string) => void;
    onCloseDelete: () => void;
    onConfirmDelete: () => void;
  }

  let {
    renameTarget,
    deleteTarget,
    onCloseRename,
    onConfirmRename,
    onCloseDelete,
    onConfirmDelete,
  }: Props = $props();

  let draftOverride = $state<string | null>(null);
  let renameValue = $derived(draftOverride ?? renameTarget?.title ?? "");

  function focusAndSelect(el: HTMLInputElement) {
    queueMicrotask(() => {
      el.focus();
      el.select();
    });
  }

  function closeRename() {
    draftOverride = null;
    onCloseRename();
  }

  function submitRename(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    draftOverride = null;
    onConfirmRename(trimmed);
  }
</script>

<Dialog.Root
  open={renameTarget !== null}
  onOpenChange={(nextOpen: boolean) => {
    if (!nextOpen) closeRename();
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="bits-overlay fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
    <Dialog.Content
      onOpenAutoFocus={(e: Event) => {
        e.preventDefault();
      }}
      class="bits-dialog fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-elevated p-5 shadow-popover outline-none"
    >
      <Dialog.Title class="text-base font-semibold text-ink">
        {t("dialog.renameTitle")}
      </Dialog.Title>

      <form onsubmit={submitRename}>
        <input
          {@attach focusAndSelect}
          type="text"
          value={renameValue}
          oninput={(e) => {
            draftOverride = e.currentTarget.value;
          }}
          placeholder={t("dialog.renamePlaceholder")}
          class="mt-3.5 w-full rounded-[9px] border border-border-strong/80 bg-canvas px-3 py-2 text-base text-ink shadow-mini-inset transition-colors focus:border-ink/40 focus:ring-2 focus:ring-ring focus:outline-none sm:text-sm"
        />

        <div class="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onclick={closeRename}>
            {t("dialog.cancel")}
          </Button>
          <Button
            type="submit"
            variant="default"
            size="sm"
            disabled={renameValue.trim().length === 0}
          >
            {t("dialog.renameSave")}
          </Button>
        </div>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<AlertDialog.Root
  open={deleteTarget !== null}
  onOpenChange={(nextOpen: boolean) => {
    if (!nextOpen) onCloseDelete();
  }}
>
  {@const isRunning =
    deleteTarget?.loopState === "planning" ||
    deleteTarget?.loopState === "executing_action" ||
    deleteTarget?.loopState === "paused"}
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="bits-overlay fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
    <AlertDialog.Content
      class="bits-dialog fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-elevated p-5 shadow-popover outline-none"
    >
      <AlertDialog.Title class="text-base font-semibold text-ink">
        {t("dialog.deleteTitle")}
      </AlertDialog.Title>

      {#if deleteTarget}
        <AlertDialog.Description class="mt-2 text-sm leading-relaxed text-ink-muted">
          {isRunning
            ? t("dialog.deleteRunningBody", { title: deleteTarget.title })
            : t("dialog.deleteBody", { title: deleteTarget.title })}
        </AlertDialog.Description>
      {/if}

      <div class="mt-4 flex justify-end gap-2">
        <AlertDialog.Cancel
          type="button"
          class="inline-flex h-7 cursor-pointer items-center justify-center rounded-[9px] border border-border bg-surface px-2.5 text-[0.8rem] font-medium text-ink shadow-mini transition-all hover:border-border-strong hover:bg-subtle active:scale-[0.98]"
        >
          {t("dialog.cancel")}
        </AlertDialog.Cancel>
        <AlertDialog.Action
          type="button"
          onclick={onConfirmDelete}
          class="inline-flex h-7 cursor-pointer items-center justify-center rounded-[9px] border border-destructive/25 bg-destructive/10 px-2.5 text-[0.8rem] font-medium text-destructive transition-all hover:bg-destructive/15 active:scale-[0.98]"
        >
          {t("dialog.deleteConfirm")}
        </AlertDialog.Action>
      </div>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
