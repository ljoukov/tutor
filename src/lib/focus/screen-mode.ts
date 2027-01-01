type WebKitDocument = Document & {
	webkitFullscreenEnabled?: boolean;
	webkitFullscreenElement?: Element | null;
	webkitExitFullscreen?: () => void | Promise<void>;
};
type WebKitRoot = HTMLElement & { webkitRequestFullscreen?: () => void | Promise<void> };

// WebKit's WebPage::elementDidFocus exits document fullscreen when a text
// control or contenteditable gains focus. This also happens with hardware
// keyboards. A Home Screen app does not depend on document fullscreen.
export function isAppleMobile() {
	return typeof (navigator as Navigator & { standalone?: boolean }).standalone === 'boolean'
		|| /iPad|iPhone|iPod/.test(navigator.userAgent)
		|| (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function controls() {
	const doc = document as WebKitDocument;
	const root = doc.documentElement as WebKitRoot;
	const appleMobile = isAppleMobile();
	const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
	const exit = doc.exitFullscreen ?? doc.webkitExitFullscreen;
	return {
		appleMobile,
		fullscreen: !appleMobile && (doc.fullscreenElement ?? doc.webkitFullscreenElement) === root,
		available: !appleMobile && (doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled) !== false &&
			typeof request === 'function' && typeof exit === 'function',
		request, exit
	};
}

/** The web platform exposes window size, not which other apps are present. */
function smallerWindow(mobile: boolean, fullscreen: boolean, standalone: boolean, keyboardClosing: boolean) {
	const screen = window.screen;
	let width = screen.width, height = screen.height;
	if (!width || !height || !window.innerWidth || !window.innerHeight) return standalone;

	if (!mobile) {
		// A maximised browser window is insufficient. Once the API is active,
		// compare the outer window (unaffected by page zoom) with its display.
		if (!fullscreen || !window.outerWidth || !window.outerHeight) return false;
		const narrow = window.outerWidth < width * .96 && window.innerWidth < width * .96;
		const short = window.outerHeight < height * .94 && window.innerHeight < height * .94;
		// Moving between monitors with different scale factors can change
		// both dimensions in proportion. A split usually reduces just one.
		return narrow && short ? Math.abs(window.outerWidth / width - window.outerHeight / height) > .04
			: narrow || short;
	}

	// Older iPads report portrait screen dimensions after rotation. Use the
	// device's orientation, since a narrow split pane can itself be portrait.
	const orientation = screen.orientation?.type;
	const landscape = orientation ? orientation.startsWith('landscape') :
		typeof window.orientation === 'number' ? Math.abs(window.orientation) === 90 : width > height;
	if (landscape !== (width > height)) [width, height] = [height, width];

	// Compare the layout viewport. Pinch zoom and current iPad keyboards
	// shrink the *visual* viewport even when the app still fills the screen.
	const w = window.innerWidth, h = window.innerHeight;
	const sideInset = Math.min(width, height) < 600 && landscape ? 100 : 24;
	const short = h + 80 < height;
	const narrow = w + sideInset < width;
	if (narrow && short && window.outerWidth + sideInset >= width && window.outerHeight + 80 >= height &&
		Math.abs(w / width - h / height) < .04) return false; // Proportional page zoom.
	if (narrow) return true;
	// Browser bars may take substantial space before a fullscreen request.
	// Older mobile browsers also resize the layout when a keyboard appears.
	return (fullscreen || standalone) && short && !keyboardClosing &&
		!document.activeElement?.closest('input,textarea,[contenteditable="true"]');
}

export function readScreenMode(keyboardClosing = false) {
	if (typeof window === 'undefined') {
		return { fullscreen: false, split: false, available: false, standalone: false, appleMobile: false };
	}
	const { fullscreen, available, appleMobile } = controls();
	const ios = (navigator as Navigator & { standalone?: boolean }).standalone;
	// A connected mouse can make the primary pointer fine on an Android tablet.
	const mobile = appleMobile || /Android/.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;
	const standalone = mobile && (ios === true || window.matchMedia('(display-mode: standalone)').matches);
	return { appleMobile, fullscreen, split: smallerWindow(mobile, fullscreen, standalone, keyboardClosing), available, standalone };
}

export async function enterFullscreen() {
	const { fullscreen, available, request } = controls();
	if (fullscreen) return;
	if (!available) throw new Error('Fullscreen is unavailable.');
	// Keep user activation. Older WebKit returns void and signals changes by event.
	await request.call(document.documentElement);
}

export async function exitFullscreen() {
	const { fullscreen, exit } = controls();
	if (fullscreen) await exit.call(document);
}
