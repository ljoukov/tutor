<script lang="ts">
  import { resolve } from '$app/paths';

  const id = $props.id();
  let code = $state('');
  let busy = $state(false);
  let error = $state('');

  async function unlock(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !code.trim()) return;
    busy = true;
    error = '';
    try {
      const response = await fetch(resolve('/api/tutor'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'unlock', code })
      });
      if (!response.ok) {
        const body = await response.json();
        error = body.message ?? 'Could not unlock progress. Try again.';
        return;
      }
      code = '';
      window.dispatchEvent(new Event('tutor-access-granted'));
    } catch {
      error = 'Could not unlock progress. Try again.';
    } finally {
      busy = false;
    }
  }
</script>

<details>
  <summary>Sync across devices</summary>
  <form onsubmit={unlock}>
    <label for={id}>Access code</label>
    <div class="actions">
      <input id={id} type="password" bind:value={code} required maxlength="160" autocomplete="off" />
      <button class="button" disabled={busy}>{busy ? 'Unlocking…' : 'Unlock'}</button>
    </div>
    {#if error}<p role="status">{error}</p>{/if}
  </form>
</details>

<style>
  details { width: fit-content; margin: 0 0 1.1rem auto; }
  summary { cursor: pointer; color: var(--leaf); font-size: .94rem; }
  form { display: grid; gap: .3rem; margin-top: .7rem; }
  label { font-size: .88rem; }
  .actions { display: flex; gap: .45rem; align-items: center; flex-wrap: wrap; }
  input { background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: .32rem; padding: .6rem; min-width: 0; }
  p { color: #87412e; font-size: .9rem; }
</style>
