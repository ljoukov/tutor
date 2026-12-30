import { pythonLanguage } from '@codemirror/lang-python';
import { highlightTree, tagHighlighter, tags } from '@lezer/highlight';

const pythonStyle = tagHighlighter([
  { tag: [tags.keyword, tags.operatorKeyword], class: 'py-keyword' },
  { tag: [tags.string, tags.escape], class: 'py-string' },
  { tag: [tags.number, tags.bool, tags.atom], class: 'py-number' },
  { tag: [tags.function(tags.variableName), tags.standard(tags.name), tags.typeName], class: 'py-function' },
  { tag: [tags.comment, tags.meta], class: 'py-comment' }
]);

export function pythonTokens(source: string) {
  const parts: { text: string; style?: string }[] = [];
  let start = 0;
  highlightTree(pythonLanguage.parser.parse(source), pythonStyle, (from, to, style) => {
    if (from > start) parts.push({ text: source.slice(start, from) });
    parts.push({ text: source.slice(from, to), style });
    start = to;
  });
  if (start < source.length) parts.push({ text: source.slice(start) });
  return parts;
}
