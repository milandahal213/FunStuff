# CarryOver — a to-do list that remembers

A single-file, offline to-do app. Open `index.html` in any browser; everything is
saved in that browser's `localStorage` (no account, no server).

## Features

- **Quick capture** — type a task, press Enter. It's in.
- **Statuses** — To do · Ongoing · Carry over · Done. Filter by any of them.
- **Scopes** — tag a task as a Day, Week, or Month goal.
- **Auto carry-over** — a task marked *Carry over* that you didn't finish is pulled
  forward to today the next time you open the app, so it never gets lost.
- **Custom colour categories** — rename, recolour, add or remove them (the **● Colors**
  button). Each task shows its category colour.
- **Dependency-chain linking** — click a task to open its editor and set
  *"must come after"* links. Pushing a task's date (or the **+1 day / +1 week**
  buttons) shifts everything linked after it by the same amount, so a chain
  moves cohesively — like a mini project timeline. The editor shows how many
  linked tasks a date change will move, lists what the task *unblocks*, and
  blocks links that would form a cycle. A ⛓ badge marks linked tasks.
- **Two views**
  - **List** — the day in focus up top, week and month goals below.
  - **Calendar** with **Day / Week / Month** toggle — the month grid has a
    density heat-map so busy days stand out; the week grid shows every task in
    full; the day view is a focused agenda. Click any task to edit or link it.
- **Backup** — Export writes a JSON file; Import restores it (handy for moving
  between devices, since data is per-browser).

## Data

One key: `funstuff.carryover.v1`. The Export file is the full state — categories
and tasks — as plain JSON.
