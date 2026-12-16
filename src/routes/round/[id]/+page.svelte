<script lang="ts">
  import { enhance } from '$app/forms';
  import { tick } from 'svelte';
  import { budgetLabel, dateLabel } from '#lib/format.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let actionQuery = $derived(new URL(data.adminUrl).search);
  let copied = $state('');
  let manualLink = $state('');
  let manualInput: HTMLInputElement | undefined = $state();
  let adminLinkInput: HTMLInputElement | undefined = $state();

  function inputAmount(value: number) {
    return String(value / 100).replace('.', ',');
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
  <a class="back-link" href="/">← Startseite</a>
  <section class="round-header">
    <h1>{data.round.name}</h1>
    <div class="round-details">
      <span>{budgetLabel(data.round.budget_min, data.round.budget_max)} pro Geschenk</span>
      {#if data.round.event_date}<span>{dateLabel(data.round.event_date)}</span>{/if}
    </div>
  </section>

  <section class="panel admin-link-panel" aria-labelledby="admin-link-heading">
    <h2 id="admin-link-heading">Admin-Link speichern</h2>
    <p id="admin-link-hint">Speichere diesen Link als Lesezeichen und behalte ihn für dich. Wer den Link hat, kann die Runde verwalten.</p>
    <div class="admin-link-controls">
      <input type="url" value={data.adminUrl} readonly aria-label="Admin-Link"
        aria-describedby="admin-link-hint" bind:this={adminLinkInput} />
      <button type="button" class="button primary" onclick={() => copyLink(data.adminUrl, adminLinkInput)}>
        {copied === data.adminUrl ? 'Kopiert ✓' : 'Admin-Link kopieren'}
      </button>
    </div>
    <p class="sr-only" role="status">
      {#if copied === data.adminUrl}Admin-Link kopiert.
      {:else if manualLink === data.adminUrl}Admin-Link markiert. Du kannst ihn jetzt kopieren.{/if}
    </p>
  </section>

  {#if data.round.drawn_at}
    <section class="panel manage-panel" aria-labelledby="links-heading">
      <h2 id="links-heading">Persönliche Loslinks</h2>
      <p>Schick jeder Person den Link neben ihrem Namen.</p>
      <ul class="clean-list link-list">
        {#each data.links as link (link.url)}
          <li>
            <div class="link-row">
              <strong>{link.name}</strong>
              <button
                type="button"
                class="button secondary"
                aria-label={'Link für ' + link.name + ' kopieren'}
                onclick={() => copyLink(link.url)}
              >{copied === link.url ? 'Kopiert ✓' : 'Link kopieren'}</button>
            </div>
            {#if manualLink === link.url}
              <label class="field manual-link">
                <span>Link für {link.name} zum manuellen Kopieren</span>
                <input value={link.url} readonly bind:this={manualInput} />
              </label>
            {/if}
            <noscript><label class="field manual-link"><span>Link für {link.name}</span><input value={link.url} readonly /></label></noscript>
          </li>
        {/each}
      </ul>
      <span class="sr-only" aria-live="polite">
        {#if copied && copied !== data.adminUrl}Link für {data.links.find((link) => link.url === copied)?.name} kopiert.{/if}
      </span>
    </section>
  {:else}
    <div class="manage-grid">
      <section class="panel manage-panel" aria-labelledby="names-heading">
        <h2 id="names-heading">Teilnehmende <span class="count">{data.participants.length}</span></h2>
        <form class="add-form" method="POST" action={actionQuery + '&/add'} use:enhance>
          <label class="field">
            <span>Name</span>
            <input name="name" required maxlength="80" placeholder="z. B. Sam" value={form?.action === 'add' && 'name' in form ? form.name : ''} />
          </label>
          <button class="button secondary">Hinzufügen</button>
        </form>
        {#if form?.action === 'add' && 'message' in form}<p class="form-error" role="alert">{form.message}</p>{/if}

        {#if data.participants.length}
          <ul class="clean-list participant-list">
            {#each data.participants as participant (participant.id)}
              <li>
                <form class="participant-row" method="POST" action={actionQuery + '&/rename'} use:enhance>
                  <input type="hidden" name="id" value={participant.id} />
                  <input name="name" aria-label={'Name von ' + participant.name} required maxlength="80"
                    value={form?.action === 'rename' && 'name' in form && form.id === participant.id ? form.name : participant.name} />
                  <div class="row-actions">
                    <button class="button quiet" aria-label={'Namen für ' + participant.name + ' speichern'}>Speichern</button>
                    <button class="button quiet remove" formaction={actionQuery + '&/remove'} formnovalidate aria-label={participant.name + ' entfernen'}>Entfernen</button>
                  </div>
                </form>
                {#if (form?.action === 'rename' || form?.action === 'remove') && 'message' in form && form.id === participant.id}
                  <p class="form-error" role="alert">{form.message}</p>
                {:else if form?.action === 'rename' && 'saved' in form && form.id === participant.id}
                  <p class="form-status" role="status">Name gespeichert.</p>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}

        <div class="draw-area">
          <form method="POST" action={actionQuery + '&/draw'} use:enhance>
            <button class="button primary wide" disabled={data.participants.length < 3}>Lose ziehen <span aria-hidden="true">✦</span></button>
          </form>
          {#if data.participants.length < 3}
            <p>Für die Ziehung brauchst du mindestens drei Namen.</p>
          {:else}
            <p>Beim Ziehen werden die Namensliste und das Budget festgeschrieben.</p>
          {/if}
          {#if form?.action === 'draw' && 'message' in form}<p class="form-error" role="alert">{form.message}</p>{/if}
        </div>
      </section>

      <section class="panel manage-panel budget-panel" aria-labelledby="budget-heading">
        <h2 id="budget-heading">Budget pro Geschenk</h2>
        <form method="POST" action={actionQuery + '&/budget'} use:enhance>
          <div class="paired-fields">
            <label class="field">
              <span>Von (€)</span>
              <input name="budgetMin" inputmode="decimal" required
                value={(form?.action === 'budget' ? form.values?.budgetMin : undefined) ?? inputAmount(data.round.budget_min)} />
            </label>
            <label class="field">
              <span>Bis (€)</span>
              <input name="budgetMax" inputmode="decimal" required
                value={(form?.action === 'budget' ? form.values?.budgetMax : undefined) ?? inputAmount(data.round.budget_max)} />
            </label>
          </div>
          <button class="button secondary wide">Budget speichern</button>
          {#if form?.action === 'budget'}
            {#if 'message' in form}<p class="form-error" role="alert">{form.message}</p>
            {:else}<p class="form-status" role="status">Budget gespeichert.</p>{/if}
          {/if}
        </form>
      </section>
    </div>
  {/if}
</div>
