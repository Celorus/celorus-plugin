---
name: install-desk
description: >-
  Set up a Celorus desk: the workspace folder the workday skills read and write. Use
  when someone says "set up my desk", "install the desk", "create my Celorus workspace",
  "check my desk setup" or "refresh my desk setup", or when any workday skill finds no
  desk. Two modes: a single seat (one answer, after a free Celorus sign-in) and a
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
4. No mail, message or invite is sent: a mail stops at a draft. When connected, Celorus gets only what a step here asks of it: the pages and words of a change, a name to look up, and the copy of the desk for the person's own drive if they connected one.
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
- **On a seat's graph** (`celorus/desk.md` says `layout_version: 3`), the desk was made by its conversion or on the set-up page, and came to this computer by the link's `pull`, never by this skill: set nothing up and update nothing. "Check my desk setup" there reads `celorus/desk.md` only, and says the rest is the desk server's.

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
- `not_pulled` with `no_desk`: their drive may hold the copy of a desk from another computer. In
  seat mode send the one message ("Seat mode", below); in desk mode ask only for the folder. When
  they say they have a desk already and it is on this computer, say what `not_connected`, next, says
  to that, and set nothing up. On a name, a yes or a folder, and when their desk is on another
  computer or they are not sure, call `celorus-link`'s `save` before anything is made, with
  `new_folder`, that folder's full path, and go by its answer:
  - `brought`: say its words and the folder, and end as below.
  - `none`: no desk is saved there. Make the desk at once in that folder, and never send the one
    message twice; in desk mode, go on below. Only when they said they have a desk on another
    computer, or are not sure, say instead: "Then nothing was set up here yet. Your drive is
    connected, but no desk is saved there. Go to the other computer, update the Celorus plugin,
    sign in with this same Celorus account, and say 'Milan, open my day'. Then say 'set up my desk'
    here. If you would rather have a new desk, say so: the two won't be joined." and set nothing up;
    only when they then choose a new desk, make it.
  - "That folder already holds files": go by "The folder holds a desk already", below.
  - Any other answer: say the words it gives for the person, and set nothing up.
- `not_pulled` with `not_connected` (the seat has no storage connected): in seat mode, send the one
  message ("Seat mode", below). When they say they have a desk already and it is on
  this computer, say "Then open your AI in that desk's folder and say 'Milan, open my day' there.
  Nothing was set up here." and set nothing up. When it is on another computer, or they are not
  sure, say "Then nothing was set up here yet. Connect your drive on your
  Celorus dashboard, then say 'set up my desk' here again. If your desk was saved there, it comes to
  this computer. If it doesn't come, go to the other computer, update the Celorus plugin, sign in
  with this same Celorus account, and say 'Milan, open my day'. Then say 'set up my desk' here. If
  you would rather have a new desk, say so: the two won't be joined."
  and set nothing up; only when they then choose a new desk, make it. In desk mode, go on below.
- `not_pulled` with `not_basic`: the storage was not read, as this account or its firm is not active
  now. Say the answer's words, then go on as for `not_connected`, above, save for its words on a
  desk on another computer. Say instead: "Then nothing was set up here yet. Your desk can come to
  this computer once your account is active again. If you would rather have a new desk, say so: the
  two won't be joined."
- "The desk server could not be reached": say so and set nothing up. The desk may be in the
  storage already, so try again once online.
- `refused`, where the answer's words begin "The pull is for a seat's graph" (the answer has no
  `reason`, so the words are what tells it apart): the folder the AI is in holds a desk that is
  not a seat's graph. Say "Your desk is already on this computer.
  There is nothing more to set up: say 'Milan, open my day' to start." and set nothing up. Never say the answer's own words.
- Any other answer: say it as it came, and set nothing up.

**When the desk is on this computer.** The workday skills find the desk from the folder the AI
is opened in. Tell the person to open their AI in the desk's folder: in the Claude desktop app, a
new session in the Code tab with that folder chosen; in a terminal, go to that folder and start
`claude` or `codex` there. Then tell them the first thing to ask there: "Open my day".
In Codex, the desk works only in a chat that has the desk's folder open: say "In the ChatGPT app,
choose Codex, press Ctrl+O (on a Mac, Command+O), choose the folder, and start a new chat there."
Never have them paste the folder's path into another chat: mail is checked only in the open folder.
Nothing else is set up on this path, and `scaffold_desk` is never called.

## Seat mode: one message, one answer

Send one message, and ask nothing else. The folder is a new one, `Celorus` in their Documents
folder: take its full path from the folder this chat is in, and run no command to find it.

"I'll make your desk in a new folder: `<the full path>`. It opens with your meetings and clients
each morning. What's your first name, so the desk carries it? Tell me too if you want another
folder, if you mostly look for new people, or if you already have a Celorus desk, here or on
another computer."

Where you know their first name already, say it in place of the question, and ask "Shall I?".
Their name or their yes is the whole answer: make the desk. After `no_desk`, above, `save` comes
first. When they want another folder and name none, ask which, and their first name with it; say
that folder's full path as you make the desk there. Never ask where their book is, which systems they use, which address they send mail from (the
day asks it when it first reads mail) or how long research takes them.

## What you write (seat mode)

`scaffold_desk` writes the desk, and nothing is written by hand. It writes the four files in
`obsidian.md` byte for byte, with every file in `scaffold.md`. Only where the folder they named
holds `.obsidian` already, say first that Obsidian must be shut, and wait until the person says it
is: Obsidian rewrites its own settings when it closes.

Call `scaffold_desk`, with no `check_desk` before it for a new desk, with:

- `desk`: the desk folder's full path;
- `name`: "My desk", or the name the person gives it;
- `seats`: this seat first, as `handle` (their first name in small plain letters, `seat-1` with no
  name or no letter left), `role` (`rm`, or `rep` when they say they mostly look for new people) and
  `book_source` (`typed`). The `role` takes no other word: never offer or ask for a permission word;
- no `systems`: each is then written `still to connect`, and one the app has is read all the same.
  Write `none on this desk` only when they say the firm has no such system, and never guess it;
- `now`: the moment, in ISO 8601 with a `T` between the date and the time and the local
  offset (leave it out for this machine's clock);
- `sample`: `true`, so the desk opens with a made-up morning to show how a day looks (seat
  mode only; desk mode leaves it out). The tool writes it as `celorus/.sample/morning.md`: a
  sample firm, two leads and one meeting tomorrow, every line marked as a sample. No count,
  view or check of the desk reads it.

A refusal comes back as a sentence naming what is wrong, ending "Nothing was written.":
say it as it came and ask again for the one answer it names. Never try another folder, role
or value of your own, and never write the desk some other way.

**The folder holds a desk already.** When the refusal says the folder "already holds celorus", or
"already holds files", look for `celorus/index.md` in the folder named, then in the folder called
Celorus that it holds. The one that has it is the desk's folder. With neither, there is no desk: say
the refusal as it came and ask for another folder. With one, or when the refusal says the folder is
"inside another desk's folder", say none of its words and ask for no other folder. Say
"There is a Celorus desk in `<that desk's folder>` already.", end as "When the desk is on this
computer", above, says, and set nothing up. Only when they then ask for a second, new desk, ask which
folder, and say that the two won't be joined.

The tool writes every page of the scaffold with the answers filled in, the model pages, the
empty folders, the systems table and the set-up record at the end of `celorus/desk.md`, and
this machine's seat pointer. It writes the first line of `log.md` itself, under the heading
`## <date>`: `* <time> · <handle> · install-desk · wrote the scaffold · yours`. The register
label `yours` marks what came from the desk itself; nothing here came from the web or the
record.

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
   installed, say so and fall back to seat mode for this one seat.
2. Ask the operator for the folder and the desk's name, and for each seat only the handle and what
   they do in the day: finding new people (`rep`), or meetings and clients (`rm`). Call
   `scaffold_desk` once, with every seat (this machine's first), the rest as in seat mode, and
   `pack` and `pack_version` from the bundle. If the plugin holds the pack's starter rules, the call
   sets each out as a proposal in `celorus/learnings/` and lists them in the rulebook; tell
   the operator the desk accepts, rewrites or strikes each one there.
3. Write `motion-spec.md` from the bundle (its `charter_version` and `bundle_version`
   copied from the bundle); seed `register.md` with the Charter's signals, each with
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
deletes a page, and sends nothing but what `make` sends the desk server and the copy of the desk
that `save` sends the person's own drive. If a step stops, name the step and say the desk is as it was.

## Say at the end (set-up and refresh)

In seat mode, open the `todays-leads` skill first. Then say only this, in one message, in this order:

1. Where it is, in one line: "Your desk is ready, <first name>. It is in `<the full path>`." With
   no name known, start it "Your desk is ready."
2. Today's leads, as that skill says. Where this account has no access, say "This account has no
   access to Celorus's data." once, and go on.
3. Where `pull` answered `not_connected`, in place of a `save`: "To keep a copy of it in your own
   drive too, connect your drive on your Celorus dashboard, under Your AI agent."
4. The picture, once, as *The picture of the desk* below gives it.
5. How to open the desk from now on, as *When the desk is on this computer* says, ending with
   "There, say: Milan, open my day".

In desk mode, and on a refresh, from `scaffold_desk`'s answer, never from a count of your own:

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
- After a set-up, not a refresh, the picture, as *The picture of the desk* below gives it.

**The picture of the desk.** Say it in this one sentence, with no link and no command: "To see
your people, companies and calls as a picture, open the folder `celorus` inside your desk in
Obsidian, a free app, and choose its graph view, where the button 'Start timelapse animation'
plays how it grew; without Obsidian your desk works in full."

In desk mode, the operator's, then say that the rest of the setup is Celorus's to do, not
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
- After this skill's last change: call `celorus-link`'s `save` once, with `desk`. It copies the desk
  to the person's own drive. Say only the words it gives for the person.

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
- Never send anything but what the house rules name.

**Next:** `day-open`. When this skill is done the scaffold exists and `log.md` has its first line; or, for a desk the server keeps, the desk is on this computer and the person knows the folder to open their AI in.
