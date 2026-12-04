export const dictationSeconds = 30;
export const dictationFrameBytes = 16 * 1024;
export const dictationMaxText = 2000;

export type DictationUpdate =
  | { type: 'ready' }
  | { type: 'transcript' | 'done'; text: string }
  | { type: 'error'; message: string };

export function dictationMaxBytes(sampleRate: number) {
  return sampleRate * 2 * dictationSeconds;
}
