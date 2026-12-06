<script lang="ts">
  import { Dialog } from "bits-ui";
  import { X } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  interface Props {
    open?: boolean;
    title: string;
    description?: string;
    onOpenChange?: (open: boolean) => void;
    children?: Snippet;
  }

  let { open = $bindable(false), title, description, onOpenChange, children }: Props = $props();
</script>

<Dialog.Root bind:open {onOpenChange}>
  <Dialog.Portal>
    <Dialog.Overlay
      class="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] transition-opacity duration-150"
    />
    <Dialog.Content
      class="fixed top-1/2 left-1/2 z-50 w-[min(92vw,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-elevated p-5 text-ink shadow-xl"
    >
      <div class="flex items-start justify-between gap-4">
        <div>
          <Dialog.Title class="text-base font-semibold text-ink">{title}</Dialog.Title>
          {#if description}
            <Dialog.Description class="mt-1 text-sm text-ink-muted">
              {description}
            </Dialog.Description>
          {/if}
        </div>
        <Dialog.Close
          class="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-label="关闭弹窗"
        >
          <X class="h-4 w-4" />
        </Dialog.Close>
      </div>
      <div class="mt-4">
        {@render children?.()}
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
