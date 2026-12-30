<script module lang="ts">
	type Kind = 'solves' | 'challenge' | 'debug' | 'days' | 'range';

	// Each series gets a new enamel when the bronze / silver / gold sequence repeats.
	const enamel = {
		solves: [
			['#ff8857', '#bf3722', '#67151b'], ['#7ad7fc', '#1c6fa5', '#10275e'],
			['#e5a0ff', '#8b309f', '#370e57'], ['#ff9a80', '#d70b3c', '#750523']
		],
		challenge: [['#90ebfc', '#207fa0', '#122f55'], ['#85ebe1', '#156d72', '#0d4741'], ['#baa3ff', '#7665bc', '#372065']],
		debug: [['#96efb7', '#168565', '#083c39'], ['#7aeaff', '#14669b', '#112b54']],
		days: [['#ffce67', '#e36028', '#842436'], ['#ffb385', '#d1296b', '#62183e'], ['#ffaf73', '#b43579', '#3c2566']],
		range: [['#948bf4', '#434794', '#191b46'], ['#6cdfea', '#136c89', '#0d3455']]
	};
	const topTier = { solves: 10, challenge: 7, debug: 6, days: 7, range: 6 };
	const alloys = [
		['#ffdfb8', '#d18a5b', '#8d4424', '#532911'],
		['#fbffff', '#c2d5e5', '#788ba0', '#364256'],
		['#fff1b1', '#efb836', '#b56815', '#6b3514']
	];
</script>

<script lang="ts">
	let { kind, tier, earned, size = 64 }: {
		kind: Kind; tier: number; earned: boolean; size?: number;
	} = $props();

	const id = $props.id();
	const metal = 'url(#' + id + '-metal)';
	const fill = 'url(#' + id + '-glass)';
	const face = 'url(#' + id + '-face)';
	const final = $derived(tier === topTier[kind]);
	const alloy = $derived(alloys[final || tier >= 10 ? 2 : (tier - 1) % 3]);
	const ink = $derived(alloy[3]);
	const colour = $derived(enamel[kind][Math.floor((tier - 1) / 3)] ?? enamel[kind].at(-1)!);
</script>

<svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false"
	class:locked={!earned} stroke-linejoin="round" stroke-linecap="round">
	<defs>
		<linearGradient id={id + '-metal'} x1=".15" y1="0" x2=".76" y2="1">
			<stop stop-color={alloy[1]} />
			<stop offset=".18" stop-color="#fffceb" />
			<stop offset=".32" stop-color={alloy[1]} />
			<stop offset=".54" stop-color={alloy[2]} />
			<stop offset=".75" stop-color={alloy[0]} />
			<stop offset=".9" stop-color={alloy[1]} />
			<stop offset="1" stop-color={alloy[2]} />
		</linearGradient>
		<linearGradient id={id + '-face'} x1="0" y1="0" x2="1" y2=".25">
			<stop stop-color={alloy[2]} />
			<stop offset=".23" stop-color="#fffbe5" />
			<stop offset=".47" stop-color={alloy[0]} />
			<stop offset=".85" stop-color={alloy[1]} />
			<stop offset="1" stop-color={alloy[2]} />
		</linearGradient>
		<radialGradient id={id + '-glass'} cx=".33" cy=".22" r=".85">
			<stop stop-color={colour[0]} />
			<stop offset=".5" stop-color={colour[1]} />
			<stop offset="1" stop-color={colour[2]} />
		</radialGradient>
	</defs>

	{#snippet rim(d: string, width = 5)}
		<path {d} transform="translate(0 1.6)" stroke={ink} stroke-width={width + 2.5} />
		<path {d} fill={fill} stroke={metal} stroke-width={width} />
		<path {d} fill="none" stroke={ink} stroke-width="1.1" opacity=".6" />
	{/snippet}

	{#if kind === 'solves'}
		<path d="M30 26H10Q10 48 35 50M70 26H90Q90 48 65 50"
			stroke={ink} stroke-width="10" fill="none" />
		<path d="M30 25H10Q10 47 35 49M70 25H90Q90 47 65 49"
			stroke={metal} stroke-width="7" fill="none" />
		<path d="M43 52Q49 69 34 73L33 79H67L66 73Q51 69 57 52Z" fill={face} stroke={ink} stroke-width="2.5" />
		{@render rim('M24 16H76L72 40C67 70 33 70 28 40Z')}
		<path d="M31 21H68Q53 23 34 39Z" fill="#fff" opacity=".2" />
		<rect x="19" y="10" width="62" height="9" rx="4" fill={metal} stroke={ink} stroke-width="2" />
		<path d="M24 13H57" stroke="#fffbe2" stroke-width="2" />
		<path d="M50 23L55 33L66 35L58 43L60 54L50 49L40 54L42 43L34 35L45 33Z" fill={face} stroke={ink} stroke-width="2" />
		<path d="M50 24V39L35 35L45 33ZM50 39L59 52L50 48ZM50 39L41 52L42 43Z" fill={metal} />
		<path d="M50 24V39L65 35L55 33Z" fill="white" opacity=".56" />
		{@render rim('M30 77H70L74 87H26Z', 4)}
	{:else if kind === 'challenge'}
		<path d="M49 32V8Q56 4 66 10L76 9L70 17L76 24Q65 26 59 22L49 22" fill="#ea5538" stroke={ink} stroke-width="2.8" />
		<path d="M50 10L61 9L56 13L50 20Z" fill="#ffad68" />
		<path d="M49 7V34" stroke={metal} stroke-width="4" />
		{@render rim('M9 70L30 36L36 44L49 24L65 49L72 41L91 70L82 83L50 91L18 83Z')}
		<path d="M10 70L30 37L22 63L36 44L49 25L43 62L26 75ZM65 49L72 42L68 64L80 75Z" fill="#bceaf8" />
		<path d="M15 72L49 25L36 59L47 55L26 78ZM53 45L69 67L53 60L63 69L49 64Z" fill={colour[1]} />
		<path d="M14 73L50 60L80 69L90 70L82 82L50 90L18 82Z" fill={colour[2]} />
		<path d="M15 74L38 67L55 70L78 65L51 77L35 74Z" fill={colour[0]} />
		<path d="M49 25L63 48L53 44L49 52L44 42L34 47ZM30 37L35 44L31 50L27 47L21 52ZM72 42L82 58L73 53L69 57L66 50Z" fill="#fffef0" />
		<path d="M49 26L53 44L49 52L44 42Z" fill="#a7d4e9" />
	{:else if kind === 'debug'}
		<path d="M40 25Q41 13 28 9M60 25Q59 13 72 9M28 42L16 37L12 27M72 42L84 37L88 27M22 54H9M78 54H91M28 66L16 71L12 82M72 66L84 71L88 82"
			stroke={ink} stroke-width="9" fill="none" />
		<path d="M40 24Q41 12 28 8M60 24Q59 12 72 8M28 41L16 36L12 26M72 41L84 36L88 26M22 53H9M78 53H91M28 65L16 70L12 81M72 65L84 70L88 81"
			stroke={metal} stroke-width="5" fill="none" />
		<path d="M31 40V31A19 16 0 0 1 69 31V40Z" fill={colour[2]} stroke={ink} stroke-width="7" />
		<path d="M31 39V30A19 16 0 0 1 69 30V39Z" fill="none" stroke={metal} stroke-width="4" />
		<path d="M41 26V29M59 26V29" stroke="#fffbe3" stroke-width="4" />
		{@render rim('M50 36C68 27 80 39 78 59Q76 82 50 90Q24 82 22 59C20 39 32 27 50 36Z')}
		<path d="M50 36V87" stroke={ink} stroke-width="6" />
		<path d="M50 36V86" stroke={metal} stroke-width="3.5" />
		<path d="M27 54Q28 36 44 40Q33 43 27 54ZM58 39Q69 36 72 49Q66 42 58 44Z" fill="#e3fff0" opacity=".75" />
		<path d="M27 61L43 73L46 84Q33 80 27 61ZM73 61L57 71L54 85Q67 80 73 61Z" fill={colour[2]} opacity=".7" />
		<path d="M34 56L46 68L68 47" stroke={ink} stroke-width="11" fill="none" />
		<path d="M34 55L46 67L68 46" stroke={face} stroke-width="7" fill="none" />
	{:else if kind === 'days'}
		{@render rim('M20 17H80Q89 17 89 26V78Q89 88 79 88H21Q11 88 11 78V26Q11 17 20 17Z')}
		<path d="M15 36H85V76Q85 84 78 84H22Q15 84 15 76Z" fill="#fff3c8" stroke={ink} stroke-width="1.6" />
		<path d="M18 37H82L36 46L18 69Z" fill="#fffef5" />
		{#each [31, 69] as x (x)}
			<rect x={x - 5} y="5" width="10" height="24" rx="5" fill={face} stroke={ink} stroke-width="2.4" />
		{/each}
		<path d="M31 55L26 52M39 48L36 43M50 46V41M61 48L64 43M69 55L74 52" stroke="#c25b1a" stroke-width="3.5" />
		<path d="M33 66A17 16 0 0 1 67 66Z" fill={fill} stroke="#b04222" stroke-width="1.8" />
		<path d="M16 72L31 64L52 69L69 61L84 64V77Q84 84 77 84H23Q16 84 16 77Z" fill={colour[2]} />
		<path d="M16 72L31 64L52 69L69 61L84 64L72 65L49 74L32 69L16 76Z" fill={metal} />
	{:else}
		{@render rim('M50 6L58 13A38 38 0 0 1 87 42L94 50L87 58A38 38 0 0 1 58 87L50 94L42 87A38 38 0 0 1 13 58L6 50L13 42A38 38 0 0 1 42 13Z')}
		<circle cx="50" cy="50" r="32" fill="none" stroke={metal} stroke-width="2" />
		<circle cx="50" cy="50" r="29" fill="none" stroke={alloy[0]} stroke-width="4" stroke-dasharray="1.6 6" />
		<path d="M50 22L56 44L78 50L56 56L50 78L44 56L22 50L44 44Z" fill={metal} />
		<path d="M50 22V50H22L44 44ZM50 78V50H78L56 56Z" fill={alloy[0]} />
		<path d="M28 72L43 43L72 28L57 57Z" fill="#f0f9ff" stroke={ink} stroke-width="4" />
		<path d="M28 72L50 50L57 57Z" fill="#8fa8bc" />
		<path d="M43 43L72 28L57 57Z" fill="#fc6443" />
		<path d="M50 50L72 28L57 57Z" fill="#b31c29" />
		<circle cx="50" cy="50" r="7" fill={metal} stroke={ink} stroke-width="2" />
	{/if}

	{#if tier > 3}
		<g transform={kind === 'range' ? 'translate(0 3)' : undefined}>
			{#each (tier >= 7 ? [35, 65] : [50]) as x (x)}
				<path d="M0 -6L6 0L0 6L-6 0Z" transform={'translate(' + x + ' 82)'} fill={face} stroke={ink} stroke-width="1.6" />
			{/each}
			{#if tier >= 7}
				<path d="M50 72L60 81L50 92L40 81Z" fill={metal} stroke={ink} stroke-width="1.8" />
				<path d="M50 75L57 81L50 89L43 81Z" fill={final ? '#e82757' : colour[1]} />
				<path d="M43 81L50 75L53 80L49 82Z" fill="#fff" opacity=".7" />
			{/if}
		</g>
	{/if}
	{#if earned && final}
		<path d="M18 3L21 13L29 16L21 19L18 28L15 19L6 16L15 13ZM85 10L87 16L93 18L87 20L85 26L83 20L77 18L83 16Z"
			fill="#fff7bf" stroke="#ba7427" stroke-width="1.5" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		flex: none;
		max-inline-size: 100%;
		filter: drop-shadow(0 1px 1px light-dark(#4b241e38, #0008));
	}
	.locked { filter: grayscale(1); opacity: .58; }
</style>
