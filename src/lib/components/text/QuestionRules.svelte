<script lang="ts">
  let {rules, diagram, example, title = 'Question rules', open = true}: {
    rules:string; diagram?:string; example?:string; title?:string; open?:boolean;
  } = $props();
</script>

<details class="rules" {open}>
  <summary>{title}</summary>
  <div>
    {#if rules}<p>{rules}</p>{/if}
    {#if diagram}<pre>{diagram}</pre>{/if}
    {#if example}<p><strong>Example</strong><br />{example}</p>{/if}
  </div>
</details>

<style>
  .rules { margin-top:1.1rem; border-block:1px solid var(--editor-line); }
  summary { cursor:pointer; padding:.65rem .1rem; font-size:.91rem; font-weight:650; }
  .rules > div { display:grid; gap:.62rem; margin-bottom:.75rem; min-width:0; }
  p { white-space:pre-wrap; overflow-wrap:anywhere; line-height:1.55; color:var(--editor-ink); font-size:.95rem; }
  pre { margin:0; padding:.65rem .8rem; border-radius:.3rem; background:var(--editor-toolbar); overflow:auto; font:.88rem/1.4 var(--mono); }
  @media (any-pointer:coarse) { summary { min-height:44px; } }
</style>
