<script lang="ts">
  let { orientation, label, panel, value = $bindable(), min, max, pixels = false, trailing = false }: {
    orientation: 'horizontal' | 'vertical'; label: string; panel: string;
    value: number; min: number; max: number; pixels?: boolean; trailing?: boolean;
  } = $props();

  let drag: { start: number; value: number; length: number; pointer: number } | undefined;
  const vertical = $derived(orientation === 'vertical');
  const direction = $derived(trailing ? -1 : 1);
  function set(next: number) { value = Math.min(max, Math.max(min, Math.round(next))); }
  function start(event: PointerEvent) {
    if (event.button !== 0) return;
    const divider = event.currentTarget as HTMLElement;
    const rect = divider.parentElement!.getBoundingClientRect();
    drag = { start: vertical ? event.clientX : event.clientY, length: vertical ? rect.width : rect.height, value, pointer: event.pointerId };
    divider.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function move(event: PointerEvent) {
    if (drag?.pointer !== event.pointerId || !drag.length) return;
    const offset = (vertical ? event.clientX : event.clientY) - drag.start;
    set(drag.value + direction * (pixels ? offset : 100 * offset / drag.length));
  }
  function keys(event: KeyboardEvent) {
    const step = direction * (pixels ? (event.shiftKey ? 48 : 16) : (event.shiftKey ? 10 : 2));
    if (event.key === (vertical ? 'ArrowLeft' : 'ArrowUp')) set(value - step);
    else if (event.key === (vertical ? 'ArrowRight' : 'ArrowDown')) set(value + step);
    else if (event.key === 'Home') set(min);
    else if (event.key === 'End') set(max);
    else return;
    event.preventDefault();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (A focusable separator implements the WAI-ARIA window splitter pattern.) -->
<div class="divider" class:vertical role="separator" tabindex="0" aria-label={label} aria-orientation={orientation}
  aria-controls={panel} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max} aria-valuetext={`${value} ${pixels ? 'pixels' : 'percent'}`}
  onpointerdown={start} onpointermove={move} onlostpointercapture={() => drag = undefined} onkeydown={keys}></div>

<style>
  .divider { display: grid; place-items: center; min-height: 0; min-width: 0; cursor: row-resize; touch-action: none; user-select: none; }
  .vertical { cursor: col-resize; }
  .divider::after { content: ''; height: 3px; width: 30px; border-radius: 2px; background: var(--editor-line); }
  .vertical::after { height: 30px; width: 3px; }
  .divider:hover::after, .divider:focus-visible::after { background: var(--editor-focus); }
  .divider:focus-visible { outline: none; }
  @container workspace (max-width: 740px) { .divider { display: none; } }
</style>
