<script lang="ts">
  import knight from './assets/wooden-knight.png';

  let { x, y, onFinished }: { x: number; y: number; onFinished: () => void } = $props();
  let ready = $state(false);
</script>

<div class="gift-knight-scene" class:ready style:--origin-x={x + 'px'} style:--origin-y={y + 'px'} aria-hidden="true">
  <div class="gift-knight" onanimationend={(event) => { if (event.target === event.currentTarget) onFinished(); }}>
    <img src={knight} width="320" height="480" alt="" draggable="false"
      onload={() => ready = true} onerror={onFinished} />
  </div>
</div>

<style>
  .gift-knight-scene {
    --knight-size: clamp(5rem, 19vw, 10rem);
    --duration: 3.6s;
    --lid-lead: .25s;
    --box-rim: inset(0 0 max(0px, calc(100% - var(--origin-y))) 0);
    position: fixed;
    inset: 0;
    z-index: 4;
    overflow: hidden;
    pointer-events: none;
    clip-path: var(--box-rim);
  }

  .gift-knight {
    --exit-x: calc(0px - var(--origin-x) - var(--knight-size));
    position: absolute;
    left: var(--origin-x);
    top: var(--origin-y);
    height: var(--knight-size);
    aspect-ratio: 2 / 3;
    translate: -50% -100%;
    transform-origin: center bottom;
    opacity: 0;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    transform-origin: center bottom;
  }

  .ready { animation: reveal var(--duration) var(--lid-lead) steps(1, end) both; }
  .ready .gift-knight { animation: escape var(--duration) var(--lid-lead) linear both; }
  .ready img { animation: look-around var(--duration) var(--lid-lead) ease-in-out both; }

  @keyframes reveal {
    0% { clip-path: var(--box-rim); }
    24%, 100% { clip-path: inset(0); }
  }

  @keyframes escape {
    0% { opacity: 0; transform: translateY(calc(var(--knight-size) * .75)) scale(.72); }
    8% { opacity: 1; transform: translateY(-2.2rem) scale(.9, 1.15); }
    15% { transform: translateY(-5rem) rotate(7deg); }
    24% { transform: translateY(-.1rem) scale(1.15, .81); }
    28%, 48% { transform: translateY(-.1rem); }
    53% { transform: translateY(-.1rem) scale(1.18, .72) rotate(10deg); }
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
    .gift-knight-scene { display: none; }
  }
</style>
