<script lang="ts">
  import { page } from '$app/state';
</script>

<svelte:head><title>Seite nicht verfügbar · matana</title></svelte:head>

<section class="panel error-page">
  <h1>Seite nicht verfügbar</h1>
  <p>{page.error?.detail ?? (page.status === 404 ? 'Diese Seite wurde nicht gefunden.' : 'Beim Öffnen der Seite ist ein Fehler aufgetreten.')}</p>
  <a class="button primary" href="/">Zur Startseite</a>
</section>
