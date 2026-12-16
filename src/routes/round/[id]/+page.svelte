<script lang="ts">
  import { enhance } from '$app/forms';
  import { tick } from 'svelte';
  import { budgetLabel, dateLabel } from '#lib/format.ts';
  import { messages } from '#lib/i18n.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let t = $derived(messages[data.locale]);
  let actionQuery = $derived(new URL(data.adminUrl).search);
  let copied = $state('');
  let copiedParticipant = $derived(data.links.find((link) => link.url === copied));
  let manualLink = $state('');
  let manualInput: HTMLInputElement | undefined = $state();
  let adminLinkInput: HTMLInputElement | undefined = $state();

  function inputAmount(value: number) {
    const amount = String(value / 100);
    return data.locale === 'de' ? amount.replace('.', ',') : amount;
  }

  async function copyLink(link: string, fallbackInput?: HTMLInputElement) {
    try {
      await navigator.clipboard.writeText(link);
      manualLink = '';
      copied = link;
    } catch {
      copied = '';
      manualLink = link;
      await tick();
      const input = fallbackInput ?? manualInput;
      input?.focus();
      input?.select();
    }
  }
</script>

<svelte:head>
  <title>{data.round.name} · matana</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="round-view">
  <a class="back-link" href="/">← {t.home}</a>
  <section class="round-header">
    <h1>{data.round.name}</h1>
    <div class="round-details">
      <span>{budgetLabel(data.round.budget_min, data.round.budget_max, data.locale)} {t.perGift}</span>
      {#if data.round.event_date}<span>{dateLabel(data.round.event_date, data.locale)}</span>{/if}
    </div>
  </section>

  <section class="panel admin-link-panel" aria-labelledby="admin-link-heading">
    <h2 id="admin-link-heading">{t.saveAdminLink}</h2>
    <p id="admin-link-hint">{t.adminLinkHint}</p>
    <div class="admin-link-controls">
      <input type="url" value={data.adminUrl} readonly aria-label={t.adminLink}
        aria-describedby="admin-link-hint" bind:this={adminLinkInput} />
      <button type="button" class="button primary" onclick={() => copyLink(data.adminUrl, adminLinkInput)}>
        {copied === data.adminUrl ? t.copied : t.copyAdminLink}
      </button>
    </div>
    <p class="sr-only" role="status">
      {#if copied === data.adminUrl}{t.adminLinkCopied}
      {:else if manualLink === data.adminUrl}{t.adminLinkSelected}{/if}
    </p>
  </section>

  {#if data.round.drawn_at}
    <section class="panel manage-panel" aria-labelledby="links-heading">
      <h2 id="links-heading">{t.personalLinks}</h2>
      <p>{t.shareLinks}</p>
      <ul class="clean-list link-list">
        {#each data.links as link (link.url)}
          <li>
            <div class="link-row">
              <strong>{link.name}</strong>
              <button
                type="button"
                class="button secondary"
                aria-label={t.copyLinkFor(link.name)}
                onclick={() => copyLink(link.url)}
              >{copied === link.url ? t.copied : t.copyLink}</button>
            </div>
            {#if manualLink === link.url}
              <label class="field manual-link">
                <span>{t.manuallyCopyLinkFor(link.name)}</span>
                <input value={link.url} readonly bind:this={manualInput} />
              </label>
            {/if}
            <noscript><label class="field manual-link"><span>{t.linkFor(link.name)}</span><input value={link.url} readonly /></label></noscript>
          </li>
        {/each}
      </ul>
      <span class="sr-only" aria-live="polite">
        {#if copiedParticipant}{t.linkCopiedFor(copiedParticipant.name)}{/if}
      </span>
    </section>
  {:else}
    <div class="manage-grid">
      <section class="panel manage-panel" aria-labelledby="names-heading">
        <h2 id="names-heading">{t.participants} <span class="count">{data.participants.length}</span></h2>
        <form class="add-form" method="POST" action={actionQuery + '&/add'} use:enhance>
          <label class="field">
            <span>{t.name}</span>
            <input name="name" required maxlength="80" placeholder={t.nameExample} value={form?.action === 'add' && 'name' in form ? form.name : ''} />
          </label>
          <button class="button secondary">{t.add}</button>
        </form>
        {#if form?.action === 'add' && 'message' in form}<p class="form-error" role="alert">{form.message}</p>{/if}

        {#if data.participants.length}
          <ul class="clean-list participant-list">
            {#each data.participants as participant (participant.id)}
              <li>
                <form class="participant-row" method="POST" action={actionQuery + '&/rename'} use:enhance>
                  <input type="hidden" name="id" value={participant.id} />
                  <input name="name" aria-label={t.nameOf(participant.name)} required maxlength="80"
                    value={form?.action === 'rename' && 'name' in form && form.id === participant.id ? form.name : participant.name} />
                  <div class="row-actions">
                    <button class="button quiet" aria-label={t.saveNameFor(participant.name)}>{t.save}</button>
                    <button class="button quiet remove" formaction={actionQuery + '&/remove'} formnovalidate aria-label={t.removeName(participant.name)}>{t.remove}</button>
                  </div>
                </form>
                {#if (form?.action === 'rename' || form?.action === 'remove') && 'message' in form && form.id === participant.id}
                  <p class="form-error" role="alert">{form.message}</p>
                {:else if form?.action === 'rename' && 'saved' in form && form.id === participant.id}
                  <p class="form-status" role="status">{t.nameSaved}</p>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}

        <div class="draw-area">
          <form method="POST" action={actionQuery + '&/draw'} use:enhance>
            <button class="button primary wide" disabled={data.participants.length < 3}>{t.draw} <span aria-hidden="true">✦</span></button>
          </form>
          {#if data.participants.length < 3}
            <p>{t.minimumParticipants}</p>
          {:else}
            <p>{t.drawLocksRound}</p>
          {/if}
          {#if form?.action === 'draw' && 'message' in form}<p class="form-error" role="alert">{form.message}</p>{/if}
        </div>
      </section>

      <section class="panel manage-panel budget-panel" aria-labelledby="budget-heading">
        <h2 id="budget-heading">{t.giftBudget}</h2>
        <form method="POST" action={actionQuery + '&/budget'} use:enhance>
          <div class="paired-fields">
            <label class="field">
              <span>{t.fromEuros}</span>
              <input name="budgetMin" inputmode="decimal" required
                value={(form?.action === 'budget' ? form.values?.budgetMin : undefined) ?? inputAmount(data.round.budget_min)} />
            </label>
            <label class="field">
              <span>{t.toEuros}</span>
              <input name="budgetMax" inputmode="decimal" required
                value={(form?.action === 'budget' ? form.values?.budgetMax : undefined) ?? inputAmount(data.round.budget_max)} />
            </label>
          </div>
          <button class="button secondary wide">{t.saveBudget}</button>
          {#if form?.action === 'budget'}
            {#if 'message' in form}<p class="form-error" role="alert">{form.message}</p>
            {:else}<p class="form-status" role="status">{t.budgetSaved}</p>{/if}
          {/if}
        </form>
      </section>
    </div>
  {/if}
</div>
