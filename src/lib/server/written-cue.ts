const words = (value: string): string[] => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const numberWord = /^(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)$/i;

// The coach sees only the public question and the student's attempt. Its reply is checked locally
// against the private reference before it can be stored or displayed.
export function isWrittenCue(reply: string, reference: string, visible: string) {
	if (!/^(?:what|which|how|why|where|when|can|could|does|do|did|would|if|in|on|at|for|after|before|given|with|as|looking)\b/i.test(reply)
		|| /[.!;](?:\s|$)|\b(?:answer is|solution is|must be|therefore|means that)\b|https?:/i.test(reply)
		|| !/^[^?]+\?$/u.test(reply)) return false;
	const material = new Set(words(visible));
	const key = words(reference);
	const cue = words(reply);
	const keyText = ` ${key.join(' ')} `;
	const publicText = ` ${words(visible).join(' ')} `;
	for (const [i, token] of cue.entries()) {
		if (!material.has(token) && ((/\d/u.test(token) || numberWord.test(token)) && !['one','first'].includes(token)
			|| key.includes(token) && (token.length === 1 || /^[bcdfghjklmnpqrstvwxyz]{4,}$/i.test(token)))) return false;
		const phrase = cue.slice(i, i + 4);
		const exact = ` ${phrase.join(' ')} `;
		if (phrase.length === 4 && keyText.includes(exact) && !publicText.includes(exact)) return false;
	}
	// Standalone letter strings are common final answers in the decoding/encoding problems.
	for (const match of reference.matchAll(/(?:answer is|answer:|output is|word is|letters are)\s+[“"']?([\p{L}\d-]+)/giu)) {
		const keyValue = match[1].toLowerCase();
		if (!material.has(keyValue) && cue.includes(keyValue)) return false;
	}
	return true;
}
