<script module lang="ts">
	import type { TrophyId } from '#lib/progress/trophies.js';
	const pieces = import.meta.glob<string>('../assets/trophies/*.webp', { eager: true, import: 'default' });
</script>

<script lang="ts">
	import { playTrophy } from './trophy-effects.js';
	let { id, locked = false, animate = false, reveal = false, size = 100 }: {
		id: TrophyId; locked?: boolean; animate?: boolean; reveal?: boolean; size?: number
	} = $props();
	let canvas = $state<HTMLCanvasElement>();
	$effect(() => {
		if (canvas && animate) return playTrophy(canvas, '/trophies/' + id + '.webp', id, reveal);
	});
</script>

<span aria-hidden="true" class:locked class:animate style:--size={size + 'px'}>
	<img width="360" height="360" src={pieces['../assets/trophies/' + id + '.webp']} alt="" draggable="false" loading={animate ? 'eager' : 'lazy'} />
	{#if animate}<canvas width="0" height="0" bind:this={canvas}></canvas>{/if}
</span>

<style>

	span { display:block; width:var(--size); max-width:100%; min-width:0; aspect-ratio:1; isolation:isolate; position:relative; }
	span::before { content:''; position:absolute; inset:84% 15% 1%; border-radius:50%; background:radial-gradient(ellipse, #210c0255, transparent 71%); }
	img, canvas { position:relative; display:block; width:100%; height:auto; user-select:none; filter:drop-shadow(0 3px 2px #210c0225); }
	canvas { position:absolute; inset:0; pointer-events:none; opacity:0; height:100%; }
	span:global([data-playing]) canvas { opacity:1; }
	span:global([data-playing]) img { opacity:0; }
	.locked img { filter:grayscale(.96) contrast(.85); opacity:.56; }
	@media(prefers-reduced-motion:no-preference) {
		.animate { animation:present .45s cubic-bezier(.2,.72,.25,1) both; transform-origin:50% 82%; }
		@keyframes present {
			from { transform:translateY(6%) scale(.82); opacity:0; }
			50% { transform:translateY(-3%) scale(1.06); }
			75% { transform:translateY(1%) scale(.99); }
			to { transform:none; }
		}
	}
</style>
