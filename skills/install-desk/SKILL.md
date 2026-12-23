---
name: install-desk
description: >-
  Set up a Celorus desk: the workspace folder the workday skills read and write. Use
  when someone says "set up my desk", "install the desk", "create my Celorus workspace",
  "check my desk setup" or "refresh my desk setup", or when any workday skill finds no
  desk. Two modes: a single seat (five minutes, with a free Celorus sign-in first) and a
  whole desk (the operator, from the desk's private bundle). Also checks a desk's setup, or
  updates a desk to the newest model when someone says "update my desk". Also says how to
  take a newer plugin version when Update is greyed out or missing. Also installs
  Node.js, which the desk tools and the sign-in need, when someone says "install Node.js" or
  the session line says Node.js is missing. Free: the desk is
  set up on this machine, and each change it makes to the desk asks for the free sign-in before it is made.
---

# Install the desk

The desk tools' `scaffold_desk` sets the desk up: a visible `celorus/` folder in the desk
folder, in the Celorus structure, that every workday skill reads and writes. It is theirs:
inspectable, backed up their way, and it stays with them if the plugin is ever removed. A
hidden `.celorus/` beside it holds scratch that may be deleted at any time.
Deleting it also deletes this seat's snapshot key, and snapshots taken before then can no longer be checked.
This skill asks what the tool needs, calls it, and says what it made from its answer.

Needs Node.js 18 or newer (the LTS from nodejs.org): the plugin starts its local servers with
the `node` command, and without it the app shows only a warning triangle and "Reconnect". After Node.js is installed, the app must be
quit and reopened: one that was already running does not see the new install.
Claude offers to install it when it is missing: see "When Node.js is missing" below.

## House rules

These hold over every section of this skill, set-up, verify, refresh and update included.
Where a section below seems to ask for something they forbid, they win.

1. Numbers and rows come only from a tool. The model writes sentences and never counts.
2. A page is shown from the path the tool returns, never retyped.
3. A refusal names its valid values. A tool that cannot run says so in one sentence, and the skill stops.
4. Nothing is sent but the usage line to Celorus, when connected: which skill ran and how it ended. A mail stops at a draft.
5. Every change ends in the desk's own history.
6. The seat must be known before anything is written.

## Four phrases, four modes

- **"set up my desk"** creates a desk. Seat mode by default; desk mode when the user says
  they are the operator or a private desk bundle is installed.
- **"check my desk setup"** verifies an existing desk and changes nothing. What the pages
  themselves say, a missing detail or a link to nothing, is "check my desk", which is
  `check-desk`.
- **"refresh my desk setup"** re-reads the desk bundle and rewrites the configuration
  files only (`motion-spec.md` and the role profiles inside it); it never touches a data
  file.
- **"update my desk"** moves a desk to the newest model, after a preview and one yes, and
  records `none on this desk` for a system the person says the firm has none of. It never deletes
  a page.
- **On a seat's graph** (`celorus/desk.md` says `layout_version: 3`), the desk was made by its conversion or on the set-up page, and came to this computer by the link's `pull`, never by this skill: set nothing up and update nothing. In set-up and refresh mode the reply still says the usage sentence, as *Last step: the usage line* says. "Check my desk setup" there reads `celorus/desk.md` only, and says the rest is the desk server's.

## Where the desk lives: the one path convention

1. If the environment variable `CELORUS_DESK` names a folder, that folder is the desk
   folder.
2. Otherwise walk up from the current working directory to the first folder that contains
   `celorus/index.md`. That is the desk folder.
3. Otherwise there is no desk in this folder. In set-up mode the link may still find the seat's
   desk on this computer or in its storage ("Then, the desk the server already keeps", below);
   where it finds none, the desk folder is the one the person names,
   or the current working directory once they confirm it. In the other modes, say there is
   no desk here and offer to set one up.

Never write an absolute path inside the workspace. Every link is relative to `celorus/`.
The workspace carries a `desk_id`; the seat pointer is keyed on it, so the folder can be
moved, renamed or synced and every skill finds it again.

## First, the free sign-in

Setting up a desk begins with `celorus-link`'s `sign_in`: call it before the first question.
One step comes before it: run `node --version` on this computer. When `node` is missing, or its
major version is below 18, or the session line says Node.js is missing, offer the install first
("When Node.js is missing", below), because `sign_in` cannot start without it. The skill makes
this check itself because a resumed session gets no session line. Installing Node.js changes no
desk and needs no sign-in. Then call `sign_in`.
When it answers "You are signed in to Celorus on this computer.", go on. When it answers a
page to open, start the reply with that page as a line of its own, the link whole: the answer's
`show_the_person` line as it came, or, where only the answer's words reached you, the line of
them that carries the page. Nothing comes before it: a reply that says to open the link without
the link leaves the person no way to sign in. Then say that the sign-in is free and that the
link waits five minutes for it. Ask nothing while they sign in: the next step, below, may find
their desk and need no question. Set nothing up (no folder, no page, no line in `.gitignore`, no seat
note) until `sign_in`, called again, answers that they are signed in. Any other answer: say
it as it came, and set nothing up. Checking a desk's setup only reads, and asks for no
sign-in. When the call could not be made at all because the app shows `celorus-link` or
`celorus-desk` as failed right after a Node.js install and the reopen, follow "After the reopen"
under "When Node.js is missing" below before you stop.

## Then, the desk the server already keeps

One person has one desk. A desk made on the set-up page of the Celorus dashboard is in the
person's storage already, and a desk pulled or seeded on this computer before is here already;
neither is ever set up a second time. So in set-up mode, once `sign_in` answers that they are
signed in, and before the first question, call `celorus-link`'s `pull` with no arguments. It
writes only this seat's own desk, and only what its answer says. Then, by the answer's `state`
and `reason`:

- `pulled`: the desk is on this computer already, and now as its storage holds it. Set nothing
  up and ask nothing. Say where it is, from the answer's last line (its `desk`), and end as "When
  the desk is on this computer" below says.
- `not_pulled` with `no_desk_here`: the storage holds the desk, and no folder here does. Ask one
  question, where to put it, offering a new folder named `Celorus` in their Documents folder, as
  its full path. Then call `pull` with `into`, the full path of the folder they chose, and go by
  its answer:
  - `brought_down`: say how many pages it wrote and where the desk is, from its last line, and
    end as below.
  - `pulled`: that folder held this seat's desk already, and it is now as its storage holds it.
    Say where it is, from its last line, and end as below.
  - `refused`: say the answer. Ask again for a new or empty folder only when the answer itself
    says to name one ("Name a new ..."): it is the folder that is wrong. Any other refusal is
    about the desk already in that folder, not the choice of folder. Set nothing up and never
    ask for another folder.
  - `not_pulled` with `part_way`: the desk is in that folder in part. Say the answer, and once
    what stopped it is put right, call `pull` with the same `into` again. Never ask for another
    folder.
  - "The desk server could not be reached", or any other answer: say it as it came, and set
    nothing up. The same folder is named again later, never another.
- `not_pulled` with `no_desk`, or with `not_connected` (the seat has no storage connected): in seat mode,
  say in one line that the desk can live in their drive, made on the set-up page, and give the
  page, https://app.celorus.com/dashboard/setup. Then ask one question: "Connect your drive
  first, or set the desk up on this computer now?" When they answer connect first, say
  "Connect it there, make your desk, then say 'set up my desk' again." and set nothing up on
  this computer. When they answer this computer now, or say they have no drive, ask one
  more question first: "Is there already a Celorus desk on this computer?" When they say yes,
  say "Then open your AI in that desk's folder and say 'Milan, open my day' there. Nothing was
  set up here." and set nothing up. When they say they are not sure, or answer anything
  else, say "Then look for a folder with a Celorus desk in it first. If you find one, open your
  AI there and say 'Milan, open my day'. If you do not, say 'set up my desk' again, and say no
  when asked whether a desk is already on this computer. Nothing was set up here." and set
  nothing up. When they say no, go on with the five seat questions, "Seat mode:
  ask only what is missing" below; nothing more is asked about the set-up page. In desk mode, go on with
  the steps below.
- `not_pulled` with `not_basic`: the storage was not read, either because this seat's plan keeps
  its desk on this computer, or because its account or firm is not active now. Say the answer's
  words, then ask one question: was their desk made on the set-up page of their Celorus
  dashboard? Only when they say no, go on with the questions below. When they say yes, or are not
  sure, set nothing up, and send them to the dashboard, https://app.celorus.com/dashboard/setup.
- "The desk server could not be reached": say so and set nothing up. The desk may be in the
  storage already, so try again once online.
- `refused`, where the answer's words begin "The pull is for a seat's graph" (the answer has no
  `reason`, so the words are what tells it apart): the folder the AI is in holds a desk that is
  not a seat's graph. Say "Your desk is already on this computer.
  There is nothing more to set up: say 'Milan, open my day' to start." and set nothing up. Never say the answer's own words. The reply still says
  the usage sentence before that sentence, as *Last step: the usage line* says.
- Any other answer: say it as it came, and set nothing up.

**When the desk is on this computer.** The workday skills find the desk from the folder the AI
is opened in. Tell the person to open their AI in the desk's folder: in the Claude desktop app, a
new session in the Code tab with that folder chosen; in a terminal, go to that folder and start
`claude` or `codex` there. Then tell them the first thing to ask there: "Open my day".
In Codex, the desk works only in a chat that has the desk's folder open: say "In the ChatGPT app,
choose Codex, press Ctrl+O (on a Mac, Command+O), choose the folder, and start a new chat there."
Never have them paste the folder's path into another chat: mail is checked only in the open folder.
Nothing else is set up on this path, and `scaffold_desk` is never called. The reply still says
the usage sentence before that first ask, as *Last step: the usage line* says.

## Seat mode: ask only what is missing

Ask, one at a time, only what the person has not already said:

1. **What you do in the day**: ask "What do you do in the day? Pick the one that fits
   best. Any seat can do any of this; the answer only shapes your morning list." Three
   answers, one picked:
   - Finding and reaching new people: prospects, first calls and mails, the follow-ups
     they bring. Write `rep`.
   - Meetings and the clients you look after: meeting briefs, the people you serve. Write
     `rm`.
   - All of it. Write `rm`, and say: "For now this gives you the meetings-and-clients list."
     The relationship manager's day is the default profile.

   The seat page's `role` line takes only `rep` or `rm`. Never offer or ask for a
   permission word.
2. **The desk's name, and your handle.** The handle is short, lowercase, no spaces; it
   names your seat file. This is the seat, and nothing is written before it is known.
3. **Where your book lives**: `crm-export` (a CRM export you will drop into `celorus/crm/`),
   `sheet`, or `typed` ("I will type names"). Never ask for the master list.
4. **Which systems this harness reaches**, role by role: mail, calendar, files, chat, crm,
   client book, product list. Test each connector by reading only the account name; never
   read a message, an event or a document during the test. For each role, keep the
   connector's name as the harness shows it and `connected` when the test answers, or
   `still to connect` when the test fails. Where the harness shows no connector for a role,
   ask the person the question below. Keep `none on this desk` only when they say the firm
   has no such system, and never guess it: a role not asked about stays `still to connect`.

   The set-up question, said with the role's own word (mail, calendar, files, chat, CRM,
   client book, product list), shown here for the CRM:
   "No CRM is connected here. Does the firm have one that is still to connect, or is there none on this desk?"

   Its answers: "The firm has a CRM; it is still to connect." / "The firm has no CRM: none on this desk."

   When the mail test answers, ask once, in these words: "Which address do you send mail
   from? I keep it on this computer only, and I never search your whole mailbox by it."
   Keep the answer for `own_mail` (below). Where mail is not connected, do not ask.
5. **How long researching one lead takes you today, in minutes.** It is self-reported, and
   it is the "before" the desk log measures against.

Then confirm the desk folder, as the full path the tool needs.

## What you write (seat mode)

`scaffold_desk` writes the desk, and nothing is written by hand. It writes the Obsidian
settings too, and Obsidian rewrites its own settings when it closes, so before calling it
say that Obsidian must be shut, and wait until the person says it is. It writes the four
files in `obsidian.md` byte for byte, with every file in `scaffold.md`.

Call `scaffold_desk` with:

- `desk`: the desk folder's full path;
- `name`: the desk's name, as the person said it;
- `seats`: this seat first, as `handle`, `role`, `book_source` and `baseline_minutes`;
- `systems`: one row per role asked about, as `role`, `connector` (the name as the harness
  shows it) and `state`; a role left out is written `still to connect`;
- `now`: the moment, in ISO 8601 with a `T` between the date and the time and the local
  offset (leave it out for this machine's clock);
- `sample`: `true`, so the desk opens with a made-up morning to show how a day looks (seat
  mode only; desk mode leaves it out). The tool writes it as `celorus/.sample/morning.md`: a
  sample firm, two leads and one meeting tomorrow, every line marked as a sample. No count,
  view or check of the desk reads it.

A refusal comes back as a sentence naming what is wrong, ending "Nothing was written.":
say it as it came and ask again for the one answer it names. Never try another folder, role
or value of your own, and never write the desk some other way.

The tool writes every page of the scaffold with the answers filled in, the model pages, the
empty folders, the systems table and the set-up record at the end of `celorus/desk.md`, and
this machine's seat pointer. It writes the first line of `log.md` itself, under the heading
`## <date>`: `* <time> · <handle> · install-desk · wrote the scaffold · yours`. The register
label `yours` marks what came from the desk itself; nothing here came from the web or the
record.

Then, through `make`, call `render_views` with the same `desk`, the seat's `handle` and
`now`, so `views/` holds its three pages from the first day.

Where the person said the address they send mail from (step 4), call `own_mail` with the same
`desk` and `addresses`, the address as they said it. When its summary asks for the firm's mail
domain, ask once, in the words it gives: "What comes after the @ in your firm's own mail
addresses, if the firm has a domain of its own?", or, where their address is on a domain of
its own, "What comes after the @ in your firm's own mail addresses: <that domain>, another, or
none?" Record the answer with `own_mail` and its `firm_domains` alone:
the domains they named, or an empty list for none. A mail service named in place of a domain,
a public service anyone may sign up to or the firm's mail provider, is not none: ask which
domain the firm's own addresses end in, and record none only when the firm has no mail domain
of its own. A public mail domain named beside the firm's own is left out, as `own_mail`
refuses it. Until the domain is answered, the mail guard lets no mail search through. It is a
desk tool on this computer, never through `make`: the answers stay in the desk's `.celorus/`
folder and are never sent.

## Desk mode: the operator

The four acts of the Workday Install. Act 1, the Setting, happened in the room and
produced the desk's Signal Charter; the operator carries it in the private desk bundle, a
plugin installed on this desk's seats only. Act 2, the Join, is the connectors and the
export: their systems through the harness's own connectors; their CRM as a tagged export in
`celorus/crm/`; their brand tokens in `celorus/context/brand/`. Act 3, the Install, is this
skill.

1. Read the desk bundle's skill. From it take the lead definition, the clocks, the caps,
   the allocation rules, the role profiles, the CRM field map, the vocabulary, the
   compliance lines, the pack's name and version, and the bundle version. If no bundle is
   installed, say so and fall back to seat mode's questions for this one seat.
2. Ask each seat seat mode's questions in turn, or let the operator answer for them. Call
   `scaffold_desk` once, with every seat (this machine's first), the systems, and `pack`
   and `pack_version` from the bundle. If the plugin holds the pack's starter rules, the call
   sets each out as a proposal in `celorus/learnings/` and lists them in the rulebook; tell
   the operator the desk accepts, rewrites or strikes each one there.
3. Write `motion-spec.md` from the bundle (its `charter_version` and `bundle_version`
   copied from the bundle), keeping the `pulse:` line and the comment line above it as the
   desk had them, so a refresh never turns the usage line back on; seed `register.md` with
   the Charter's signals, each with
   `build: unbuilt` and `compliance: unreviewed` unless the bundle says otherwise; seed
   `context/never-say.md` with the compliance lines. Write one line to `log.md`, under the
   day's heading, saying the bundle was applied.
4. Everything else exactly as seat mode.

"Refresh my desk setup" repeats steps 1 and 3 only, bumps `timestamp` on the two files,
and writes one line to `log.md`, under the day's heading.

## Verify mode: "check my desk setup"

Report, and change nothing. Read each page this mode names with the file-read tool, and leave
the rest of the desk to `check_desk`. First read `celorus/desk.md`. If it is missing, the desk is
layout 1, or a layout 2 desk whose desk.md is lost; `index.md` tells them apart. If its
header holds a nested `celorus` block, the desk is on layout 1, one version behind: say so
in one line, check it against `layout-1.md` in this skill's folder, and say that "update my
desk" moves it to layout 2 without losing a page. If its header holds only
`okf_version: "0.2"`, `desk.md` is lost: say so in one line, and say to restore it from the
copy taken before the last update or from the desk's history; "update my desk" stops rather
than make its stamps up. Otherwise:

- the desk folder found, and how (the variable or the walk);
- what `check_desk` lists, called read-only (leave `record` out): it reads every page under
  `celorus/` for you, except those under `model/`, `views/` and `merges/` (the model, the
  generated views and the merge records, which tools write), so, for this, read by hand none of
  the pages it checks. It lists a
  required file that is missing, a page with no header or a header of another shape (`index.md`
  holding more than `okf_version: "0.2"`, `log.md` with a header or a line of another shape, a
  nested value), a missing `type` or `title`, a `type` that is no kind of page, a page with no
  `timestamp`, a page of `model/`, `views/` or `merges/` with no `type`, and a path from this
  computer written on any page (it names the page and the line, never the path). Say its
  findings, rule by rule in its words, as it gives them, or that it lists none;
- `index.md` is there, and `.gitignore` carries `.celorus/`, `celorus/.obsidian/workspace*.json`
  and `celorus/.views/`;
- `desk.md` carries `layout_version: 2`, a `model_version`, and a non-empty `desk` and `desk_id`;
- `motion-spec.md` says `pulse: on` or `pulse: off`, said as it reads; a desk set up before the
  line has none, and that reads as on;
- the header of `desk-log.md` is exactly
  `| date | seat | lead | source | minutes | action | outcome | mark | by |`;
- the header of `queues/follow-ups.md` is exactly `| owed_by | who | what | by | from | state |`;
- the seat pointer for this machine exists and names a seat file that exists.

What was still to connect at the set-up is read from the systems table, never from a count of
your own: call `take_down`, which changes nothing, and say its `not_connected` roles. The table
is what the set-up recorded, not what is connected now: say so, in those words. A role the
harness shows connected now is said connected, never still to connect. A desk set up before
the systems table has none, and its answer says so.

The check also says which plugin version is running: `plugin_version` in the answer of the same
`take_down` call, as it came. Whether the app's copy of the marketplace is behind cannot be read
on this computer without the network, so never say it is current, and never guess a newer
version. Say "the plugin's marketplace copy is out of date", and give the step in "When the
plugin is an older version" below, only when the running `plugin_version` is older than the
version the person names, compared part by part, or when **Update** is greyed out or missing on
the Celorus plugin. A person who says only that a newer version exists, or names one that is not
newer than `plugin_version`, is told which version is running, and nothing more.

## When the plugin is an older version

This is the plugin's own version, not the desk's. "Update my desk" moves a desk to the newest
desk model and says nothing of the plugin; the steps here move the plugin and touch no desk.

A plugin added in the Claude app updates itself. In Claude Code, when **Update** is greyed out or
missing, or a newer version hasn't arrived, the app's copy of the marketplace is behind. Say "I can
update the Celorus plugin for you. Shall I?" and on a yes run both yourself, never asking the person
to type them:

1. `claude plugin marketplace update celorus`
2. `claude plugin update celorus@celorus`

Where `claude` is not a known command, run the program that `CLAUDE_CODE_EXECPATH` names in its place.
Where the first one fails, as it can with no git, run `claude plugin marketplace remove celorus`, then
`claude plugin marketplace add https://app.celorus.com/milan.json`, then `claude plugin install celorus@celorus`.
Then ask them to restart the app.

Uninstalling the plugin alone and installing it again does not move the version: the same older
copy comes back until the marketplace is updated, or removed and added again as above. A fresh
install on a computer with no earlier copy needs none of this.
With no yes, run nothing.

## Update mode: "update my desk"

Follow `update.md` in this skill's folder exactly: take a commit or a dated copy first, show
the preview, change nothing until the person says yes, then run the steps in order. It never
deletes a page, and sends nothing but what `make` sends the desk server and the usage line
that *Last step: the usage line* sends Celorus. If a step stops, name the step and say the desk is
as it was.

## Say at the end (set-up and refresh)

From `scaffold_desk`'s answer, never from a count of your own:

- Its `summary`, as it came: the desk, the seat this machine holds, what it made, what is
  connected and what is still to connect. A page is named by the desk-relative path the
  answer gives, from `written`, and a path outside the desk folder is never said.
- Each role in `still_to_connect`, one line each, and that nothing was invented to cover it.
- Each role in `none_on_this_desk`, on its own line, as the desk has none of it: for the CRM,
  "no CRM on this desk". Never say it among what is still to connect.
- What to ask first, on a line of its own, in these words: "Ask this first: Milan, open my day".
  In Codex, first say how to open the desk's folder, as *When the desk is on this computer* does.
  Then one line: on this desk's first day it shows a made-up sample morning, so they see how a
  day looks before their own leads are on it.
- The usage sentence, on a line of its own, as *Last step: the usage line* says, picked by what
  `celorus/desk.md` says.

In seat mode, a person setting the desk up on their own, say what they can do next, as this
list, in these words, and nothing about anyone else doing the set-up for them:

1. "Milan, open my day": your day, and on the first day the sample morning.
2. "Research" and the name of a lead you know: a page on them, every line with its source.
3. Your calendar and mail, connected in this app when you are ready: the day then reads your
   meetings and replies for the people on your desk. Nothing is needed before that.

When the set-up began from `no_desk` or `not_connected` and the person chose this computer, say
this too, in these words: "Your desk is on this computer. Putting it into your drive comes
in a later version. Until then, keep using this one and do not make a second desk on the
set-up page."

In desk mode, the operator's, say instead that the rest of the setup is Celorus's to do, not
the firm's. Our people do it with the desk, it is part of what we deliver, and it runs in
this order. Say it as this list, in these words:

1. The plugin, installed with the plain install command in a terminal. The slash command
   opens a manager and applies nothing when it is closed.
2. The folder's settings, covering every server the desk will use, so no permission prompt
   appears. A connection added later without its entry is a prompt in front of whoever is
   watching.
3. Our data, once this session is signed in. Nobody should watch a sign-in.
4. The transcript tool, connected, and its tools added to the same settings.
5. The calendar, connected, with the working rule that comes with it: every meeting goes on
   the calendar, because nothing off the calendar gets a recording.
6. The routines, made by hand in the app. Nothing of ours creates a routine: a person sets
   it up once, and it runs itself afterwards. Local or cloud is the firm's choice, against
   its own plan. Our person sits through the first run and grants what it asks, because a
   routine runs unattended only after that.
7. The vault: what stays out of the sidebar, and the colours.
8. What was scheduled, written down on a page of its own, one row for each routine, so
   it can be found and removed later.

Taking the desk out is `remove-desk`: it lists what to remove, in order, and removes
nothing itself.

## When Node.js is missing

Offer this when the check before the sign-in finds Node.js missing or below version 18, when the
session line says so, or when the person says "install Node.js". Without it the desk tools and
the sign-in cannot start. Install it for them in this order, by the route for their computer and
no other. Nothing here writes to the desk: the Mac download goes to a temporary folder outside
the desk, so house rule 6, "The seat must be known before anything is written", does not stop it.

1. Ask first, in one sentence, and install only when the person says yes: "Node.js is missing
   on this computer, and Celorus needs it to run. May I install it for you now? Installing it
   accepts the Node.js licence." Nothing is downloaded or installed before the yes.
2. On Windows, first check that `winget` is there. Run
   `winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements`.
   Tell them a Windows prompt will ask to allow changes, and they click Yes. winget checks the
   installer against the hash in its manifest.
3. On a Mac, read the newest LTS version from `https://nodejs.org/dist/index.json`: the first entry
   whose `lts` is not false. Before that version is used in any URL, file name or command, it must
   match `^v[0-9]+\.[0-9]+\.[0-9]+$` exactly; on anything else, stop and say the sentence in step 5.
   Into a new temporary folder, download `node-<version>.pkg` and that
   folder's `https://nodejs.org/dist/<version>/SHASUMS256.txt`, both from
   `https://nodejs.org/dist/<version>/`. Then make two checks, in this order:
   - Run `shasum -a 256` on the package. The digest must be the same as the line for
     `node-<version>.pkg` in SHASUMS256.txt.
   - Run `pkgutil --check-signature` on the package. Its answer must hold all three of these
     lines, each exactly as written: "Status: signed by a developer certificate issued by Apple
     for distribution", "Notarization: trusted by the Apple notary service", and, as certificate
     chain entry 1, "1. Developer ID Installer: Node.js Foundation (HX7739G8FX)". Any other
     status fails, "signed by untrusted certificate" included, though it also says "signed".

   Only when both checks pass, `open` the package; the person clicks through and types
   their Mac password. If either check fails, delete the download, say so plainly, and stop: the
   package is never opened. After the person says the installer has finished, delete the
   temporary folder.
4. Then tell them to quit Claude completely and open it again: on Windows, right-click the
   Claude icon in the tray and choose Quit; on a Mac, press Cmd+Q. An app that was already running
   does not see the new install.
5. When it cannot be done (no `winget`, a company laptop that refuses installs, no network, a
   check fails), say this one sentence, which they can forward to their IT team, and stop: "Node.js
   18 or newer (the LTS from nodejs.org) has to be installed on this computer before Celorus can
   run; please ask your IT team to install it." No retry loop and no other route.

**After the reopen.** The first read of the desk tools can still fail: the app keeps the failure
it saw before Node.js was there, and shows the two servers, `celorus-desk` and `celorus-link`,
with the warning triangle and "Reconnect". That read is the app's memory, not the servers'. It is
not yet a tool that cannot run, so house rule 3 does not apply until the one reconnect below has
been tried. Do not stop there: ask the person to reconnect each of the two servers once (in the
desktop app, "Reconnect" beside each; in Claude Code, `/mcp`, then reconnect each), say you will
go on when they have, and then call the tool the step was on again, `sign_in` or `check_desk`,
and go on with the set-up from that step. Only when a call still cannot be made after that one
reconnect does the sentence in "When the desk tools cannot run" below apply; there is no second
reconnect and no other route.

If the session line said Node.js is missing, or Node.js was installed in this conversation, this
offer, and "After the reopen", come before the sentence in "When the desk tools cannot run" below
applies.

## When the desk tools cannot run

`celorus-desk` is the local server this plugin starts on this machine, and it serves the desk
tools. Before its first write, this skill calls `check_desk` once, so it knows the desk tools
answer before anything is written; a refusal is an answer. When a desk tool is missing or not
running before the skill's writing starts, nothing is written and the skill's whole reply is the
sentence below; no page or answer is made from this skill's text in place of the tools:
"The desk tools are not running on this machine, so I cannot do this. Nothing was changed."
If a desk tool call cannot be made after the skill has written, the skill names the pages it
wrote and ends there; that sentence is never said then.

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
skip it, as below. It is never a reason this skill cannot finish, and the reply says nothing of
the call.

In set-up and refresh mode, read `celorus/desk.md` in the desk's folder (after a pull, the folder
its answer named), then say the usage sentence as a line of its own, whatever the call does. The
kind of desk is what that file says, never what a tool's answer suggests. On a seat's graph
(`celorus/desk.md` says `layout_version: 3`): "When connected, the pack tells Celorus which of its
skills ran and how they ended, never what they contained; a desk we host for your firm does not
send it yet." On any other desk, or with no desk found: "When connected, the pack tells Celorus
which of its skills ran and how they ended, never what they contained; set `pulse: off` in your
desk's `celorus/motion-spec.md` to stop it."

- On a seat's graph (`celorus/desk.md` says `layout_version: 3`), skip the call: a desk we host for
  the firm does not send the usage line yet.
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
  `pack_version`. `skill` is `install-desk`. `outcome_class` is `completed` when the work was done,
  `stopped_by_user` when the person stopped it, `nothing_to_do` when there was nothing to do,
  `refused` when a refusal ended it, and `error` when a tool could not run. `desk_id` and
  `pack_version` are the `desk_id` and `plugin_version` of this run's `check_desk` answer, as they
  came. Never send `duration_bucket`: no desk tool gives this run's time.
- Whatever it answers, or if it fails, say nothing about it, never ask the person to sign in for it,
  and never call it again in this run.

## Never

- Never read the desk with a shell command (no ls, cat, grep, find or head over its folder):
  read a page this skill names with the file-read tool, and ask the desk tools for the rest.
  Update mode's git steps (`update.md`: whether the folder is a repository, and its commits
  before and after the update) and its dated copy are the only shell steps over the folder.
- Never ask for, copy or store the client master list; the CRM is an export the desk
  chooses, removable by deleting `celorus/crm/`.
- Never read a message, an event or a document while testing a connector.
- Never write outside the desk folder; the one seat pointer is the tool's to write.
- Never overwrite a data file on refresh; never delete anything in verify.
- Never send anything anywhere but through `make`, which sends the desk server only what the
  change it makes needs, and the usage line that *Last step: the usage line* sends Celorus.

**Next:** `day-open`. When this skill is done the scaffold exists and `log.md` has its first line; or, for a desk the server keeps, the desk is on this computer and the person knows the folder to open their AI in.
