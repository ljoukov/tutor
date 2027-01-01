<script lang="ts">
	import Maximize from '@lucide/svelte/icons/maximize';
	import { getStudyScreen, type ReturnReason } from '#lib/focus/study-screen.svelte.js';

	let { paper }: { paper: boolean } = $props();
	const screen = getStudyScreen();
	const unavailable = $derived(screen.ready && !screen.mode.available && !screen.full);
	let choice = $state<ReturnReason | ''>('');
</script>

<section aria-labelledby="screen-title" class="gate">
	<div class="notice">
		<h1 id="screen-title">{screen.paperPauseError ? 'Check your connection' : screen.paperPausing ? 'Pausing paper…' :
			screen.needsHomeScreen ? 'Open BIO from your Home Screen' : screen.interrupted ? (paper ? 'Paper paused' : 'Practice paused') : 'Full screen required'}</h1>
		<p role="status">
			{#if screen.paperPauseError}
				BIO couldn’t confirm the pause. The timer may still be running. Reconnect to try again.
			{:else if screen.needsHomeScreen}
				Typing ends full screen in Safari. Tap <strong>Share</strong>,
				choose <strong>Add to Home Screen</strong> and leave <strong>Open as Web App</strong> on.
				Open BIO from its icon and expand it to fill the screen.
			{:else if screen.mode.split}
				Expand BIO to fill the screen and close any other windows beside it.
			{:else if unavailable}
				Use a browser that supports full screen. On iPhone or iPad, add BIO to your Home Screen and open it from there.
			{:else if screen.failed}
				Allow full screen in your browser, then try again.
			{:else if !screen.interrupted}
				Switching apps or leaving full screen pauses {paper ? 'the paper' : 'practice'}.
			{:else if !screen.full}
				Return to full screen to continue.
			{/if}
		</p>
		{#if screen.interrupted && !unavailable}
			<label>What interrupted you?
				<select bind:value={choice} required>
					<option value="" disabled>Choose a reason</option>
					<option value="break">Taking a break</option>
					<option value="thinking">Thinking</option>
					<option value="paper">Working on paper</option>
					<option value="reference">Checking a reference</option>
					<option value="distracted">Got distracted</option>
					<option value="other">Something else</option>
				</select>
			</label>
		{/if}
		{#if !unavailable}
			<button class="button primary" type="button" disabled={!screen.ready || (screen.interrupted && !choice) || (screen.mode.split && screen.full)}
				onclick={() => screen.enter(choice || undefined)}>
				{#if !screen.full}<Maximize size={17} aria-hidden="true" />{/if}
				{screen.interrupted ? (screen.full ? 'Resume' : 'Resume in full screen') : 'Enter full screen'}
			</button>
		{/if}
	</div>
</section>

<style>
	.gate { min-height: calc(100dvh - var(--app-header-height)); display: grid; align-items: center; justify-items: center; padding: 2rem 1.25rem max(2rem, 12dvh); background: var(--paper); }
	.notice { width: min(100%, 26rem); }
	h1 { font-weight: 560; }
	p { color: var(--muted); line-height: 1.5; margin-block-start: .6rem; }
	p:empty { display: none; }
	label { display: grid; gap: .45rem; margin-top: 1.2rem; font-weight: 600; }
	select { width: 100%; min-height: 44px; padding: .6rem; border-radius: .42rem; border: 1px solid var(--line); background: var(--panel); color: var(--ink); font-weight: 450; }
	button { margin-top: 1.45rem; }
	button:disabled { background: var(--soft); color: var(--muted); border-color: var(--line); cursor: default; }
	@media (max-width: 520px) { button { width: 100%; } }
</style>
