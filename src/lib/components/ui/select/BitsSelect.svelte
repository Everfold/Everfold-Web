<script lang="ts">
  import { Check, ChevronsUpDown } from "@lucide/svelte";
  import { Select } from "bits-ui";
  import { cn } from "#lib/utils";

  export interface SelectOption {
    value: string;
    label: string;
  }

  interface Props {
    items: SelectOption[];
    value: string;
    onValueChange: (value: string) => void;
    ariaLabel?: string;
    placeholder?: string;
    triggerClass?: string;
    contentClass?: string;
  }

  let {
    items,
    value,
    onValueChange,
    ariaLabel,
    placeholder = "",
    triggerClass,
    contentClass,
  }: Props = $props();

  let selectedLabel = $derived(
    items.find((item) => item.value === value)?.label ?? placeholder ?? value,
  );
</script>

<Select.Root type="single" {items} {value} {onValueChange}>
  <Select.Trigger
    aria-label={ariaLabel}
    class={cn(
      "inline-flex h-9 cursor-pointer items-center justify-between gap-2 rounded-[9px] border border-border-strong/80 bg-surface px-3 text-sm font-medium text-ink shadow-mini transition-all hover:border-border-strong hover:bg-subtle/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-8 sm:text-[13px]",
      triggerClass,
    )}
  >
    <span class="truncate">{selectedLabel}</span>
    <ChevronsUpDown class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
  </Select.Trigger>

  <Select.Portal>
    <Select.Content
      sideOffset={6}
      collisionPadding={12}
      class={cn(
        "bits-popover z-50 max-h-72 min-w-[var(--bits-select-anchor-width)] overflow-hidden rounded-xl border border-border bg-elevated p-1 shadow-popover outline-none",
        contentClass,
      )}
    >
      <Select.Viewport class="space-y-0.5">
        {#each items as item (item.value)}
          <Select.Item
            value={item.value}
            label={item.label}
            class="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ink outline-none select-none data-[highlighted]:bg-subtle data-[selected]:font-medium"
          >
            {#snippet children({ selected })}
              <span class="truncate">{item.label}</span>
              {#if selected}
                <Check class="h-3.5 w-3.5 shrink-0 text-ink" />
              {/if}
            {/snippet}
          </Select.Item>
        {/each}
      </Select.Viewport>
    </Select.Content>
  </Select.Portal>
</Select.Root>
