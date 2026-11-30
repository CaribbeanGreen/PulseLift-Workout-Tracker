/* ==========================================================================
   PWA Service Worker & Install Prompt Registration
   ========================================================================== */
const installPwaBtn = document.getElementById('installPwaBtn');
const pwaStatusText = document.getElementById('pwaStatusText');
let deferredInstallPrompt = null;

if ('serviceWorker' in navigator) {
  let reloadingForSw = false;
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SW_UPDATED' && !reloadingForSw) {
      reloadingForSw = true;
      window.location.reload();
    }
  });

  window.addEventListener('load', () => {
    // Old caches are removed by sw.js when a new version activates. (This used to delete every cache
    // except 'pulselift-workout-v10' on each load, which wiped the current offline copy.)
    navigator.serviceWorker
      .register('./sw.js?v=10', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update();
        pwaStatusText.textContent = navigator.onLine ? 'Offline Ready' : 'Offline Mode';
      })
      .catch((err) => {
        console.warn('Service worker registration warning:', err);
      });
  });
}

window.addEventListener('online', () => {
  pwaStatusText.textContent = 'Offline Ready';
});

window.addEventListener('offline', () => {
  pwaStatusText.textContent = 'Offline Active';
  showToast('Running offline — all progress saved locally.');
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installPwaBtn.classList.remove('hidden');
});

installPwaBtn.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installPwaBtn.classList.add('hidden');
});
