export default defineNuxtPlugin(() => {
  if (!import.meta.client) return;
  document.documentElement.classList.remove('dark');
  document.documentElement.style.colorScheme = 'light';
  try {
    localStorage.removeItem('lims-theme');
  } catch {
    // Storage can be unavailable in private mode.
  }
});
