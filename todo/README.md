# CarryOver — a to-do list that remembers

A single-file, offline to-do app. Open `index.html` in any browser; everything is
saved in that browser's `localStorage` (no account, no server).

## Features (v1 — core)

- **Quick capture** — type a task, press Enter. It's in.
- **Statuses** — To do · Ongoing · Carry over · Done. Filter by any of them.
- **Scopes** — tag a task as a Day, Week, or Month goal.
- **Auto carry-over** — a task marked *Carry over* that you didn't finish is pulled
  forward to today the next time you open the app, so it never gets lost.
- **Custom colour categories** — rename, recolour, add or remove them (the **● Colors**
  button). Each task shows its category colour.
- **Two views**
  - **List** — tasks for the current day/week/month, grouped by status.
  - **Calendar** — a month grid with a density heat-map so busy days stand out;
    click a day to see and edit its tasks.
- **Backup** — Export writes a JSON file; Import restores it (handy for moving
  between devices, since data is per-browser).

## Planned (pass 2)

- **Dependency links** — chain tasks so pushing one shifts everything after it,
  like a mini project timeline. The data model already reserves a `dependsOn`
  field for this.
- **Day and week calendar grids** (month is done).

## Data

One key: `funstuff.carryover.v1`. The Export file is the full state — categories
and tasks — as plain JSON.
