import katex from 'katex';
import { Marked, type MarkedExtension } from 'marked';

const displayFormula = /^ {0,3}(?:\$\$(?!\$)([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])[ \t]*(?:\n|$)/;

const math: MarkedExtension = {
	extensions: [
		{
			name: 'displayMath', level: 'block',
			start(source) {
				const opening = /\n(?= {0,3}(?:\$\$(?!\$)|\\\[))/.exec(source);
				if (opening && displayFormula.test(source.slice(opening.index + 1))) return opening.index;
			},
			tokenizer(source) {
				const match = displayFormula.exec(source);
				const text = (match?.[1] ?? match?.[2])?.trim();
				if (match && text) return { type: 'displayMath', raw: match[0], text };
			}
		},
		{
			name: 'inlineMath', level: 'inline',
			start(source) { return source.search(/\$|\\\(/); },
			tokenizer(source) {
				const match = /^(?:\$(?![$\s])((?:\\[^\n]|[^$\\\n])+?)(?<!\s)\$(?!\$)|\\\(([^\n]+?)\\\))/.exec(source);
				const text = (match?.[1] ?? match?.[2])?.trim();
				if (match && text) return { type: 'inlineMath', raw: match[0], text };
			}
		}
	]
};

const lexers = {
	problem: new Marked({ gfm: false }, math),
	reply: new Marked({ gfm: true }, math),
	reasoning: new Marked({ gfm: true })
};

export type ProseMode = keyof typeof lexers;

export function problemMarkup(source: string, mode: ProseMode = 'problem') {
	return lexers[mode].lexer(source);
}

// Only KaTeX emits markup. Authored Markdown is rendered as escaped Svelte nodes.
export function problemMath(source: string, displayMode = false) {
	return katex.renderToString(source, {
		displayMode, output: 'mathml', trust: false, strict: 'ignore', throwOnError: false,
		maxExpand: 500, maxSize: 10
	});
}
