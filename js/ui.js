/* ==========================================================================
   DOM References & UI Rendering
   ========================================================================== */
const tabDayA = document.getElementById('tabDayA');
const tabDayB = document.getElementById('tabDayB');
const tabDayAProgress = document.getElementById('tabDayAProgress');
const tabDayBProgress = document.getElementById('tabDayBProgress');
const activeDayHeading = document.getElementById('activeDayHeading');
const activeDayDesc = document.getElementById('activeDayDesc');
const setsCompletedStat = document.getElementById('setsCompletedStat');
const dayVolumeStat = document.getElementById('dayVolumeStat');
const dayProgressBar = document.getElementById('dayProgressBar');
const autoStartTimerCheckbox = document.getElementById('autoStartTimerCheckbox');
const workoutContainer = document.getElementById('workoutContainer');
const resetDayBtn = document.getElementById('resetDayBtn');
const logWorkoutBtn = document.getElementById('logWorkoutBtn');
const toggleHistoryBtn = document.getElementById('toggleHistoryBtn');
const historyDrawer = document.getElementById('historyDrawer');
const historyList = document.getElementById('historyList');
const historyCountBadge = document.getElementById('historyCountBadge');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const closeHistoryBtn = document.getElementById('closeHistoryBtn');
const toastBanner = document.getElementById('toastBanner');

let toastTimeout = null;
function showToast(message) {
  toastBanner.textContent = message;
  toastBanner.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastBanner.classList.remove('show');
  }, 2600);
}

const togglePlanAssistantBtn = document.getElementById('togglePlanAssistantBtn');
const moderateCoachWidget = document.getElementById('moderateCoachWidget');

/* ==========================================================================
   Exercise Library (5 Equipment Sections + GUI Muscle Mannequin Filter)
   ========================================================================== */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const navTrackerPageBtn = document.getElementById('navTrackerPageBtn');
const navPlannerPageBtn = document.getElementById('navPlannerPageBtn');
const navLibraryPageBtn = document.getElementById('navLibraryPageBtn');
const navHistoryPageBtn = document.getElementById('navHistoryPageBtn');
const trackerPageView = document.getElementById('trackerPageView');
const plannerPageView = document.getElementById('plannerPageView');
const libraryPageView = document.getElementById('libraryPageView');
const historyPageView = document.getElementById('historyPageView');
const historyAnalysisPageContainer = document.getElementById('historyAnalysisPageContainer');
