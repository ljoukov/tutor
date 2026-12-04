import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { startAskFixture } from './ask-browser-fixture.mjs';

const routePath = '/api/ask/dictation?sampleRate=24000';
const routePattern = /\/api\/ask\/dictation\?sampleRate=\d+$/;

test('Ask dictation guards and relays PCM', { timeout: 45_000 }, async t => {
  const app = await startAskFixture(t);
  const { readDictationAudio, relayAskDictation, transcribeDictationClip } =
    await app.loadModule('/src/lib/server/ask-dictation.ts');

  await t.test('unauthenticated requests and malformed PCM are rejected', async () => {
    const unsigned = await fetch(app.origin + routePath, {
      method: 'POST',
      headers: { Origin: app.origin, 'Content-Type': 'application/octet-stream' },
      body: Buffer.alloc(32)
    });
    assert.equal(unsigned.status, 401);
    const audioRequest = body => new Request(app.origin + routePath, { method: 'POST', body });
    assert.deepEqual(await readDictationAudio(audioRequest(Buffer.from([1, 2, 3, 4])), 24_000), Buffer.from([1, 2, 3, 4]));
    await assert.rejects(readDictationAudio(audioRequest(Buffer.alloc(3)), 24_000), { status: 400 });
    await assert.rejects(readDictationAudio(audioRequest(Buffer.alloc(24_000 * 2 * 30 + 2)), 24_000), { status: 413 });
  });

  await t.test('a clip goes through the same transcription service in bounded PCM frames', async () => {
    const size = 2 * 16_384 + 2;
    const lengths = [];
    const complete = Promise.withResolvers();
    let closed = false;
    const text = await transcribeDictationClip(
      new Uint8Array(size), 24_000, new AbortController().signal, async ({ sampleRate }) => {
        assert.equal(sampleRate, 24_000);
        return {
          ready: Promise.resolve(), result: complete.promise,
          appendAudio: bytes => lengths.push(bytes.byteLength),
          finish: () => complete.resolve({ text: 'A dictated question.' }),
          close: () => { closed = true; }
        };
      }
    );
    assert.equal(text, 'A dictated question.');
    assert.deepEqual(lengths, [16_384, 16_384, 2]);
    assert.ok(closed);
  });

  await t.test('the live relay emits interim and final updates, and closes its upstream session', async () => {
    const socket = new EventEmitter();
    const ready = Promise.withResolvers();
    const complete = Promise.withResolvers();
    const sent = [];
    let closed = false;
    socket.readyState = 1;
    socket.send = value => {
      const event = JSON.parse(value);
      sent.push(event);
      if (event.type === 'ready') ready.resolve();
    };
    socket.close = () => { socket.readyState = 3; socket.emit('close'); };
    const running = relayAskDictation(socket, 'verified-learner', 24_000, async ({ onTranscript }) => ({
      ready: Promise.resolve(), result: complete.promise,
      appendAudio: () => onTranscript('Interim'),
      finish: () => complete.resolve({ text: 'Final question.' }),
      close: () => { closed = true; }
    }), async account => assert.equal(account, 'verified-learner'), async account => assert.equal(account, 'verified-learner'));
    await ready.promise;
    socket.emit('message', Buffer.alloc(4), true);
    socket.emit('message', Buffer.from('finish'), false);
    await running;
    assert.deepEqual(sent, [{ type: 'ready' }, { type: 'transcript', text: 'Interim' }, { type: 'done', text: 'Final question.' }]);
    assert.ok(closed);
  });
});

test('Ask dictation preserves drafts and cleans up the microphone', { timeout: 90_000 }, async t => {
  const app = await startAskFixture(t);
  async function openComposer(account, viewport) {
    const session = await app.session(account, viewport);
    await session.page.addInitScript(() => {
      window.__dictationTracks = [];
      window.__dictationFrames = 0;
      const Worklet = window.AudioWorkletNode;
      window.AudioWorkletNode = class extends Worklet {
        constructor(...args) {
          super(...args);
          this.port.addEventListener('message', event => {
            if (event.data.type === 'audio') window.__dictationFrames++;
          });
        }
      };
      navigator.mediaDevices.getUserMedia = async () => {
        const context = new AudioContext({ sampleRate: 24_000 });
        const destination = context.createMediaStreamDestination();
        const oscillator = context.createOscillator();
        oscillator.connect(destination);
        oscillator.start();
        const track = destination.stream.getAudioTracks()[0];
        const stop = track.stop.bind(track);
        track.stop = () => { stop(); void context.close(); };
        window.__dictationTracks.push(track);
        await context.resume();
        return destination.stream;
      };
    });
    const panel = session.page.getByRole('dialog', { name: 'Ask', exact: true });
    const input = panel.getByRole('textbox', { name: 'Ask a question' });
    return {
      ...session, panel, input,
      async open() {
        await session.visit('/');
        await session.page.getByRole('button', { name: 'Ask', exact: true }).click();
        await input.waitFor();
      }
    };
  }

  async function waitForDraft(page, text) {
    await page.waitForFunction(expected => (
      document.querySelector('textarea[aria-label="Ask a question"]')?.value === expected
    ), text);
  }

  await t.test('desktop dictation previews text while speaking, inserts it after Stop, and can cancel', async () => {
    const { context, page, panel, input, open } = await openComposer('voice-desktop');
    try {
      let closed = Promise.withResolvers();
      await context.routeWebSocket(routePattern, socket => {
        socket.send(JSON.stringify({ type: 'ready' }));
        socket.onMessage(frame => {
          if (typeof frame === 'string' && frame === 'finish') {
            socket.send(JSON.stringify({ type: 'done', text: 'What does this loop do?' }));
          } else {
            assert.ok(Buffer.isBuffer(frame));
            assert.equal(frame.length % 2, 0);
            socket.send(JSON.stringify({ type: 'transcript', text: 'What does this' }));
          }
        });
        socket.onClose(() => closed.resolve());
      });
      await open();
      await input.fill('For the sample:');
      await panel.getByRole('button', { name: 'Dictate', exact: true }).click();
      await waitForDraft(page, 'For the sample: What does this');
      assert.ok(await panel.getByRole('button', { name: 'Send', exact: true }).isDisabled());
      await panel.getByRole('button', { name: 'Stop dictation' }).click();
      await waitForDraft(page, 'For the sample: What does this loop do?');
      await closed.promise;
      assert.equal(app.posts.length, 0);
      assert.equal(await input.getAttribute('readonly'), null);
      await page.waitForFunction(() => window.__dictationTracks.every(track => track.readyState === 'ended'));

      closed = Promise.withResolvers();
      await panel.getByRole('button', { name: 'Dictate', exact: true }).click();
      await waitForDraft(page, 'For the sample: What does this loop do? What does this');
      await panel.getByRole('button', { name: 'Cancel dictation' }).click();
      await closed.promise;
      assert.equal(await input.inputValue(), 'For the sample: What does this loop do?');
      await page.waitForFunction(() => window.__dictationTracks.every(track => track.readyState === 'ended'));
    } finally {
      await context.close();
    }
  });

  await t.test('phone-sized composer uses a bounded clip if the WebSocket cannot connect', async () => {
    const { context, page, panel, open } = await openComposer('voice-phone', { width: 390, height: 844 });
    const clipRequests = [];
    const browserErrors = [];
    page.on('pageerror', error => browserErrors.push(error.message));
    page.on('request', request => {
      if (routePattern.test(request.url())) clipRequests.push(request.method());
    });
    try {
      await context.routeWebSocket(routePattern, socket => socket.close());
      await context.route(routePattern, async route => {
        const request = route.request();
        assert.equal(request.method(), 'POST');
        assert.equal(request.headers()['content-type'], 'application/octet-stream');
        const audio = request.postDataBuffer();
        assert.ok(audio && audio.length > 0 && audio.length % 2 === 0 && audio.length <= 24_000 * 2 * 30);
        await route.fulfill({ json: { text: 'Could you explain the sample?' } });
      });
      await open();
      await panel.getByRole('button', { name: 'Dictate', exact: true }).click();
      await panel.getByRole('button', { name: 'Stop dictation' }).waitFor();
      await page.waitForFunction(() => window.__dictationFrames > 0);
      await panel.getByRole('button', { name: 'Stop dictation' }).click();
      try { await waitForDraft(page, 'Could you explain the sample?'); }
      catch (e) {
        throw new Error(`Dictation clip requests: ${clipRequests.join(', ')}. Errors: ${browserErrors.join(', ')}. Composer state: ${await panel.ariaSnapshot()}`, { cause: e });
      }
      await page.waitForFunction(() => window.__dictationTracks.every(track => track.readyState === 'ended'));
      assert.equal(app.posts.length, 0);
    } finally {
      await context.close();
    }
  });
});
