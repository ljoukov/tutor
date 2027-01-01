import { createContext, onMount, tick, untrack } from 'svelte';
import { noteStudyEvent } from '#lib/activity/events.js';
import { screenInterruptions, type ScreenInterruption } from '#lib/activity/types.js';
import { enterFullscreen, exitFullscreen, readScreenMode } from './screen-mode.js';

export type ReturnReason = 'reference' | 'paper' | 'thinking' | 'break' | 'distracted' | 'other';
export const sittingRoute = '/curriculum/papers/sit/[year]';

function savedBreak(key: string) {
	try {
		const reason = sessionStorage.getItem(key);
		return screenInterruptions.find((value) => value === reason) ?? null;
	} catch { return null; }
}

function studyScreen(resource: () => string | null, onBreak: () => boolean) {
	// Only an actual completed sitting can open the marking view outside full screen.
	let reviewing = $state<string | null>(null);
	let paperPauseError = $state(false);
	let paperPausing = $state(false);
	const key = $derived(resource() === reviewing ? null : resource());
	let current = $state<string | null>(null);
	let mode = $state.raw({ fullscreen: false, split: false, available: false, standalone: false, appleMobile: false });
	let ready = $state(false);
	let focused = $state(false);
	let opened = $state(false);
	let reason = $state<ScreenInterruption | null>(null);
	let pending: ReturnReason | undefined;
	let focusCheck = 0;
	let keyboardCheck = 0;
	let restore: HTMLElement | undefined;
	let failed = $state(false);
	const full = $derived(mode.fullscreen || mode.standalone);
	const allowed = $derived(!key || (key === current && opened && !reason && full && !mode.split && focused));
	const readMode = () => readScreenMode(keyboardCheck !== 0);

	function update(event?: Event) {
		mode = readMode();
		ready = true;
		const hidden = document.hidden || event?.type === 'pagehide';
		focused = !hidden && event?.type !== 'blur' && (focusCheck !== 0 || document.hasFocus());
		if (!current || key !== current) return;
		const cause = !full ? 'exit' : mode.split ? 'split' : hidden ? 'hidden' : !focused ? 'blur' : null;
		if (cause) {
			// A student who explicitly paused before leaving already gave a reason.
			if (opened && !reason && !onBreak()) {
				reason = cause;
				const active = document.activeElement;
				if (active instanceof HTMLElement && active.closest('main')) restore = active;
				// A normal link navigation or reload needn't create a new prompt.
				// Keep outstanding explanations across reloads of this workspace.
				if (event?.type !== 'pagehide') {
					try { sessionStorage.setItem(current, cause); } catch { /* In-memory state remains. */ }
				}
			}
			return;
		}
		if (reason) {
			if (!pending) return;
			noteStudyEvent('returnReason', { outcome: pending });
			pending = undefined;
			reason = null;
			try { sessionStorage.removeItem(current); } catch { /* Optional browser storage. */ }
			const target = restore;
			if (target) void tick().then(() => {
				if (target.isConnected && allowed) target.focus({ preventScroll: true });
			});
		}
		failed = false;
		restore = undefined;
		opened = true;
	}

	$effect.pre(() => {
		const next = key;
		untrack(() => {
			clearTimeout(keyboardCheck);
			keyboardCheck = 0;
			current = next;
			opened = false;
			reason = next ? savedBreak(next) : null;
			failed = false;
			pending = undefined;
			restore = undefined;
			update();
		});
	});

	function failure() {
		pending = undefined;
		failed = true;
	}
	onMount(() => {
		const controller = new AbortController();
		const options = { signal: controller.signal };
		let frame = 0;
		let settle = 0;
		function checkFocus(event: Event) {
			clearTimeout(focusCheck);
			focusCheck = 0;
			// Let a transient keyboard focus change settle in an installed iPad
			// app. Hiding the app or leaving the page still pauses immediately.
			if (event.type === 'blur' && allowed && mode.appleMobile && mode.standalone &&
				!document.hidden && document.activeElement?.closest('input,textarea,[contenteditable="true"]')) {
				focusCheck = window.setTimeout(() => { focusCheck = 0; update(); }, 300);
				return;
			}
			update(event);
		}
		function measure(event: Event) {
			cancelAnimationFrame(frame);
			// iPadOS can report a new orientation a frame ahead of the new
			// viewport. Never debounce a real exit or a visibility change.
			const next = readMode();
			if (allowed && next.split && (next.fullscreen || next.standalone)) {
				if (!settle) settle = window.setTimeout(() => { settle = 0; update(); }, 150);
				return;
			}
			update(event);
			frame = requestAnimationFrame(() => update());
		}
		for (const event of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(event, measure, options);
		for (const event of ['fullscreenerror','webkitfullscreenerror']) document.addEventListener(event, failure, options);
		for (const event of ['resize','orientationchange','pageshow']) window.addEventListener(event, measure, options);
		for (const event of ['focus','blur','pagehide']) window.addEventListener(event, checkFocus, options);
		document.addEventListener('focusout', ({ target }) => {
			if (!allowed || !current || !(target instanceof HTMLElement) ||
				!target.matches('input,textarea,[contenteditable="true"]')) return;
			// Allow the keyboard to slide away, then recheck even if there's
			// no further resize. A narrow split must still pause immediately.
			clearTimeout(keyboardCheck);
			keyboardCheck = window.setTimeout(() => { keyboardCheck = 0; update(); }, 500);
			// A narrow layout may collapse an editor pane before the resize event.
			if (target.closest('main') && readMode().split) restore = target;
		}, options);
		document.addEventListener('visibilitychange', update, options);
		window.screen.orientation?.addEventListener('change', measure, options);
		return () => {
			controller.abort();
			clearTimeout(settle);
			clearTimeout(focusCheck);
			clearTimeout(keyboardCheck);
			cancelAnimationFrame(frame);
		};
	});

	async function enter(choice?: ReturnReason) {
		failed = false;
		pending = choice;
		const original = current;
		try {
			if (!full) await enterFullscreen();
			if (original === current) update();
		} catch { if (original === current) failure(); }
	}

	return {
		get required() { return !!key; },
		get allowed() { return allowed; },
		// Defer the initial workspace, then keep drafts, undo and in-flight submissions alive.
		get mounted() { return !key || (key === current && opened); },
		get interrupted() { return key === current && !!reason; },
		get reason() { return key === current ? reason : null; },
		get needsHomeScreen() { return mode.appleMobile && !mode.standalone; },
		get mode() { return mode; },
		get full() { return full; },
		get ready() { return ready; },
		get failed() { return failed; },
		get paperPauseError() { return paperPauseError; },
		get paperPausing() { return paperPausing; },
		setPaperPausing(value: boolean) { paperPausing = value; },
		setPaperPauseError(value: boolean) { paperPauseError = value; },
		setPaperReview(value: boolean) { reviewing = value ? resource() : null; },
		async prepareSitting() {
			await enter();
			if (!full || mode.split || !focused) return false;
			reviewing = null;
			await tick();
			return allowed;
		},
		enter,
		toggle() {
			if (mode.fullscreen) void exitFullscreen().catch(failure);
			else void enter();
		}
	};
}
const [getStudyScreen, setStudyScreen] = createContext<ReturnType<typeof studyScreen>>();
export { getStudyScreen };
export const provideStudyScreen = (resource: () => string | null, onBreak: () => boolean) =>
	setStudyScreen(studyScreen(resource, onBreak));
