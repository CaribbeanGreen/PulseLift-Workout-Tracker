function switchPageView(pageName) {
  const validPages = ['tracker', 'planner', 'library', 'history'];
  libraryState.activePage = validPages.includes(pageName) ? pageName : 'tracker';
  const isTrack = libraryState.activePage === 'tracker';
  const isPlan = libraryState.activePage === 'planner';
  const isLib = libraryState.activePage === 'library';
  const isHist = libraryState.activePage === 'history';

  if (trackerPageView) trackerPageView.classList.toggle('hidden', !isTrack);
  if (plannerPageView) plannerPageView.classList.toggle('hidden', !isPlan);
  if (libraryPageView) libraryPageView.classList.toggle('hidden', !isLib);
  if (historyPageView) historyPageView.classList.toggle('hidden', !isHist);

  if (navTrackerPageBtn) navTrackerPageBtn.classList.toggle('active', isTrack);
  if (navPlannerPageBtn) navPlannerPageBtn.classList.toggle('active', isPlan);
  if (navLibraryPageBtn) navLibraryPageBtn.classList.toggle('active', isLib);
  if (navHistoryPageBtn) navHistoryPageBtn.classList.toggle('active', isHist);

  if (isLib) {
    initLibraryMannequinFilter();
    syncDummyVisualState();
    renderExerciseLibrarySections();
  } else if (isHist) {
    renderHistoryAnalysisPage();
  } else if (isPlan) {
    renderModerateCoachWidget();
  } else {
    renderExerciseCards();
  }
}

if (navTrackerPageBtn) {
  navTrackerPageBtn.addEventListener('click', () => {
    window.location.hash = 'tracker';
    switchPageView('tracker');
  });
}

if (navPlannerPageBtn) {
  navPlannerPageBtn.addEventListener('click', () => {
    window.location.hash = 'planner';
    switchPageView('planner');
  });
}

if (navLibraryPageBtn) {
  navLibraryPageBtn.addEventListener('click', () => {
    window.location.hash = 'library';
    switchPageView('library');
  });
}

if (navHistoryPageBtn) {
  navHistoryPageBtn.addEventListener('click', () => {
    window.location.hash = 'history';
    switchPageView('history');
  });
}

window.addEventListener('hashchange', () => {
  if (window.location.hash === '#planner') {
    switchPageView('planner');
  } else if (window.location.hash === '#library') {
    switchPageView('library');
  } else if (window.location.hash === '#history') {
    switchPageView('history');
  } else if (window.location.hash === '#tracker') {
    switchPageView('tracker');
  }
});
