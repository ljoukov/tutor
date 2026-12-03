<script lang="ts">
  import { page } from '$app/state';

  let { id, prompt, answer, initialOpen = false }: {
    id: string;
    prompt: string;
    answer: string;
    initialOpen?: boolean;
  } = $props();
  const fieldId = $props.id();
  let draft = $state('');
  const draftKey = $derived(
    `bio-tutor:written:v1:${encodeURIComponent(page.data.user?.id ?? 'guest')}:${encodeURIComponent(id)}`
  );

  $effect(() => {
    const key = draftKey;
    try {
      draft = localStorage.getItem(key) ?? '';
    } catch {
      draft = '';
    }
  });

  function updateDraft(event: Event & { currentTarget: HTMLTextAreaElement }) {
    draft = event.currentTarget.value;
    try {
      if (draft) localStorage.setItem(draftKey, draft);
      else localStorage.removeItem(draftKey);
    } catch {
      // The answer remains editable when browser storage is disabled or full.
    }
  }
</script>

{#key draftKey}
  <div class="written-practice">
    <p id={`${fieldId}-prompt`} class="prompt">{prompt}</p>
    <label for={`${fieldId}-answer`}>Your answer</label>
    <textarea
      id={`${fieldId}-answer`}
      aria-describedby={`${fieldId}-prompt`}
      rows="3"
      value={draft}
      oninput={updateDraft}
    ></textarea>
    <details open={initialOpen}>
      <summary>Self-check</summary>
      <p class="check">{answer}</p>
    </details>
  </div>
{/key}

<style>
  .written-practice {
    color: var(--ink);
    margin-block-start: 0.75rem;
  }

  .prompt, .check {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.55;
  }

  label {
    display: block;
    margin-block: 0.8rem 0.3rem;
    font-weight: 650;
    font-size: 0.9rem;
  }

  textarea {
    display: block;
    width: 100%;
    resize: vertical;
    border: 1px solid var(--line);
    border-radius: 0.42rem;
    background: var(--panel);
    color: var(--ink);
    padding: 0.55rem 0.65rem;
  }

  details {
    margin-block-start: 0.35rem;
  }

  summary {
    width: fit-content;
    max-width: 100%;
    min-height: 2.75rem;
    padding: 0.65rem 0.3rem;
    border-radius: 0.3rem;
    color: var(--link);
    cursor: pointer;
    font-weight: 650;
  }

  summary:hover {
    background: var(--hover);
  }

  .check {
    padding: 0.75rem 0.85rem;
    border-inline-start: 2px solid var(--line);
    background: var(--panel);
  }
</style>
