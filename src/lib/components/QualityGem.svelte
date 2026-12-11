<script lang="ts">
	import one from '#lib/assets/quality/one.webp';
	import two from '#lib/assets/quality/two.webp';
	import three from '#lib/assets/quality/three.webp';
	import firstGem from '#lib/assets/quality/first-gem.webp';
	import perfectCut from '#lib/assets/quality/perfect-cut.webp';
	import collection from '#lib/assets/quality/ten-gems.webp';
	import starCut from '#lib/assets/quality/five-perfect.webp';
	import sapphireShield from '#lib/assets/quality/25-gems.webp';
	import amberCrown from '#lib/assets/quality/50-gems.webp';
	import diamondLaureate from '#lib/assets/quality/fifteen-perfect.webp';
	import moonstoneCrown from '#lib/assets/quality/100-gems.webp';
	import sunstoneCrown from '#lib/assets/quality/200-gems.webp';
	import type { GemArtwork } from '#lib/progress/quality.js';

	let { artwork, size = 56, loading }: { artwork: GemArtwork; size?: number; loading?: 'eager' | 'lazy' } = $props();
	const images: Record<GemArtwork, string> = {
		1: one, 2: two, 3: three,
		'first-gem': firstGem, 'perfect-cut': perfectCut, 'ten-gems': collection,
		'five-perfect': starCut, '25-gems': sapphireShield, '50-gems': amberCrown,
		'fifteen-perfect': diamondLaureate, '100-gems': moonstoneCrown, '200-gems': sunstoneCrown
	};
</script>

<img src={images[artwork]} alt="" width={size} height={size} {loading} decoding="async" draggable="false" />

<style>
	img { display: block; flex: none; object-fit: contain; }
</style>
