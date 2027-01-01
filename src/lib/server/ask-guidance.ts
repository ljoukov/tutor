import type { TutorPracticeRequest } from '#lib/tutor/protocol.js';
import type { askPacing } from './ask-pacing.js';

const pacing = {
	concrete: 'Use plain language. Demonstrate one operation on a tiny value before asking for another. Name what each symbol or variable means in this example. Skip jargon and optional cases.',
	balanced: 'Build on the student’s existing approach. Explain the first missing connection with one small contrast. Leave the next case to them.',
	concise: 'Start with the smallest useful nudge, such as a counterexample or a property to check. Skip familiar mechanics unless requested.'
};

// Keep format preferences local to this discussion. Only fixed instructions, never
// excerpts of a conversation, cross into the separate Python reference call.
export function guidance(request: TutorPracticeRequest, pace: ReturnType<typeof askPacing>, unchanged: boolean) {
	const message = request.text ?? '';
	const history = request.history ?? [];
	const last = history.findLast(item => item.role === 'user')?.text ?? '';
	const confused = /\b(?:still (?:stuck|confused|lost)|(?:don['’]?t|didn['’]?t|can['’]?t|not) (?:really )?(?:get|understand|follow)|what do you mean|explain (?:again|it differently)|keep asking|already (?:said|told|answered))\b/iu.test(message);
	const preference = (s: string) => {
		if (/\b(?:without|no|less) (?:any )?code\b/iu.test(s)) return 'words';
		if (/\b(?:more code|code (?:first|instead)|show (?:me )?(?:the |my |with |in )?(?:code|lines)|(?:with|in) (?:python|code)|code (?:example|snippet))\b/iu.test(s)) return 'code';
		if (/\b(?:(?:less|fewer) words|shorter|briefly|short (?:answer|example|explanation)|simpler|small explanation)\b/iu.test(s)) return 'brief';
	};
	const requested = preference(message);
	const style = requested ?? (unchanged && confused ? preference(last) : undefined);
	const practice = !!request.questionId && !request.reviewContext && request.action === 'ask';
	const codeFirst = practice && !!request.code?.trim() && requested === 'code'
		&& /\b(?:more code|my (?:code|draft|lines)|lines (?:from|in)|show (?:me )?(?:the |my )?(?:lines|code))\b/iu.test(message);
	const change = confused || (unchanged && history.filter(item => item.role === 'assistant').length >= 2);
	const presentation = style === 'code' ? 'Put a short code example first. Use very few words.'
		: style === 'words' ? 'Explain in words without a code block.'
		: style === 'brief' ? 'Keep this to one or two short sentences.' : '';
	const level = confused ? 'concrete' : pace;
	const start = pacing[level];
	const tone = level === 'concrete' ? 'Use plain language and one idea at a time.'
		: level === 'concise' ? 'Be concise and skip familiar mechanics.' : 'Build on the student’s own reasoning.';
	return {
		coaching: [
			'Adapt privately to the current question, which takes priority over this starting point. ' + (practice ? start : tone),
			change && practice && 'Check what the last exchange achieved. If the student is making progress, move on. If they are stuck, stop repeating questions. Demonstrate the missing step in a different way, such as showing which value changes first. An unchanged editor alone does not mean they are stuck.',
			codeFirst
				? 'For a request for more code and fewer words, use EXPLAIN with a verbatim excerpt from the current editor and one short trace. For syntax instead, use explain_concept with an unrelated example.'
				: style === 'code' ? '' : presentation
		].filter(Boolean).join('\n'),
		reference: [tone, presentation, (change || pace === 'concrete' || style)
			&& 'Use one example, at most six lines of Python and about 35 words. Show the result. Omit extra uses and vocabulary.'].filter(Boolean).join(' '),
		codeFirst, wordsOnly: style === 'words', change
	};
}

function unindent(block: string) {
	const lines = block.replace(/\r\n/g, '\n').split('\n').map(line => line.trimEnd());
	const indent = Math.min(...lines.map(line => line.length - line.trimStart().length));
	return lines.map(line => line.slice(indent)).join('\n');
}

// An excerpt is a view of the current draft, never generated replacement code.
// Only allow a continuous run of whole lines, with the same relative indentation.
export function readExplanation(body: string, code: string | undefined) {
	const match = /^```python[ \t]*\r?\n([^`]{1,500})\r?\n```[ \t]*\r?\n+([\s\S]+)$/u.exec(body);
	if (!match) return { prose: body, excerpt: '' };
	const lines = match[1].split(/\r?\n/u);
	if (!code || lines.length > 4 || lines.some(line => !line.trim())) return;
	const draft = code.split(/\r?\n/u);
	const excerpt = unindent(match[1]);
	for (let i = 0; i + lines.length <= draft.length; i++) {
		if (draft[i].trim() === lines[0].trim() && unindent(draft.slice(i, i + lines.length).join('\n')) === excerpt) {
			return { prose: match[2].trim(), excerpt: '```python\n' + excerpt + '\n```\n\n' };
		}
	}
}
