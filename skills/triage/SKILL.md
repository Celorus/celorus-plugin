---
name: triage
description: >-
  Order today's calls from the desk's queues: names supplied, follow-ups due, book
  moments. Use when someone says "who do I call first", "order my calls", "what's my
  list", "today's calls", or right after the day is opened. Every row carries its reason
  in words and its clock; rows the desk itself has stopped (a never-say line names the lead, or
  the desk's person said so) are listed last and never get a pitch, and a research care line
  only shows on its row.
  Free; each change it makes to the desk asks for a free Celorus sign-in before it is made.
---

# Today's calls

You turn the queues into one ordered list, and every row says why it is where it
is. A ranked output without its reasoning is a black box, and the desk will not act on a
black box.

## House rules

1. Numbers and rows come only from a tool. The model writes sentences and never counts.
2. A page is shown from the path the tool returns, never retyped.
3. A refusal names its valid values. A tool that cannot run says so in one sentence, and the skill stops.
4. Nothing is sent but the usage line to Celorus, when connected: which skill ran and how it ended. A mail stops at a draft.
5. Every change ends in the desk's own history.
6. The seat must be known before anything is written.

These hold over every section of this skill. Where a section below seems to ask for something
they forbid, they win.

## Words a person reads

What the person reads names where a line came from in two words: "from our data" or "from the web".
In your own words, never write or say record, filing, filings, register, ingested or loaded, whatever a tool's answer calls things. The key `record`, given to a tool or written as the source on a desk line, is not your own words: write it where a tool or a page shape asks for it.
A sentence a tool supplies is said as it was served. A company or a person our data does not cover is never a gap: say what the line rests on.

## The tools this skill calls

- `book_query`, for the book moments of families on the desk: `owner` the seat's handle,
  `event_within_days` `6`, the days back from the tool's own day (its `query.today`;
  never your own clock), and `liquidity_only` `false`, so a
  change of role or any other signal is read as well as a liquidity event. Its rows carry each
  family's signal and last touch. Pass it `systems` as below. `book_query`'s `holes` are said
  as `desk_count`'s are: each `why` as it came.
- `desk_count`, for the seat's own rows of the day, with the seat's handle as `seat` and the view
  its role is counted by (the `role` in `celorus/seats/<handle>.md`): `view` `rm` for a seat whose
  role is `rm`; `view` `brief` for a seat whose role is `desk-head`, and `team_rollup` for the
  team; `view` `rep` only for a seat whose role is `rep`, an SDR. The desk's install writes a
  seat's role as `rep` or `rm`; an older seat may carry `desk-head`, `operator` or `other`.
  `desk_count` has no view for an `operator` or `other` seat: for one, call no `desk_count`;
  work from `book_query` and the queues, and say no count for the seat.
- Pass `systems` only when a connector's rows already come in the desk's row shape, as the
  stand-in systems give them: each mail thread with its `seat`, `family` and `critical`, each
  message with its `from_seat`, each time in IST. Then pass them whole: never pick, drop, count
  or reorder a row yourself. Otherwise pass no `systems`, and say in one line that the connector
  was read but its rows are not counted. Never add, guess or convert a field to make a row fit:
  not a seat, a family, a `critical` flag, a `from_seat` or a time zone.
- Each answer's `holes` says why a part is not counted or not read, a connector not handed over
  or no family pages on the desk; say that `why` as it came.
- A tool that refuses says what is wrong and what the valid values are. Read the refusal,
  correct the call and try again. Never work around a refusal, never invent a value it did not
  list, and never write the change some other way.
- `desk_count` with `count` in place of `view` answers a part of the seat's day, for a seat of
  any role, `operator` and `other` among them. `count` `calls_for_today` answers the day's
  calls, already in order and already cut at the desk's cap. `count` `supplied_already_yours`
  answers the supplied names already yours: say it as the tool answers it, and where its
  `available` is `false`, say its `reason` as it came and nothing else from that answer. This
  skill writes the rows as answered and says no number of its own: it puts no row in order,
  makes no cut, moves no row between the lists, and writes no position number, only what the
  tool answered.

## Find the desk

The desk folder is the one named by `CELORUS_DESK`, or else the first folder found by
walking up from the working directory that holds a `celorus` entry of any kind: the walk
never passes that folder to reach a desk above, a folder whose entry is not a plain desk is
refused or named by the tools, and only when no such folder exists is there no desk. The seat is
`CELORUS_SEAT` or the handle in `~/.celorus/seat-<desk_id>`. Without a desk, say so in
one line and offer `install-desk`. Without a seat, ask which seat this is, as its handle (the
name of its page under `celorus/seats/`), never the person's name, and write nothing until it
is known. Without today's board, run `day-open` first.

If `celorus/desk.md` is missing, the desk is on layout 1: read and write it as
`../install-desk/layout-1.md` says, and say once that "update my desk" moves it to layout 2.

## What you read

- Today's leads, from the connection to our data, as `../day-open/todays-leads.md` says: they come
  after the follow-ups and replies due, in the order they came, each with its `why_now`.
- `celorus/queues/supplied.md`: rows in state `new`, `researched` or `contacted`. On a seat's graph,
  leave out a row an old nightly run made, its `list` `icp-record` and its `seat` `·`, unless the
  tool's answer holds it.
- `celorus/queues/follow-ups.md`: rows in state `due` (by today or earlier) or `replied`.
- `celorus/queues/book.md`: rows dated within the last week.
- `celorus/today/<date>.md`: the first three blocks, as written by `day-open`; on a seat's
  graph (`celorus/desk.md` says `layout_version: 3`), `celorus/personal/today/<date>.md`, as
  the overnight wrote it.
- Each lead's page under `people/`, `families/` or `firms/` where one exists: its
  `clock`, `last_touch` and the freshest dated line under "What just happened". A
  `readiness` score on an older page is a number no tool gave: never say it.
- `celorus/motion-spec.md`: the lead definition, the `clocks` and `cap_calls_per_day`.
- `celorus/crm/`: the export's name column, for the dedupe.
- A list the user describes as bought or scraped is never queued or ordered: say so in one
  line and leave its names off the day.

## The dedupe

A supplied name that also appears in the book (a row in `queues/book.md`, or a name in
the CRM export) is already the desk's. The desk tool leaves it off the list and names it
under `already_yours` of `calls_for_today`, with what matched. Mark the row of each name
there `already-yours` in `queues/supplied.md`, and name it on the board, in words and with no
number: "Already yours, so left off today's list: <each name>." On a seat's graph, mark
nothing, and name them in the chat in those words. This is the desk's own
feature: it never calls a client as if they were new.

A supplied name or a book moment whose lead has already been met is no call either. A meeting
held on or after the day the name was listed, or the moment happened, leaves the row off the
list and spends none of the day's cap. The tool names each under `met_already` of
`calls_for_today`, with the lead, the day of the meeting, and what put it on the day: the kind
and its date. Write them after the names already yours, under this line: "Met already; the next
step is a follow-up, if a follow-up is queued." Write each lead on a line of its own, naming every reason the tool lists for it, even
where the tool lists the lead under both kinds. Mark nothing for them in
`queues/supplied.md`. A follow-up or a reply after a meeting stays a call, and a meeting held
before the day a name was listed changes nothing. Where `holes` says a meeting row has no date that
can be read, say that sentence as it came: the lead stays on the list.

## The order

The order and the cut are the desk tool's. Call `desk_count` with `count` `calls_for_today`
and the seat's handle as `seat`, and no `view`. It answers the day's calls under `today`, in
order, the rows past the desk's cap under `later_today`, in order, and the handle-with-care
rows under `handle_with_care`. Write `today` from the top as it came, then today's leads. Below them write
`later_today`, under a line saying these rows are past the day's cap. Write
`handle_with_care` last: these are the rows the desk itself has stopped (a never-say line names
the lead, or the desk's person said so), each with its reason: no pitch, no draft, no opener, and
the row says what care means. A research care line never puts a row here.

Each row is a lead with every reason it has. Write the row from its fields and from nothing
else: the name from `title`; the clock from `clock`; what happened from `what_just_happened`
and from the rows under `follow_up`, `reply`, `supplied` and `book_moment`, every kind the
row carries; why it sits where it does from `order_why`; the source from `source`; the page
from `page_as_of`, or, where `no_page` is `true`, the words the row shape below gives a lead
with no page. Where `no_clock` or `clock_not_listed` holds words, say them as they came.

`order_rule` is the tool's sentence for how every row is placed: the day's order of clocks,
the order the kinds run in, the tiers, and the day. Write it as it came, on a line above
today's calls, and on no row. `order_why` is the tool's sentence for a row alone: its
clock and where that clock sits, its kind, a supplied name's tier, and the kind's day. Write it
as it came, word for word. Add no reason of your own to it and take none from it, and never say
why a row is in its place from anything else. Every row under `today`, `later_today`,
`handle_with_care` and `no_seat` carries it.

A lead the nightly placement put on the list for the firm's ideal client profile carries
`tier`, `icp_persona` and `icp_version`: its tier, the persona it was placed under by its
ordinal, and the profile's version. Write them after the source as the row shape below gives
them, the persona by its ordinal alone and never by a name. A row without them shows no tag
part. The tool leaves them off when the lead was given by hand or came before the profile, when
the placement withdrew it and a later row gave it again, when any of them is missing from both
its row and its page, and whenever the nightly removal check could no longer reach the lead's
row: for example,
the row holds an id that is not its page's, the row holds no id and a seat edited the page, the
row's cells no longer line up with the list's columns, or the desk keeps no common list.
Write the row without them, and never supply a tag yourself.
Inside each clock the tool puts follow-ups and replies ahead of the supplied names, the
supplied names by tier from the top tier down, the untagged after them, and each tier by date;
write the order as it came. A seat the lead was given to sees the tags only where the list's row
holds the lead's id and the lead's page has reached that seat's desk; elsewhere the seat sees the
row without them.

Where `research_care` holds a line, say it as it came, beside the row's reason, with its web
label, link and date, and say it comes from the pack's page, named by `research_care_page`. The
line does not move the row and does not stop the pitch: whether and how to approach is the
salesperson's call. A row is a handle-with-care row by its `clock` alone.

`cap_calls_per_day` in `motion-spec.md` is the desk's cap on a day's calls, and the tool makes
the cut there: `cap` is the cap it read. Where the desk sets no cap the tool can use, `cap`
is `null`, `later_today` is empty and `no_cut` holds a sentence: say that sentence as it
came and list every row, and no number is said for the cap.

The order of clocks is the desk's list of clocks in `motion-spec.md`. Where the tool cannot
read a list there, `no_clocks` holds a sentence: say that sentence as it came.

Where `no_seat` holds rows, write them after the rest, under a line saying these rows are
nobody's yet: no seat is named for them, so they are on no seat's day. Write each from its
fields as any other row. A row there whose clock is handle-with-care (the desk itself stopped
it) gets no pitch, no draft and no opener; a research care line on a row only shows.

## A desk with no leads

When the tool answers no row under `today`, `later_today`, `handle_with_care` or `no_seat`, and the
desk has no leads, say these lines as they are, in place of the list. The desk has no leads when
the supplied, follow-ups and book queues, read where this skill reads them, hold no row, no
lead's page sits under `people/`, `families/` or `firms/`, and the connection gave no lead today.

- "No calls today: your desk has no leads yet. To start:"
- "Draft your firm's profile: say "draft my firm's profile". Milan drafts the kinds of people
  your firm sells to and shows who in our data would match."
- "Add a lead you know: say "research" and their name. Milan writes their brief."

Give the firm-profile line only when the profile tools, whose names begin `icp_`, are among this
session's Celorus tools (a tool listed by its name only, to be loaded when it is used, is among
them); without them, give the research line alone. Where the
desk gave the assistant another name, say that name where these lines say Milan. Never fill the
empty day with a lead, a reply or a meeting of your own.

## Every row

```markdown
- **<Name>** · <clock in words> · <what happened, and when> · <why it is here: `order_why` as it came> · Source: <supplied-<list id> | book | follow-up | inbound> · <tier> · persona `icp_persona`, version `icp_version` · <no page yet; research first | page as of <date>>
```

Rows are in order from the top, one bullet each, with no position number. In the tag part,
`<tier>` is the row's `tier`, and `icp_persona` and `icp_version` stand for the row's values of
those fields, each written as it came. The tag part is there only for a row that carries all
of them; any other row goes straight from the source to the page. On a desk that is not a
seat's graph, the rows written into the board leave the tag part out: it is shown in the chat
only.

The reason and the place are words, never a score. A supplied name with no page reads "no page yet;
research first" and stays on the list: research is the first call's preparation.

## What you write

On a seat's graph (`celorus/desk.md` says `layout_version: 3`), this skill writes nothing: its
board and queues are written on the desk server, never by hand. Show today's calls in the chat,
each with its reason and its clock, and the names already yours below them, then the names met already, and say that on
this desk the order stays in this chat and is not kept on the board. On any other desk:

- The "Today's calls" block of `celorus/today/<date>.md`, replacing "Ordered by triage."
  and, below the list, the names already yours, then the names met already under their line.
  Write each header on the board as a line of its own, never in a row's shape: no bold field at its start and no `Source:` field.
- State changes in `celorus/queues/supplied.md`: `already-yours` from the dedupe;
  `researched` once a page exists.
- One line in `celorus/log.md`, directly under today's heading `## <date>` (add the heading
  above the older days if missing) and above the day's earlier lines, newest first as the desk
  tools write them, with `<time>` as two-digit `HH:MM`:
  `* <time> · <handle> · triage · wrote today/<date>.md (today's calls) · yours`.

No row in `desk-log.md`: the research row and the call row come from the skills that do
those things.

The register label on every line it writes is `yours`: the order is the desk's own reading
of its own queues.

## While you work

One plain progress line per step ("Reading the queues", "Checking the book for names
already yours", "Ordering today's calls"). Never name a tool or a path to the user.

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
  `pack_version`. `skill` is `triage`. `outcome_class` is `completed` when the work was done,
  `stopped_by_user` when the person stopped it, `nothing_to_do` when there was nothing to do,
  `refused` when a refusal ended it, and `error` when a tool could not run. `desk_id` and
  `pack_version` are the `desk_id` and `plugin_version` of this run's `check_desk` answer, as they
  came. Never send `duration_bucket`: no desk tool gives this run's time.
- Whatever it answers, or if it fails, say nothing about it, never ask the person to sign in for it,
  and never call it again in this run.

## Never

- Never read the desk with a shell command (no ls, cat, grep, find or head over its folder):
  read a page this skill names with the file-read tool, and ask the desk tools for the rest.
- Never invent a reason, an event or a date to justify a rank.
- Never present a handle-with-care row as a prospect or attach a pitch to it.
- Never skip the dedupe.
- Never send anything but the usage line, as *Last step: the usage line* says.

**Next:** `research-lead`, on the first row that has no page yet or whose page is older than its clock allows (a day for money in motion, a week for a reason to call, a month otherwise).
