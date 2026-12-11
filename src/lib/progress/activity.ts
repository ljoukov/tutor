import { earliestSolve, type PracticeAttempt, type ProgressMap, type QuestionProgress } from './model.ts';

const dayMs = 86_400_000;
export const bonusTarget = 3;

export function localDay(time: Date, utcOffsetMinutes = -time.getTimezoneOffset()) {
	return new Date(time.getTime() + utcOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

// Arithmetic on civil date labels must not gain or lose an hour across a DST transition.
export function dayAfter(date: string, days: number) {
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

export function streakCreditDates(value: unknown) {
	return value && typeof value === 'object' && !Array.isArray(value)
		? Object.keys(value).filter(validStreakCreditDay).sort()
		: [];
}

export function calculateStreaks(counts: ReadonlyMap<string, number>, today: string, streakCredits: readonly string[] = []) {
	const practisedDays = new Set([...counts].filter(([day, solved]) => day <= today && solved > 0).map(([day]) => day));
	const qualifyingDays = new Set(practisedDays);
	const creditedDays = new Set<string>();
	for (const day of streakCredits) {
		if (day > today || !validStreakCreditDay(day) || qualifyingDays.has(day)) continue;
		creditedDays.add(day);
		qualifyingDays.add(day);
	}
	const qualifyingWeeks = new Set(Array.from(qualifyingDays, monday));
	const weekStart = monday(today);
	const week = Array.from({ length: 7 }, (_, i) => {
		const date = dayAfter(weekStart, i);
		return { date, solved: date <= today ? counts.get(date) ?? 0 : 0, practised: practisedDays.has(date), credited: creditedDays.has(date) };
	});
	return {
		todayQualified: qualifyingDays.has(today),
		dailyStreak: currentStreak(qualifyingDays, today, 1),
		weeklyStreak: currentStreak(qualifyingWeeks, weekStart, 7),
		week
	};
}

export type Streaks = ReturnType<typeof calculateStreaks>;

function firstSolve(record?: QuestionProgress) {
	return record?.firstSolved ?? earliestSolve(record?.best, record?.latest);
}

export function calculateXp(counts: ReadonlyMap<string, number>) {
	let points = 0;
	let bonusPoints = 0;
	for (const count of counts.values()) {
		points += count;
		if (count >= bonusTarget) bonusPoints += 1;
	}
	return { points: points + bonusPoints, bonusPoints };
}

export function calculateActivity(progress: ProgressMap, today: string, streakCredits: readonly string[] = []) {
	const counts = new Map<string, number>();
	for (const record of Object.values(progress)) {
		const first = firstSolve(record);
		if (!first) continue;
		const day = localDay(new Date(first.recordedAt), first.utcOffsetMinutes);
		counts.set(day, (counts.get(day) ?? 0) + 1);
	}
	return {
		today, todaySolved: counts.get(today) ?? 0, ...calculateXp(counts),
		...calculateStreaks(counts, today, streakCredits)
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

export function nextSolveMilestone(activity: PracticeActivity): SolveCelebration['milestone'] {
	if (activity.todaySolved === bonusTarget - 1) return 'bonus';
	return !activity.todayQualified && activity.dailyStreak > 0 ? 'streak' : 'solve';
}

export function solveCelebration(id: string, questionId: string, activity: PracticeActivity, milestone: SolveCelebration['milestone']): SolveCelebration {
	const { dailyStreak, weeklyStreak, points, todaySolved } = activity;
	return { id, questionId, milestone, dailyStreak, weeklyStreak, points, todaySolved };
}

export type SubmissionXp = { status: 'pending' | 'repeat' } | { status: 'earned'; reward: SolveCelebration };

export function submissionXp(progress: ProgressMap, attempt: PracticeAttempt, credits: readonly string[] = []): SubmissionXp {
	const first = firstSolve(progress[attempt.questionId]);
	if (!first) return { status: 'pending' };
	if (first.attemptId !== attempt.attemptId) {
		return { status: earliestSolve(first, attempt)?.attemptId === first.attemptId ? 'repeat' : 'pending' };
	}
	const prior = Object.fromEntries(Object.entries(progress).filter(([, record]) => {
		const solved = firstSolve(record);
		return solved && solved.attemptId !== first.attemptId && earliestSolve(solved, first)?.attemptId === solved.attemptId;
	}));
	const day = localDay(new Date(first.recordedAt), first.utcOffsetMinutes);
	const before = calculateActivity(prior, day, credits);
	const after = calculateActivity({ ...prior, [attempt.questionId]: progress[attempt.questionId] }, day, credits);
	return { status: 'earned', reward: solveCelebration(attempt.attemptId, attempt.questionId, after, nextSolveMilestone(before)) };
}
