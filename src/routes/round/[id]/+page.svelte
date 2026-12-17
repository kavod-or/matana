<script lang="ts">
  import { enhance, type SubmitFunction } from '$app/forms';
  import { onMount, tick } from 'svelte';
  import { budgetInputLabel, budgetLabel, dateLabel, formatInvitation } from '#lib/format.ts';
  import { messages } from '#lib/i18n.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let t = $derived(messages[data.locale]);
  let browserLanguages = $state<readonly string[]>([]);
  let actionQuery = $derived(new URL(data.adminUrl).search);
  let participantNames = $derived(new Map(data.participants.map(({ id, name }) => [id, name])));
  let budget = $derived(budgetLabel(data.round.budget_min, data.round.budget_max, data.locale));
  let exchangeDate = $derived(data.round.event_date
    ? dateLabel(data.round.event_date, data.locale, browserLanguages)
    : null);
  let invitationTemplate = $derived(data.round.invitation_template ?? t.defaultInvitationTemplate);
  let participantLinks = $derived(data.links.map((link) => ({
    ...link, invitation: formatInvitation(invitationTemplate, {
      name: link.name, date: exchangeDate ?? t.invitationDatePending, budget, link: link.url
    })
  })));
  let copied = $state('');
  let copiedParticipant = $derived(data.links.find((link) => link.url === copied));
  let copiedInvitation = $derived(participantLinks.find((link) => link.invitation === copied));
  let manualCopy = $state('');
  let manualInput: HTMLInputElement | HTMLTextAreaElement | undefined = $state();
  let adminLinkInput: HTMLInputElement | undefined = $state();
  let participantNameInput: HTMLInputElement | undefined = $state();

  const addParticipant: SubmitFunction = () => async ({ update }) => {
    await update();
    await tick();
    participantNameInput?.focus();
  };

  onMount(() => {
    browserLanguages = navigator.languages;
  });

  async function copyText(text: string, fallbackInput?: HTMLInputElement) {
    try {
      await navigator.clipboard.writeText(text);
      manualCopy = '';
      copied = text;
    } catch {
      copied = '';
      manualCopy = text;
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
      <span>{budget} {t.perGift}</span>
      {#if data.round.event_date}
        <time datetime={data.round.event_date}>{exchangeDate}</time>
      {/if}
    </div>
  </section>

  <section class="panel admin-link-panel" aria-labelledby="admin-link-heading">
    <h2 id="admin-link-heading">{t.saveAdminLink}</h2>
    <p id="admin-link-hint">{t.adminLinkHint}</p>
    <div class="admin-link-controls">
      <input type="url" value={data.adminUrl} readonly aria-label={t.adminLink}
        aria-describedby="admin-link-hint" bind:this={adminLinkInput} />
      <button type="button" class="button primary" onclick={() => copyText(data.adminUrl, adminLinkInput)}>
        {copied === data.adminUrl ? t.copied : t.copyAdminLink}
      </button>
    </div>
    <p class="sr-only" role="status">
      {#if copied === data.adminUrl}{t.adminLinkCopied}
      {:else if manualCopy === data.adminUrl}{t.adminLinkSelected}{/if}
    </p>
  </section>

  {#if data.round.drawn_at}
    <section class="panel manage-panel" aria-labelledby="links-heading">
      <h2 id="links-heading">{t.personalLinks}</h2>
      <p>{t.shareLinks}</p>
      <details class="invitation-settings" open={form?.action === 'invitation'}>
        <summary>{t.editInvitation}</summary>
        <form method="POST" action={actionQuery + '&/invitation'}>
          <label class="field">
            <span>{t.invitationTemplateLabel}</span>
            <textarea name="template" rows="8" maxlength="2000" aria-describedby="invitation-placeholders"
              value={form?.action === 'invitation' && 'template' in form ? form.template : invitationTemplate}></textarea>
          </label>
          <p id="invitation-placeholders">{t.invitationPlaceholders}</p>
          <div class="row-actions">
            <button type="submit" class="button secondary">{t.saveInvitation}</button>
            <button type="submit" name="intent" value="reset" class="button quiet">{t.resetInvitation}</button>
          </div>
          {#if form?.action === 'invitation'}
            {#if 'message' in form}<p class="form-error" role="alert">{form.message}</p>
            {:else}<p class="form-status" role="status">{t.invitationSaved}</p>{/if}
          {/if}
        </form>
      </details>
      <ul class="clean-list link-list">
        {#each participantLinks as link (link.url)}
          <li>
            <div class="link-row">
              <strong>{link.name}</strong>
              <div class="row-actions link-actions">
                <button type="button" class="button secondary" aria-label={t.copyInvitationFor(link.name)}
                  onclick={() => copyText(link.invitation)}>
                  {copied === link.invitation ? t.copied : t.copyInvitation}
                </button>
                <button type="button" class="button quiet" aria-label={t.copyLinkFor(link.name)}
                  onclick={() => copyText(link.url)}>
                  {copied === link.url ? t.copied : t.copyLink}
                </button>
              </div>
            </div>
            {#if manualCopy === link.url}
              <label class="field manual-link">
                <span>{t.manuallyCopyLinkFor(link.name)}</span>
                <input value={link.url} readonly bind:this={manualInput} />
              </label>
            {/if}
            {#if manualCopy === link.invitation}
              <label class="field manual-link">
                <span>{t.invitationFor(link.name)}</span>
                <textarea rows="8" value={link.invitation} readonly bind:this={manualInput}></textarea>
              </label>
            {/if}
            <noscript>
              <label class="field manual-link"><span>{t.linkFor(link.name)}</span><input value={link.url} readonly /></label>
              <label class="field manual-link"><span>{t.invitationFor(link.name)}</span><textarea rows="8" value={link.invitation} readonly></textarea></label>
            </noscript>
          </li>
        {/each}
      </ul>
      <span class="sr-only" aria-live="polite">
        {#if copiedInvitation}{t.invitationCopiedFor(copiedInvitation.name)}
        {:else if copiedParticipant}{t.linkCopiedFor(copiedParticipant.name)}{/if}
      </span>
    </section>
  {:else}
    <div class="manage-grid">
      <section class="panel manage-panel" aria-labelledby="names-heading">
        <h2 id="names-heading">{t.participants} <span class="count">{data.participants.length}</span></h2>
        <form class="add-form" method="POST" action={actionQuery + '&/add'} use:enhance={addParticipant}>
          <label class="field">
            <span>{t.name}</span>
            <input name="name" required maxlength="80" bind:this={participantNameInput} placeholder={t.nameExample} value={form?.action === 'add' && 'name' in form ? form.name : ''} />
          </label>
          <button class="button secondary">{t.add}</button>
        </form>
        {#if form?.action === 'add' && 'message' in form}<p class="form-error" role="alert">{form.message}</p>{/if}

        {#if data.participants.length}
          <ul class="clean-list participant-list">
            {#each data.participants as participant (participant.id)}
              <li>
                <form class="participant-row" method="POST" action={actionQuery + '&/rename'}
                  use:enhance={() => ({ update }) => update({ reset: false })}>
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

        {#if data.participants.length >= 2}
          <section class="exclusions-area" aria-labelledby="exclusions-heading">
            <h3 id="exclusions-heading">{t.exclusions}</h3>
            <p>{t.exclusionsHint}</p>
            <form method="POST" action={actionQuery + '&/exclude'} use:enhance>
              <div class="paired-fields">
                {#each [['first', t.firstPerson], ['second', t.secondPerson]] as [field, label] (field)}
                  <label class="field">
                    <span>{label}</span>
                    <select name={field} required>
                      <option value="">{t.choosePerson}</option>
                      {#each data.participants as participant (participant.id)}
                        <option value={participant.id}>{participant.name}</option>
                      {/each}
                    </select>
                  </label>
                {/each}
              </div>
              <button class="button secondary wide">{t.addExclusion}</button>
            </form>
            {#if data.exclusions.length}
              <ul class="clean-list link-list">
                {#each data.exclusions as pair (pair.first_id + ':' + pair.second_id)}
                  {@const firstName = participantNames.get(pair.first_id)}
                  {@const secondName = participantNames.get(pair.second_id)}
                  {#if firstName && secondName}
                    <li>
                      <form class="link-row" method="POST" action={actionQuery + '&/include'} use:enhance>
                        <input type="hidden" name="first" value={pair.first_id} />
                        <input type="hidden" name="second" value={pair.second_id} />
                        <strong>{firstName} <span aria-hidden="true">↔</span> {secondName}</strong>
                        <button class="button quiet remove" aria-label={t.removeExclusion(firstName, secondName)}>{t.remove}</button>
                      </form>
                    </li>
                  {/if}
                {/each}
              </ul>
            {/if}
            {#if form?.action === 'exclusion'}
              {#if 'message' in form}<p class="form-error" role="alert">{form.message}</p>
              {:else}<p class="form-status" role="status">{t.exclusionsUpdated}</p>{/if}
            {/if}
          </section>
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
                value={(form?.action === 'budget' ? form.values?.budgetMin : undefined) ?? budgetInputLabel(data.round.budget_min, data.locale)} />
            </label>
            <label class="field">
              <span>{t.toEuros}</span>
              <input name="budgetMax" inputmode="decimal" required
                value={(form?.action === 'budget' ? form.values?.budgetMax : undefined) ?? budgetInputLabel(data.round.budget_max, data.locale)} />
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
