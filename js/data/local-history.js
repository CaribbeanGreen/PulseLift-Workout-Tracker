/* The owner's first two logged sessions, used to start an empty history when the app runs on
   their own computer. This file is never put online: tools/build-site.mjs leaves it out. */
function getInitialTwoDaysHistory() {
  return [
    {
      id: 1792911800000,
      dayKey: 'dayB',
      dayTitle: 'Day B Full-Body Routine',
      isoDate: '2026-10-25',
      weekdayIdx: 6,
      timestamp: 'Oct 25, 03:03 PM',
      completedSets: 12,
      totalSets: 12,
      totalVolume: 1080,
      exercises: [
        {
          id: 'rdls',
          name: 'Romanian Deadlifts (RDLs)',
          sets: [
            { completed: true, weight: 20, reps: 10 },
            { completed: true, weight: 20, reps: 10 },
            { completed: true, weight: 20, reps: 10 }
          ]
        },
        {
          id: 'overhead-press',
          name: 'Dumbbell Overhead Press',
          sets: [
            { completed: true, weight: 12, reps: 10 },
            { completed: true, weight: 12, reps: 10 },
            { completed: true, weight: 12, reps: 10 }
          ]
        },
        {
          id: 'reverse-lunges',
          name: 'Dumbbell Reverse Lunges',
          sets: [
            { completed: true, weight: 14, reps: 10 },
            { completed: true, weight: 14, reps: 10 },
            { completed: true, weight: 14, reps: 10 }
          ]
        },
        {
          id: 'core-spinal-hang',
          name: "Child's Pose & Lat Traction (No Bar)",
          sets: [
            { completed: true, weight: 0, reps: 45 },
            { completed: true, weight: 0, reps: 45 },
            { completed: true, weight: 0, reps: 45 }
          ]
        }
      ]
    },
    {
      id: 1792858000000,
      dayKey: 'dayA',
      dayTitle: 'Day A Full-Body Routine',
      isoDate: '2026-10-24',
      weekdayIdx: 5,
      timestamp: 'Oct 24, 04:10 PM',
      completedSets: 12,
      totalSets: 12,
      totalVolume: 1548,
      exercises: [
        {
          id: 'goblet-squats',
          name: 'Goblet Squats',
          sets: [
            { completed: true, weight: 20, reps: 12 },
            { completed: true, weight: 20, reps: 12 },
            { completed: true, weight: 20, reps: 12 }
          ]
        },
        {
          id: 'floor-press',
          name: 'Dumbbell Floor Press',
          sets: [
            { completed: true, weight: 16, reps: 10 },
            { completed: true, weight: 16, reps: 10 },
            { completed: true, weight: 16, reps: 10 }
          ]
        },
        {
          id: 'bent-over-rows',
          name: 'Dumbbell Bent-Over Rows',
          sets: [
            { completed: true, weight: 16, reps: 10 },
            { completed: true, weight: 16, reps: 10 },
            { completed: true, weight: 16, reps: 10 }
          ]
        },
        {
          id: 'core-decompression',
          name: 'Core & Post-Workout Decompression',
          sets: [
            { completed: true, weight: 0, reps: 45 },
            { completed: true, weight: 0, reps: 45 },
            { completed: true, weight: 0, reps: 45 }
          ]
        }
      ]
    }
  ];
}
