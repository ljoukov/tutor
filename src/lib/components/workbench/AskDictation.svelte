<script lang="ts">
  import { asset, resolve } from '$app/paths';
  import { onDestroy, tick } from 'svelte';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  import Mic from '@lucide/svelte/icons/mic';
  import Square from '@lucide/svelte/icons/square';
  import X from '@lucide/svelte/icons/x';
  import { dictationMaxBytes, dictationSeconds, type DictationUpdate } from '#lib/tutor/dictation.js';

  let {
    disabled = false, recording = $bindable(false), onTranscript, onPreview
  }: { disabled?: boolean; recording?: boolean; onTranscript: (text: string) => void; onPreview?: (text: string) => void } = $props();

  type Phase = 'idle' | 'permission' | 'recording' | 'transcribing';
  type Capture = {
    abort: AbortController;
    context?: AudioContext;
    stream?: MediaStream;
    source?: MediaStreamAudioSourceNode;
    worklet?: AudioWorkletNode;
    socket?: WebSocket;
    mode: 'connecting' | 'live' | 'clip';
    sampleRate: number;
    frames: ArrayBuffer[];
    bytes: number;
    sent: number;
    flushed: boolean;
    submitted: boolean;
    preview: string;
    deadline?: number;
    connectionDeadline?: number;
  };

  const maxBufferedBytes = 512 * 1024;
  const transcriptError = 'Couldn’t transcribe the recording. Try again.';
  let phase = $state<Phase>('idle');
  let capture = $state.raw<Capture>();
  let error = $state('');
  let startButton = $state<HTMLButtonElement>();
  let stopButton = $state<HTMLButtonElement>();

  function releaseMicrophone(current: Capture) {
    for (const track of current.stream?.getTracks() ?? []) track.stop();
    current.stream = undefined;
    current.source?.disconnect();
    current.source = undefined;
    current.worklet?.port.close();
    current.worklet?.disconnect();
    current.worklet = undefined;
    void current.context?.close().catch(() => {});
    current.context = undefined;
  }

  function clear() {
    const current = capture;
    if (!current) return;
    capture = undefined;
    phase = 'idle';
    recording = false;
    clearTimeout(current.deadline);
    clearTimeout(current.connectionDeadline);
    releaseMicrophone(current);
    current.abort.abort();
    current.socket?.close();
    onPreview?.('');
  }

  onDestroy(clear);
  $effect(() => { if (disabled) clear(); });

  function finish(current: Capture, text = '', message = '') {
    if (capture !== current) return;
    clear();
    error = message;
    if (text.trim()) onTranscript(text.trim());
    else void tick().then(() => startButton?.focus());
  }

  function fail(current: Capture, message: string) {
    finish(current, current.preview, message);
  }

  function cancel() {
    clear();
    error = '';
    void tick().then(() => startButton?.focus());
  }

  function setDeadline(current: Capture, ms: number, callback: () => void) {
    clearTimeout(current.deadline);
    current.deadline = window.setTimeout(() => { if (capture === current) callback(); }, ms);
  }

  function endpoint(current: Capture) {
    const url = new URL(resolve('/api/ask/dictation'), window.location.origin);
    url.searchParams.set('sampleRate', String(current.sampleRate));
    return url;
  }

  async function upload(current: Capture) {
    if (current.submitted) return;
    current.submitted = true;
    setDeadline(current, 45_000, () => fail(current, 'Dictation timed out. Try again.'));
    try {
      const response = await fetch(endpoint(current), {
        method: 'POST',
        body: new Blob(current.frames, { type: 'application/octet-stream' }),
        signal: current.abort.signal
      });
      const data = await response.json() as { text?: string; message?: string };
      if (!response.ok) {
        if (response.status === 423) finish(current, '', data.message || transcriptError);
        else fail(current, data.message || transcriptError);
        return;
      }
      complete(current, data.text ?? '');
    } catch {
      if (!current.abort.signal.aborted) fail(current, transcriptError);
    }
  }

  function complete(current: Capture, text: string) {
    if (text.trim()) finish(current, text);
    else fail(current, 'No speech detected. Try again.');
  }

  function submit(current: Capture) {
    if (capture !== current || !current.flushed) return;
    if (current.bytes === 0) { fail(current, 'No audio was recorded.'); return; }
    if (current.mode === 'clip') { void upload(current); return; }
    if (current.mode === 'live' && current.socket?.readyState === WebSocket.OPEN) {
      current.socket.send('finish');
      setDeadline(current, 25_000, () => preferClip(current));
    }
  }

  function preferClip(current: Capture) {
    if (capture !== current || current.mode === 'clip') return;
    current.mode = 'clip';
    clearTimeout(current.connectionDeadline);
    current.socket?.close();
    submit(current);
  }

  function sendFrames(current: Capture) {
    if (current.mode !== 'live' || current.socket?.readyState !== WebSocket.OPEN) return;
    while (current.sent < current.frames.length) {
      if (current.socket.bufferedAmount > maxBufferedBytes) {
        preferClip(current);
        return;
      }
      current.socket.send(current.frames[current.sent++]);
    }
  }

  function openLive(current: Capture) {
    try {
      const url = endpoint(current);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(url);
      current.socket = socket;
      current.connectionDeadline = window.setTimeout(() => preferClip(current), 9_000);
      socket.addEventListener('close', () => preferClip(current));
      socket.addEventListener('error', () => preferClip(current));
      socket.addEventListener('message', event => {
        if (capture !== current || current.mode === 'clip') return;
        let update: DictationUpdate;
        try { update = JSON.parse(event.data); }
        catch { preferClip(current); return; }
        if (update.type === 'ready') {
          clearTimeout(current.connectionDeadline);
          current.mode = 'live';
          sendFrames(current);
          submit(current);
        } else if (update.type === 'transcript' && typeof update.text === 'string') {
          current.preview = update.text;
          onPreview?.(update.text);
        } else if (update.type === 'done' && typeof update.text === 'string') {
          complete(current, update.text);
        } else if (update.type === 'error' && typeof update.message === 'string') {
          fail(current, update.message);
        }
      });
    } catch {
      preferClip(current);
    }
  }

  function flush(current: Capture) {
    if (capture !== current || current.flushed) return;
    current.flushed = true;
    clearTimeout(current.deadline);
    releaseMicrophone(current);
    submit(current);
  }

  function stop() {
    const current = capture;
    if (phase !== 'recording' || !current?.worklet) return;
    phase = 'transcribing';
    setDeadline(current, 500, () => flush(current));
    current.worklet.port.postMessage('flush');
  }

  async function begin() {
    if (disabled || capture) return;
    error = '';
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode !== 'function' || typeof AudioContext !== 'function') {
      error = 'This browser can’t record audio.';
      return;
    }
    const current: Capture = {
      abort: new AbortController(), mode: 'connecting', sampleRate: 24_000, frames: [], bytes: 0, sent: 0,
      flushed: false, submitted: false, preview: ''
    };
    capture = current;
    recording = true;
    phase = 'permission';
    try {
      // Resume from the click so Safari grants the audio context user activation.
      let context: AudioContext;
      try { context = new AudioContext({ sampleRate: 24_000 }); }
      catch { context = new AudioContext(); }
      current.context = context;
      const resume = context.resume().catch(() => {});
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      if (capture !== current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      current.stream = stream;
      await resume;
      if (capture !== current) return;
      current.sampleRate = context.sampleRate;
      await context.audioWorklet.addModule(asset('ask-dictation-pcm.js'));
      if (capture !== current) return;
      const worklet = new AudioWorkletNode(context, 'ask-dictation-pcm', {
        channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1]
      });
      current.worklet = worklet;
      const maxBytes = dictationMaxBytes(current.sampleRate);
      worklet.port.onmessage = ({ data }) => {
        if (capture !== current || current.flushed) return;
        if (data.type === 'flushed') { flush(current); return; }
        if (data.type !== 'audio' || !(data.frame instanceof ArrayBuffer)) return;
        if (current.bytes + data.frame.byteLength <= maxBytes) {
          current.bytes += data.frame.byteLength;
          current.frames.push(data.frame);
          sendFrames(current);
        } else stop();
      };
      current.source = context.createMediaStreamSource(stream);
      current.source.connect(worklet).connect(context.destination);
      stream.getAudioTracks().forEach(track => track.addEventListener('ended', stop, { once: true }));
      phase = 'recording';
      openLive(current);
      setDeadline(current, dictationSeconds * 1000, stop);
      void tick().then(() => { if (capture === current) stopButton?.focus(); });
    } catch (cause) {
      const message = cause instanceof DOMException && cause.name === 'NotAllowedError'
        ? 'Allow microphone access to dictate.' : 'Couldn’t start the microphone.';
      finish(current, '', message);
    }
  }
</script>

<div class="dictation">
  {#if phase === 'idle'}
    <button bind:this={startButton} type="button" {disabled} onclick={begin} aria-label="Dictate" title="Dictate">
      <Mic size={17} aria-hidden="true" />
    </button>
  {:else}
    {#if phase === 'recording'}
      <button bind:this={stopButton} class="stop" type="button" onclick={stop} aria-label="Stop dictation" title="Stop dictation">
        <Square size={14} fill="currentColor" aria-hidden="true" />
      </button>
    {:else}
      <span class="pending" role="status" aria-label={phase === 'permission' ? 'Waiting for microphone permission' : 'Transcribing'}>
        <LoaderCircle size={17} aria-hidden="true" />
      </span>
    {/if}
    <button type="button" onclick={cancel} aria-label="Cancel dictation" title="Cancel dictation"><X size={17} aria-hidden="true" /></button>
  {/if}
  {#if error}<p class="error" role="status">{error}</p>{/if}
</div>

<style>
  .dictation { position: relative; display: inline-flex; gap: .12rem; align-self: end; }
  button, .pending { display: inline-grid; place-items: center; inline-size: 34px; block-size: 34px; flex: none; padding: 0; border: 0; border-radius: .38rem; color: var(--muted); background: transparent; }
  button:not(:disabled):hover { background: var(--hover); color: var(--ink); }
  button:disabled { opacity: .5; cursor: default; }
  button.stop { color: var(--editor-error); background: var(--editor-error-bg); }
  button.stop:hover { color: var(--editor-error); }
  .pending :global(svg) { animation: rotate .9s linear infinite; }
  .error { position: absolute; z-index: 1; inset: auto -.15rem calc(100% + .5rem) auto; inline-size: max-content; max-inline-size: min(17rem, 62vw); background: var(--panel); padding: .5rem .65rem; border: 1px solid var(--line); border-radius: .38rem; box-shadow: var(--shadow); color: var(--editor-error); font-size: .79rem; line-height: 1.35; }
  @keyframes rotate { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .pending :global(svg) { animation: none; } }
  @media (any-pointer: coarse) { button, .pending { inline-size: 44px; block-size: 44px; } }
</style>
