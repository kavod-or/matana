<script lang="ts">
  import { page } from '$app/state';
  import { defaultLocale, messages } from '#lib/i18n.ts';
  import ChessEasterEgg from '#lib/ChessEasterEgg.svelte';
  import type { LayoutProps } from './$types';
  import '../app.css';
  let { data, children }: LayoutProps = $props();
  let t = $derived(messages[data.locale ?? defaultLocale]);
</script>

<header class="site-header frame">
  <a class="brand" href="/" aria-label={'matana – ' + t.home}>
    <span class="brand-mark" aria-hidden="true">✦</span>
    <span>matana</span>
  </a>
  <form class="language-switch" method="POST" action="/language" aria-label={t.language}>
    <input type="hidden" name="returnTo" value={page.url.pathname + page.url.search} />
    <button name="locale" value="de" lang="de" aria-pressed={data.locale === 'de'}>Deutsch</button>
    <button name="locale" value="en" lang="en" aria-pressed={data.locale === 'en'}>English</button>
  </form>
</header>
<main class="frame">
  {@render children()}
</main>
<footer class="site-footer frame">
  <a href={data.sourceUrl} target="_blank" rel="noopener noreferrer">
    <span lang="en">Powered by matana v{data.version}</span>
  </a>
</footer>

{#if data.playChessEasterEgg}
  <ChessEasterEgg />
{/if}
