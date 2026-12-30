import { practiceTopicsForQuestion } from './topic-practice';
import { codingDifficultyRating } from './difficulty';
import { questions, questionTrack, units } from './index';
import type { PaperReference } from './types';

interface PlatformProblem {
	platform: 'LeetCode' | 'Codeforces' | 'CSES' | 'IPSC';
	id: string;
	url: string;
	label: string;
	description: string;
}

function normalized(text: string) {
	// Keep a paper part together so Q2(d) matches Q2d without also matching Q2(a).
	return text.toLowerCase().replace(/\b(q[123])\(([a-z])\)/g, '$1$2').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function searchTerms(filter: string) {
	return normalized(filter).split(/\s+/).filter(Boolean);
}

function platformProblem({ url, label }: PaperReference): PlatformProblem | undefined {
	function source(platform: PlatformProblem['platform'], id: string): PlatformProblem {
		const relation = /^(Adapted from |Inspired by |Related problem · )/.exec(label)?.[0] ?? '';
		return { platform, id, url, label: relation + platform + ' ' + id, description: label };
	}

	const codeforces = /^https:\/\/codeforces\.com\/problemset\/problem\/(\d+)\/([a-z]\d*)\/?$/i.exec(url);
	if (codeforces) return source('Codeforces', codeforces[1] + codeforces[2].toUpperCase());
	const number = /LeetCode\s+(\d+)/i.exec(label)?.[1];
	if (number && /^https:\/\/leetcode\.com\/problems\//.test(url)) return source('LeetCode', number);
	const cses = /^https:\/\/cses\.fi\/problemset\/task\/(\d+)\/?$/.exec(url);
	if (cses) return source('CSES', cses[1]);
	const ipsc = /^https:\/\/ipsc\.ksp\.sk\/(\d{4})\/(?:real|practice)\/problems\/([a-z])\.html$/.exec(url);
	if (ipsc) return source('IPSC', ipsc[1] + ' ' + ipsc[2].toUpperCase());
}

function searchText(title: string, topic: string, source?: PlatformProblem, extra = '') {
	const short = { LeetCode: 'LC', Codeforces: 'CF', CSES: 'CSES', IPSC: 'IPSC' };
	const platform = source ? `${source.label} ${source.description} ${short[source.platform]}${source.id.replaceAll(' ', '')}` : '';
	return normalized(`${title} ${topic} ${platform} ${extra}`);
}

const unitTitles = new Map(units.map((unit) => [unit.id, unit.title]));
export const codingLibrary = questions.map((question) => {
	const source = question.sourceRefs.map(platformProblem).find(Boolean);
	const papers = question.sourceRefs.flatMap(ref => ref.year
		? [{ year: ref.year, search: normalized('BIO ' + ref.label) }] : []);
	const topics = practiceTopicsForQuestion(question.id);
	const skillIds = topics.map(({ id }) => id);
	const skillTitle = topics.map(({ title }) => title).join(' ');
	const rating = codingDifficultyRating(question.id);
	const difficulty = rating?.difficulty;
	return {
		question, source, skillId: skillIds[0], skillIds, difficulty, rating, track: questionTrack(question),
		search: searchText(question.title, question.skill, source, [difficulty, rating?.score, unitTitles.get(question.unitId), skillTitle].join(' ')), papers
	};
});

export function searchLibrary(entries: typeof codingLibrary, filter: string, reserved?: ReadonlySet<number>) {
	const terms = searchTerms(filter);
	return entries.filter(entry => terms.every(term => entry.search.includes(term) ||
		entry.papers.some(paper => !reserved?.has(paper.year) && paper.search.includes(term))));
}

export function matchesSearch(text: string, terms: readonly string[]) {
	const source = normalized(text);
	return terms.every((term) => source.includes(term));
}
