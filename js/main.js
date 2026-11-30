/* ==========================================================================
   Initial Render & Automatic Backup Recovery
   ========================================================================== */
updateHeaderAndStats();
renderExerciseCards();
renderHistoryPanel();
updateTimerUI();
initAutoBackupAndRecovery(false);
if (window.location.hash === '#planner') {
  switchPageView('planner');
} else if (window.location.hash === '#library') {
  switchPageView('library');
} else if (window.location.hash === '#history') {
  switchPageView('history');
}
