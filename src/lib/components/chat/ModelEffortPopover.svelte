<script lang="ts">
  import { Check, ChevronDown, Cpu } from "@lucide/svelte";
  import { Popover, RadioGroup, Separator } from "bits-ui";
  import { MODEL_CAPABILITY_KEYS, REASONING_EFFORT_KEYS } from "#lib/agent/labels";
  import type { ModelDescriptor, ReasoningEffort } from "#lib/agent/types";
  import { t } from "#lib/i18n/index.svelte";

  interface Props {
    models: ModelDescriptor[];
    selectedModelId: string;
    reasoningEffort?: ReasoningEffort;
    disabled?: boolean;
    onSelect: (modelId: string, effort?: ReasoningEffort) => void;
  }

  let { models, selectedModelId, reasoningEffort, disabled = false, onSelect }: Props = $props();

  let open = $state(false);

  let activeModel = $derived(models.find((m) => m.id === selectedModelId) ?? models[0]);
  let effectiveEffort = $derived(
    reasoningEffort && activeModel?.supportedEfforts.includes(reasoningEffort)
      ? reasoningEffort
      : activeModel?.defaultEffort,
  );

  const effortOrder: ReasoningEffort[] = ["low", "medium", "high", "max"];
</script>

<Popover.Root bind:open>
  <Popover.Trigger
    {disabled}
    aria-label={t("model.selectModel")}
    class="inline-flex h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-[9px] border border-border bg-surface px-2.5 text-[13px] font-medium text-ink shadow-mini transition-all hover:border-border-strong hover:bg-subtle/60 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:h-8"
  >
    <Cpu class="h-3.5 w-3.5 shrink-0 text-ink" />
    <span class="truncate">
      {activeModel?.displayName ??
        t("model.selectModel")}{#if activeModel?.supportedEfforts.length && effectiveEffort}
        · {t(REASONING_EFFORT_KEYS[effectiveEffort])}{/if}
    </span>
    <ChevronDown class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
  </Popover.Trigger>

  <Popover.Portal>
    <Popover.Content
      side="top"
      sideOffset={8}
      align="start"
      collisionPadding={12}
      aria-label={t("model.pickerTitle")}
      class="bits-popover z-50 w-[min(92vw,380px)] rounded-2xl border border-border bg-elevated p-3.5 shadow-popover outline-none"
    >
      <div class="text-sm font-semibold text-ink">{t("model.pickerTitle")}</div>

      <div class="mt-3 space-y-1.5">
        <div class="text-[12px] font-medium text-ink-muted">{t("model.effortLabel")}</div>
        {#if activeModel && activeModel.supportedEfforts.length > 0}
          <RadioGroup.Root
            value={effectiveEffort ?? ""}
            onValueChange={(nextEffort: string) => {
              if (activeModel && nextEffort) {
                onSelect(activeModel.id, nextEffort as ReasoningEffort);
              }
            }}
            aria-label={t("model.effortLabel")}
            class="grid grid-cols-4 gap-1 rounded-[9px] bg-subtle p-1 shadow-mini-inset"
          >
            {#each effortOrder as effort (effort)}
              {@const supported = activeModel.supportedEfforts.includes(effort)}
              <RadioGroup.Item
                value={effort}
                disabled={!supported}
                class="cursor-pointer rounded-[7px] px-2 py-1 text-center text-[12px] font-medium text-ink-muted transition-all outline-none hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-mini"
              >
                {t(REASONING_EFFORT_KEYS[effort])}
              </RadioGroup.Item>
            {/each}
          </RadioGroup.Root>
        {:else}
          <p class="text-[12px] text-ink-muted">{t("model.effortUnsupported")}</p>
        {/if}
      </div>

      <Separator.Root class="my-3 h-px bg-border" />

      <div class="max-h-60 space-y-1.5 overflow-y-auto pr-1">
        {#each models as model (model.id)}
          {@const selected = model.id === activeModel?.id}
          <button
            type="button"
            onclick={() => {
              onSelect(model.id, model.defaultEffort ?? model.supportedEfforts[0]);
              open = false;
            }}
            class={[
              "w-full cursor-pointer rounded-xl border p-2.5 text-left transition-all",
              selected
                ? "border-border-strong bg-subtle shadow-mini"
                : "border-border bg-canvas/50 hover:border-border-strong hover:bg-surface",
            ]}
          >
            <div class="flex items-center justify-between gap-2">
              <span class="truncate text-[13px] font-semibold text-ink">{model.displayName}</span>
              {#if selected}
                <Check class="h-3.5 w-3.5 shrink-0 text-ink" />
              {/if}
            </div>
            <div class="mt-0.5 truncate text-[12px] text-ink-muted">
              {model.provider} · {model.contextWindowLabel} · {model.hostNodeName}
            </div>
            <div class="mt-1.5 flex flex-wrap gap-1">
              {#each model.capabilities as cap (cap)}
                <span
                  class="rounded-md border border-border/60 bg-surface/80 px-1.5 py-0.5 text-[11px] text-ink-muted"
                >
                  {t(MODEL_CAPABILITY_KEYS[cap])}
                </span>
              {/each}
            </div>
          </button>
        {/each}
      </div>
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
