<script lang="ts">
	import one from '#lib/assets/quality/one.webp';
	import two from '#lib/assets/quality/two.webp';
	import three from '#lib/assets/quality/three.webp';
	import firstGem from '#lib/assets/quality/first-gem.webp';
	import perfectCut from '#lib/assets/quality/perfect-cut.webp';
	import collection from '#lib/assets/quality/ten-gems.webp';
	import type { GemArtwork } from '#lib/progress/quality.js';

	let { artwork, size = 56 }: { artwork: GemArtwork; size?: number } = $props();
	const images: Record<GemArtwork, string> = {
		1: one, 2: two, 3: three, 'first-gem': firstGem, 'perfect-cut': perfectCut, 'ten-gems': collection
	};
</script>

<img src={images[artwork]} alt="" width={size} height={size} decoding="async" draggable="false" />

<style>
	img { display: block; flex: none; object-fit: contain; }
</style>
