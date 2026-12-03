import { error, redirect } from '@sveltejs/kit';
import { selectedWritten } from './selected-written';
import { writtenLocation } from '../tutor/written-location';

export function redirectLegacyText(url: Pick<URL,'href'|'searchParams'>, id: string, status: Parameters<typeof selectedWritten>[1]) {
	if (!selectedWritten(id, status)) error(404, 'Text problem not found');
	redirect(303, writtenLocation(url, id, url.searchParams.get('panel') === 'ask'));
}
