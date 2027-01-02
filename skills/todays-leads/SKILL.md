---
name: todays-leads
description: >-
  The new leads Celorus gave this seat today: show them, answer about any of them, or put
  them on the desk. Use when someone says "show me today's leads", "what leads did I get",
  "add today's leads to my desk", or when another Celorus skill names it. Not for "who do I
  call first" or the order of calls (`triage`), nor for opening the day (`day-open`).
---

# The leads we gave you

The leads Celorus gives a seat are read from the connection to our data, every time. A lead gets
a page on the desk the first time the person works on it, and not before.

Asked who to call first, or for the order or the list of today's calls: open the `triage` skill and
follow it. Asked to open the day, or what is new or due: `day-open`. Come here from either, go on.

## Read today's leads

Call `desk_pull` on `celorus-data` with `view` `leads` (load it first when it is listed by its name
only). Take the leads of the newest day in the answer (`placed_on`), in the order they came. For
each: the name, the company, the `stage`, what happened and when, and its `why_now` as the reason
to call. Where the answer gives no reason, say that none is known yet, and guess nothing. For the
older leads, say that they are in the full list and that you can open it if they ask. Give its link
only then.
Where a lead has replied and waits for an answer, a draft waits for the person's yes, or the day of
a reminder has come, the answer says so: say that before the rest, whatever day the lead came.
Give no lead a number, a rank or a reason of your own.

- **No `desk_pull` here, or it asks for a sign-in:** say "I'm opening the Celorus sign-in, so I can
  see today's leads.", and start it on the `celorus-data` connection. Do not ask first. Go on with
  the rest of the desk meanwhile.
- **Any other answer without leads:** say its `message` as it came.
- Never show the desk's own list as today's leads. A lead that also has a follow-up, a reply or a
  meeting due is said once.

## A question about one lead

Call `desk_pull` again with `lead`, that row's `lead` (on a page of the desk, the first `lead` its
header names, whatever the page is called now; with no `lead` there, the page's own name). Answer
from the brief it returns. Say a "Handle with care" line as a caution, never as the reason to call.
Whether and how to approach is the salesperson's call.

## Before work on a lead is written down

A call, a note, a follow-up, a brief, research, a first mail or an assignment about a lead that has
no page yet: first make `take_leads` through `make`, with `at`, the time now with its offset,
`seat`, the seat's handle, and `leads`, a list holding that row's `lead`. Do not ask first. Then do
the work on that lead's page: the page its answer names, in `taken` or in `already`. Say it in one
line, in a salesperson's words: "<the lead's name> is on your desk now, with today's call." When the page
was there `already`, say nothing of it. When it answers `notes`,
say each as it came. Refused with `not_served` or `no_access`, it goes by *When our server is older*
below. When it answers `maybe_kept`, or its `message` says it may or may not have been saved, the
lead may be on the desk already: call `celorus-link`'s `pull`, then make the same `take_leads`
again, which finds a page that is there. Make a page of your own only when that fails too and no
page on the desk is that person's. When it is refused with anything else, say its `message`. When `make` does not know
`take_leads`, say "Your Celorus plugin needs an update before I can keep this on your desk."

Whatever stopped it, a call, a note or a promise is never left out: make the page as the skill in
hand does for anyone else who has no page, from what the person told you, and write it there.

"Add today's leads to my desk" takes them all: through `make`, `take_leads` with up to 24 in one
call, then the next 24. Then say in one line that they are on the desk now, and give no number.

Never say a page's name, a tool's name or a lead's `lead` to the person.

## When our server is older

The plugin can reach a person a few hours before our server has the same change. Then a row has no
`lead`, or `make` answers `take_leads` with the refusal `not_served` or `no_access`. Say nothing of it, and none of
the refusal's words. Answer about that lead from its row and its `url`, with no second `desk_pull`.
Write a call, a note or a promise as the skill in hand does for anyone else who has no page. Asked
to add them all, say "I can't put them all on your desk yet. They are on your Celorus dashboard."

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
