<script lang="ts">
  import { enhance } from '$app/forms';
  import { onMount } from 'svelte';
  import { dateLabel } from '#lib/format.ts';
  import { messages } from '#lib/i18n.ts';
  import GiftKnight from '#lib/GiftKnight.svelte';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let t = $derived(messages[data.locale]);
  let browserLanguages = $state<readonly string[]>([]);
  let dateInput: HTMLInputElement;
  let selectedDate = $state('');
  let giftOpening: HTMLSpanElement;
  let giftOpened = $state(false);
  let knightOrigin = $state<{ x: number; y: number }>();

  function updateDatePreview() {
    selectedDate = dateInput.validity.valid && dateInput.valueAsDate ? dateInput.value : '';
  }

  onMount(() => {
    browserLanguages = navigator.languages;
    updateDatePreview();
  });

  function openGift() {
    if (giftOpened) return;
    giftOpened = true;

    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const opening = giftOpening.getBoundingClientRect();
      knightOrigin = { x: opening.left + opening.width / 2, y: opening.top + opening.height / 2 };
    }
  }
</script>

<svelte:head>
  <title>matana · {t.homeTitle}</title>
  <meta name="description" content={t.homeDescription} />
</svelte:head>

<div class="home-grid">
  <section class="hero" aria-labelledby="welcome">
    <div class="hero-copy">
      <h1 id="welcome">{t.heroFirstLine}<br />{t.heroSecondLine}</h1>
      <p>{t.heroDescription}</p>
    </div>
    <div class="gift-stage">
      <span class="spark spark-one" aria-hidden="true">✦</span>
      <span class="spark spark-two" aria-hidden="true">✧</span>
      <span class="spark spark-three" aria-hidden="true">✦</span>
      <div class="gift" class:opened={giftOpened}>
        <span class="gift-box" aria-hidden="true"></span>
        <span class="gift-interior" aria-hidden="true" bind:this={giftOpening}></span>
        <button type="button" class="gift-lid-button" aria-label={giftOpened ? t.giftOpened : t.openGift}
          aria-disabled={giftOpened} onclick={openGift}>
          <span class="bow"></span>
          <span class="gift-lid"></span>
        </button>
      </div>
    </div>
  </section>

  <section class="panel create-panel" aria-labelledby="create-heading">
    <h2 id="create-heading">{t.newRound}</h2>
    <form method="POST" use:enhance>
      <input type="hidden" name="roundId" value={form?.values?.roundId ?? data.roundId} />
      <input type="hidden" name="requestNonce" value={form?.values?.requestNonce ?? data.requestNonce} />
      <input type="hidden" name="signature" value={form?.values?.signature ?? data.signature} />
      <label class="field">
        <span>{t.roundName}</span>
        <input name="name" required maxlength="80" placeholder={t.roundNameExample} value={form?.values?.name ?? ''} />
      </label>

      <fieldset>
        <legend>{t.giftBudget}</legend>
        <div class="paired-fields">
          <label class="field">
            <span>{t.fromEuros}</span>
            <input name="budgetMin" inputmode="decimal" required placeholder="15" value={form?.values?.budgetMin ?? ''} />
          </label>
          <label class="field">
            <span>{t.toEuros}</span>
            <input name="budgetMax" inputmode="decimal" required placeholder="25" value={form?.values?.budgetMax ?? ''} />
          </label>
        </div>
      </fieldset>

      <label class="field">
        <span>{t.exchangeDate} <span class="optional">({t.optional})</span></span>
        <input name="date" type="date" min="0001-01-01" max="9999-12-31"
          lang={browserLanguages[0] ?? data.locale} value={form?.values?.date ?? ''}
          bind:this={dateInput} oninput={updateDatePreview} />
        {#if selectedDate}
          <time class="optional" datetime={selectedDate} lang={browserLanguages[0] ?? data.locale}>
            {dateLabel(selectedDate, data.locale, browserLanguages)}
          </time>
        {/if}
      </label>

      {#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
      <button class="button primary wide">{t.createRound} <span aria-hidden="true">→</span></button>
    </form>
  </section>
</div>

{#if knightOrigin}
  <GiftKnight x={knightOrigin.x} y={knightOrigin.y} onFinished={() => knightOrigin = undefined} />
{/if}

<section class="panel home-features" aria-labelledby="features-heading">
  <h2 id="features-heading">{t.featuresTitle}</h2>
  <ul>
    {#each t.features as feature}
      <li>{feature}</li>
    {/each}
  </ul>
</section>

{#if data.rounds.length}
  <section class="panel existing" aria-labelledby="rounds-heading">
    <h2 id="rounds-heading">{t.legacyRounds}</h2>
    <ul class="clean-list">
      {#each data.rounds as round (round.id)}
        <li><a href={'/round/' + round.id}><span>{round.name}</span><small>{round.drawn_at ? t.drawn : t.open} <span aria-hidden="true">↗</span></small></a></li>
      {/each}
    </ul>
  </section>
{/if}
