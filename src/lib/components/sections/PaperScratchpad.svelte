<script lang="ts">
	import { onMount } from 'svelte';
	import PythonScratchpad from '#lib/components/text/PythonScratchpad.svelte';

	let { storageKey }: { storageKey: string } = $props();
	let values = $state({ code: '', input: '' });
	let ready = $state(false);
	let canSave = $state(true);

	onMount(() => {
		try {
			values.code = localStorage.getItem(storageKey + ':code') ?? '';
			values.input = localStorage.getItem(storageKey + ':input') ?? '';
		} catch { canSave = false; }
		ready = true;
	});

	function update(field: 'code' | 'input', value: string) {
		values[field] = value;
		try {
			const key = storageKey + ':' + field;
			if (value) localStorage.setItem(key, value);
			else localStorage.removeItem(key);
		} catch { canSave = false; }
	}
</script>

<div>
	{#if ready}
		<PythonScratchpad code={values.code} input={values.input}
			onchange={(value) => update('code', value)} oninput={(value) => update('input', value)} />
	{/if}
	{#if !canSave}<p role="status">Couldn’t save your draft on this device.</p>{/if}
</div>

<style>
	div { min-width: 0; }
	p { color: var(--muted); margin-top: .5rem; font-size: .85rem; }
</style>
