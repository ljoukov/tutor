import { actionSignal, evaluationSignal, type ActionDetail } from './events';
import { interruptionMs, localStamp, segments, sessionGapMs, type Attention, type Surface } from './attention';
import { createActivityOutbox } from './outbox';
import { countsPresence, createProblemJournal, isProblemResource } from './problem-local';
import { problemSessionGapSeconds } from './session-gap';
import { activityKinds, type ActivityBatch, type ActivityEvent, type ActivityKind, type ScreenInterruption } from './types';

function surfaceFor(target: EventTarget | null): Surface {
	if (!(target instanceof Element)) return 'reading';
	if (target.closest('#bio-ask')) return 'ask';
	if (target.closest('.cm-editor, [data-answer-editor]')) return 'editor';
	return 'reading';
}

interface StudyScreen {
	readonly required: boolean;
	readonly allowed: boolean;
	readonly interrupted: boolean;
	readonly reason: ScreenInterruption | null;
}

export function startActivity(account: string | null, getResource: () => string, getProblemSnapshot: () => string | undefined, screen: StudyScreen) {
	const id = crypto.randomUUID();
	const leaderKey = 'bio:activity:foreground:' + encodeURIComponent(account ?? 'guest');
	const breakKey = 'bio:activity:break:' + encodeURIComponent(account ?? 'guest');
	const outbox = account ? createActivityOutbox(account) : undefined;
	const journal = createProblemJournal(account);
	const abort = new AbortController();
	const settings = {signal: abort.signal};
	const now = Date.now();
	const focused = () => document.visibilityState === 'visible' && document.hasFocus();
	const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
	let pauseTime = Number(read(breakKey)) || 0;
	const state: Attention = { focused:focused(), leader:false, paused:now-pauseTime < sessionGapMs, lastAction:now, lastEdit:0, surface:surfaceFor(document.activeElement) };
	let resource = getResource();
	let problemSnapshot = getProblemSnapshot();
	let required = screen.required;
	let blocked = required && !screen.allowed;
	let interrupted = blocked && screen.interrupted;
	let evaluating = false;
	let unloading = false;
	let last = now, lastSave = now;
	let pending: ActivityBatch = {slices:[], events:[]};
	let edit: ActivityEvent | undefined;
	let leftAt = 0, reportedAbsence = false;

	function claim() {
		state.leader = true;
		try { localStorage.setItem(leaderKey,id); } catch {}
	}
	if (state.focused) claim();

	function add(kind: ActivityKind, at: number, details: ActionDetail = {}) {
		if (!outbox) return;
		pending.events.push({id:crypto.randomUUID(), at, ...localStamp(at), resource, kind, ...(problemSnapshot && {problemSnapshot}), ...details});
	}

	function measure(at: number) {
		// The entry prompt is not a visit. Once work has started a covered page
		// contributes away time only, including when the window remains focused.
		if (blocked && !interrupted) { last = at; return; }
		const attention = blocked ? {...state,focused:false} : state;
		for (const span of segments(last,at,attention,!blocked && isProblemResource(resource) && focused())) {
			const waiting = evaluating && countsPresence(span.mode);
			journal.record(resource,span.from,span.to,waiting ? 'idle' : span.mode);
			if (!outbox) continue;
			let start = span.from;
			while (start < span.to) {
				const stamp = localStamp(start);
				const prev = pending.slices.at(-1);
				if (prev && prev.to === start && prev.mode === span.mode && !!prev.evaluating === waiting && prev.resource === resource &&
						prev.problemSnapshot === problemSnapshot &&
						prev.localDate === stamp.localDate && prev.offsetMinutes === stamp.offsetMinutes && prev.to-prev.from < 30_000) {
					prev.to = Math.min(span.to,prev.from+30_000);
					start = prev.to;
				} else {
					const to = Math.min(span.to,start+30_000);
					pending.slices.push({id:crypto.randomUUID(),from:start,to,mode:span.mode,resource,...stamp,
						...(problemSnapshot && {problemSnapshot}), ...(waiting && {evaluating:true})});
					start = to;
				}
			}
		}
		if (leftAt && !reportedAbsence && state.leader && !state.paused && at - leftAt >= interruptionMs) {
			add('interruption',leftAt);
			reportedAbsence = true;
		}
		last = at;
	}

	function seal(at: number) {
		if (edit) { pending.events.push(edit); edit = undefined; }
		outbox?.save(pending);
		journal.flush();
		pending = { slices:[], events:[] };
		lastSave = at;
	}
	function checkpoint() {
		const at = Date.now();
		measure(at);
		if (state.paused && at - pauseTime >= sessionGapMs) state.paused = false;
		if (at-lastSave >= 20_000 || pending.events.length >= 32 || pending.slices.length >= 32) {
			seal(at);
			void outbox?.drain();
		}
	}
	function loseLeadership() {
		// Another BIO tab now owns foreground and any ensuing departure.
		leftAt = 0; reportedAbsence = false;
	}
	function focusChanged() {
		const at = Date.now(), isFocused = focused();
		if (state.focused === isFocused) return;
		measure(at);
		state.focused = isFocused;
		if (isFocused) {
			if (leftAt && state.leader && reportedAbsence && at-leftAt < sessionGapMs) add('return',at);
			loseLeadership();
			claim();
			state.lastAction = at;
			state.surface = surfaceFor(document.activeElement);
		} else {
			// The study screen records its own interruption immediately. A later
			// visibilitychange or blur for the same departure must not log it twice.
			leftAt = !required && state.leader && !state.paused && at < state.lastAction + sessionGapMs ? at : 0;
		}
		seal(at);
		void outbox?.drain(document.visibilityState === 'hidden');
	}
	function interacted(event: Event) {
		if (!event.isTrusted || !focused()) return;
		const at = Date.now();
		measure(at);
		if (!state.focused || !state.leader) {
			if (!state.focused) focusChanged();
			else claim();
		}
		state.lastAction = at;
		state.surface = surfaceFor(event.target);
	}
	function action(event: Event) {
		if (!(event instanceof CustomEvent) || !event.detail) return;
		const { kind, outcome, cases, failedCases, snapshot, attemptId, runOutput, inserted=0, deleted=0, operations=1 } = event.detail;
		if (!activityKinds.includes(kind)) return;
		const at = Date.now();
		measure(at);
		if (kind === 'breakStart' || kind === 'breakEnd') {
			const paused = kind === 'breakStart';
			if (state.paused === paused) return;
			state.paused = paused;
			pauseTime = paused ? at : 0;
			state.lastAction = at;
			loseLeadership();
			try { if (paused) localStorage.setItem(breakKey,String(at)); else localStorage.removeItem(breakKey); } catch {}
		}
		if (kind === 'edit' || kind === 'answerEdit') {
			state.surface = 'editor';
			state.lastEdit = state.lastAction = at;
			if (!outbox) return;
			if (!edit || edit.kind !== kind || edit.localDate !== localStamp(at).localDate || edit.resource !== resource) {
				if (edit) pending.events.push(edit);
				edit = {id:crypto.randomUUID(), at,...localStamp(at),resource,kind, ...(problemSnapshot && {problemSnapshot}), operations:0,inserted:0,deleted:0};
			}
			edit.at = at;
			if (snapshot && !resource.startsWith('paper-')) edit.snapshot = snapshot;
			edit.operations! += operations;
			edit.inserted! += inserted;
			edit.deleted! += deleted;
		} else {
			if (edit) { pending.events.push(edit); edit = undefined; }
			add(kind, at, { outcome, cases, failedCases, attemptId, snapshot, runOutput });
			// The gate dispatches the reason just before it allows work again.
			// Send it alongside the matching return in navigate().
			if (kind === 'run' || kind === 'submit') { seal(at); void outbox?.drain(); }
			if (kind === 'askOpen' || kind === 'askTurn') {
				state.surface = 'ask';
				state.lastAction = at;
			}
		}
	}
	function storage(event: StorageEvent) {
		const at = Date.now();
		if (event.key === leaderKey && event.newValue !== id && read(leaderKey) !== id) {
			loseLeadership();
			measure(at);
			state.leader = false;
		}
		if (event.key === breakKey) {
			measure(at);
			pauseTime = Number(event.newValue) || 0;
			state.paused = at - pauseTime < sessionGapMs;
			if (state.paused) loseLeadership();
		}
	}
	function finishPage(leaving = false) { const at=Date.now(); measure(at); seal(at); void outbox?.drain(leaving); }
	for (const name of ['pointerdown','keydown','wheel','focusin','touchstart']) {
		document.addEventListener(name,interacted,{...settings,capture:true,passive:true});
	}
	window.addEventListener('focus',focusChanged,settings);
	window.addEventListener('blur',focusChanged,settings);
	document.addEventListener('visibilitychange',focusChanged,settings);
	window.addEventListener('storage',storage,settings);
	window.addEventListener(actionSignal,action,settings);
	window.addEventListener(evaluationSignal,(event) => {
		if (!(event instanceof CustomEvent) || event.detail?.questionId !== resource || typeof event.detail.evaluating !== 'boolean' ||
			event.detail.evaluating === evaluating) return;
		const at = Date.now();
		measure(at);
		evaluating = event.detail.evaluating;
		if (!evaluating && state.focused && state.leader && !state.paused) state.lastAction = at;
	},settings);
	window.addEventListener('pagehide', (event) => {
		unloading = !event.persisted;
		const at = Date.now();
		// A hard refresh briefly replaces the document. Carry presence only if this same
		// tab actually reloads the same problem while foreground; never add engaged time.
		if (!blocked && isProblemResource(resource) && state.leader && !state.paused &&
				(state.focused || (leftAt > 0 && at-leftAt < 1500))) {
			try { sessionStorage.setItem(journal.namespace + ':reload',JSON.stringify({resource,at:leftAt || at})); } catch {}
		}
		finishPage(true);
	}, {...settings,capture:true});
	window.addEventListener('online', () => { checkpoint(); void outbox?.drain(); },settings);
	const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
	try {
		const restore = JSON.parse(sessionStorage.getItem(journal.namespace + ':reload') ?? 'null') as {resource:string; at:number} | null;
		sessionStorage.removeItem(journal.namespace + ':reload');
		if (!blocked && navigation?.type === 'reload' && state.focused && !state.paused && restore?.resource === resource &&
			restore.at < now && now-restore.at < problemSessionGapSeconds*1000) {
			journal.record(resource,restore.at,now,'idle');
			if (outbox) for (let from=restore.at;from<now;from+=30_000) pending.slices.push({
				id:crypto.randomUUID(), from,to:Math.min(now,from+30_000), resource,mode:'idle',...localStamp(from)
			});
		}
	} catch {}
	const timer = window.setInterval(checkpoint,1000);
	void outbox?.drain();
	return {
		navigate() {
			if (unloading) return;
			const next = getResource();
			const nextSnapshot = getProblemSnapshot();
			const nextRequired = screen.required;
			const nextBlocked = nextRequired && !screen.allowed;
			const nextInterrupted = nextBlocked && screen.interrupted;
			const moved = resource !== next || problemSnapshot !== nextSnapshot || required !== nextRequired;
			if (!moved && blocked === nextBlocked && interrupted === nextInterrupted) return;
			const at = Date.now();
			measure(at);
			if (moved) evaluating = false;
			else if (!blocked && nextInterrupted && screen.reason) {
				add('interruption', at, {outcome:screen.reason});
				journal.interrupt(resource,at);
			} else if (interrupted && !nextBlocked) {
				add('return',at);
			}
			seal(at); void outbox?.drain(document.visibilityState === 'hidden');
			loseLeadership();
			resource = next;
			problemSnapshot = nextSnapshot;
			blocked = nextBlocked;
			interrupted = nextInterrupted;
			required = nextRequired;
			state.surface = 'reading';
			if (focused()) state.lastAction = at;
		},
		stop() {
			finishPage();
			abort.abort(); clearInterval(timer); outbox?.stop();
		}
	};
}
