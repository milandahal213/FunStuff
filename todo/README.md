# CarryOver — a to-do list that remembers

A single-file, offline to-do app. Open `index.html` in any browser; everything is
saved in that browser's `localStorage` (no account, no server).

## Features

- **Quick capture** — type a task, press Enter. It's in. Don't worry about the
  date — you can move it later.
- **Reschedule anytime** — every task row shows its date as a button; click it to
  pick a new day and the task moves there (carrying its subtasks and anything
  linked after it along).
- **Statuses** — To do · Ongoing · Carry over · Done. Filter by any of them.
  A done task keeps its text fully legible — the filled checkmark is the only
  cue, no strikethrough.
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
- **Subtasks** — click a task to open it, then use the **Subtasks** box to type and
  add smaller pieces under it (or, from a small task, use *"make this a subtask of…"*
  to attach it to a parent). Moving the parent moves its subtasks with it. When a
  parent's subtasks fall on different days, the parent shows as a **bar spanning
  that whole range** across the calendar, so a multi-day effort reads at a glance.
- **Two views**
  - **List** — the day in focus up top, week and month goals below.
  - **Calendar** with **Day / Week / Month** toggle — the month grid has a
    density heat-map so busy days stand out; the week grid shows every task in
    full; the day view is a focused agenda. Click any task to edit or link it.
- **Cloud sync across devices** — the **☁ Sync** button connects the app to your
  own free [Supabase](https://supabase.com) project so your computer and phone
  share one list, updating in the background. Enter the same project URL, anon
  key, and passphrase on each device. See **Sync setup** below. Your keys stay in
  that device's browser; nothing is hard-coded in this repo.
- **Backup** — Export writes a JSON file; Import restores it. Still handy offline
  or as a snapshot even when sync is on.

## Sync setup (optional)

Cross-device sync is off until you connect it. One-time setup:

1. Create a free project at [supabase.com](https://supabase.com).
2. In the project, open **SQL Editor → New query**, paste the snippet below, and
   **Run** it (the **☁ Sync** dialog has a *Copy SQL* button with the same text):

   ```sql
   create table if not exists carryover_lists (
     id text primary key,
     data jsonb,
     updated_at timestamptz default now()
   );
   alter table carryover_lists enable row level security;
   drop policy if exists "carryover anon rw" on carryover_lists;
   create policy "carryover anon rw" on carryover_lists
     for all to anon using (true) with check (true);
   grant select, insert, update on table carryover_lists to anon;
   ```

   The last `grant` line matters: the policy decides *which rows* the `anon`
   role may touch, but the role still needs table-level privileges or every
   request fails with `permission denied for table carryover_lists`
   (HTTP 401, Postgres code `42501`). If you set up the table before this line
   existed, just run it on its own.

3. In **Project Settings → API**, copy the **Project URL** and the **anon public**
   key.
4. In CarryOver, click **☁ Sync**, paste the URL and anon key, choose a
   **passphrase**, and click **Connect**. Use the *same passphrase* on every
   device — it decides which shared list your devices load.

How it syncs: the whole list is saved as one row (keyed by a hash of your
passphrase). Edits push up after a short pause and other devices pull every few
seconds and when the tab regains focus; on a conflict the most recently edited
version wins. This is passphrase-gated, **not** end-to-end encrypted — anyone with
your URL, anon key, *and* passphrase could read the list, so pick a strong
passphrase.

## Data

Local key: `funstuff.carryover.v1` (the list) and `funstuff.carryover.sync.v1`
(your Supabase URL/key/passphrase, stored only on that device). The Export file is
the full state — categories and tasks — as plain JSON.
