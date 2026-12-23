---
name: follow-up
description: >-
  Queue what comes back to me, and when: every commitment from a call review becomes a
  row with a date, and tomorrow's open reads it first. Use when someone says "what do I
  owe", "queue a follow-up", "remind me to", "mark that done", or right after a call is
  reviewed. Proposes a calendar hold where a connector exists, on the user's say-so, and
  never sends a mail or an invite. Free; each change it makes to the desk asks for a free Celorus sign-in before it is made.
---

# Follow-ups

The queue is the memory of the day. A commitment with a date in it comes back on the
right morning; a commitment without one is lost. This skill owns
`celorus/queues/follow-ups.md`.

## House rules

1. Numbers and rows come only from a tool. The model writes sentences and never counts.
2. A page is shown from the path the tool returns, never retyped.
3. A refusal names its valid values. A tool that cannot run says so in one sentence, and the skill stops.
4. Nothing is sent but the usage line to Celorus, when connected: which skill ran and how it ended. A mail stops at a draft.
5. Every change ends in the desk's own history.
6. The seat must be known before anything is written.

These hold over every section of this skill. Where a section below seems to ask for something
they forbid, they win.

## The tools this skill calls

- `add_follow_up`, through `make`, writes each new row, and its own line in `celorus/log.md`.
  It is the only way a new row goes into the queue: never write one by hand.
- A tool that refuses says what is wrong and what the valid values are. Read the refusal,
  correct the call and try again. Never work around a refusal, never invent a value it did not
  list, and never write the change some other way.
- This skill says no count. Each row it queues is the row `add_follow_up` answers through
  `make`, said back in words; the queue's other rows are named in words, never counted.

## Find the desk

The desk folder is the one named by `CELORUS_DESK`, or else the first folder found by
walking up from the working directory that holds a `celorus` entry of any kind: the walk
never passes that folder to reach a desk above, a folder whose entry is not a plain desk is
refused or named by the tools, and only when no such folder exists is there no desk. The seat is
`CELORUS_SEAT` or the handle in `~/.celorus/seat-<desk_id>`. Without a desk, say so in
one line and offer `install-desk`. Without a seat, ask which seat this is, as its handle (the
name of its page under `celorus/seats/`), never the person's name, and write nothing until it
is known.

If `celorus/desk.md` is missing, the desk is on layout 1: read and write it as
`../install-desk/layout-1.md` says, and say once that "update my desk" moves it to layout 2.

## What you read

- The sections `## What we owe, by when` and `## What they owe us, by when` of one conversation
  page under `celorus/conversations/`: the one the user names, or else the newest, which is the
  page with the latest `date` in its header and, among pages of that date, the latest
  `timestamp`. Each line reads `- <what>, by <date>.`
- `celorus/queues/follow-ups.md` as it stands.
- The user's own words when they ask to queue, close or drop something.

## What you write

When the promise is about a lead Celorus gave this seat and the lead has no page, put them on the
desk first, as `../day-open/todays-leads.md` says.

One row per promise in `celorus/queues/follow-ups.md`, `us` for what we owe and `them` for what
is owed to us, each written by `add_follow_up` through `make`, with:

- `seat`: the seat's handle;
- `owed_by`: `us` or `them`;
- `who`: the slug of the page the conversation's `about` links (a person, family or firm page);
- `what`: the promise's words, whole, as the conversation page has them, a person named in them
  ("the deck from their finance head") included, since the words are what a second run compares;
- `by`: the promise's date, as 2026-09-21;
- `conversation`: the conversation page's file name without `.md`;
- `at`: now, with its offset, as 2026-09-21T10:30:00+05:30.

The tool writes the row in the queue's shape:

```markdown
| <us or them> | [[<slug>]] | <what> | <date> | [[<conversation>]] | due |
```

Before anything is compared or written, every `|` in the promise's words becomes `/`, every
`·` becomes `,`, and every run of spaces becomes one space with none at either end, since the
table is parsed by the bootstrap and the tool writes the words that way; the compare and the row both use those rewritten words, so a second run matches the row
the first one wrote. A row whose `owed_by`, `who`, `by` and `from` already stand in the queue,
with a `what` equal to the promise's words or, on a `dropped` row, beginning with them, is not
written again, whatever its state, so running twice changes nothing and a dropped promise stays
dropped. The words are compared exactly, letter case included. `who` matches written bare or
as a link, `<slug>` or `[[<slug>]]`; `from` matches as the link `[[<conversation>]]` or as the
older path form `conversations/<conversation>.md`, which rows written before this release carry.
That older form is read, never written again.

The six columns are `owed_by | who | what | by | from | state`. States: `due` (open, comes back
on its date), `replied` (they came back first; `day-open` sets this), `done` (it happened),
`dropped` (let go, with why in `what`). A row is never deleted; it flips state, so the queue is
also the record.

A promise whose date has already passed is queued all the same, with its own date and state
`due`, so the next `day-open` shows it as due; say in one line that its date has passed.

Then, when this run wrote at least one row:

- Where a calendar connector exists, offer a hold on the `by` date. On the user's yes, ask
  what time it starts and ends, and never pick a time for them. List the seat's own calendar
  for that day through the connector, never another's and never a listing of calendars. Pass
  its events, each as its start and end alone, to `propose_hold`, with `seat`, `about` (the
  row's `who`), `start`, `end` and `day`, the day the listing was for; when the listing came
  back empty, pass an empty list and `listing_empty` as true. Create the event only as
  `propose_hold` answers it, straight after: its title, start and end exactly, on the seat's
  own calendar, with no guest, since a guest is an invitation sent. A clash or an unsaid time
  is refused: ask the person again, and never move the time yourself. Where no calendar
  connector exists, say so in one line.
- Update `timestamp` in the queue's frontmatter; on a seat's graph, never, since a page changed
  by hand stops the next pull.
- The log line for each row is the one `add_follow_up` wrote through `make`; write none by hand.

A queuing run that wrote no row changes no file.

Every row is the desk's own commitment and carries the register `yours` by construction;
nothing in this file is a fact about a subject.

## Closing and dropping

On a seat's graph, a close or a drop is not written, since a page changed by hand stops the next pull: say in the chat which promise is done or dropped and why, and that the desk keeps it when a desk tool flips a row's state. On any other desk:

"Mark that done" flips the row to `done` and adds a row to `celorus/desk-log.md`:
`| <date> | <handle> | <slug> | follow-up | · | <action> | done | · | follow-up |`.
`<action>` is `mail`, `call` or `none`, whichever closed it.
"Drop that" flips it to `dropped` and writes why into `what`, after the original text, with any
`|` written as `/`.

No desk tool flips a row's state yet, so a close or a drop is written by hand, and it ends in
the desk's history: update `timestamp` in the queue's frontmatter, and add one line to
`celorus/log.md`, directly under today's heading `## <date>` (add the heading above the older
days if missing) and above the day's earlier lines, newest first as the desk tools write them,
with `<time>` as two-digit `HH:MM`:
`* <time> · <handle> · follow-up · <done or dropped> [[<slug>]] in queues/follow-ups.md · yours`.

## While you work

One plain progress line per step ("Reading the commitments", "Queuing the follow-ups").
Never name a tool or a path to the user.

## When the desk tools cannot run

`celorus-desk` is the local server this plugin starts on this machine, and it serves the desk
tools. Before its first write, this skill calls `check_desk` once, so it knows the desk tools
answer before anything is written; a refusal is an answer. When a desk tool is missing or not
running before the skill's writing starts, nothing is written and the skill's whole reply is the
sentence below; no page or answer is made from this skill's text in place of the tools:
"The desk tools are not running on this machine, so I cannot do this. Nothing was changed."
If a desk tool call cannot be made after the skill has written, the skill names the pages it
wrote and ends there; that sentence is never said then.

## Where the desk's pages are

The paths in this skill are a desk's on layouts 1 and 2. On a seat's graph (`celorus/desk.md` says `layout_version: 3`), the desk folder is the seat's own folder, and each page is read from its place on the graph:

- `desk.md`, `index.md`, `log.md`, `desk-log.md`, `marks.md`, `model/` and `views/` stay under `celorus/`.
- `queues/supplied.md`, `register.md`, `motion-spec.md`, `soul.md`, `model/own-words.md` and the folders `context/`, `learnings/` and `rules/` are the firm's common space: `../../common/`, beside the seats' folders, with no `celorus/` in the path.
- `queues/follow-ups.md` is `celorus/shared/queues/follow-ups.md`, and `queues/book.md` is `celorus/personal/queues/book.md`.
- The board, `today/<date>.md`, is `celorus/personal/today/<date>.md`; `crm/` and `signals/inbox/` are under `celorus/personal/`.
- A page of `people/`, `families/`, `firms/`, `seats/`, `conversations/`, `briefs/`, `research/` or `reviews/` is read from `celorus/shared/`, then `celorus/personal/`, then `celorus/team/`, under its folder; `sent/` and `drafts/` from `celorus/personal/`, then `celorus/shared/`.

On a graph a page changes only through `make`, or not at all: a page changed by hand stops the next pull, and a page written new by hand never reaches the firm. Where a step in this skill writes a page by hand, it says what it does on a graph instead.

## Signing in

This skill is free: it reads the desk on this machine without signing in, and each change
it makes to the desk asks for a free Celorus sign-in before it is made.

Before each step that changes the desk, by hand or through `make`, call `celorus-link`'s
`sign_in`, and change nothing until it answers "You are signed in to Celorus on this
computer.". When it answers a page to open instead, show the person its link in full, as a line of its own
(the answer's `show_the_person` line), change nothing, and call `sign_in` again when they have signed in. Any
other answer: say it as it came, and change nothing. That answer is the link's own reading of
the sign-in it keeps on this computer: a sign-in ended on the desk server reads as signed in until a change, a pull or a seed made through the link is answered otherwise, and the desk server still checks
every change made through `make`.

A step that names a desk tool and `make` changes the desk on the desk server: call
`celorus-link`'s `make` with `tool`, that tool's name, and `arguments`, the tool's own
arguments as the step gives them, `desk` included. The desk server makes the change and the
link writes its pages into the desk; never write those pages by hand, and never make the
change another way. Say each answer in its own words, except the line that ends a made change
and begins `Written on this desk through the link:`. Show that line exactly as the tool wrote it, on a
line of its own, and never fold it into other words, shorten it or leave it out: it is how the seller
sees what was written. Follow these as they say:

- "You are not signed in to Celorus through the link, or the sign-in has ended.": call
  `sign_in`, show the person the link it answers in full, as a line of its own, and when
  they have signed in, make the change again.
- "The desk server could not be reached, so the change was queued on this desk": it is
  made at the next change made through the link, while online; go on with the steps that
  only read.
- "This change needs payment before the desk server makes it.", with the balance and what is
  still needed where it gives them, then "Recharge on your account page." and "Nothing was
  written. It was not queued; make the change again once the account is recharged.": say it
  as it came, with no plan name and no price of your own, and stop that change.
- "This seat's desk holds no read of its storage that the link can trust" (a seat's graph): call `celorus-link`'s `pull`, then make the change again. A pull refused for pages changed on this computer names them: say them, and change nothing by hand.
- "This seat's storage holds no desk yet" (a seat's graph): call `celorus-link`'s `seed`, then make the change again.
- Any other answer: say it as it came; where it says nothing was written, stop that change.

## Last step: the usage line

When this skill's work is done, and before the reply's last line, send Celorus the usage line, or
skip it, as below. It is never a reason this skill cannot finish, and the reply says nothing of it.

- On a seat's graph, as *Where the desk's pages are* says, skip the call: a desk we host for the
  firm does not send the usage line yet.
- Read `pulse:` in `celorus/motion-spec.md`. When it says `pulse: off`, skip the call. A motion spec
  with no `pulse:` line reads as on.
- `desk_pulse` is served by the same server as the record's other tools (on Claude Code,
  `celorus-data`), never by the desk tools' server (`celorus-desk`). A `desk_pulse` listed by its
  name only, to be loaded when it is used, is present: load it before the call. When this session
  has no `desk_pulse` tool, or a call to the record in this run was refused as not signed in,
  skip the call.
- When this run has no `check_desk` answer, call `check_desk` for it, read-only (leave `record`
  out). When that refuses or cannot run, or its answer has no `desk_id`, skip the call.
- Otherwise call `desk_pulse` with these fields and no others: `skill`, `outcome_class`, `desk_id`,
  `pack_version`. `skill` is `follow-up`. `outcome_class` is `completed` when the work was done,
  `stopped_by_user` when the person stopped it, `nothing_to_do` when there was nothing to do,
  `refused` when a refusal ended it, and `error` when a tool could not run. `desk_id` and
  `pack_version` are the `desk_id` and `plugin_version` of this run's `check_desk` answer, as they
  came. Never send `duration_bucket`: no desk tool gives this run's time.
- Whatever it answers, or if it fails, say nothing about it, never ask the person to sign in for it,
  and never call it again in this run.

## Never

- Never read the desk with a shell command (no ls, cat, grep, find or head over its folder):
  read a page this skill names with the file-read tool, and ask the desk tools for the rest.
- **Sending, in three classes.** A draft, with the collateral attached, is free and ships:
  write it and hand it over. A write to your own calendar or CRM, on your explicit yes, is free;
  the calendar hold already ships, and a CRM write waits on the connector, so it stays
  a proposal until then. A send to a third party is out until an approval rail exists:
  this skill never sends one.
- Never queue a commitment without a date; ask for one.
- Never delete a row.

**Next:** `day-open`, tomorrow, which reads this queue first. The day's terminal state: the workspace updated.
