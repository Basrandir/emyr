<script>
  import "../app.css";
  let { children } = $props();
</script>

<svelte:head>
  <title>Emyr</title>
  <meta name="description" content="AI-powered story writer" />
</svelte:head>

{@render children()}
