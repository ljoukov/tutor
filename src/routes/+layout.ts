import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ data }) => ({
  ...data,
  learnerShell: data.user && !data.supervisorMode ? (await import('#lib/components/LearnerShell.svelte')).default : null,
  supervisorShell: data.supervisorMode ? (await import('#lib/supervisor/SupervisorShell.svelte')).default : null
});
