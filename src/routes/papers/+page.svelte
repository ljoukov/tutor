<script lang="ts">
	import PapersEntry from '#lib/components/sections/PapersEntry.svelte';
	import { papers } from '#lib/curriculum/papers.js';

	const newestFirst = [...papers].sort((a, b) => b.year - a.year);
	const oldest = newestFirst.at(-1)?.year;
	const newest = newestFirst[0]?.year;
</script>

<svelte:head>
	<title>Past papers · BIO Tutor</title>
	<meta name="description" content="British Informatics Olympiad Round One question papers, mark schemes and topics by year." />
</svelte:head>

<div class="page paper-archive">
	<header>
		<h1>Past papers</h1>
		<p class="intro">Official Round One question papers and mark schemes, {oldest}–{newest}.</p>

		<nav class="year-index" aria-label="Jump to paper year">
			{#each newestFirst as paper (paper.year)}
				<a href={`#paper-${paper.year}`}>{paper.year}</a>
			{/each}
		</nav>
	</header>

	<div class="papers">
		{#each newestFirst as paper (paper.year)}
			<PapersEntry {paper} />
		{/each}
	</div>
</div>

<style>
	.paper-archive {
		color: var(--ink);
	}

	header {
		padding-block-end: 1.5rem;
	}

	h1 {
		margin: 0;
		font: 510 clamp(3rem, 6.75vw, 5.4rem)/0.94 var(--display);
		letter-spacing: -0.052em;
	}

	.intro {
		margin: 0.75rem 0 1.5rem;
		color: var(--muted);
		font-size: clamp(1rem, 2vw, 1.15rem);
	}

	.year-index {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(3.55rem, 1fr));
		gap: 0.35rem;
		max-width: 47rem;
	}

	.year-index a {
		display: grid;
		min-height: 2.75rem;
		place-content: center;
		padding: 0.25rem;
		color: var(--ink);
		font: 500 0.86rem/1 var(--mono);
		text-decoration: none;
		border: 1px solid var(--line);
		border-radius: 0.375rem;
		background: var(--panel);
	}

	.year-index a:hover {
		border-color: var(--accent);
		background: var(--hover);
	}

	.papers {
		margin-block-end: 3rem;
		border-block-start: 1px solid var(--line);
	}
</style>
