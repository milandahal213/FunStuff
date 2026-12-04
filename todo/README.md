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
  share one list, updating in the background. See **Sync setup** below.
- **Share with others** — one person hosts a free Supabase project and sends an
  **invite link**; everyone else just opens it and picks a passphrase. Each
  passphrase opens its own **private** list, so a family or a few friends can each
  keep their own to-dos on the same project without seeing each other's.
- **Backup** — Export writes a JSON file; Import restores it. Still handy offline
  or as a snapshot even when sync is on.

## Sync setup (optional)

Cross-device sync is off until you connect it.

### Host setup (do this once)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the snippet below, and **Run** it (the
   **☁ Sync** dialog's *Project settings → Copy SQL* has the same text):

   ```sql
   create table if not exists carryover_lists (
     id text primary key,
     data jsonb,
     updated_at timestamptz default now()
   );

   -- Lock the table: no direct access. The two functions below are the only way
   -- in, and each only touches the one list whose id you ask for — so no one can
   -- list or read anyone else's list, even though everyone shares the anon key.
   alter table carryover_lists enable row level security;
   drop policy if exists "carryover anon rw" on carryover_lists;
   revoke all on table carryover_lists from anon, authenticated;

   create or replace function get_list(p_id text)
     returns jsonb language sql security definer set search_path = public as $$
     select data from carryover_lists where id = p_id;
   $$;

   create or replace function put_list(p_id text, p_data jsonb)
     returns void language sql security definer set search_path = public as $$
     insert into carryover_lists (id, data, updated_at)
     values (p_id, p_data, now())
     on conflict (id) do update set data = excluded.data, updated_at = now();
   $$;

   revoke all on function get_list(text) from public;
   revoke all on function put_list(text, jsonb) from public;
   grant execute on function get_list(text) to anon;
   grant execute on function put_list(text, jsonb) to anon;
   ```

3. In **Project Settings → API Keys**, copy the **Project URL** and the project's
   **anon** (or **publishable**) key.
4. In CarryOver, click **☁ Sync**, open **Project settings**, paste the URL and
   key, pick a passphrase (and optional name), and **Connect**.

### Invite others (no setup for them)

Once connected, the **☁ Sync** dialog shows an **invite link** (*Copy invite
link*). Send it to whoever you want. When they open it, the project URL and key are
filled in automatically (they ride in the link's `#fragment`, which browsers never
send to a server and which is never stored in this repo) — they just pick their own
passphrase and name. Treat the link like a shared password: it lets someone *join*
your project, but not read a specific person's list without that person's
passphrase.

### How it works & privacy

Each list is one row, its id a hash of that person's passphrase. The app reads and
writes only through the `get_list` / `put_list` functions, which take an id — so
no one can enumerate or read another person's list even with the shared key. Edits
push up after a short pause; other devices pull every few seconds and on focus;
newest edit wins on conflict.

It is **private per passphrase but not end-to-end encrypted**: lists are stored as
plain JSON, so whoever owns the Supabase project can see every list in the
dashboard. Fine for a family/friends group; pick strong passphrases.

## Data

Local keys: `funstuff.carryover.v1` (the list) and `funstuff.carryover.sync.v1`
(your Supabase URL/key/passphrase, stored only on that device). The Export file is
the full state — categories and tasks — as plain JSON.
