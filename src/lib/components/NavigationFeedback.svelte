<script lang="ts">
	import { navigating } from '$app/state';

	let visible = $state(false);
	$effect(() => {
		if (!navigating.to || navigating.shallow) return;
		const wait = setTimeout(() => { visible = true; }, 160);
		return () => { clearTimeout(wait); visible = false; };
	});
</script>

{#if visible}
	<div class="navigation-progress" role="progressbar" aria-label="Loading page"></div>
{/if}

<style>
	.navigation-progress {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto;
		height: 3px;
		overflow: hidden;
		pointer-events: none;
		background: color-mix(in srgb, var(--accent) 20%, transparent);
	}
	.navigation-progress::after {
		content: '';
		display: block;
		width: 42%;
		height: 100%;
		background: var(--accent);
		animation: travel 1.2s ease-in-out infinite;
	}
	@keyframes travel { from { transform: translateX(-100%); } to { transform: translateX(240%); } }
	@media (prefers-reduced-motion: reduce) {
		.navigation-progress::after { animation: none; width: 100%; }
	}
</style>
