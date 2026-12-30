import { curriculumBankReturn } from '#lib/curriculum/navigation.js';

export function writtenDraftKey(accountId: string | null | undefined, id: string) {
	return `bio-tutor:written:v1:${encodeURIComponent(accountId ?? 'guest')}:${encodeURIComponent(id)}`;
}

export function writtenPaperYear(id: string | null) {
	const year = /^(?:paper-)?(\d{4})-q[1-3][b-f]$/.exec(id ?? '');
	return year ? Number(year[1]) : undefined;
}

export function writtenLockedByPaper(id: string | null, activeYear?: number) {
	const year = writtenPaperYear(id);
	return activeYear !== undefined && year !== undefined && (year === activeYear || id?.startsWith('paper-') === true);
}

export function writtenLocation(current: Pick<URL, 'href'>, id: string, openAsk = false) {
	const url = new URL(current.href);
	const papers = url.pathname === '/curriculum/papers';
	const query = new URLSearchParams({ from: papers ? 'papers' : 'curriculum' });
	if (papers && writtenPaperYear(id)) query.set('year', String(writtenPaperYear(id)));
	const bank = curriculumBankReturn(url);
	const topic = url.searchParams.get('topic');
	if (bank) query.set('fromBank', bank);
	else if (!papers && topic) query.set('topic', topic);
	if (openAsk) query.set('panel', 'ask');
	return '/text/' + encodeURIComponent(id) + '?' + query;
}
