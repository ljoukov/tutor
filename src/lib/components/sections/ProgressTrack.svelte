<script lang="ts">
	import Check from '@lucide/svelte/icons/check';

	type Item = { id: string; title: string; status: 'Solved' | 'In progress' | 'Untried' };

	let { number, title, exercises }: { number: number; title: string; exercises: Item[] } = $props();
	let solved = $derived(exercises.filter((exercise) => exercise.status === 'Solved').length);
</script>

<div class="track" data-track={number}>
	<div class="track-copy">
		<span class="number">Q{number}</span>
		<h3>{title}</h3>
	</div>
	<span class="summary">{solved} of {exercises.length} solved</span>
	{#if exercises.length}
		<ul class="exercise-markers" aria-label={`${title} exercise statuses`}>
			{#each exercises as exercise (exercise.id)}
				<li class:solved={exercise.status === 'Solved'} class:attempted={exercise.status === 'In progress'} title={`${exercise.title} · ${exercise.status}`}>
					<span class="visually-hidden">{exercise.title} · {exercise.status}</span>
					{#if exercise.status === 'Solved'}<Check size={14} aria-hidden="true" />{:else if exercise.status === 'In progress'}<span class="attempt-mark" aria-hidden="true"></span>{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.track {
		display: grid;
		grid-template-columns: minmax(14rem, 1fr) auto;
		gap: 0.7rem 1.5rem;
		padding: 1.15rem 0;
		border-top: 1px solid var(--line);
		align-items: center;
	}
	.track-copy { display: flex; align-items: baseline; gap: 0.75rem; }
	.track[data-track='1'] { --track-ink: var(--blue); --track-surface: var(--blue-soft); }
	.track[data-track='2'] { --track-ink: var(--sage); --track-surface: var(--sage-soft); }
	.track[data-track='3'] { --track-ink: var(--amber); --track-surface: var(--amber-soft); }
	.number {
		color: var(--track-ink, var(--ink));
		font-family: var(--mono);
		font-weight: 600;
		font-size: 0.82rem;
	}
	h3 { margin: 0; font-size: 1.03rem; font-weight: 650; }
	.summary { text-align: right; color: var(--muted); font-size: 0.88rem; }
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
	.exercise-markers { display: flex; flex-wrap: wrap; gap: 0.35rem; padding: 0; margin: 0; list-style: none; }
	.exercise-markers li {
		display: grid;
		place-items: center;
		inline-size: 1.35rem;
		block-size: 1.35rem;
		background: var(--paper);
		border: 1px solid var(--line);
		border-radius: 3px;
	}
	.exercise-markers li.solved, .exercise-markers li.attempted { background: var(--track-surface, var(--soft)); border-color: var(--track-ink, var(--line)); color: var(--track-ink, var(--ink)); }
	.attempt-mark { width: 0.45rem; height: 0.45rem; border-radius: 50%; background: currentColor; }
	@media (max-width: 42rem) {
		.track { grid-template-columns: minmax(0, 1fr) auto; gap: 0.7rem; }
		.exercise-markers { grid-column: 1 / -1; }
	}
</style>
