<script lang="ts">
  import { enhance } from '$app/forms';
  import { budgetLabel } from '#lib/format.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
</script>

<svelte:head>
  <title>Dein Los · matana</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="ticket" aria-labelledby="recipient">
  <span class="ticket-mark" aria-hidden="true">✦</span>
  <p>Du beschenkst</p>
  <h1 id="recipient">{data.ticket.recipient_name}</h1>
  <div class="ticket-budget">
    <span>Budget pro Geschenk</span>
    <strong>{budgetLabel(data.ticket.budget_min, data.ticket.budget_max)}</strong>
  </div>
</section>

<section class="panel ticket-panel" aria-labelledby="recipient-ideas">
  <h2 id="recipient-ideas">Geschenkideen von {data.ticket.recipient_name}</h2>
  {#if data.ticket.recipient_gift_ideas}
    <p class="gift-ideas-text">{data.ticket.recipient_gift_ideas}</p>
  {:else}
    <p class="gift-ideas-hint">Hier wurden noch keine Geschenkideen eingetragen.</p>
  {/if}
</section>

<section class="panel ticket-panel" aria-labelledby="own-ideas">
  <h2 id="own-ideas">Deine Geschenkideen</h2>
  <p class="gift-ideas-hint" id="own-ideas-hint">Deine Ideen erscheinen auf dem Los der Person, die dich gezogen hat.</p>
  <form method="POST" use:enhance>
    <label class="field">
      <span>Was wünschst du dir?</span>
      <textarea name="giftIdeas" rows="4" maxlength={data.giftIdeasLimit}
        aria-describedby="own-ideas-hint" value={data.ticket.own_gift_ideas}></textarea>
    </label>
    <button class="button primary">Geschenkideen speichern</button>
    {#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
    <p class="form-status" role="status">{form?.saved ? 'Geschenkideen gespeichert.' : ''}</p>
  </form>
</section>
