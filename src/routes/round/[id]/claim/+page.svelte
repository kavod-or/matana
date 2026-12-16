<script lang="ts">
  import { messages } from '#lib/i18n.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let t = $derived(messages[data.locale]);
</script>

<svelte:head>
  <title>{t.claimAdminLink} · matana</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="panel error-page" aria-labelledby="claim-heading">
  <h1 id="claim-heading">{t.claimAdminLink}</h1>
  <p>{t.claimAdminLinkHint(data.name)}</p>
  <form method="POST">
    <input type="hidden" name="requestNonce" value={data.requestNonce} />
    {#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
    <button class="button primary">{t.claimAdminLink}</button>
  </form>
</section>
