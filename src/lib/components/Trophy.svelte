<script module lang="ts">
	import type { TrophyId } from '#lib/progress/trophies.js';
	import rocket from '#lib/assets/trophies/first-solve.webp';
	import compass from '#lib/assets/trophies/solo.webp';
	import stars from '#lib/assets/trophies/hat-trick.webp';
	import planet from '#lib/assets/trophies/transfer.webp';
	import summit from '#lib/assets/trophies/summit.webp';
	import trio from '#lib/assets/trophies/trio.webp';
	import q1 from '#lib/assets/trophies/q1.webp';
	import q2 from '#lib/assets/trophies/q2.webp';
	import q3 from '#lib/assets/trophies/q3.webp';
	import shield from '#lib/assets/trophies/full-track.webp';
	import crown from '#lib/assets/trophies/decathlon.webp';
	import cup from '#lib/assets/trophies/all-topics.webp';
	const pieces: Record<TrophyId, string> = {
		'first-solve': rocket, 'hat-trick': stars, solo: compass, transfer: planet, summit, trio,
		q1, q2, q3, 'full-track': shield, decathlon: crown, 'all-topics': cup
	};
</script>

<script lang="ts">
	let { id, locked = false, animate = false, size = 100 }: {
		id: TrophyId; locked?: boolean; animate?: boolean; size?: number
	} = $props();
</script>

<span aria-hidden="true" class:locked class:animate style:--size={size + 'px'}>
	<img width="360" height="360" src={pieces[id]} alt="" draggable="false" loading={animate ? 'eager' : 'lazy'} />
</span>

<style>
	span { display:block; width:var(--size); max-width:100%; min-width:0; aspect-ratio:1; isolation:isolate; position:relative; }
	span::before { content:''; position:absolute; inset:84% 15% 1%; border-radius:50%; background:radial-gradient(ellipse, #210c0255, transparent 71%); }
	img { position:relative; display:block; width:100%; height:auto; user-select:none; filter:drop-shadow(0 3px 2px #210c0225); }
	.locked img { filter:grayscale(.96) contrast(.85); opacity:.56; }
	@media(prefers-reduced-motion:no-preference) {
		.animate img { animation:present .64s cubic-bezier(.2,.72,.25,1) both; transform-origin:50% 82%; }
		@keyframes present {
			from { transform:perspective(340px) translateY(-10%) rotateY(-60deg) scale(.55); opacity:0; }
			50% { transform:perspective(340px) translateY(-6%) rotateY(10deg) scale(1.13); }
			75% { transform:perspective(340px) translateY(2%) rotateY(-5deg) scale(.97); }
			to { transform:none; }
		}
	}
</style>
