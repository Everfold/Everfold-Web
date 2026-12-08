<script lang="ts">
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

  function handleWindowKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    if (renameTarget) closeRename();
    if (deleteTarget) onCloseDelete();
  }

  function submitRename(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    draftOverride = null;
    onConfirmRename(trimmed);
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if renameTarget}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="rename-dialog-title"
  >
    <form
      onsubmit={submitRename}
      class="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl"
    >
      <h2 id="rename-dialog-title" class="text-base font-semibold text-ink">
        {t("dialog.renameTitle")}
      </h2>

      <input
        {@attach focusAndSelect}
        type="text"
        value={renameValue}
        oninput={(e) => {
          draftOverride = e.currentTarget.value;
        }}
        placeholder={t("dialog.renamePlaceholder")}
        class="mt-3 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-base text-ink focus:border-brand focus:outline-none sm:text-sm"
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
  </div>
{/if}

{#if deleteTarget}
  {@const isRunning =
    deleteTarget.loopState === "planning" ||
    deleteTarget.loopState === "executing_action" ||
    deleteTarget.loopState === "paused"}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="delete-dialog-title"
  >
    <div class="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
      <h2 id="delete-dialog-title" class="text-base font-semibold text-ink">
        {t("dialog.deleteTitle")}
      </h2>
      <p class="mt-2 text-sm leading-relaxed text-ink-muted">
        {isRunning
          ? t("dialog.deleteRunningBody", { title: deleteTarget.title })
          : t("dialog.deleteBody", { title: deleteTarget.title })}
      </p>

      <div class="mt-4 flex justify-end gap-2">
        <Button type="button" variant="secondary" size="sm" onclick={onCloseDelete}>
          {t("dialog.cancel")}
        </Button>
        <Button type="button" variant="destructive" size="sm" onclick={onConfirmDelete}>
          {t("dialog.deleteConfirm")}
        </Button>
      </div>
    </div>
  </div>
{/if}
