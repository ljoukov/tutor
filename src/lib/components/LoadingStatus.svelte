<script lang="ts">
	let { label, compact = false }: { label: string; compact?: boolean } = $props();
</script>

<div class="loading-status" class:compact role="status">
	<span class="spinner" aria-hidden="true"></span>
	<span>{label}</span>
</div>

<style>
	.loading-status { display: flex; align-items: center; gap: .55rem; min-width: 0; color: var(--muted); font-size: .9rem; line-height: 1.4; }
	.compact { font-size: .83rem; gap: .42rem; }
	.spinner {
		flex: none;
		width: .95rem;
		height: .95rem;
		border-radius: 50%;
		border: 2px solid var(--line);
		border-block-start-color: var(--link);
		animation: spin .85s linear infinite;
	}
	.compact .spinner { width: .8rem; height: .8rem; }
	@keyframes spin { to { transform: rotate(1turn); } }
	@media (prefers-reduced-motion: reduce) { .spinner { animation: none; } }
</style>
