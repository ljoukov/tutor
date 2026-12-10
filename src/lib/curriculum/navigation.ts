const bankFilterKeys = ['track', 'skill', 'kind', 'difficulty', 'status', 'q', 'pages'] as const;
type BankFilter = typeof bankFilterKeys[number];
interface CurriculumLocation {
	pathname: string;
	hash: string;
	searchParams: Pick<URLSearchParams, 'get' | 'has'>;
}

export function curriculumTopicHref(topic: string) {
	return '/curriculum?' + new URLSearchParams({ topic });
}

export function curriculumBankHref(filters: Partial<Record<BankFilter, string | number>> = {}) {
	const query = new URLSearchParams({ view: 'bank' });
	for (const key of bankFilterKeys) {
		const value = filters[key];
		if (value !== undefined && value !== '') query.set(key, String(value));
	}
	return '/curriculum?' + query;
}

export function isCurriculumBank(url: CurriculumLocation) {
	return url.pathname === '/curriculum' && (
		url.searchParams.get('view') === 'bank' || url.hash === '#exercises' ||
		bankFilterKeys.some((key) => url.searchParams.has(key))
	);
}

export function curriculumBankReturn(url: CurriculumLocation) {
	if (!isCurriculumBank(url)) return undefined;
	const filters: Partial<Record<BankFilter, string>> = {};
	for (const key of bankFilterKeys) {
		const value = url.searchParams.get(key);
		if (value) filters[key] = value.slice(0, key === 'q' ? 120 : 64);
	}
	return curriculumBankHref(filters);
}

export function safeCurriculumBankReturn(value: string | null) {
	if (!value?.startsWith('/curriculum?') || value.length > 1200) return undefined;
	return curriculumBankReturn(new URL(value, 'https://bio.invalid'));
}
