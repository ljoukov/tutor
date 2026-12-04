import katex from 'katex';
import { Marked } from 'marked';

const displayFormula = /^ {0,3}\$\$(?!\$)([\s\S]+?)\$\$[ \t]*(?:\n|$)/;

const markup = new Marked({ gfm: false }, {
	extensions: [
		{
			name: 'displayMath', level: 'block',
			start(source) {
				const opening = /\n(?= {0,3}\$\$(?!\$))/.exec(source);
				if (opening && displayFormula.test(source.slice(opening.index + 1))) return opening.index;
			},
			tokenizer(source) {
				const match = displayFormula.exec(source);
				if (match?.[1].trim()) return { type: 'displayMath', raw: match[0], text: match[1].trim() };
			}
		},
		{
			name: 'inlineMath', level: 'inline',
			start(source) { return source.indexOf('$'); },
			tokenizer(source) {
				const match = /^\$(?![$\s])((?:\\[^\n]|[^$\\\n])+?)(?<!\s)\$(?!\$)/.exec(source);
				if (match) return { type: 'inlineMath', raw: match[0], text: match[1] };
			}
		}
	]
});

export function problemMarkup(source: string) {
	return markup.lexer(source);
}

// Only KaTeX emits markup. Authored Markdown is rendered as escaped Svelte nodes.
export function problemMath(source: string, displayMode = false) {
	return katex.renderToString(source, {
		displayMode, output: 'mathml', trust: false, strict: 'ignore', throwOnError: false,
		maxExpand: 500, maxSize: 10
	});
}
