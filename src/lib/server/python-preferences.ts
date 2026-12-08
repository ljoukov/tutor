import type { PythonPreferences } from '#lib/python/preferences.js';
import { daytonaPythonConfigured } from './daytona-python.js';
import { getFirestore, isFirestoreConfigured, learnerDocument } from './firestore.js';

export async function readPythonPreferences(account: string): Promise<PythonPreferences> {
	if (!isFirestoreConfigured()) return { runtime: 'browser', daytonaAvailable: false };
	const db = getFirestore();
	const [profile] = await db.getAll(learnerDocument(db, account), { fieldMask: ['settings.pythonRuntime'] });
	const daytonaAvailable = daytonaPythonConfigured();
	return {
		runtime: daytonaAvailable && profile.get('settings.pythonRuntime') !== 'browser' ? 'daytona' : 'browser',
		daytonaAvailable
	};
}
