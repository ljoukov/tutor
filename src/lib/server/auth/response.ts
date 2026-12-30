const headers = { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' };

export function returnPath(value: string | null, origin: string) {
	if (!value || value.length > 512 || !value.startsWith('/') || value.startsWith('//') ||
		/[\\\s\u0000-\u001f\u007f]/u.test(value)) return '/';
	const target = new URL(value, origin);
	if (target.origin !== origin || target.pathname.startsWith('//') ||
		target.pathname === '/auth' || target.pathname.startsWith('/auth/')) return '/';
	return target.pathname + target.search + target.hash;
}

export function learnerReturnTo(value: string | null, origin: string) {
	const target = returnPath(value, origin);
	const { pathname } = new URL(target, origin);
	const learnerPage = ['/', '/curriculum', '/progress', '/progress/history', '/curriculum/papers'].includes(pathname)
		|| /^\/(?:practice|text)\/[\w-]+\/?$/.test(pathname)
		|| /^\/practice\/[\w-]+\/review\/?$/.test(pathname)
		|| /^\/curriculum\/papers\/\d{4}\/q[1-3]\/?$/.test(pathname)
		|| /^\/curriculum\/papers\/sit\/\d{4}(?:\/scheme)?\/?$/.test(pathname);
	return learnerPage ? target : '/';
}

export function welcomePath(returnTo: string) {
	return returnTo === '/' ? '/welcome' : '/welcome?' + new URLSearchParams({ returnTo });
}

export function authRedirect(location: string | URL) {
	return new Response(null, { status: 303, headers: { ...headers, location: location.toString() } });
}

export function authError(message: string, status: number) {
	return new Response(message, { status, headers: { ...headers, 'content-type': 'text/plain; charset=utf-8' } });
}
