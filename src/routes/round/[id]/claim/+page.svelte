<script lang="ts">
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
</script>

<svelte:head>
  <title>Admin-Link erstellen · matana</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="panel error-page" aria-labelledby="claim-heading">
  <h1 id="claim-heading">Admin-Link erstellen</h1>
  <p>Erstelle für „{data.name}“ einen persönlichen Admin-Link. Mit diesem Link kannst du die Runde anschließend auf jedem Gerät verwalten.</p>
  <form method="POST">
    <input type="hidden" name="requestNonce" value={data.requestNonce} />
    {#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
    <button class="button primary">Admin-Link erstellen</button>
  </form>
</section>
