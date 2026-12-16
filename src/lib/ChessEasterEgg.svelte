<script lang="ts">
  import king from './assets/wooden-king.png';
  import queen from './assets/wooden-queen.png';
</script>

<div class="chess-scene" aria-hidden="true">
  <span class="piece white-king"><img class="figure" src={king} width="320" height="480" alt="" decoding="async" draggable="false" /></span>
  <span class="piece black-queen"><img class="figure" src={queen} width="320" height="480" alt="" decoding="async" draggable="false" /></span>
  <span class="capture">✦</span>
</div>

<style>
  .chess-scene {
    --piece-size: clamp(7.5rem, 42vw, 15rem);
    --scene-duration: 5.6s;
    --scene-delay: 3s;
    --entry: calc(0px - var(--piece-size));
    --capture-position: 62vw;
    position: fixed;
    inset: auto 0 0;
    height: calc(var(--piece-size) * 1.3 + 4.5rem + env(safe-area-inset-bottom, 0px));
    overflow: hidden;
    pointer-events: none;
    z-index: 3;
  }

  .piece, .capture {
    position: absolute;
    bottom: calc(.5rem + env(safe-area-inset-bottom, 0px));
    opacity: 0;
  }

  .piece {
    left: 0;
    width: var(--piece-size);
    text-align: center;
    animation-duration: var(--scene-duration);
    animation-delay: var(--scene-delay);
    animation-timing-function: linear;
    animation-fill-mode: both;
  }

  .figure {
    display: block;
    width: 100%;
    height: var(--piece-size);
    object-fit: contain;
    animation: var(--scene-duration) var(--scene-delay) ease-in-out both;
    transform-origin: center bottom;
  }

  .white-king { animation-name: king-crosses; }
  .white-king .figure { animation-name: king-hops; }

  .black-queen { animation-name: black-pursues; }
  .black-queen .figure { animation-name: black-hops; }

  .capture {
    z-index: 1;
    left: calc(var(--capture-position) + var(--piece-size) / 2);
    bottom: calc(var(--piece-size) / 2 + env(safe-area-inset-bottom, 0px));
    color: #e8a598;
    font-size: 1.75rem;
    text-shadow: 0 0 2px #242d26;
    animation: capture-flash var(--scene-duration) var(--scene-delay) ease-out both;
  }

  @keyframes king-crosses {
    0% { transform: translateX(var(--entry)); opacity: 0; }
    2% { opacity: 1; }
    4% { transform: translateX(var(--entry)); }
    16%, 20% { transform: translateX(14vw); }
    32%, 36% { transform: translateX(32vw); }
    48%, 51% { transform: translateX(48vw); }
    60%, 67% { transform: translateX(var(--capture-position)); opacity: 1; }
    72%, 100% { transform: translateX(var(--capture-position)) scale(.5) rotate(25deg); opacity: 0; }
  }

  @keyframes black-pursues {
    0%, 12% { transform: translateX(var(--entry)); opacity: 0; }
    14% { opacity: 1; }
    16% { transform: translateX(var(--entry)); }
    28%, 31% { transform: translateX(12vw); }
    43%, 46% { transform: translateX(30vw); }
    54%, 56% { transform: translateX(45vw); }
    67%, 70% { transform: translateX(var(--capture-position)); }
    82%, 85% { transform: translateX(82vw); }
    95% { opacity: 1; }
    100% { transform: translateX(100vw); opacity: 0; }
  }

  @keyframes king-hops {
    0%, 100% { transform: none; }
    4%, 20%, 36%, 51% {
      transform: scale(1.2, .75) rotate(-8deg);
      animation-timing-function: ease-out;
    }
    7%, 23%, 39%, 53% { transform: translateY(-1.55rem) scale(.86, 1.18) rotate(14deg); }
    10%, 26%, 42%, 55% {
      transform: translateY(-2.6rem) rotate(8deg);
      animation-timing-function: ease-in;
    }
    16%, 32%, 48%, 60% { transform: scale(1.25, .71) rotate(-6deg); }
    62% { transform: scale(.95, 1.08) rotate(13deg); }
    64% { transform: rotate(-12deg); }
    67% { transform: scale(.9, 1.15) rotate(14deg); }
    72% { transform: rotate(30deg); }
  }

  @keyframes black-hops {
    0%, 100% { transform: none; }
    16%, 31%, 46%, 70%, 85% {
      transform: scale(1.25, .72) rotate(-9deg);
      animation-timing-function: ease-out;
    }
    19%, 34%, 48%, 73%, 88% { transform: translateY(-1.45rem) scale(.85, 1.18) rotate(15deg); }
    22%, 37%, 50%, 76%, 92% {
      transform: translateY(-2.45rem) rotate(10deg);
      animation-timing-function: ease-in;
    }
    28%, 43%, 54%, 82% { transform: scale(1.27, .7) rotate(-6deg); }
    56% {
      transform: scale(1.36, .6) rotate(-17deg);
      animation-timing-function: ease-out;
    }
    59% { transform: translateY(-1.9rem) scale(.82, 1.22) rotate(16deg); }
    62% {
      transform: translateY(-3.15rem) scale(.94, 1.05) rotate(11deg);
      animation-timing-function: ease-in;
    }
    67% { transform: scale(1.4, .58) rotate(-10deg); }
  }

  @keyframes capture-flash {
    0%, 65% { transform: translateX(-50%) scale(.4); opacity: 0; }
    68% { transform: translateX(-50%) scale(1); opacity: 1; }
    76%, 100% { transform: translateX(-50%) scale(1.7); opacity: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .chess-scene { display: none; }
  }
</style>
