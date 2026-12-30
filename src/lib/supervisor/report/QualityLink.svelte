<script lang="ts">
	import { goto } from '$app/navigation';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { problemUrl } from './format.js';

	let { uid, problemId, attemptId, date, label = 'View code review' }: {
		uid: string; problemId: string; attemptId: string; date: string | null; label?: string;
	} = $props();
	const href = $derived(problemUrl(uid, problemId, 'saved-' + attemptId, date) + '&view=quality');

	function open(event: MouseEvent) {
		if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		// A deliberate click can start a missing review. A preload or pasted URL only reads.
		void goto(href, { state: { requestCodeReview: href } });
	}
</script>

<a {href} onclick={open}>{label}<ArrowRight size={14} aria-hidden="true" /></a>

<style>
	a { display: inline-flex; align-items: center; gap: .3rem; font-weight: 620; font-size: .86rem; color: var(--link); text-underline-offset: .18em; min-height: 30px; }
	@media(any-pointer: coarse) { a { min-height: 44px; } }
</style>
