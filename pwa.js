// Progressive Web App shell; no student data or Supabase API responses are cached.
(() => {
  const installButton = document.querySelector('#install-app');
  let installPrompt = null;

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
        .catch(error => console.warn('App shell registration failed:', error));
    });
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    if (installButton) installButton.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    if (installButton) installButton.hidden = true;
  });
  if (installButton) {
    installButton.addEventListener('click', async () => {
      if (!installPrompt) return;
      const prompt = installPrompt;
      installPrompt = null;
      installButton.hidden = true;
      await prompt.prompt();
      await prompt.userChoice.catch(() => {});
    });
  }
})();
