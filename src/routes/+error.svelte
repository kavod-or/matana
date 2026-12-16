<script lang="ts">
  import { page } from '$app/state';
  import { defaultLocale, isLocale, messages } from '#lib/i18n.ts';

  let t = $derived(messages[isLocale(page.data.locale) ? page.data.locale : defaultLocale]);
</script>

<svelte:head><title>{t.unavailablePage} · matana</title></svelte:head>

<section class="panel error-page">
  <h1>{t.unavailablePage}</h1>
  <p>{t[page.error?.detail ?? (page.status === 404 ? 'pageNotFound' : 'pageError')]}</p>
  <a class="button primary" href="/">{t.backHome}</a>
</section>
