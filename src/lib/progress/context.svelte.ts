import { getContext, setContext } from 'svelte';
import { createProgress } from './client.svelte.ts';

const key = Symbol('practice progress');

export function provideProgress() {
  return setContext(key, createProgress());
}

export function getProgress() {
  return getContext<ReturnType<typeof createProgress>>(key);
}
