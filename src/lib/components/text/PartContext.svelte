<script lang="ts">
  import ProblemProse from '#lib/components/ProblemProse.svelte';

  let { text }: { text: string } = $props();
  const blocks = $derived.by(() => {
    if (/^[ \t]*(?:`{3,}|~{3,})/m.test(text)) return [{ grid: false, text }];
    const result: { grid:boolean; text:string }[] = [];
    for (const line of text.split('\n')) {
      const list = /^\s*(?:[-+*]|\d+[.)])\s+/.test(line);
      const grid = !list && (/^\s{2,}\S/.test(line) || /^[0-9A-Z.#+|*+\-/\\\s]+$/.test(line) && !!line.trim());
      const previous = result.at(-1);
      if (previous?.grid === grid) previous.text += '\n' + line;
      else result.push({ grid, text:line });
    }
    return result.filter((block) => block.text.trim());
  });
</script>

<div class="part-context">
  {#each blocks as block}
    {#if block.grid}<pre>{block.text}</pre>{:else}<ProblemProse text={block.text.trim()} />{/if}
  {/each}
</div>

<style>
  .part-context { display:grid; gap:.45rem; margin:.75rem 0; }
  pre { margin:0; padding:.65rem .8rem; border-radius:.3rem; background:var(--editor-toolbar); overflow:auto; font:.88rem/1.4 var(--mono); }
</style>
