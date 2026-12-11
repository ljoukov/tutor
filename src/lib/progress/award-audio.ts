let audio: AudioContext | undefined;
let nextStart = 0;

const xpNotes = [
	{ hz: 523.25, at: 0, length: .18 },
	{ hz: 659.25, at: .075, length: .19 },
	{ hz: 783.99, at: .15, length: .22 },
	{ hz: 1046.5, at: .225, length: .31 }
];

const gemNotes = [
	{ hz: 987.77, at: 0, length: .43 },
	{ hz: 1318.51, at: .055, length: .42 },
	{ hz: 1567.98, at: .14, length: .45 },
	{ hz: 1975.53, at: .22, length: .59 }
];

// Submit is a user gesture. The award itself can arrive much later.
export function prepareAwardAudio() {
	if (typeof AudioContext === 'undefined') return;
	try {
		audio ??= new AudioContext();
		if (audio.state !== 'running') void audio.resume().catch(() => {});
	} catch { /* Awards still work when audio is unavailable. */ }
}

function tone(context: AudioContext, type: OscillatorType, hz: number, start: number, duration: number, volume: number) {
	const source = context.createOscillator();
	const envelope = context.createGain();
	source.type = type;
	source.frequency.value = hz;
	envelope.gain.setValueAtTime(.0001, start);
	envelope.gain.exponentialRampToValueAtTime(volume, start + .009);
	envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
	source.connect(envelope).connect(context.destination);
	source.start(start);
	source.stop(start + duration + .01);
}

export function playAwardSound(kind: 'xp' | 'gem') {
	if (!audio || audio.state !== 'running' || document.visibilityState === 'hidden') return;
	const start = Math.max(audio.currentTime + .01, nextStart);
	nextStart = start + (kind === 'xp' ? .56 : .84);
	for (const note of kind === 'xp' ? xpNotes : gemNotes) {
		if (kind === 'xp') {
			tone(audio, 'triangle', note.hz, start + note.at, note.length, .095);
			tone(audio, 'sine', note.hz / 2, start + note.at, note.length * .8, .022);
		} else {
			tone(audio, 'sine', note.hz, start + note.at, note.length, .073);
			tone(audio, 'sine', note.hz * 2.76, start + note.at, note.length * .48, .027);
			tone(audio, 'sine', note.hz * 4.04, start + note.at, note.length * .23, .011);
		}
	}
}
