import { codingDifficulty } from './difficulty';
import { questions, units } from './index';
import { adaptiveExercise, skillById } from './skills';

interface PlatformProblem {
	platform: 'LeetCode' | 'Codeforces';
	id: string;
	url: string;
}

function normalized(text: string) {
	return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function platformProblem(url: string, number?: string): PlatformProblem | undefined {
	const codeforces = /^https:\/\/codeforces\.com\/problemset\/problem\/(\d+)\/([a-z]\d*)\/?$/i.exec(url);
	if (codeforces) return { platform: 'Codeforces', id: codeforces[1] + codeforces[2].toUpperCase(), url };
	if (number && /^https:\/\/leetcode\.com\/problems\//.test(url)) return { platform: 'LeetCode', id: number, url };
}

function searchText(title: string, topic: string, source?: PlatformProblem, extra = '') {
	const short = source?.platform === 'LeetCode' ? 'LC' : 'CF';
	const platform = source ? `${source.platform} ${short} ${source.id} ${short}${source.id}` : '';
	return normalized(`${title} ${topic} ${platform} ${extra}`);
}

const unitTitles = new Map(units.map((unit) => [unit.id, unit.title]));
export const codingLibrary = questions.map((question) => {
	const source = question.sourceRefs.map((ref) => platformProblem(ref.url, /LeetCode\s+(\d+)/i.exec(ref.label)?.[1])).find(Boolean);
	const skillId = adaptiveExercise(question.id)?.skillId;
	const skillTitle = skillId && skillById(skillId)?.title;
	const difficulty = codingDifficulty(question.id);
	return {
		question, source, skillId, difficulty,
		search: searchText(question.title, question.skill, source, [difficulty, unitTitles.get(question.unitId), skillTitle].join(' '))
	};
});

export function searchLibrary(entries: typeof codingLibrary, filter: string) {
	const terms = normalized(filter).split(/\s+/);
	return entries.filter((entry) => terms.every((term) => entry.search.includes(term)));
}
