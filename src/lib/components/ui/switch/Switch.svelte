<script lang="ts">
  import { Switch as BitsSwitch } from "bits-ui";
  import { cn } from "#lib/utils";

  interface Props {
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    id?: string;
    ariaLabel?: string;
    class?: string;
  }

  let {
    checked = $bindable(false),
    onCheckedChange,
    disabled = false,
    id,
    ariaLabel,
    class: className,
  }: Props = $props();
</script>

<BitsSwitch.Root
  {id}
  {checked}
  {onCheckedChange}
  {disabled}
  aria-label={ariaLabel}
  class={cn(
    "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 shadow-mini-inset transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand data-[state=unchecked]:bg-border-strong/70",
    className,
  )}
>
  <BitsSwitch.Thumb
    class="pointer-events-none block size-5 rounded-full shadow-mini transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-brand-ink data-[state=unchecked]:translate-x-0 data-[state=unchecked]:bg-surface"
  />
</BitsSwitch.Root>
