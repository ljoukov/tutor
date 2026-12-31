<script lang="ts">
	import { onMount } from 'svelte';
	import { playMilestone, type MilestoneKind } from './milestone-effects.js';

	let { kind, seed }: { kind: MilestoneKind; seed: string } = $props();
	let canvas: HTMLCanvasElement;

	onMount(() => playMilestone(canvas, kind, seed));
</script>

<canvas bind:this={canvas} width="0" height="0" aria-hidden="true"></canvas>

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
