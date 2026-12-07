export const editSnapshotLimit = 6_000;
export const submissionSnapshotLimit = 64 * 1024;

export interface WorkSnapshot {
  text: string;
  truncated?: true;
}

export function workSnapshot(text: string, limit: number): WorkSnapshot {
  return text.length <= limit ? { text } : { text: text.slice(0, limit), truncated: true };
}
