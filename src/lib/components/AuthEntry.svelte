<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import CodeXml from '@lucide/svelte/icons/code-xml';

  let { signedOut = false, href, available = true }: {
    signedOut?: boolean;
    href: string;
    available?: boolean;
  } = $props();
</script>

<main class="entry">
  <section aria-labelledby="entry-title">
    <div class="masthead">
      <span class="mark" aria-hidden="true"><CodeXml size={22} strokeWidth={2}/></span>
      <span>British Informatics Olympiad</span>
    </div>
    <div class="content">
      {#if signedOut}
        <h1 id="entry-title">See you later.</h1>
        <p>You’re signed out.</p>
        <a class="button primary" href={href} data-sveltekit-reload>Continue <ArrowRight size={17} aria-hidden="true" /></a>
      {:else}
        <h1 id="entry-title">Welcome to BIO.</h1>
        <p>Practise for Round&nbsp;1 and save your answers as you&nbsp;go.</p>
        {#if available}
          <a class="google" href={href} data-sveltekit-reload data-sveltekit-preload-data="false">
            <img src="/google-g.png" width="20" height="20" alt="" />Continue with Google
          </a>
        {:else}
          <p role="status" class="unavailable">Google sign-in is temporarily unavailable.</p>
        {/if}
      {/if}
    </div>
  </section>
</main>

<style>
  .entry {
    display: grid; align-items: center; justify-items: center; min-height: 100svh;
    padding: max(1.1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(3rem, 10svh, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
  }
  section {
    width: min(100%, 37rem); padding: clamp(1.55rem, 6vw, 3.25rem);
    background: var(--panel); border: 1px solid var(--line); border-radius: .7rem;
    box-shadow: 0 .3rem 0 -.1rem var(--hero), 0 .33rem 0 -.05rem var(--line);
  }
  .masthead { display: flex; gap: .7rem; align-items: center; padding-bottom: 1.25rem; border-bottom: 1px solid var(--line); color: var(--muted); font-size: .94rem; font-weight: 580; line-height: 1.35; }
  .mark { display: grid; flex: 0 0 2.3rem; height: 2.3rem; place-items: center; border-radius: .4rem; color: var(--on-accent); background: var(--accent); }
  .content { margin-top: clamp(2rem, 6vw, 3.1rem); }
  h1 { font-size: clamp(2rem, 1.45rem + 2.2vw, 3.1rem); line-height: 1.1; font-weight: 520; letter-spacing: -.018em; text-wrap: balance; }
  p { margin-top: .55rem; color: var(--muted); font-size: 1.0625rem; line-height: 1.5; text-wrap: pretty; }
  .button, .google, .unavailable { margin-top: clamp(1.5rem, 4vw, 2rem); }
  .google { display: inline-flex; align-items: center; gap: 12px; min-height: 46px; padding: 0 16px; border: 1px solid #747775; border-radius: .36rem;
    background: #fff; color: #1f1f1f; font: 500 .9375rem/1.3 'Google Sans', Roboto, Arial, sans-serif; text-decoration: none; }
  .google:hover { background: #f5f6f7; }
  .google img { flex: none; object-fit: contain; }
  .button { min-height: 46px; }
</style>
