// Apply the stored theme before first paint so dark-mode users never see a
// flash of the light theme while React hydrates. Kept as an external file so
// the strict Content-Security-Policy can stay free of inline-script exceptions.
(function () {
  try {
    var stored = localStorage.getItem('mediadown-theme');
    var theme =
      stored === 'light' || stored === 'dark'
        ? stored
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a0912' : '#f7f6fb');
  } catch (error) {
    // Keep the light default when storage or matchMedia is unavailable.
  }
})();
