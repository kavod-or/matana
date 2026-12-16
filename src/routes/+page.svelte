<script lang="ts">
  import { enhance } from '$app/forms';
  import { messages } from '#lib/i18n.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let t = $derived(messages[data.locale]);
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
    <div class="gift-stage" aria-hidden="true">
      <span class="spark spark-one">✦</span>
      <span class="spark spark-two">✧</span>
      <span class="spark spark-three">✦</span>
      <div class="gift">
        <span class="bow"></span>
        <span class="gift-lid"></span>
        <span class="gift-box"></span>
      </div>
    </div>
  </section>

  <section class="panel create-panel" aria-labelledby="create-heading">
    <h2 id="create-heading">{t.newRound}</h2>
    <form method="POST" use:enhance>
      <input type="hidden" name="roundId" value={form?.values?.roundId ?? data.roundId} />
      <input type="hidden" name="requestNonce" value={form?.values?.requestNonce ?? data.requestNonce} />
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
        <input name="date" type="date" value={form?.values?.date ?? ''} />
      </label>

      {#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
      <button class="button primary wide">{t.createRound} <span aria-hidden="true">→</span></button>
    </form>
  </section>
</div>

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
