export function appendReasoning(blocks: string[], value: string, remaining: number) {
	// Codex can deliver each summary heading in a separate event with no newline.
	const heading = /^\*\*[^*\r\n]{2,130}\*\*$/u.test(value.trim());
	const delta = (heading ? value.trim() + '\n' : value).slice(0, Math.max(0, remaining));
	if (!delta) return undefined;
	if (!blocks.length || heading && blocks.length < 128 && blocks.at(-1)?.trim()) blocks.push('');
	const block = blocks.length - 1;
	blocks[block] += delta;
	return { type: 'reasoning' as const, block, delta };
}
