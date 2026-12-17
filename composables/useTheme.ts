export function useTheme() {
  const isDark = useState<boolean>('lims:dark', () => false);

  function apply(): void {
    if (!import.meta.client) return;
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = 'light';
    try {
      localStorage.removeItem('lims-theme');
    } catch {
      // Storage can be unavailable in private mode.
    }
  }

  function setDark(_dark: boolean): void {
    isDark.value = false;
    apply();
  }

  function toggle(): void {
    setDark(false);
  }

  onMounted(() => {
    isDark.value = false;
    apply();
  });

  return { isDark, toggle, setDark };
}
