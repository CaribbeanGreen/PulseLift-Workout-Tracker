/**
 * PulseLift — 2-Day Full-Body 3D Workout Tracker (Day A & Day B)
 * Features:
 * - Interactive 360° 3D Anatomical Ecorché Models with Live Muscle Callout Pins
 * - Interactive Muscle Tag Spotlighting (hover/click any muscle tag to isolate it on the 3D body)
 * - Clinical White vs. Dark Studio toggle on 3D viewports
 * - Set Pills (1, 2, 3) + Dumbbell Weight (kg) & Reps Logging per set
 * - Full localStorage Persistence (live workout state + saved session history)
 * - Sticky Rest & Recovery Timer (90s, 60s, 3m) with Web Audio API 8-Bit Chime & Visual Alert
 */

const STORAGE_STATE_KEY = 'pulselift_workout_state_v1';
const STORAGE_HISTORY_KEY = 'pulselift_workout_history_v1';
const STORAGE_SHADOW_HISTORY_KEY = 'pulselift_workout_history_shadow_v1';
const STORAGE_SNAPSHOTS_KEY = 'pulselift_backup_snapshots_v1';
const STORAGE_LAST_EXPORT_KEY = 'pulselift_last_export_v1';
const STORAGE_CLEARED_KEY = 'pulselift_history_cleared_v1'; // set while the history is empty because the user cleared it
const WINDOW_NAME_BACKUP_PREFIX = 'PULSELIFT_VAULT_V1:';
const IDB_DB_NAME = 'PulseLiftVaultDB';
const IDB_STORE_NAME = 'vault';

/* ==========================================================================
   Application State & LocalStorage Persistence
   ========================================================================== */
const DEFAULT_AVAILABLE_EQUIPMENT = {
  dumbbell: true,
  bodyweight: true,
  pullup_bar: false,
  bench: false,
  bands_cables: false,
  barbell: false,
  kettlebell: false
};

const EQUIPMENT_LABELS = {
  dumbbell: '🏋️ Dumbbells',
  bodyweight: '🤸 Bodyweight / Floor',
  pullup_bar: '🚪 Pull-Up Bar',
  bench: '🛋️ Workout Bench',
  bands_cables: '🎗️ Bands / Cables',
  barbell: '🧱 Barbell',
  kettlebell: '🔔 Kettlebell'
};

function getDefaultRoutineOrder() {
  return {
    dayA: WORKOUT_PROGRAM.dayA.exercises.map((e) => e.id),
    dayB: WORKOUT_PROGRAM.dayB.exercises.map((e) => e.id)
  };
}

/** True when the app runs from this computer or home network (server.py, or the file opened directly).
    Online there is no disk backup and no built-in history: each visitor starts empty.
    http://pulselift.localhost:<port> counts as online, so the online version can be tried on this PC. */
const IS_LOCAL_APP =
  window.location.protocol === 'file:' ||
  /^(localhost|127(\.\d+){3}|\[::1\]|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/.test(window.location.hostname);
const HAS_STARTER_HISTORY = IS_LOCAL_APP && typeof getInitialTwoDaysHistory === 'function';

function isSyntheticDemoEntry(item) {
  if (!item || typeof item !== 'object') return false;
  // Detect old populateDemo4WeekSchedule entries (volumes 2840+idx*65 or 2620+idx*55)
  const vol = Number(item.totalVolume);
  for (let i = 0; i < 12; i++) {
    if (vol === 2840 + i * 65 || vol === 2620 + i * 55) {
      return true;
    }
  }
  return false;
}

function createDefaultState() {
  const exercisesState = {};
  ['dayA', 'dayB'].forEach((dayKey) => {
    WORKOUT_PROGRAM[dayKey].exercises.forEach((ex) => {
      exercisesState[ex.id] = {
        variantKey: ex.defaultVariantKey || null,
        sets: [
          { completed: false, weight: ex.defaultWeight, reps: ex.defaultReps },
          { completed: false, weight: ex.defaultWeight, reps: ex.defaultReps },
          { completed: false, weight: ex.defaultWeight, reps: ex.defaultReps }
        ]
      };
    });
  });

  return {
    activeDay: 'dayA',
    autoStartTimer: true,
    soundEnabled: true,
    planAssistantOpen: false,
    autoDownloadBackupOnLog: false,
    availableEquipment: { ...DEFAULT_AVAILABLE_EQUIPMENT },
    customRoutine: getDefaultRoutineOrder(),
    exercises: exercisesState
  };
}

const backupVaultStatus = {
  diskSynced: false,
  idbSynced: false,
  lastSavedAt: null,
  lastRecoveredCount: 0,
  lastReason: 'Initial Load'
};

let backupSnapshots = loadBackupSnapshots();
let appState = loadAppState();
let workoutHistory = loadWorkoutHistory();

function mergeWorkoutHistories(...historyArrays) {
  const byKey = new Map();
  historyArrays.forEach((arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      if (isSyntheticDemoEntry(item)) return;
      const key =
        item.id !== undefined && item.id !== null
          ? String(item.id)
          : `${item.isoDate || ''}_${item.dayKey || ''}_${item.timestamp || ''}`;
      if (!byKey.has(key)) {
        byKey.set(key, item);
      }
    });
  });
  return Array.from(byKey.values())
    .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
    .slice(0, 120);
}

function loadBackupSnapshots() {
  try {
    const raw = localStorage.getItem(STORAGE_SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function saveBackupSnapshotsList() {
  try {
    localStorage.setItem(STORAGE_SNAPSHOTS_KEY, JSON.stringify(backupSnapshots.slice(0, 15)));
  } catch (err) {
    console.warn('Could not save backup snapshots list:', err);
  }
}

function createBackupSnapshot(reasonLabel = 'Auto-Backup Snapshot', historyOverride = null) {
  const targetHistory = Array.isArray(historyOverride) ? historyOverride : workoutHistory;
  if (!Array.isArray(targetHistory) || targetHistory.length === 0) return null;

  // Avoid duplicate consecutive snapshot if session count and latest ID are identical
  const topSnap = backupSnapshots[0];
  const latestEntryId = targetHistory[0] ? targetHistory[0].id : null;
  if (
    topSnap &&
    topSnap.sessionCount === targetHistory.length &&
    topSnap.latestEntryId === latestEntryId &&
    reasonLabel === 'Auto-Sync'
  ) {
    return topSnap;
  }

  const now = new Date();
  const snap = {
    snapshotId: `snap-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: now.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    createdAtMs: Date.now(),
    reason: reasonLabel,
    sessionCount: targetHistory.length,
    latestEntryId,
    customRoutine: appState && appState.customRoutine ? JSON.parse(JSON.stringify(appState.customRoutine)) : null,
    workoutHistory: JSON.parse(JSON.stringify(targetHistory))
  };

  backupSnapshots.unshift(snap);
  if (backupSnapshots.length > 15) {
    backupSnapshots = backupSnapshots.slice(0, 15);
  }
  saveBackupSnapshotsList();
  return snap;
}

function writeWindowNameVault() {
  try {
    const payload = {
      updatedAtMs: Date.now(),
      appState,
      workoutHistory,
      snapshots: backupSnapshots.slice(0, 5)
    };
    window.name = WINDOW_NAME_BACKUP_PREFIX + JSON.stringify(payload);
  } catch (_) {}
}

function readWindowNameVault() {
  try {
    if (typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_BACKUP_PREFIX)) {
      const jsonStr = window.name.slice(WINDOW_NAME_BACKUP_PREFIX.length);
      return JSON.parse(jsonStr);
    }
  } catch (_) {}
  return null;
}

function openVaultIndexedDB() {
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
          db.createObjectStore(IDB_STORE_NAME);
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function writeVaultIndexedDB() {
  const db = await openVaultIndexedDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      store.put(
        {
          updatedAtMs: Date.now(),
          updatedAt: new Date().toISOString(),
          appState,
          workoutHistory,
          snapshots: backupSnapshots.slice(0, 12)
        },
        'latest'
      );
      tx.oncomplete = () => {
        backupVaultStatus.idbSynced = true;
        resolve(true);
      };
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function readVaultIndexedDB() {
  const db = await openVaultIndexedDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get('latest');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function syncBackupToDiskServer(options = {}) {
  if (!IS_LOCAL_APP) return false; // online there is no server to save to
  try {
    const res = await fetch('./api/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason: options.reason || 'auto-sync',
        allowEmptyOverwrite: Boolean(options.allowEmptyOverwrite),
        replaceExactHistory: Boolean(options.replaceExactHistory),
        appState,
        workoutHistory,
        snapshots: backupSnapshots.slice(0, 12)
      })
    });
    if (res && res.ok) {
      const data = await res.json();
      backupVaultStatus.diskSynced = true;
      backupVaultStatus.lastSavedAt = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      // If disk had additional historical sessions that weren't in memory yet, merge them seamlessly
      if (
        !options.allowEmptyOverwrite &&
        !options.replaceExactHistory &&
        Array.isArray(data.workoutHistory) &&
        data.workoutHistory.length > workoutHistory.length
      ) {
        workoutHistory = mergeWorkoutHistories(workoutHistory, data.workoutHistory);
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(workoutHistory));
        localStorage.setItem(STORAGE_SHADOW_HISTORY_KEY, JSON.stringify(workoutHistory));
        renderHistoryPanel();
      }
      return true;
    }
  } catch (_) {
    backupVaultStatus.diskSynced = false;
  }
  return false;
}

function loadAppState() {
  try {
    let raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) {
      const winVault = readWindowNameVault();
      if (winVault && winVault.appState) {
        raw = JSON.stringify(winVault.appState);
      }
    }
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = createDefaultState();
    const mergedExercises = { ...defaults.exercises };
    if (parsed.exercises) {
      Object.keys(parsed.exercises).forEach((exId) => {
        const savedEx = parsed.exercises[exId];
        if (!savedEx) return;
        const baseSets = mergedExercises[exId]
          ? mergedExercises[exId].sets
          : [
              { completed: false, weight: 12, reps: 10 },
              { completed: false, weight: 12, reps: 10 },
              { completed: false, weight: 12, reps: 10 }
            ];
        mergedExercises[exId] = {
          variantKey: savedEx.variantKey || (mergedExercises[exId] && mergedExercises[exId].variantKey) || null,
          sets: Array.isArray(savedEx.sets)
            ? baseSets.map((defSet, idx) => {
                const savedSet = savedEx.sets[idx];
                if (!savedSet) return defSet;
                return {
                  completed: Boolean(savedSet.completed),
                  weight: savedSet.weight !== undefined ? Number(savedSet.weight) : defSet.weight,
                  reps: savedSet.reps !== undefined ? Number(savedSet.reps) : defSet.reps
                };
              })
            : baseSets
        };
      });
    }
    const defOrder = getDefaultRoutineOrder();
    const customRoutine = {
      dayA:
        parsed.customRoutine && Array.isArray(parsed.customRoutine.dayA) && parsed.customRoutine.dayA.length > 0
          ? parsed.customRoutine.dayA
          : defOrder.dayA,
      dayB:
        parsed.customRoutine && Array.isArray(parsed.customRoutine.dayB) && parsed.customRoutine.dayB.length > 0
          ? parsed.customRoutine.dayB
          : defOrder.dayB
    };
    const availableEquipment = {
      ...DEFAULT_AVAILABLE_EQUIPMENT,
      ...(parsed.availableEquipment && typeof parsed.availableEquipment === 'object'
        ? parsed.availableEquipment
        : {})
    };
    return {
      activeDay: parsed.activeDay === 'dayB' ? 'dayB' : 'dayA',
      autoStartTimer: parsed.autoStartTimer !== undefined ? Boolean(parsed.autoStartTimer) : true,
      soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true,
      planAssistantOpen: Boolean(parsed.planAssistantOpen),
      autoDownloadBackupOnLog: Boolean(parsed.autoDownloadBackupOnLog),
      availableEquipment,
      customRoutine,
      exercises: mergedExercises
    };
  } catch (err) {
    console.warn('Could not load saved workout state, using defaults:', err);
    return createDefaultState();
  }
}

function saveAppState() {
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(appState));
    writeWindowNameVault();
    writeVaultIndexedDB();
    syncBackupToDiskServer({ reason: 'state-update' });
  } catch (err) {
    console.warn('Failed to persist workout state to localStorage:', err);
  }
}

function loadWorkoutHistory() {
  let primaryList = [];
  let shadowList = [];
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) primaryList = parsed.filter((x) => !isSyntheticDemoEntry(x));
    }
  } catch (_) {}

  try {
    const rawShadow = localStorage.getItem(STORAGE_SHADOW_HISTORY_KEY);
    if (rawShadow) {
      const parsedShadow = JSON.parse(rawShadow);
      if (Array.isArray(parsedShadow)) shadowList = parsedShadow.filter((x) => !isSyntheticDemoEntry(x));
    }
  } catch (_) {}

  const winVault = readWindowNameVault();
  const winList =
    winVault && Array.isArray(winVault.workoutHistory)
      ? winVault.workoutHistory.filter((x) => !isSyntheticDemoEntry(x))
      : [];

  const merged = mergeWorkoutHistories(primaryList, shadowList, winList);
  if (merged.length === 0 && HAS_STARTER_HISTORY) {
    const twoDaySeed = getInitialTwoDaysHistory();
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(twoDaySeed));
      localStorage.setItem(STORAGE_SHADOW_HISTORY_KEY, JSON.stringify(twoDaySeed));
    } catch (_) {}
    return twoDaySeed;
  }

  return merged;
}

function saveWorkoutHistory(options = {}) {
  const reason = options.reason || 'Auto-Sync';
  const allowEmptyOverwrite = Boolean(options.allowEmptyOverwrite);
  const replaceExactHistory = Boolean(options.replaceExactHistory);

  try {
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(workoutHistory));
    if (workoutHistory.length > 0 || allowEmptyOverwrite) {
      localStorage.setItem(STORAGE_SHADOW_HISTORY_KEY, JSON.stringify(workoutHistory));
    }
    if (workoutHistory.length > 0) localStorage.removeItem(STORAGE_CLEARED_KEY);
    else if (allowEmptyOverwrite) localStorage.setItem(STORAGE_CLEARED_KEY, '1');
    if (workoutHistory.length > 0 && reason !== 'silent-merge') {
      createBackupSnapshot(reason);
    }
    backupVaultStatus.lastSavedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    backupVaultStatus.lastReason = reason;
    writeWindowNameVault();
    writeVaultIndexedDB();
    syncBackupToDiskServer({ reason, allowEmptyOverwrite, replaceExactHistory });
  } catch (err) {
    console.warn('Failed to save workout history:', err);
  }
}

async function initAutoBackupAndRecovery(manualTrigger = false) {
  const initialCount = workoutHistory.length;
  let idbData = null;
  let diskData = null;

  try {
    idbData = await readVaultIndexedDB();
    if (idbData) backupVaultStatus.idbSynced = true;
  } catch (_) {}

  if (IS_LOCAL_APP) {
    try {
      const res = await fetch('./api/backup', { cache: 'no-store' });
      if (res && res.ok) {
        diskData = await res.json();
        backupVaultStatus.diskSynced = true;
      }
    } catch (_) {
      try {
        const fallbackRes = await fetch('./workout-backup.json', { cache: 'no-store' });
        if (fallbackRes && fallbackRes.ok) {
          diskData = await fallbackRes.json();
        }
      } catch (__) {}
    }
  }

  const idbHistory = idbData && Array.isArray(idbData.workoutHistory) ? idbData.workoutHistory : [];
  const diskHistory = diskData && Array.isArray(diskData.workoutHistory) ? diskData.workoutHistory : [];
  const winVault = readWindowNameVault();
  const winHistory = winVault && Array.isArray(winVault.workoutHistory) ? winVault.workoutHistory : [];

  // Merge snapshots from IndexedDB and Disk so restore points are never lost
  const allSnapshotsMap = new Map();
  [
    ...(backupSnapshots || []),
    ...(idbData && Array.isArray(idbData.snapshots) ? idbData.snapshots : []),
    ...(diskData && Array.isArray(diskData.snapshots) ? diskData.snapshots : [])
  ].forEach((s) => {
    if (s && s.snapshotId && Array.isArray(s.workoutHistory)) {
      allSnapshotsMap.set(s.snapshotId, s);
    }
  });
  backupSnapshots = Array.from(allSnapshotsMap.values())
    .sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0))
    .slice(0, 15);
  saveBackupSnapshotsList();

  // Also check top snapshot if current workoutHistory is empty
  // (online, a history the visitor cleared on purpose stays cleared; restore points can still bring it back)
  const clearedOnPurpose = !IS_LOCAL_APP && localStorage.getItem(STORAGE_CLEARED_KEY) === '1';
  const topSnapHistory =
    !clearedOnPurpose &&
    workoutHistory.length === 0 &&
    idbHistory.length === 0 &&
    diskHistory.length === 0 &&
    backupSnapshots[0] &&
    Array.isArray(backupSnapshots[0].workoutHistory)
      ? backupSnapshots[0].workoutHistory
      : [];

  const mergedHistory = mergeWorkoutHistories(
    workoutHistory,
    idbHistory,
    diskHistory,
    winHistory,
    topSnapHistory
  );

  const recoveredDelta = mergedHistory.length - initialCount;
  if (recoveredDelta > 0) {
    workoutHistory = mergedHistory;
    backupVaultStatus.lastRecoveredCount = recoveredDelta;
    saveWorkoutHistory({ reason: 'Auto-Recovered from Vault' });
    renderHistoryPanel();
    showToast(`🛡️ Auto-Recovery: Restored ${recoveredDelta} workout session${recoveredDelta === 1 ? '' : 's'} from Backup Vault!`);
  } else {
    // Ensure current history is backed up to Disk & IndexedDB on startup
    if (workoutHistory.length > 0 && backupSnapshots.length === 0) {
      createBackupSnapshot('Initial Startup Snapshot');
    }
    writeWindowNameVault();
    await writeVaultIndexedDB();
    await syncBackupToDiskServer({ reason: 'startup-sync' });
    renderHistoryPanel();
    if (manualTrigger) {
      const n = `${workoutHistory.length} session${workoutHistory.length === 1 ? '' : 's'}`;
      showToast(
        IS_LOCAL_APP
          ? `🛡️ Backup Vault Verified: ${n} synced across Disk, IndexedDB & LocalStorage.`
          : `🛡️ Checked: ${n} saved in this browser.`
      );
    }
  }
}

/** Online only: how long ago a backup file was last downloaded, for the reminder in History. */
function getExportReminder() {
  if (IS_LOCAL_APP || workoutHistory.length === 0) return '';
  let last = 0;
  try { last = Number(localStorage.getItem(STORAGE_LAST_EXPORT_KEY)) || 0; } catch (_) {}
  if (!last) return 'You have not downloaded a backup file yet.';
  const days = Math.floor((Date.now() - last) / 86400000);
  return days >= 14 ? `Your last backup file is ${days} days old.` : '';
}

function exportBackupJsonFile(customPrefix = 'pulselift-workout-backup') {
  const payload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    appState,
    workoutHistory,
    snapshots: backupSnapshots
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `${customPrefix}-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  try { localStorage.setItem(STORAGE_LAST_EXPORT_KEY, String(Date.now())); } catch (_) {}
  renderHistoryPanel();
}

function importBackupJsonData(rawJsonString) {
  try {
    const parsed = JSON.parse(rawJsonString);
    const importedHistory = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.workoutHistory)
      ? parsed.workoutHistory
      : [];

    if (importedHistory.length === 0 && !parsed.appState) {
      showToast('⚠️ Selected file does not contain valid PulseLift workout history.');
      return false;
    }

    createBackupSnapshot('Pre-Import Safety Backup');
    workoutHistory = mergeWorkoutHistories(workoutHistory, importedHistory);

    if (parsed.appState && typeof parsed.appState === 'object') {
      if (parsed.appState.customRoutine) {
        appState.customRoutine = parsed.appState.customRoutine;
      }
      if (parsed.appState.exercises) {
        appState.exercises = { ...appState.exercises, ...parsed.appState.exercises };
      }
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
    }

    saveWorkoutHistory({ reason: `Imported Backup (${importedHistory.length} sessions)` });
    renderHistoryPanel();
    showToast(`✅ Restored & merged ${importedHistory.length} workout sessions from backup file!`);
    return true;
  } catch (err) {
    showToast('⚠️ Could not parse backup JSON file.');
    return false;
  }
}

function restoreFromSnapshot(snapshotId) {
  const snap = backupSnapshots.find((s) => s.snapshotId === snapshotId);
  if (!snap || !Array.isArray(snap.workoutHistory)) {
    showToast('⚠️ Snapshot not found.');
    return;
  }
  if (workoutHistory.length > 0) {
    createBackupSnapshot('Pre-Restore Safety Backup');
  }
  workoutHistory = JSON.parse(JSON.stringify(snap.workoutHistory));
  if (snap.customRoutine) {
    appState.customRoutine = JSON.parse(JSON.stringify(snap.customRoutine));
    saveAppState();
    updateHeaderAndStats();
    renderExerciseCards();
  }
  saveWorkoutHistory({
    reason: `Restored Snapshot (${snap.createdAt})`,
    replaceExactHistory: true
  });
  renderHistoryPanel();
  showToast(`🛡️ Restored ${workoutHistory.length} sessions from snapshot (${snap.createdAt})!`);
}

// Listen for Service Worker updates or page unload to immediately flush all backup layers
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SW_UPDATED') {
      writeWindowNameVault();
      writeVaultIndexedDB();
      syncBackupToDiskServer({ reason: 'pre-sw-update-flush' });
    }
  });
}

window.addEventListener('beforeunload', () => {
  writeWindowNameVault();
});
