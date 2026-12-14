# PulseLift — Workout Tracker

A 2-day full-body workout routine (Day A and Day B) as an installable web app.

- 3D anatomical models: drag to rotate 360°, hover or tap to highlight the target muscles
- Exercise library with form guides
- Weight and rep logging with workout history and total volume
- Rest timer with presets (compound, upper/lunges, long rest)
- Works offline and can be installed to the home screen (PWA)

Built with plain HTML, CSS and JavaScript, plus Three.js (included) for the 3D Human. No build step to run it.

## Run

Start the local server (Python 3, standard library only):

```bash
python server.py
```

Then go to `http://localhost:8765`. The server also saves your workout history to
`workout-backup.json` (with daily copies in `backups/`), so logs survive a cleared browser cache.
These files stay on your computer and are not committed.

Opening `index.html` directly still works, but without the disk backup.
