# The leads we gave you

The leads Celorus gives a seat are read from the connection to our data, every time. A lead gets
a page on the desk the first time the person works on it, and not before.

## Read today's leads

Call `desk_pull` on `celorus-data` with `view` `leads` (load it first when it is listed by its name
only). Give each lead in the order it came: the name, the company, what happened and when, and its
`why_now` as the reason to call. Say how many more there are when the answer says so, with its
link. Give no lead a number, a rank or a reason of your own.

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
line, in a salesperson's words: "Asha Sample is on your desk now, with today's call." When the page
was there `already`, say nothing of it. When it answers `notes`,
say each as it came. Refused with `not_served`, it goes by *When our server is older* below. When it
is refused with anything else, say its `message` and carry on with what needs no page. When `make`
does not know `take_leads`, say "Your Celorus plugin needs an update before I can keep this on your
desk."

"Add today's leads to my desk" takes them all: through `make`, `take_leads` with up to 45 in one
call, then the next 45. Then say in one line that they are on the desk now, and give no number.

Never say a page's name, a tool's name or a lead's `lead` to the person.

## When our server is older

The plugin can reach a person a few hours before our server has the same change. Then a row has no
`lead`, or `make` answers `take_leads` with the refusal `not_served`. Say nothing of it, and none of
the refusal's words. Answer about that lead from its row and its `url`, with no second `desk_pull`.
Write a call, a note or a promise as the skill in hand does for anyone else who has no page. Asked
to add them all, say "I can't put them all on your desk yet. They are on your Celorus dashboard."
