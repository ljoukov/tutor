import { earliestSolve, type ProgressMap } from './model.ts';

const dayMs = 86_400_000;
export const streakTarget = 2;
export const bonusTarget = 3;

export function localDay(time: Date, utcOffsetMinutes = -time.getTimezoneOffset()) {
	return new Date(time.getTime() + utcOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

// Arithmetic on civil date labels must not gain or lose an hour across a DST transition.
function dayAfter(date: string, days: number) {
	return new Date(Date.parse(date + 'T00:00:00Z') + days * dayMs).toISOString().slice(0, 10);
}

function monday(date: string) {
	const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
	return dayAfter(date, -((weekday + 6) % 7));
}

function currentStreak(periods: Set<string>, current: string, days: number) {
	let date = periods.has(current) ? current : dayAfter(current, -days);
	let streak = 0;
	while (periods.has(date)) {
		streak += 1;
		date = dayAfter(date, -days);
	}
	return streak;
}

export function validStreakCreditDay(day: string) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
	const date = new Date(day + 'T00:00:00Z');
	return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function calculateActivity(progress: ProgressMap, today: string, streakCredits: readonly string[] = []) {
	const counts = new Map<string, number>();
	let solved = 0;
	for (const record of Object.values(progress)) {
		const first = record.firstSolved ?? earliestSolve(record.best, record.latest);
		if (!first) continue;
		const day = localDay(new Date(first.recordedAt), first.utcOffsetMinutes);
		counts.set(day, (counts.get(day) ?? 0) + 1);
		solved += 1;
	}
	const qualifyingDays = new Set<string>();
	const qualifyingWeeks = new Set<string>();
	let bonusPoints = 0;
	for (const [day, count] of counts) {
		if (count >= streakTarget) {
			qualifyingDays.add(day);
			qualifyingWeeks.add(monday(day));
		}
		if (count >= bonusTarget) bonusPoints += 1;
	}
	const creditedDays = new Set<string>();
	for (const day of streakCredits) {
		if (day > today || !validStreakCreditDay(day) || qualifyingDays.has(day)) continue;
		creditedDays.add(day);
		qualifyingDays.add(day);
		qualifyingWeeks.add(monday(day));
	}
	const weekStart = monday(today);
	const week = Array.from({ length: 7 }, (_, i) => {
		const date = dayAfter(weekStart, i);
		return { date, solved: counts.get(date) ?? 0, credited: creditedDays.has(date) };
	});
	return {
		today, todaySolved: counts.get(today) ?? 0, points: solved + bonusPoints, bonusPoints,
		dailyStreak: currentStreak(qualifyingDays, today, 1),
		weeklyStreak: currentStreak(qualifyingWeeks, weekStart, 7),
		week
	};
}

export type PracticeActivity = ReturnType<typeof calculateActivity>;
export interface SolveCelebration {
	id: string;
	questionId: string;
	milestone: 'solve' | 'streak' | 'bonus';
	dailyStreak: number;
	weeklyStreak: number;
	points: number;
	todaySolved: number;
}

export function solveCelebration(id: string, questionId: string, activity: PracticeActivity): SolveCelebration {
	const { dailyStreak, weeklyStreak, points, todaySolved } = activity;
	const milestone = todaySolved === bonusTarget ? 'bonus' : todaySolved === streakTarget ? 'streak' : 'solve';
	return { id, questionId, milestone, dailyStreak, weeklyStreak, points, todaySolved };
}
