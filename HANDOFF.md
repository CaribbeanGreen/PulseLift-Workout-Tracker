# Handoff: rebuild the workout tracker first

Written 30 November 2026, last updated 30 November 2026 after step 1.

## Next action

**Start step 2** (split `script.js`). Step 1 is done and pushed (commit `05a0edd`). No step 2 work has begun, and there are no uncommitted changes anywhere.

Branch: `feature/human-model` (never merge into `main` until the rebuild is finished and reviewed).

## Decision (30 November 2026)

**Priority changed.** Finish rebuilding the workout tracker itself before doing any more work on characters.

- **Now:** the tracker app (routine, plan builder, library, history, rest timer, backup), rebuilt on the new design and the new 3D engine, using only the **Human** model (the grey muscular figure).
- **Later:** the character selector and ZZZ characters, including making them realistic (custom styles per character, goofy animations, physics checks on the other 68 models). Leave that code in `prototype/proto.js` as it is: don't extend it, and don't delete it.

The background (v19 code, problems found, design goals) is in `docs/REPORT.md`. The prototype's history and how it works are in `TO-BE-CONTINUED.md`.

## Where things stand

| Part | State |
|---|---|
| Old tracker (root `index.html`, `script.js`, `style.css`, `anatomical3d.js`) | v19, working, unchanged apart from "Form guide" links (`FORM_GUIDES` in `script.js`) and the `sw.js` fix |
| Form guide (`prototype/`) | 8 exercises on the Human model, exercise list page, shared nav. Separate design from the tracker |
| GitHub clone `C:\Users\Administrator\GitHub\PulseLift-Workout-Tracker` | In sync with the working copy. Commit `05a0edd` (17 November work and this handoff) pushed on 30 November |

## Rebuild plan

Steps follow REPORT.md sections 2.6 and 3.4–3.6. Do them in order and check each one in the browser (desktop and a 375 px phone width) before starting the next.

1. **[DONE 30 Nov, `05a0edd`] Sync and safeguard.** `.gitignore` already covered `zzz/`. The snapshot's `source/` folder and the history screenshots stay local on purpose (personal data). Add `prototype/models/zzz/` and `prototype/models/zzz/_zips/` to `.gitignore` in the clone *first*, then copy the 17 November work across and commit it on `feature/human-model`.
2. **Split `script.js`** (278 KB) into modules: storage/backup, tracker, plan builder, library data, timer, history. Make no behaviour changes in this step, and confirm the backup still merges all four sources (localStorage, IndexedDB, `window.name`, `server.py` disk). Treat workout history as sacred: back up `workout-backup.json` before any test run.
3. **Move exercise data** (the 165 `makeEx(...)` entries) into a data file. Merge the guide's `prototype/exercises.js` data model into it so one exercise entry carries both the tracker fields and the form-guide fields.
4. **One design for the whole site.** Use the guide's dark studio look for the tracker, plan builder, library and history. Make it phone-first, and fix the sideways overflow (problem 2: the page lays out 974 px wide on a 390 px screen).
5. **Library paging** (problem 3): load exercises in pages or by filter, not all 165 at once.
6. **Swap the 3D viewer.** Replace `anatomical3d.js` cards and the 360° Studio with the Three.js Human from the prototype. Show one live viewer at a time, with still images on cards. Reuse the old pose builders through the two-bone IK.
7. **Exercise coverage.** Bring the core set up to 30–40 exercises with full form guides (the recommended scope; the user has not confirmed it yet). Add a face-down placement for push-ups and planks. Keep the joint rule: elbows and knees are never fully straight (about 20° of bend at minimum).
8. **Offline.** Vendor Three.js (and later ammo.js) locally, and update `sw.js` caching to match.

Each step is a separate commit on `feature/human-model`.

## Rules to keep

- Never commit or publish `prototype/models/zzz/`: the models are miHoYo's and cannot be redistributed.
- `workout-backup.json` and `backups/` are personal data and git-ignored. Opening the app rewrites `workout-backup.json`.
- Work in `D:\CODES\workout-tracker` (no git), test locally, then copy to the clone and commit. Never push to `main`.
- `sw.js` must keep skipping `/prototype/` (or whatever path the new 3D files use), or stale files get served.

## Open questions for the user

- Launch scope: a core 30–40 exercises first, or all 165?
- Should the rebuilt app replace the root files directly, or be built in a new folder and switched over at the end? Building in a new folder is safer, because the old tracker keeps working for daily logging.

## Running locally

```bash
python server.py 8765
```

App: `http://localhost:8765/`. Form guide: `http://localhost:8765/prototype/`.
