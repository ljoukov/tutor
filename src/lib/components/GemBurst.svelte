<script lang="ts">
	import type { SolutionQuality } from '#lib/progress/quality.js';

	let { x, y, gems }: { x: number; y: number; gems: SolutionQuality['gems'] } = $props();
	const facets = Array.from({ length: 30 }, (_, index) => {
		const angle = index * 2.39996;
		const distance = .36 + ((index * 17) % 29) / 44;
		const dx = Math.cos(angle) * distance;
		const dy = Math.sin(angle) * distance;
		const size = 4 + (index * 7) % 10;
		return `--dx:${(dx * 100).toFixed(2)};--dy:${(dy * 100).toFixed(2)};--size:${size}px;--spin:${(index * 71) % 360}deg;--delay:${index % 6 * 20}ms`;
	});
</script>

<div class="burst" data-gems={gems} aria-hidden="true" style:left={`${x}px`} style:top={`${y}px`}>
	<span class="halo"></span>
	{#each facets as style, index (index)}
		<i {style}></i>
	{/each}
</div>

<style>
	.burst {
		--stone: #68ead5;
		--light: #d0fff0;
		--shade: #148b81;
		--reach: min(2.55px, .53vw);
		position: fixed;
		z-index: 1;
		width: 0;
		height: 0;
		display: none;
		pointer-events: none;
	}
	.burst[data-gems='2'] { --stone: #76ddff; --light: #e4f8ff; --shade: #1379bc; }
	.burst[data-gems='3'] { --stone: #d8a7ff; --light: #fff5d1; --shade: #8153df; }
	@media (prefers-reduced-motion: no-preference) {
		.burst { display: block; }
		.burst i, .halo { position: absolute; inset: 0 auto auto 0; }
		.burst i {
			width: var(--size);
			height: calc(var(--size) * 1.36);
			background: linear-gradient(43deg, var(--shade) 3%, var(--stone) 45%, var(--light) 47%, var(--stone) 77%, var(--shade));
			clip-path: polygon(50% 0%, 100% 42%, 50% 100%, 0 42%);
			animation: facet 1000ms var(--delay) cubic-bezier(.1,.7,.27,1) both;
		}
		.burst i:nth-of-type(4n) {
			clip-path: polygon(50% 0%, 58% 39%, 100% 50%, 58% 60%, 50% 100%, 42% 60%, 0 50%, 42% 39%);
			background: var(--light);
			animation-duration: 760ms;
		}
		.halo {
			width: 5.5rem;
			height: 5.5rem;
			border: 1px solid var(--stone);
			border-radius: 50%;
			box-shadow: inset 0 0 12px color-mix(in srgb, var(--stone) 35%, transparent), 0 0 12px var(--stone);
			animation: shimmer 630ms ease-out both;
		}
		@keyframes facet {
			0% { opacity: 0; transform: translate(-50%, -50%) scale(.1); }
			16% { opacity: .95; }
			64% { opacity: .9; }
			100% { opacity: 0; transform: translate(calc(var(--dx) * var(--reach)), calc(var(--dy) * var(--reach) + 1.1rem)) rotate(var(--spin)) scale(.68); }
		}
		@keyframes shimmer {
			from { opacity: .72; transform: translate(-50%, -50%) scale(.15); }
			to { opacity: 0; transform: translate(-50%, -50%) scale(1.65); }
		}
	}
</style>
