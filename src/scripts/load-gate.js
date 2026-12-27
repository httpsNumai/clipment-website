// Runs before the first picture, so it is a small file of its own, and it decides whether the loading screen is shown:
// when somebody arrives or reloads, not when they come back from another page of this site. Nothing is stored for that.
(() => {
  const how = performance.getEntriesByType('navigation')[0]?.type;
  if (document.hidden || how === 'back_forward' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (how !== 'reload' && document.referrer.startsWith(`${location.origin}/`)) return;
  document.documentElement.dataset.load = '';
})();
