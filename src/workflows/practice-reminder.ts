import { sleep } from 'workflow';
import { deliverReminder } from '../lib/server/practice-reminders.js';

async function checkReminder(device: string, worker: string) {
	'use step';
	return deliverReminder(device, worker);
}

export async function runPracticeReminder(device: string, worker: string, due: number) {
	'use workflow';
	let next: number | null = due;
	while (next !== null) {
		await sleep(new Date(next));
		next = await checkReminder(device, worker);
	}
}
