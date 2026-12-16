<script lang="ts">
  import '../app.css';
  let { children } = $props();
</script>

<header class="site-header frame">
  <a class="brand" href="/" aria-label="matana – Startseite">
    <span class="brand-mark" aria-hidden="true">✦</span>
    <span>matana</span>
  </a>
</header>
<main class="frame">
  {@render children()}
</main>
