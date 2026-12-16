<script lang="ts">
  import knight from './assets/wooden-knight.png';

  let { x, y, onFinished }: { x: number; y: number; onFinished: () => void } = $props();
  let ready = $state(false);
</script>

<div class="gift-knight" class:ready style:--origin-x={x + 'px'} style:--origin-y={y + 'px'}
  aria-hidden="true" onanimationend={onFinished}>
  <img src={knight} width="320" height="480" alt="" draggable="false"
    onload={() => ready = true} onerror={onFinished} />
</div>

<style>
  .gift-knight {
    --knight-size: clamp(5rem, 19vw, 10rem);
    --duration: 3.6s;
    --exit-x: calc(0px - var(--origin-x) - var(--knight-size));
    position: fixed;
    z-index: 4;
    left: var(--origin-x);
    top: var(--origin-y);
    height: var(--knight-size);
    aspect-ratio: 2 / 3;
    translate: -50% -100%;
    transform-origin: center bottom;
    opacity: 0;
    pointer-events: none;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    transform-origin: center bottom;
  }

  .ready { animation: escape var(--duration) linear both; }
  .ready img { animation: look-around var(--duration) ease-in-out both; }

  @keyframes escape {
    0% { opacity: 0; clip-path: inset(0 0 100%); transform: translateY(1.5rem) scale(.7); }
    8% { opacity: 1; transform: translate(-.35rem, -2.7rem) scale(.9, 1.15) rotate(-13deg); }
    15% { clip-path: inset(0); transform: translate(-.8rem, -5rem) rotate(8deg); }
    24% { transform: translate(-1rem, -.4rem) scale(1.15, .81); }
    28%, 48% { transform: translate(-1rem, -.4rem); }
    53% { transform: translate(-1rem, -.4rem) scale(1.18, .72) rotate(10deg); }
    62% { transform: translate(calc(var(--exit-x) * .23), -4.7rem) rotate(-13deg); }
    72% { transform: translateX(calc(var(--exit-x) * .44)) scale(1.18, .76); }
    80% { transform: translate(calc(var(--exit-x) * .62), -3.1rem) rotate(-10deg); }
    88% { transform: translateX(calc(var(--exit-x) * .8)) scale(1.15, .78); }
    96% { opacity: 1; transform: translate(calc(var(--exit-x) * .96), -2.6rem) rotate(-13deg); }
    100% { opacity: 0; transform: translate(var(--exit-x), -1.5rem); }
  }

  @keyframes look-around {
    0%, 28% { transform: scaleX(1); }
    33%, 37% { transform: scaleX(-1) rotate(-6deg); }
    42%, 46% { transform: scaleX(1) rotate(6deg); }
    52%, 100% { transform: scaleX(-1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .gift-knight { display: none; }
  }
</style>
