<script lang="ts">
  import ProblemProse from '#lib/components/ProblemProse.svelte';

  let {rules, diagram, example, title = 'Question rules', open = true}: {
    rules?:string; diagram?:string; example?:string; title?:string; open?:boolean;
  } = $props();
</script>

<details class="rules" {open}>
  <summary>{title}</summary>
  <div>
    {#if rules}<ProblemProse text={rules} />{/if}
    {#if diagram}<pre>{diagram}</pre>{/if}
    {#if example}
      <div>
        <p class="example-label">Example</p>
        <ProblemProse text={example} />
      </div>
    {/if}
  </div>
</details>

<style>
  .rules { margin-top:1.1rem; border-block:1px solid var(--editor-line); }
  summary { cursor:pointer; padding:.65rem .1rem; font-size:.91rem; font-weight:650; }
  .rules > div { display:grid; gap:.62rem; margin-bottom:.75rem; min-width:0; --problem-prose-size: .95rem; }
  .example-label { margin: 0 0 .25rem; font-size: .95rem; font-weight: 650; }
  pre { margin:0; padding:.65rem .8rem; border-radius:.3rem; background:var(--editor-toolbar); overflow:auto; font:.88rem/1.4 var(--mono); }
  @media (any-pointer:coarse) { summary { min-height:44px; } }
</style>
