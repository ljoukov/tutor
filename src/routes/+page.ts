import type { PageLoad } from './$types';

export const load: PageLoad = async ({ data }) => {
  if (data.home === 'supervisor') {
    return { ...data, SupervisorRoster: (await import('#lib/supervisor/SupervisorRoster.svelte')).default };
  }
  return { ...data, LearnerHome: (await import('#lib/components/LearnerHome.svelte')).default };
};
