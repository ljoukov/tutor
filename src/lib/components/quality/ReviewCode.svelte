<script lang="ts">
	import { pythonTokens } from '#lib/python/highlight.js';

	let { label, code, start }: { label: string; code: string; start?: number } = $props();
	const lines = $derived.by(() => {
		const rows: ReturnType<typeof pythonTokens>[] = [[]];
		for (const part of pythonTokens(code)) {
			for (const [i, text] of part.text.split('\n').entries()) {
				if (i) rows.push([]);
				if (text) rows.at(-1)!.push({ text, style: part.style });
			}
		}
		return rows;
	});
</script>

<div class="source">
	<h4>{label}</h4>
	{#if code}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Long code can be scrolled with the keyboard.) -->
		<pre tabindex="0" dir="ltr" role="region" aria-label={label}><code class:excerpt={start !== undefined}>{#each lines as line, index}<span class="line" data-line={index + (start ?? 1)}>{#each line as part}<span class={part.style}>{part.text}</span>{/each}</span>{#if index !== lines.length - 1}{'\n'}{/if}{/each}</code></pre>
	{:else}
		<p>Remove these lines.</p>
	{/if}
</div>

<style>
	.source { border: 1px solid var(--line); background: var(--editor-bg); border-radius: .45rem; min-width: 0; overflow: hidden; }
	h4 { background: var(--panel); padding: .55rem .8rem; line-height: 1.35; margin: 0; font-family: inherit; font-size: .88rem; font-weight: 640; border-bottom: 1px solid var(--line); }
	pre { overflow: auto; margin: 0; padding: .7rem .85rem .85rem 0; max-height: 65vh; color: var(--editor-ink); tab-size: 4; }
	pre:focus-visible { outline-offset: -2px; }
	code { font: .85rem/1.65 var(--mono); }
	p { padding: .9rem; margin: 0; font-size: .9rem; color: var(--editor-comment); }
	.line::before { display: inline-block; content: attr(data-line); min-width: 3.5ch; padding: 0 1em 0 .6em; text-align: end; color: var(--editor-comment); font-size: .9em; user-select: none; }
	.excerpt { display: block; white-space: normal; }
	.excerpt .line { display: block; position: relative; min-height: 1.65em; white-space: pre-wrap; overflow-wrap: anywhere; padding-inline-start: 5ch; }
	.excerpt .line::before { position: absolute; inset-inline-start: 0; padding-inline: 0; width: 4ch; }
	.py-keyword { color: var(--editor-keyword); }
	.py-string { color: var(--editor-string); }
	.py-number { color: var(--editor-number); }
	.py-function { color: var(--editor-function); }
	.py-comment { color: var(--editor-comment); }
</style>
