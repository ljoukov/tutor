// Keep the same 40 ms mono PCM frames as Harness dictation.
class AskDictationPcm extends AudioWorkletProcessor {
	constructor() {
		super();
		this.samplesPerFrame = Math.round(sampleRate / 25);
		this.stopped = false;
		this.reset();
		this.port.onmessage = ({ data }) => {
			if (data !== 'flush') return;
			this.stopped = true;
			this.send();
			this.port.postMessage({ type: 'flushed' });
		};
	}

	reset() {
		this.buffer = new ArrayBuffer(this.samplesPerFrame * 2);
		this.view = new DataView(this.buffer);
		this.length = 0;
	}

	send() {
		if (!this.length) return;
		const frame = this.length === this.samplesPerFrame ? this.buffer : this.buffer.slice(0, this.length * 2);
		this.port.postMessage({ type: 'audio', frame }, [frame]);
		this.reset();
	}

	process(inputs) {
		if (this.stopped) return false;
		for (const value of inputs[0]?.[0] ?? []) {
			const sample = Math.max(-1, Math.min(value, 1));
			this.view.setInt16(this.length * 2, sample * (sample < 0 ? 32768 : 32767), true);
			this.length++;
			if (this.length === this.samplesPerFrame) this.send();
		}
		return true;
	}
}

registerProcessor('ask-dictation-pcm', AskDictationPcm);
