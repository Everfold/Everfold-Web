<script lang="ts">
  import { Check, ChevronDown, Cpu } from "@lucide/svelte";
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

  function handleWindowClick() {
    if (open) open = false;
  }
</script>

<svelte:window onclick={handleWindowClick} />

<div class="relative inline-block max-w-full">
  <button
    type="button"
    {disabled}
    onclick={(e) => {
      e.stopPropagation();
      open = !open;
    }}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-label={t("model.selectModel")}
    class="inline-flex h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-subtle/60 px-2.5 text-[13px] font-medium text-ink transition-colors hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-60 sm:h-8"
  >
    <Cpu class="h-3.5 w-3.5 shrink-0 text-brand" />
    <span class="truncate">
      {activeModel?.displayName ??
        t("model.selectModel")}{#if activeModel?.supportedEfforts.length && effectiveEffort}
        · {t(REASONING_EFFORT_KEYS[effectiveEffort])}{/if}
    </span>
    <ChevronDown class="h-3.5 w-3.5 shrink-0 text-ink-muted" />
  </button>

  {#if open}
    <div
      role="dialog"
      tabindex="-1"
      aria-label={t("model.pickerTitle")}
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => {
        if (e.key === "Escape") open = false;
      }}
      class="absolute bottom-full left-0 z-50 mb-2 w-[min(92vw,380px)] rounded-2xl border border-border bg-elevated p-3.5 shadow-xl"
    >
      <div class="text-sm font-semibold text-ink">{t("model.pickerTitle")}</div>

      <div class="mt-3 space-y-1.5">
        <div class="text-[12px] font-medium text-ink-muted">{t("model.effortLabel")}</div>
        {#if activeModel && activeModel.supportedEfforts.length > 0}
          <div class="grid grid-cols-4 gap-1 rounded-lg border border-border bg-subtle/60 p-0.5">
            {#each effortOrder as effort (effort)}
              {@const supported = activeModel.supportedEfforts.includes(effort)}
              {@const selected = effectiveEffort === effort}
              <button
                type="button"
                disabled={!supported}
                onclick={() => onSelect(activeModel.id, effort)}
                class={[
                  "cursor-pointer rounded-md px-2 py-1 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  selected ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink",
                ]}
              >
                {t(REASONING_EFFORT_KEYS[effort])}
              </button>
            {/each}
          </div>
        {:else}
          <p class="text-[12px] text-ink-muted">{t("model.effortUnsupported")}</p>
        {/if}
      </div>

      <div class="mt-3 max-h-60 space-y-1.5 overflow-y-auto pr-1">
        {#each models as model (model.id)}
          {@const selected = model.id === activeModel?.id}
          <button
            type="button"
            onclick={() => {
              onSelect(model.id, model.defaultEffort ?? model.supportedEfforts[0]);
              open = false;
            }}
            class={[
              "w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors",
              selected
                ? "border-brand bg-brand-soft"
                : "border-border bg-canvas/50 hover:border-border-strong",
            ]}
          >
            <div class="flex items-center justify-between gap-2">
              <span class="truncate text-[13px] font-semibold text-ink">{model.displayName}</span>
              {#if selected}
                <Check class="h-3.5 w-3.5 shrink-0 text-brand" />
              {/if}
            </div>
            <div class="mt-0.5 truncate text-[12px] text-ink-muted">
              {model.provider} · {model.contextWindowLabel} · {model.hostNodeName}
            </div>
            <div class="mt-1.5 flex flex-wrap gap-1">
              {#each model.capabilities as cap (cap)}
                <span class="rounded bg-subtle px-1.5 py-0.5 text-[11px] text-ink-muted">
                  {t(MODEL_CAPABILITY_KEYS[cap])}
                </span>
              {/each}
            </div>
          </button>
        {/each}
      </div>

      <p class="mt-2.5 text-[11px] text-ink-muted">{t("model.applyNextTurn")}</p>
    </div>
  {/if}
</div>
