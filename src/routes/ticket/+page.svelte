<script lang="ts">
  import { enhance } from '$app/forms';
  import { budgetLabel } from '#lib/format.ts';
  import { messages } from '#lib/i18n.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let t = $derived(messages[data.locale]);
</script>

<svelte:head>
  <title>{t.ticketTitle} · matana</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="ticket" aria-labelledby="recipient">
  <span class="ticket-mark" aria-hidden="true">✦</span>
  <p>{t.giftRecipient(data.ticket.own_name)}</p>
  <h1 id="recipient">{data.ticket.recipient_name}</h1>
  <div class="ticket-budget">
    <span>{t.giftBudget}</span>
    <strong>{budgetLabel(data.ticket.budget_min, data.ticket.budget_max, data.locale)}</strong>
  </div>
</section>

<section class="panel ticket-panel" aria-labelledby="recipient-ideas">
  <h2 id="recipient-ideas">{t.giftIdeasFor(data.ticket.recipient_name)}</h2>
  {#if data.ticket.recipient_gift_ideas}
    <p class="gift-ideas-text">{data.ticket.recipient_gift_ideas}</p>
  {:else}
    <p class="gift-ideas-hint">{t.noGiftIdeas}</p>
  {/if}
</section>

<section class="panel ticket-panel" aria-labelledby="own-ideas">
  <h2 id="own-ideas">{t.ownGiftIdeas}</h2>
  <p class="gift-ideas-hint" id="own-ideas-hint">{t.ownGiftIdeasHint}</p>
  <form method="POST" use:enhance>
    <label class="field">
      <span>{t.wishPrompt}</span>
      <textarea name="giftIdeas" rows="4" maxlength={data.giftIdeasLimit}
        aria-describedby="own-ideas-hint" value={data.ticket.own_gift_ideas}></textarea>
    </label>
    <button class="button primary">{t.saveGiftIdeas}</button>
    {#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
    <p class="form-status" role="status">{form?.saved ? t.giftIdeasSaved : ''}</p>
  </form>
</section>
