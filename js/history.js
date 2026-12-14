const WEEKDAY_NAMES_MON_FIRST = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEEKDAY_NAMES_FULL = WEEKDAY_NAMES_MON_FIRST;
const WEEKDAY_SHORT_MON_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toLocalIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonFirstWeekdayIdx(dateObj) {
  // JS getDay(): 0=Sun, 1=Mon...6=Sat -> convert to 0=Mon...6=Sun
  return (dateObj.getDay() + 6) % 7;
}

function normalizeHistoryEntry(entry) {
  const dt = entry.isoDate
    ? new Date(`${entry.isoDate}T12:00:00`)
    : new Date(typeof entry.id === 'number' ? entry.id : Date.now());
  const validDt = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const isoDate = entry.isoDate || toLocalIsoDate(validDt);
  const weekdayIdx =
    typeof entry.weekdayIdx === 'number' ? entry.weekdayIdx : getMonFirstWeekdayIdx(validDt);
  const weekdayShort = WEEKDAY_SHORT_MON_FIRST[weekdayIdx] || 'Mon';
  const weekdayFull = WEEKDAY_NAMES_MON_FIRST[weekdayIdx] || 'Monday';
  const dayKey =
    entry.dayKey === 'dayB' || (entry.dayTitle && entry.dayTitle.includes('Day B'))
      ? 'dayB'
      : 'dayA';
  const planCode = dayKey === 'dayB' ? 'B' : 'A';
  const totalSets =
    entry.totalSets ||
    (Array.isArray(entry.exercises) ? entry.exercises.length * 3 : 12);

  return {
    ...entry,
    isoDate,
    weekdayIdx,
    weekdayShort,
    weekdayFull,
    dayKey,
    planCode,
    totalSets,
    completedSets: entry.completedSets ?? totalSets,
    totalVolume: entry.totalVolume ?? 0
  };
}

let historyFilterPlan = 'all'; // 'all' | 'dayA' | 'dayB'

function exportReminderHtml() {
  const text = getExportReminder();
  return text
    ? `<p class="export-reminder">📥 ${text} Clearing this browser's data deletes your workouts, so download one now and then.</p>`
    : '';
}

function renderHistoryPanel() {
  const countStr = String(workoutHistory.length);
  if (historyCountBadge) historyCountBadge.textContent = countStr;
  const navHistBadge = document.getElementById('navHistoryCountBadge');
  if (navHistBadge) navHistBadge.textContent = countStr;

  renderHistoryAnalysisPage();

  const latestSnap = backupSnapshots[0] || null;
  const canRestoreSnap =
    latestSnap &&
    Array.isArray(latestSnap.workoutHistory) &&
    latestSnap.workoutHistory.length > workoutHistory.length;

  const drawerVaultBar = `
    <div class="drawer-backup-bar">
      <div class="drawer-backup-status">
        <span class="vault-pill vault-ok">${IS_LOCAL_APP ? '🛡️ Auto-Backup ON' : '💾 Saved in this browser'}</span>
        <span class="drawer-backup-meta">${
          !IS_LOCAL_APP ? 'Only on this device' : backupVaultStatus.diskSynced ? 'Disk + IndexedDB + Local' : 'IndexedDB + Local Vault'
        }${backupVaultStatus.lastSavedAt ? ` · Saved ${backupVaultStatus.lastSavedAt}` : ''}</span>
      </div>
      <div class="drawer-backup-actions">
        ${
          canRestoreSnap
            ? `<button type="button" class="btn-accent btn-xs" data-drawer-backup="restore-latest" data-snapshot-id="${latestSnap.snapshotId}">↺ Restore ${latestSnap.workoutHistory.length} Sessions (${escapeHtml(latestSnap.reason)})</button>`
            : ''
        }
        <button type="button" class="btn-secondary btn-xs" data-drawer-backup="sync-recover" title="Check the saved copies and bring back any missing sessions">🔄 Sync / Recover</button>
        <button type="button" class="btn-secondary btn-xs" data-drawer-backup="export-json" title="Download backup JSON file">📥 Export .json</button>
      </div>
    </div>
    ${exportReminderHtml()}
  `;

  if (workoutHistory.length === 0) {
    historyList.innerHTML = `
      ${drawerVaultBar}
      <div class="history-empty">
        No logged workouts in current view. Complete your sets and click <strong>Save Workout Log</strong>, click <strong>🔄 Sync / Recover</strong> above, or open the <button type="button" class="btn-accent btn-xs" data-open-history-analysis="true">📊 History &amp; Plan A/B Analysis Page</button> to manage backups &amp; schedule!
      </div>
    `;
    return;
  }

  const normalized = workoutHistory.map(normalizeHistoryEntry);
  const countA = normalized.filter((e) => e.planCode === 'A').length;
  const countB = normalized.filter((e) => e.planCode === 'B').length;

  const itemsHtml = normalized
    .slice(0, 8)
    .map((entry) => {
      const exSummary = (entry.exercises || [])
        .map((e) => {
          const setsStr = (e.sets || [])
            .map((s) => `${s.weight}kg×${s.reps}${s.completed ? '✓' : ''}`)
            .join(', ');
          return `<span class="history-ex-pill"><strong>${escapeHtml(e.name)}:</strong> ${escapeHtml(setsStr)}</span>`;
        })
        .join('');

      return `
        <div class="history-item">
          <div class="history-item-top">
            <div class="history-item-title-group">
              <span class="plan-code-pill plan-${entry.planCode.toLowerCase()}">PLAN ${entry.planCode}</span>
              <span class="history-weekday-tag">${entry.weekdayFull} (${entry.isoDate})</span>
              <span class="history-item-title">${escapeHtml(entry.dayTitle)}</span>
            </div>
            <span class="history-item-meta">${entry.completedSets}/${entry.totalSets} sets · ${entry.totalVolume.toLocaleString()} kg vol</span>
          </div>
          <div class="history-exercises-summary">
            ${exSummary}
          </div>
        </div>
      `;
    })
    .join('');

  historyList.innerHTML = `
    ${drawerVaultBar}
    <div class="drawer-analysis-banner">
      <div>
        <strong>📊 Plan Split:</strong> <span class="plan-code-pill plan-a">Plan A: ${countA}×</span> <span class="plan-code-pill plan-b">Plan B: ${countB}×</span>
      </div>
      <div class="drawer-banner-btns">
        <button type="button" class="btn-ghost btn-xs forgot-data-trigger-btn" data-open-backfill-modal="true">
          📅 Forgot to key in data?
        </button>
        <button type="button" class="btn-accent btn-xs" data-open-history-analysis="true">
          📊 Open Full Plan A/B Schedule &amp; Backup Vault →
        </button>
      </div>
    </div>
    ${itemsHtml}
  `;
}

function renderHistoryAnalysisPage() {
  const container = document.getElementById('historyAnalysisPageContainer');
  if (!container) return;

  const normalized = workoutHistory
    .map(normalizeHistoryEntry)
    .sort((a, b) => b.isoDate.localeCompare(a.isoDate) || (b.id || 0) - (a.id || 0));

  const totalSessions = normalized.length;
  const countA = normalized.filter((e) => e.planCode === 'A').length;
  const countB = normalized.filter((e) => e.planCode === 'B').length;
  const pctA = totalSessions > 0 ? Math.round((countA / totalSessions) * 100) : 50;
  const pctB = totalSessions > 0 ? 100 - pctA : 50;

  const totalVolA = Math.round(
    normalized.filter((e) => e.planCode === 'A').reduce((acc, e) => acc + (Number(e.totalVolume) || 0), 0)
  );
  const totalVolB = Math.round(
    normalized.filter((e) => e.planCode === 'B').reduce((acc, e) => acc + (Number(e.totalVolume) || 0), 0)
  );
  const totalSetsAll = normalized.reduce((acc, e) => acc + (Number(e.completedSets) || 0), 0);

  // Determine Next Recommended Plan based on most recent session
  const latestEntry = normalized[0] || null;
  const nextPlanCode = latestEntry ? (latestEntry.planCode === 'A' ? 'B' : 'A') : 'A';
  const nextDayKey = nextPlanCode === 'B' ? 'dayB' : 'dayA';
  const nextPlanDesc =
    nextPlanCode === 'A'
      ? 'Plan A (Squat · Floor Press · Row · Decompress)'
      : 'Plan B (RDL · Overhead Press · Lunge · Traction)';

  // Build Day-of-Week Breakdown (Monday=0 .. Sunday=6)
  const weekdayCounts = WEEKDAY_NAMES_MON_FIRST.map((name, idx) => ({
    idx,
    name,
    short: WEEKDAY_SHORT_MON_FIRST[idx],
    planA: 0,
    planB: 0,
    total: 0
  }));
  normalized.forEach((e) => {
    const bucket = weekdayCounts[e.weekdayIdx];
    if (bucket) {
      if (e.planCode === 'A') bucket.planA += 1;
      else bucket.planB += 1;
      bucket.total += 1;
    }
  });
  const maxWeekdayTotal = Math.max(1, ...weekdayCounts.map((w) => w.total));

  const topDaysA = weekdayCounts
    .filter((w) => w.planA > 0)
    .sort((a, b) => b.planA - a.planA)
    .slice(0, 2)
    .map((w) => w.short);
  const topDaysB = weekdayCounts
    .filter((w) => w.planB > 0)
    .sort((a, b) => b.planB - a.planB)
    .slice(0, 2)
    .map((w) => w.short);

  // Build 28-Day Schedule Calendar (4 weeks ending this week, Mon -> Sun)
  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  const todayMonIdx = getMonFirstWeekdayIdx(today);
  // Start of current week (Monday)
  const currentWeekMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - todayMonIdx);
  // Start 3 weeks before current week Monday (28 days total = 4 full Mon-Sun weeks)
  const startCalDate = new Date(
    currentWeekMonday.getFullYear(),
    currentWeekMonday.getMonth(),
    currentWeekMonday.getDate() - 21
  );

  const byDateMap = new Map();
  normalized.forEach((e) => {
    if (!byDateMap.has(e.isoDate)) byDateMap.set(e.isoDate, []);
    byDateMap.get(e.isoDate).push(e);
  });

  // Count sessions in current week (Monday -> Sunday)
  let thisWeekSessions = 0;
  const calendarCellsHtml = [];
  for (let i = 0; i < 28; i++) {
    const cellDate = new Date(
      startCalDate.getFullYear(),
      startCalDate.getMonth(),
      startCalDate.getDate() + i
    );
    const cellIso = toLocalIsoDate(cellDate);
    const isToday = cellIso === todayIso;
    const isFuture = cellIso > todayIso;
    const daySessions = byDateMap.get(cellIso) || [];
    if (i >= 21 && daySessions.length > 0) {
      thisWeekSessions += daySessions.length;
    }

    const hasA = daySessions.some((s) => s.planCode === 'A');
    const hasB = daySessions.some((s) => s.planCode === 'B');
    const dayVol = daySessions.reduce((acc, s) => acc + (Number(s.totalVolume) || 0), 0);
    const daySets = daySessions.reduce((acc, s) => acc + (Number(s.completedSets) || 0), 0);

    const monthShort = cellDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const wkShort = WEEKDAY_SHORT_MON_FIRST[i % 7];

    let badgeHtml = `<span class="cal-rest-dot">${isFuture ? 'Upcoming' : 'Rest Day'}</span>`;
    let cellClass = 'cal-day-rest';
    if (hasA && hasB) {
      cellClass = 'cal-day-both';
      badgeHtml = `
        <div class="cal-plan-badges">
          <span class="plan-code-pill plan-a">PLAN A</span>
          <span class="plan-code-pill plan-b">PLAN B</span>
        </div>
        <span class="cal-day-vol">${daySets} sets · ${Math.round(dayVol)} kg</span>
      `;
    } else if (hasA) {
      cellClass = 'cal-day-a';
      badgeHtml = `
        <span class="plan-code-pill plan-a">🟦 PLAN A</span>
        <span class="cal-day-vol">${daySets} sets · ${Math.round(dayVol)} kg</span>
      `;
    } else if (hasB) {
      cellClass = 'cal-day-b';
      badgeHtml = `
        <span class="plan-code-pill plan-b">🟪 PLAN B</span>
        <span class="cal-day-vol">${daySets} sets · ${Math.round(dayVol)} kg</span>
      `;
    }

    calendarCellsHtml.push(`
      <div class="cal-day-cell ${cellClass} ${isToday ? 'cal-today' : ''} ${isFuture ? 'cal-future' : ''}" data-history-action="open-backfill-date" data-date="${cellIso}" title="${wkShort}, ${monthShort} (${cellIso}) — Click to key in workout data for this date">
        <div class="cal-cell-top">
          <span class="cal-wk-name">${wkShort}</span>
          <span class="cal-date-num">${monthShort}${isToday ? ' · TODAY' : ''}</span>
        </div>
        <div class="cal-cell-body">
          ${badgeHtml}
        </div>
      </div>
    `);
  }

  // Balance Coach Verdict
  let balanceVerdict = '✅ Perfectly balanced 1:1 alternation between Plan A and Plan B!';
  if (totalSessions === 0) {
    balanceVerdict = '💡 Log your workout (or click "📅 Forgot to key in data?" above) to track your Plan A & Plan B day patterns.';
  } else if (Math.abs(countA - countB) >= 2) {
    const lagging = countA < countB ? 'Plan A (Squat · Floor Press · Row)' : 'Plan B (RDL · Overhead Press · Lunge)';
    balanceVerdict = `⚖️ You have logged Plan A ${countA}× and Plan B ${countB}×. Prioritize ${lagging} on your next session to keep front & back muscles balanced!`;
  }

  const weekdayRowsHtml = weekdayCounts
    .map((w) => {
      const widthA = Math.round((w.planA / maxWeekdayTotal) * 100);
      const widthB = Math.round((w.planB / maxWeekdayTotal) * 100);
      let dominantTag = '<span class="wk-dom-rest">Rest / Recovery</span>';
      if (w.planA > 0 && w.planB > 0) {
        dominantTag = `<span class="wk-dom-mix">🟦 Plan A (${w.planA}×) &amp; 🟪 Plan B (${w.planB}×)</span>`;
      } else if (w.planA > 0) {
        dominantTag = `<span class="wk-dom-a">🟦 Usually Plan A (${w.planA}×)</span>`;
      } else if (w.planB > 0) {
        dominantTag = `<span class="wk-dom-b">🟪 Usually Plan B (${w.planB}×)</span>`;
      }

      return `
        <div class="weekday-stat-row">
          <div class="weekday-name-col">
            <strong>${w.name}</strong>
            ${dominantTag}
          </div>
          <div class="weekday-bar-track">
            ${w.planA > 0 ? `<div class="weekday-bar-seg seg-a" style="width: ${widthA}%" title="Plan A: ${w.planA} sessions">${w.planA}× A</div>` : ''}
            ${w.planB > 0 ? `<div class="weekday-bar-seg seg-b" style="width: ${widthB}%" title="Plan B: ${w.planB} sessions">${w.planB}× B</div>` : ''}
          </div>
          <div class="weekday-count-col">${w.total} sess.</div>
        </div>
      `;
    })
    .join('');

  // Filtered History List
  const filteredEntries =
    historyFilterPlan === 'all'
      ? normalized
      : normalized.filter((e) => e.dayKey === historyFilterPlan);

  const logCardsHtml =
    filteredEntries.length === 0
      ? `
      <div class="history-empty">
        <p>No ${historyFilterPlan === 'all' ? '' : historyFilterPlan === 'dayA' ? 'Plan A ' : 'Plan B '}workout sessions logged in this view.</p>
        ${HAS_STARTER_HISTORY
          ? `<button type="button" class="btn-accent btn-sm" data-history-action="restore-two-days">↺ Restore My 2-Day History (Plan A &amp; Plan B)</button>`
          : `<button type="button" class="btn-accent btn-sm" data-history-action="open-backfill-modal">📅 Log a past workout</button>`}
      </div>`
      : filteredEntries
          .map((entry) => {
            const exSummary = (entry.exercises || [])
              .map((e) => {
                const setsStr = (e.sets || [])
                  .map((s) => `${s.weight}kg×${s.reps}${s.completed ? '✓' : ''}`)
                  .join(', ');
                return `<span class="history-ex-pill"><strong>${escapeHtml(e.name)}:</strong> ${escapeHtml(setsStr)}</span>`;
              })
              .join('');

            return `
              <div class="history-item analysis-log-item plan-border-${entry.planCode.toLowerCase()}">
                <div class="history-item-top">
                  <div class="history-item-title-group">
                    <span class="plan-code-pill plan-${entry.planCode.toLowerCase()}">${entry.planCode === 'A' ? '🟦 PLAN A' : '🟪 PLAN B'}</span>
                    <span class="history-weekday-tag">📅 ${entry.weekdayFull} · ${entry.isoDate}</span>
                    <span class="history-item-title">${escapeHtml(entry.dayTitle)}</span>
                  </div>
                  <div class="history-item-right">
                    <span class="history-item-meta">${entry.completedSets}/${entry.totalSets} sets · <strong>${entry.totalVolume.toLocaleString()} kg</strong></span>
                    <button type="button" class="card-order-btn danger" data-history-action="delete-entry" data-entry-id="${entry.id}" title="Delete this log entry">✕</button>
                  </div>
                </div>
                <div class="history-exercises-summary">
                  ${exSummary}
                </div>
              </div>
            `;
          })
          .join('');

  container.innerHTML = `
    <!-- Top Hero Banner -->
    <section class="analysis-hero-card">
      <div class="analysis-hero-top">
        <div>
          <span class="exercise-order-badge">WORKOUT SCHEDULE &amp; CONSISTENCY ANALYTICS</span>
          <h2 class="library-main-heading">Plan A &amp; Plan B — Day &amp; Schedule Analysis</h2>
          <p class="library-main-desc">
            Track which days of the week and calendar dates you perform <strong>🟦 Plan A (Squat · Push · Row)</strong> vs. <strong>🟪 Plan B (RDL · Press · Lunge)</strong>, monitor your moderate weekly frequency, and keep your full-body split balanced.
          </p>
        </div>
        <div class="analysis-hero-actions">
          <button type="button" class="btn-accent btn-sm" data-history-action="jump-next-plan" data-day="${nextDayKey}">
            👉 Do Next: Plan ${nextPlanCode}
          </button>
          <button type="button" class="btn-ghost btn-sm forgot-data-trigger-btn" data-history-action="open-backfill-modal" title="Forgot to key in a past workout? Click to pop out the Quick-Log & Backfill window">
            📅 Forgot to key in data?
          </button>
          ${HAS_STARTER_HISTORY ? `<button type="button" class="btn-ghost btn-sm" data-history-action="restore-two-days" title="Ensure only your real 2 logged days (Plan A & Plan B) are in history">
            ↺ Keep Only My 2 Logged Days
          </button>` : ''}
          <button type="button" class="btn-danger-outline btn-sm" data-history-action="clear-all">
            🗑️ Clear All
          </button>
        </div>
      </div>
    </section>

    <!-- 4 KPI Summary Cards -->
    <section class="analysis-kpi-grid" aria-label="Plan A and Plan B Summary Metrics">
      <div class="analysis-kpi-card">
        <span class="kpi-label">PLAN A vs. PLAN B SPLIT</span>
        <div class="kpi-main-row">
          <strong class="kpi-big-val">${countA} <span class="kpi-sub-a">Plan A</span> · ${countB} <span class="kpi-sub-b">Plan B</span></strong>
        </div>
        <div class="split-ratio-bar">
          <div class="split-seg-a" style="width: ${pctA}%">${pctA}% A</div>
          <div class="split-seg-b" style="width: ${pctB}%">${pctB}% B</div>
        </div>
        <span class="kpi-foot">${escapeHtml(balanceVerdict)}</span>
      </div>

      <div class="analysis-kpi-card">
        <span class="kpi-label">NEXT RECOMMENDED SESSION</span>
        <div class="kpi-main-row">
          <strong class="kpi-big-val">${nextPlanCode === 'A' ? '🟦 Plan A' : '🟪 Plan B'}</strong>
          <span class="plan-code-pill plan-${nextPlanCode.toLowerCase()}">NEXT UP</span>
        </div>
        <p class="kpi-desc">${escapeHtml(nextPlanDesc)}</p>
        <span class="kpi-foot">${
          latestEntry
            ? `Last session: Plan ${latestEntry.planCode} on ${latestEntry.weekdayFull} (${latestEntry.isoDate})`
            : 'Start with Plan A to kick off your 2-day cycle'
        }</span>
      </div>

      <div class="analysis-kpi-card">
        <span class="kpi-label">USUAL TRAINING DAYS OF WEEK</span>
        <div class="kpi-main-row">
          <strong class="kpi-big-val">${thisWeekSessions} / 3 <span class="kpi-unit">This Week</span></strong>
        </div>
        <p class="kpi-desc">
          🟦 <strong>Plan A Days:</strong> ${topDaysA.length ? topDaysA.join(', ') : 'None yet'}<br/>
          🟪 <strong>Plan B Days:</strong> ${topDaysB.length ? topDaysB.join(', ') : 'None yet'}
        </p>
        <span class="kpi-foot">Moderate Sweet Spot: 2 to 3 alternating sessions / week</span>
      </div>

      <div class="analysis-kpi-card">
        <span class="kpi-label">CUMULATIVE VOLUME BY PLAN</span>
        <div class="kpi-main-row">
          <strong class="kpi-big-val">${(totalVolA + totalVolB).toLocaleString()} kg</strong>
        </div>
        <p class="kpi-desc">
          🟦 <strong>Plan A Vol:</strong> ${totalVolA.toLocaleString()} kg<br/>
          🟪 <strong>Plan B Vol:</strong> ${totalVolB.toLocaleString()} kg
        </p>
        <span class="kpi-foot">${totalSetsAll} total sets completed across ${totalSessions} sessions</span>
      </div>
    </section>

    <!-- Two-Column Calendar & Day-of-Week Breakdown -->
    <section class="analysis-two-col">
      <!-- Left: 28-Day Schedule Calendar -->
      <div class="analysis-panel-card">
        <div class="analysis-panel-header">
          <div>
            <span class="exercise-order-badge">4-WEEK CALENDAR SCHEDULE</span>
            <h3 class="analysis-panel-title">🗓️ Which Days You Did Plan A vs. Plan B (Last 28 Days)</h3>
          </div>
          <div class="cal-legend">
            <span><i class="legend-box box-a"></i> Plan A</span>
            <span><i class="legend-box box-b"></i> Plan B</span>
            <span><i class="legend-box box-rest"></i> Rest</span>
          </div>
        </div>
        <div class="calendar-28-grid">
          ${calendarCellsHtml.join('')}
        </div>
      </div>

      <!-- Right: Day-of-Week Habit Distribution -->
      <div class="analysis-panel-card">
        <div class="analysis-panel-header">
          <div>
            <span class="exercise-order-badge">WEEKDAY HABIT PATTERN</span>
            <h3 class="analysis-panel-title">📊 Day-of-Week Breakdown (Mon – Sun)</h3>
          </div>
        </div>
        <div class="weekday-bars-list">
          ${weekdayRowsHtml}
        </div>
      </div>
    </section>

    <!-- Bottom: Filterable Session History Log -->
    <section class="analysis-panel-card">
      <div class="analysis-panel-header">
        <div>
          <span class="exercise-order-badge">DETAILED WORKOUT LOG</span>
          <h3 class="analysis-panel-title">📋 Logged Sessions (${filteredEntries.length})</h3>
        </div>
        <div class="library-filter-pills" role="group" aria-label="Filter History by Plan">
          <button type="button" class="lib-filter-pill ${historyFilterPlan === 'all' ? 'active' : ''}" data-history-filter="all">All Sessions (${totalSessions})</button>
          <button type="button" class="lib-filter-pill ${historyFilterPlan === 'dayA' ? 'active' : ''}" data-history-filter="dayA">🟦 Plan A Only (${countA})</button>
          <button type="button" class="lib-filter-pill ${historyFilterPlan === 'dayB' ? 'active' : ''}" data-history-filter="dayB">🟪 Plan B Only (${countB})</button>
        </div>
      </div>
      <div class="history-list">
        ${logCardsHtml}
      </div>
    </section>

    <!-- Auto-Backup & Data Recovery Vault -->
    <section class="analysis-panel-card backup-vault-card" aria-label="Auto-Backup and Data Recovery Vault">
      <div class="analysis-panel-header">
        <div>
          <span class="exercise-order-badge">${IS_LOCAL_APP ? 'ZERO-DATA-LOSS PROTECTION SYSTEM' : 'SAVED ON THIS DEVICE ONLY'}</span>
          <h3 class="analysis-panel-title">${IS_LOCAL_APP ? '🛡️ Auto-Backup &amp; Recovery Vault (Survives Code Updates &amp; Cache Resets)' : '💾 Your data and backups'}</h3>
          <p class="backup-vault-desc">
            ${IS_LOCAL_APP
              ? `Every logged workout and custom routine change is automatically backed up across <strong>4 independent layers</strong>: Disk File (<code>workout-backup.json</code>), Browser <code>IndexedDB</code>, Rolling Restore Snapshots, and Cross-Reload Session Memory. On every startup or code update, missing sessions are automatically recovered and merged.`
              : `Your workouts and routine are saved <strong>in this browser, on this device</strong>. They are not sent anywhere and do not sync between devices. Clearing the browser's data deletes them. To keep a copy or move to another phone or computer, download a backup file here and import it there.`}
          </p>
        </div>
        <div class="vault-status-badges">
          ${IS_LOCAL_APP ? `<span class="vault-pill ${backupVaultStatus.diskSynced ? 'vault-ok' : 'vault-warn'}">
            ${backupVaultStatus.diskSynced ? '🟢 Disk File Auto-Backup (workout-backup.json)' : '🟡 Disk Sync Standby'}
          </span>` : ''}
          <span class="vault-pill ${backupVaultStatus.idbSynced ? 'vault-ok' : 'vault-warn'}">
            ${IS_LOCAL_APP
              ? backupVaultStatus.idbSynced ? '🟢 IndexedDB Vault Active' : '🟡 IndexedDB Standby'
              : backupVaultStatus.idbSynced ? '🟢 Second copy in this browser' : '🟡 Second copy not saved yet'}
          </span>
          <span class="vault-pill vault-ok">
            📸 ${backupSnapshots.length} Restore Point${backupSnapshots.length === 1 ? '' : 's'}
          </span>
          <span class="vault-pill">
            🕒 Last Saved: ${escapeHtml(backupVaultStatus.lastSavedAt || 'Synced on load')}
          </span>
        </div>
      </div>

      ${exportReminderHtml()}
      <div class="backup-vault-toolbar">
        <div class="backup-vault-btn-group">
          <button type="button" class="btn-accent btn-sm" data-history-action="force-recover">
            ${IS_LOCAL_APP ? '🔄 Sync &amp; Auto-Recover from Disk / Vaults' : '🔄 Check saved copies'}
          </button>
          <button type="button" class="btn-secondary btn-sm" data-history-action="create-snapshot">
            📸 Create Manual Restore Point
          </button>
          <button type="button" class="btn-secondary btn-sm" data-history-action="export-backup">
            📥 Download Backup (.json)
          </button>
          <button type="button" class="btn-secondary btn-sm" data-history-action="trigger-import">
            📤 Import / Restore Backup File (.json)
          </button>
          <input type="file" id="backupFileInput" accept=".json,application/json" class="hidden" />
        </div>

        <label class="backup-autodownload-toggle">
          <input type="checkbox" data-history-action="toggle-auto-download" ${appState.autoDownloadBackupOnLog ? 'checked' : ''} />
          <span>Auto-download <code>.json</code> backup file whenever I click "Save Workout Log"</span>
        </label>
      </div>

      <div class="snapshots-list-wrap">
        <div class="snapshots-list-header">
          <strong>🕒 Automatic &amp; Manual Restore Points (Click "↺ Restore" to roll back anytime)</strong>
          <span>Up to 15 rolling snapshots preserved across code updates &amp; accidental clears</span>
        </div>
        ${
          backupSnapshots.length === 0
            ? `<div class="snapshot-empty">No restore snapshots yet — log a workout or click <strong>📸 Create Manual Restore Point</strong> to lock in a snapshot.</div>`
            : `<div class="snapshots-grid">
                ${backupSnapshots
                  .slice(0, 6)
                  .map(
                    (snap) => `
                  <div class="snapshot-row-card">
                    <div class="snapshot-info">
                      <div class="snapshot-top-line">
                        <span class="snapshot-reason-badge">${escapeHtml(snap.reason || 'Auto-Backup')}</span>
                        <span class="snapshot-time">${escapeHtml(snap.createdAt || '')}</span>
                      </div>
                      <span class="snapshot-meta">Contains <strong>${snap.sessionCount || (snap.workoutHistory ? snap.workoutHistory.length : 0)}</strong> logged workout session${(snap.sessionCount || 0) === 1 ? '' : 's'} + custom Day A/B routine</span>
                    </div>
                    <button type="button" class="btn-accent btn-xs" data-history-action="restore-snapshot" data-snapshot-id="${escapeHtml(snap.snapshotId)}">
                      ↺ Restore (${snap.sessionCount || (snap.workoutHistory ? snap.workoutHistory.length : 0)})
                    </button>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>
    </section>
  `;
}

function backfillWorkoutOnDate(dayKey, isoDateStr, customExercisesList = null) {
  const targetDayKey = dayKey === 'dayB' ? 'dayB' : 'dayA';
  const exercises = getDayExercises(targetDayKey);
  const stats = calculateDayStats(targetDayKey);

  // Parse YYYY-MM-DD in local time at 18:00
  let dateObj = new Date();
  if (isoDateStr && /^\d{4}-\d{2}-\d{2}$/.test(isoDateStr)) {
    const [y, m, d] = isoDateStr.split('-').map(Number);
    dateObj = new Date(y, m - 1, d, 18, 0, 0);
  }

  const formattedDate = dateObj.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const resolvedExercises = Array.isArray(customExercisesList) && customExercisesList.length > 0
    ? customExercisesList
    : exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        sets: ensureExerciseState(ex).sets.map((s) => ({ ...s, completed: true }))
      }));

  let totalSets = 0;
  let completedSets = 0;
  let calcVol = 0;
  resolvedExercises.forEach((ex) => {
    (ex.sets || []).forEach((s) => {
      totalSets += 1;
      if (s.completed !== false) {
        completedSets += 1;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w > 0 && r > 0) calcVol += w * r;
      }
    });
  });

  const entry = {
    id: dateObj.getTime() + Math.floor(Math.random() * 900),
    dayKey: targetDayKey,
    dayTitle: targetDayKey === 'dayA' ? 'Day A Full-Body Routine' : 'Day B Full-Body Routine',
    isoDate: toLocalIsoDate(dateObj),
    weekdayIdx: getMonFirstWeekdayIdx(dateObj),
    timestamp: formattedDate,
    completedSets: completedSets || totalSets || stats.totalSets,
    totalSets: totalSets || stats.totalSets,
    totalVolume: Math.round(calcVol),
    exercises: resolvedExercises
  };

  workoutHistory.unshift(entry);
  workoutHistory.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  if (workoutHistory.length > 100) {
    workoutHistory = workoutHistory.slice(0, 100);
  }
  saveWorkoutHistory({
    reason: `Backfilled ${targetDayKey === 'dayA' ? 'Plan A' : 'Plan B'} (${entry.isoDate})`
  });
  renderHistoryPanel();
  showToast(
    `📅 Logged & Backed Up ${targetDayKey === 'dayA' ? '🟦 Plan A' : '🟪 Plan B'} on ${WEEKDAY_NAMES_FULL[entry.weekdayIdx]} (${entry.isoDate})`
  );
}

/* ==========================================================================
   "Forgot to Key In Data?" Pop-Out Modal (Quick-Log & Custom Backfill)
   ========================================================================== */
const backfillWorkoutModal = document.getElementById('backfillWorkoutModal');
const backfillModalContent = document.getElementById('backfillModalContent');
const openBackfillModalBtn = document.getElementById('openBackfillModalBtn');
const closeBackfillModalBtn = document.getElementById('closeBackfillModalBtn');

const backfillModalState = {
  isoDate: toLocalIsoDate(new Date()),
  dayKey: 'dayA',
  draftExercises: {} // { dayA: [...], dayB: [...] }
};

function buildBackfillDraftForDay(dayKey) {
  const exercises = getDayExercises(dayKey);
  return exercises.map((ex) => {
    const st = ensureExerciseState(ex);
    return {
      id: ex.id,
      name: ex.name,
      scheme: ex.scheme || ex.prescription || '3 sets',
      sets: st.sets.map((s) => ({
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 10,
        completed: true
      }))
    };
  });
}

function openBackfillModal(initialIsoDate = null, initialDayKey = null) {
  if (!backfillWorkoutModal) return;
  backfillModalState.isoDate =
    initialIsoDate && /^\d{4}-\d{2}-\d{2}$/.test(initialIsoDate)
      ? initialIsoDate
      : toLocalIsoDate(new Date());
  backfillModalState.dayKey =
    initialDayKey === 'dayB' || initialDayKey === 'dayA'
      ? initialDayKey
      : appState.activeDay || 'dayA';
  backfillModalState.draftExercises = {
    dayA: buildBackfillDraftForDay('dayA'),
    dayB: buildBackfillDraftForDay('dayB')
  };
  renderBackfillModalContent();
  backfillWorkoutModal.classList.remove('hidden');
}

function closeBackfillModal() {
  if (!backfillWorkoutModal) return;
  backfillWorkoutModal.classList.add('hidden');
}

function getRelativeIsoDate(daysAgo) {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return toLocalIsoDate(dt);
}

function renderBackfillModalContent() {
  if (!backfillModalContent) return;
  const iso = backfillModalState.isoDate;
  const dKey = backfillModalState.dayKey;
  const todayIso = toLocalIsoDate(new Date());
  const yestIso = getRelativeIsoDate(1);
  const twoDaysAgoIso = getRelativeIsoDate(2);
  const threeDaysAgoIso = getRelativeIsoDate(3);

  const [y, m, d] = iso.split('-').map(Number);
  const selDateObj = new Date(y, m - 1, d, 12, 0, 0);
  const wkName = WEEKDAY_NAMES_FULL[getMonFirstWeekdayIdx(selDateObj)] || 'Day';

  if (!backfillModalState.draftExercises[dKey]) {
    backfillModalState.draftExercises[dKey] = buildBackfillDraftForDay(dKey);
  }
  const draftList = backfillModalState.draftExercises[dKey];

  let totalVol = 0;
  let totalSets = 0;
  draftList.forEach((ex) => {
    ex.sets.forEach((s) => {
      totalSets += 1;
      const w = Number(s.weight) || 0;
      const r = Number(s.reps) || 0;
      if (w > 0 && r > 0) totalVol += w * r;
    });
  });

  const exercisesEditorHtml = draftList
    .map(
      (ex, exIdx) => `
      <div class="backfill-ex-card">
        <div class="backfill-ex-header">
          <strong>${escapeHtml(ex.name)}</strong>
          <span class="rep-scheme-badge">${escapeHtml(ex.scheme)}</span>
        </div>
        <div class="backfill-sets-row">
          ${ex.sets
            .map(
              (s, setIdx) => `
              <div class="backfill-set-chip">
                <span class="backfill-set-num">Set ${setIdx + 1}</span>
                <label class="backfill-mini-field">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value="${s.weight}"
                    data-backfill-input="weight"
                    data-ex-idx="${exIdx}"
                    data-set-idx="${setIdx}"
                  />
                  <span>kg</span>
                </label>
                <span class="backfill-mult">×</span>
                <label class="backfill-mini-field">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value="${s.reps}"
                    data-backfill-input="reps"
                    data-ex-idx="${exIdx}"
                    data-set-idx="${setIdx}"
                  />
                  <span>reps</span>
                </label>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `
    )
    .join('');

  backfillModalContent.innerHTML = `
    <!-- Quick 1-Click Bar (Matches the Quick-Log bar from before, now inside the pop-out) -->
    <div class="quick-backfill-bar modal-quick-bar">
      <div class="backfill-date-group">
        <span class="backfill-label">📅 WORKOUT DATE:</span>
        <input type="date" id="backfillDateInput" class="backfill-date-input" value="${iso}" aria-label="Select date to log workout" />
        <span class="history-weekday-tag">🗓️ ${wkName} (${iso})</span>
      </div>
      <div class="backfill-date-presets">
        <button type="button" class="lib-filter-pill ${iso === todayIso ? 'active' : ''}" data-backfill-date="${todayIso}">Today</button>
        <button type="button" class="lib-filter-pill ${iso === yestIso ? 'active' : ''}" data-backfill-date="${yestIso}">Yesterday</button>
        <button type="button" class="lib-filter-pill ${iso === twoDaysAgoIso ? 'active' : ''}" data-backfill-date="${twoDaysAgoIso}">2 Days Ago</button>
        <button type="button" class="lib-filter-pill ${iso === threeDaysAgoIso ? 'active' : ''}" data-backfill-date="${threeDaysAgoIso}">3 Days Ago</button>
      </div>
    </div>

    <!-- Fast 1-Click Log Buttons -->
    <div class="backfill-instant-row">
      <span class="backfill-instant-label">⚡ 1-Click Quick-Log (Uses Saved Weights):</span>
      <div class="backfill-instant-btns">
        <button type="button" class="lib-filter-pill plan-a-btn" data-backfill-action="instant-log" data-day="dayA">
          + Log 🟦 Plan A on ${iso}
        </button>
        <button type="button" class="lib-filter-pill plan-b-btn" data-backfill-action="instant-log" data-day="dayB">
          + Log 🟪 Plan B on ${iso}
        </button>
      </div>
    </div>

    <!-- Or Key In / Customize Weights & Reps for Selected Plan -->
    <div class="backfill-custom-section">
      <div class="backfill-custom-header">
        <div>
          <span class="exercise-order-badge">OPTIONAL: REVIEW OR ADJUST WEIGHTS &amp; REPS</span>
          <h3 class="backfill-sub-title">Key In Exact Sets for ${wkName} (${iso})</h3>
        </div>
        <div class="library-filter-pills" role="group" aria-label="Select Plan to Edit">
          <button type="button" class="lib-filter-pill ${dKey === 'dayA' ? 'active' : ''}" data-backfill-action="select-plan" data-day="dayA">
            🟦 Edit Plan A Sets
          </button>
          <button type="button" class="lib-filter-pill ${dKey === 'dayB' ? 'active' : ''}" data-backfill-action="select-plan" data-day="dayB">
            🟪 Edit Plan B Sets
          </button>
        </div>
      </div>

      <div class="backfill-ex-grid">
        ${exercisesEditorHtml}
      </div>

      <div class="backfill-modal-footer">
        <div class="backfill-vol-summary">
          <span>Selected: <strong>${dKey === 'dayA' ? '🟦 Plan A' : '🟪 Plan B'}</strong> on <strong>${wkName}, ${iso}</strong></span>
          <span>· <strong>${totalSets} sets</strong> · <strong id="backfillLiveVolText">${Math.round(totalVol).toLocaleString()} kg</strong> total volume</span>
        </div>
        <div class="backfill-footer-btns">
          <button type="button" class="btn-secondary btn-sm" data-backfill-action="close">Cancel</button>
          <button type="button" class="btn-accent btn-sm" data-backfill-action="save-custom">
            ✅ Save &amp; Key In ${dKey === 'dayA' ? 'Plan A' : 'Plan B'} on ${iso}
          </button>
        </div>
      </div>
    </div>
  `;
}

if (openBackfillModalBtn) {
  openBackfillModalBtn.addEventListener('click', () => {
    openBackfillModal(null, appState.activeDay);
  });
}

if (closeBackfillModalBtn) {
  closeBackfillModalBtn.addEventListener('click', closeBackfillModal);
}

if (backfillWorkoutModal) {
  backfillWorkoutModal.addEventListener('click', (e) => {
    if (e.target === backfillWorkoutModal) {
      closeBackfillModal();
      return;
    }

    const datePresetBtn = e.target.closest('[data-backfill-date]');
    if (datePresetBtn) {
      backfillModalState.isoDate = datePresetBtn.getAttribute('data-backfill-date');
      renderBackfillModalContent();
      return;
    }

    const actBtn = e.target.closest('[data-backfill-action]');
    if (!actBtn) return;
    const act = actBtn.getAttribute('data-backfill-action');

    if (act === 'close') {
      closeBackfillModal();
    } else if (act === 'select-plan') {
      backfillModalState.dayKey = actBtn.getAttribute('data-day') || 'dayA';
      renderBackfillModalContent();
    } else if (act === 'instant-log') {
      const targetDay = actBtn.getAttribute('data-day') || 'dayA';
      const dateInput = document.getElementById('backfillDateInput');
      const isoVal = dateInput ? dateInput.value : backfillModalState.isoDate;
      backfillWorkoutOnDate(targetDay, isoVal);
      closeBackfillModal();
    } else if (act === 'save-custom') {
      const dateInput = document.getElementById('backfillDateInput');
      const isoVal = dateInput ? dateInput.value : backfillModalState.isoDate;
      const targetDay = backfillModalState.dayKey;
      const customExs = backfillModalState.draftExercises[targetDay] || null;
      backfillWorkoutOnDate(targetDay, isoVal, customExs);
      closeBackfillModal();
    }
  });

  backfillWorkoutModal.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'backfillDateInput' && e.target.value) {
      backfillModalState.isoDate = e.target.value;
      renderBackfillModalContent();
    }
  });

  backfillWorkoutModal.addEventListener('input', (e) => {
    const inp = e.target;
    const field = inp.getAttribute('data-backfill-input');
    if (!field) return;
    const exIdx = Number(inp.getAttribute('data-ex-idx'));
    const setIdx = Number(inp.getAttribute('data-set-idx'));
    const dKey = backfillModalState.dayKey;
    const list = backfillModalState.draftExercises[dKey];
    if (!list || !list[exIdx] || !list[exIdx].sets[setIdx]) return;
    const val = Math.max(0, Number(inp.value) || 0);
    if (field === 'weight') {
      list[exIdx].sets[setIdx].weight = val;
    } else if (field === 'reps') {
      list[exIdx].sets[setIdx].reps = val;
    }
    let totalVol = 0;
    list.forEach((ex) => {
      ex.sets.forEach((s) => {
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w > 0 && r > 0) totalVol += w * r;
      });
    });
    const volEl = document.getElementById('backfillLiveVolText');
    if (volEl) volEl.textContent = `${Math.round(totalVol).toLocaleString()} kg`;
  });
}

function resetToTwoDayRealHistory() {
  workoutHistory = getInitialTwoDaysHistory();
  saveWorkoutHistory({
    reason: 'Restored 2-Day History (Plan A & Plan B)',
    replaceExactHistory: true
  });
  renderHistoryPanel();
  showToast('✅ Restored your 2 days of workout history (1× Plan A, 1× Plan B)!');
}

toggleHistoryBtn.addEventListener('click', () => {
  const isHidden = historyDrawer.classList.toggle('hidden');
  toggleHistoryBtn.setAttribute('aria-expanded', String(!isHidden));
  if (!isHidden) {
    renderHistoryPanel();
    historyDrawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

closeHistoryBtn.addEventListener('click', () => {
  historyDrawer.classList.add('hidden');
  toggleHistoryBtn.setAttribute('aria-expanded', 'false');
});

clearHistoryBtn.addEventListener('click', () => {
  if (workoutHistory.length > 0) {
    createBackupSnapshot('Pre-Clear Safety Backup');
  }
  workoutHistory = [];
  saveWorkoutHistory({ reason: 'Cleared History', allowEmptyOverwrite: true });
  renderHistoryPanel();
  showToast('Workout history cleared (Safety Snapshot saved in Backup Vault — click Restore anytime).');
});

historyDrawer.addEventListener('click', (e) => {
  const openBackfillBtn = e.target.closest('[data-open-backfill-modal]');
  if (openBackfillBtn) {
    openBackfillModal(null, appState.activeDay);
    return;
  }

  const openAnalysisBtn = e.target.closest('[data-open-history-analysis]');
  if (openAnalysisBtn) {
    historyDrawer.classList.add('hidden');
    toggleHistoryBtn.setAttribute('aria-expanded', 'false');
    window.location.hash = 'history';
    switchPageView('history');
    return;
  }

  const backupActBtn = e.target.closest('[data-drawer-backup]');
  if (backupActBtn) {
    const act = backupActBtn.getAttribute('data-drawer-backup');
    if (act === 'restore-latest') {
      const snapId = backupActBtn.getAttribute('data-snapshot-id');
      if (snapId) restoreFromSnapshot(snapId);
    } else if (act === 'sync-recover') {
      initAutoBackupAndRecovery(true);
    } else if (act === 'export-json') {
      exportBackupJsonFile();
      showToast('📥 Downloaded workout backup JSON file!');
    }
  }
});

if (historyAnalysisPageContainer) {
  historyAnalysisPageContainer.addEventListener('click', (e) => {
    const filterBtn = e.target.closest('[data-history-filter]');
    if (filterBtn) {
      historyFilterPlan = filterBtn.getAttribute('data-history-filter') || 'all';
      renderHistoryAnalysisPage();
      return;
    }

    const actionBtn = e.target.closest('[data-history-action]');
    if (!actionBtn) return;

    const act = actionBtn.getAttribute('data-history-action');
    if (act === 'open-backfill-modal') {
      openBackfillModal(null, appState.activeDay);
    } else if (act === 'open-backfill-date') {
      const clickedDate = actionBtn.getAttribute('data-date') || toLocalIsoDate(new Date());
      openBackfillModal(clickedDate, appState.activeDay);
    } else if (act === 'backfill-day') {
      const dKey = actionBtn.getAttribute('data-day') || 'dayA';
      const dateInput = document.getElementById('backfillDateInput');
      const isoVal = dateInput ? dateInput.value : toLocalIsoDate(new Date());
      backfillWorkoutOnDate(dKey, isoVal);
    } else if (act === 'restore-two-days') {
      resetToTwoDayRealHistory();
    } else if (act === 'jump-next-plan') {
      const nextDay = actionBtn.getAttribute('data-day') || 'dayA';
      appState.activeDay = nextDay === 'dayB' ? 'dayB' : 'dayA';
      saveAppState();
      updateHeaderAndStats();
      window.location.hash = 'tracker';
      switchPageView('tracker');
      showToast(`Switched to ${appState.activeDay === 'dayA' ? '🟦 Plan A' : '🟪 Plan B'} workout tracker!`);
    } else if (act === 'delete-entry') {
      const entryId = Number(actionBtn.getAttribute('data-entry-id'));
      createBackupSnapshot('Pre-Delete Safety Backup');
      workoutHistory = workoutHistory.filter((h) => Number(h.id) !== entryId);
      saveWorkoutHistory({ reason: 'Deleted Single Session', replaceExactHistory: true });
      renderHistoryPanel();
      showToast('Removed session (Safety Snapshot saved in Backup Vault).');
    } else if (act === 'clear-all') {
      if (workoutHistory.length > 0) {
        createBackupSnapshot('Pre-Clear Safety Backup');
      }
      workoutHistory = [];
      saveWorkoutHistory({ reason: 'Cleared All History', allowEmptyOverwrite: true });
      renderHistoryPanel();
      showToast('All workout history cleared (Safety Snapshot preserved below — click ↺ Restore anytime!).');
    } else if (act === 'force-recover') {
      initAutoBackupAndRecovery(true);
    } else if (act === 'create-snapshot') {
      if (workoutHistory.length === 0) {
        showToast('Log at least 1 workout session (or load Demo Schedule) before creating a snapshot.');
        return;
      }
      createBackupSnapshot('Manual User Restore Point');
      saveWorkoutHistory({ reason: 'Manual Restore Point' });
      renderHistoryPanel();
      showToast(`📸 Manual Restore Point saved (${workoutHistory.length} sessions protected)!`);
    } else if (act === 'export-backup') {
      exportBackupJsonFile();
      showToast('📥 Downloaded workout backup JSON file!');
    } else if (act === 'trigger-import') {
      const fileInput = document.getElementById('backupFileInput');
      if (fileInput) fileInput.click();
    } else if (act === 'restore-snapshot') {
      const snapId = actionBtn.getAttribute('data-snapshot-id');
      if (snapId) restoreFromSnapshot(snapId);
    }
  });

  historyAnalysisPageContainer.addEventListener('change', (e) => {
    const target = e.target;
    if (target && target.getAttribute('data-history-action') === 'toggle-auto-download') {
      appState.autoDownloadBackupOnLog = Boolean(target.checked);
      saveAppState();
      showToast(
        appState.autoDownloadBackupOnLog
          ? '✅ Auto-download .json backup enabled on every Workout Log!'
          : IS_LOCAL_APP
            ? 'Auto-download .json backup turned off (Disk & IndexedDB auto-backups remain active).'
            : 'Auto-download turned off. Your workouts are now only in this browser.'
      );
      return;
    }
    if (target && target.id === 'backupFileInput' && target.files && target.files[0]) {
      const file = target.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => {
        importBackupJsonData(String(ev.target.result || ''));
        target.value = '';
      };
      reader.readAsText(file);
    }
  });
}
