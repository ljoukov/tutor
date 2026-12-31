import { WebHaptics } from 'web-haptics';

const preference = 'bio.award-haptics';
const reducedMotion = '(prefers-reduced-motion: reduce)';
let sessionChoice: boolean | undefined;

export function supportsAwardHaptics() {
	return typeof window !== 'undefined' && navigator.maxTouchPoints > 0 &&
		(WebHaptics.isSupported || (/iPhone/.test(navigator.userAgent) && 'switch' in HTMLInputElement.prototype));
}

export function awardHapticsEnabled() {
	if (sessionChoice !== undefined) return sessionChoice;
	try { return localStorage.getItem(preference) !== 'off'; }
	catch { return true; }
}

export function setAwardHaptics(enabled: boolean) {
	try {
		localStorage.setItem(preference, enabled ? 'on' : 'off');
		sessionChoice = undefined;
	} catch { sessionChoice = enabled; }
	window.dispatchEvent(new Event(preference));
}

const patterns = {
	solve: [22], badge: [22, 50, 26], trophy: [20, 40, 20, 55, 42], gem: [12, 38, 18], tap: [10]
};

function pulse(kind: keyof typeof patterns) {
	if (!supportsAwardHaptics() || document.hidden || !awardHapticsEnabled() || window.matchMedia(reducedMotion).matches) return;
	// Android allows delayed feedback after interaction. Older iOS needs a recent
	// gesture and may decline a vibration when the result arrives later.
	if (!WebHaptics.isSupported && !navigator.userActivation?.isActive) return;
	const haptics = new WebHaptics();
	void haptics.trigger(patterns[kind], { intensity: 1 }).catch(() => {}).finally(() => haptics.destroy());
}

export function celebrateTouch(kind: 'trophy' | 'badge' | 'solve' | 'gem') {
	pulse(kind);
}

let serial = 0;

/** Only opt in ordinary buttons. A system tick on recent iOS requires the finger
 * to hit the switch itself. Anchor that switch to this exact button, keeping
 * keyboard, focus and screen-reader activation on the real button. */
export function hapticTap(button: HTMLButtonElement) {
	if (!supportsAwardHaptics()) return;
	if (WebHaptics.isSupported || !CSS.supports('width: anchor-size(width)') || !CSS.supports('left: anchor(left)')) {
		const tap = () => pulse('tap');
		button.addEventListener('click', tap);
		return { destroy() { button.removeEventListener('click', tap); } };
	}

	const motion = window.matchMedia(reducedMotion);
	const target = document.createElement('input');
	target.type = 'checkbox';
	target.setAttribute('switch', '');
	target.setAttribute('aria-hidden', 'true');
	target.tabIndex = -1;
	const anchor = '--award-tap-' + ++serial;
	const previous = button.style.getPropertyValue('anchor-name');
	button.style.setProperty('anchor-name', anchor);
	target.style.cssText = `
		appearance: auto; opacity: 0; position: absolute; position-anchor: ${anchor};
		top: anchor(top); left: anchor(left); margin: 0; padding: 0; min-width: 0; min-height: 0;
		width: anchor-size(width, 0px); height: anchor-size(height, 0px);
		clip-path: inset(0 round ${getComputedStyle(button).borderRadius});`;
	target.onfocus = () => button.focus({ preventScroll: true });
	target.onclick = event => {
		event.stopPropagation();
		button.click();
	};
	function sync() {
		if (motion.matches || !awardHapticsEnabled() || button.disabled) target.remove();
		else if (!target.isConnected) button.after(target);
	}
	function storage(event: StorageEvent) {
		if (!event.key || event.key === preference) sync();
	}
	const observer = new MutationObserver(sync);
	observer.observe(button, { attributes: true, attributeFilter: ['disabled'] });
	motion.addEventListener('change', sync);
	window.addEventListener(preference, sync);
	window.addEventListener('storage', storage);
	sync();
	return {
		destroy() {
			observer.disconnect();
			motion.removeEventListener('change', sync);
			window.removeEventListener(preference, sync);
			window.removeEventListener('storage', storage);
			button.style.setProperty('anchor-name', previous);
			target.remove();
		}
	};
}
