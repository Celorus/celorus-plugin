"use strict";
// A page's creation date, the day Obsidian's graph plays it in: the time-lapse goes by nothing
// else. A page written over by a new file, as the link's own write and Claude's edit do, has the
// day of that write, so the page worked most looks like the newest.
//
// Only a Mac lets a program move the date: a last-changed time before the creation date takes that
// date back with it, and a later one leaves it there. Elsewhere nothing here does anything.

const fs = require("node:fs");
const path = require("node:path");
const { headOf } = require("../../engine/lib/desk.js");
const { firstDay } = require("../../engine/lib/firstday.js");

const MOVES = process.platform === "darwin";

// The middle of the page's first day (engine/lib/firstday.js) in this computer's time, null for none.
function dayOf(text) {
  const day = firstDay(headOf(text), text);
  return day === null ? null : Date.parse(`${day}T12:00:00`);
}

// The creation date a page of this text should have, where the file has `born`: the page's own
// first day when that is an earlier one.
function bornOn(text, born) {
  const day = dayOf(text);
  return day !== null && day < new Date(born).setHours(0, 0, 0, 0) ? day : born;
}

// The date for the new file `fd` that takes the place of `before` (its lstat, null for none), set
// before it does: the page's own, kept. Whatever goes wrong with a date, the page is written.
function keepDate(fd, rel, data, before) {
  if (!MOVES) return;
  try {
    const now = Date.now();
    const came = before === null ? now : before.birthtimeMs;
    const born = rel.endsWith(".md") ? bornOn(data.toString("utf8"), came) : came;
    if (born < now) move((at) => fs.futimesSync(fd, at, at), born, now);
  } catch {
    // the page is written all the same, with the date it has
  }
}

// The pages `texts` holds ([path under `root`, text]) put right where a hand's edit gave one a
// later date. The words and the last-changed time stay.
function putRight(root, texts) {
  if (!MOVES) return;
  for (const [rel, text] of texts) {
    if (!rel.endsWith(".md")) continue;
    const file = path.join(root, rel);
    try {
      const st = fs.lstatSync(file);
      const born = st.isFile() ? bornOn(text, st.birthtimeMs) : st.birthtimeMs;
      if (born < st.birthtimeMs) move((at) => fs.lutimesSync(file, st.atimeMs / 1000, at), born, st.mtimeMs);
    } catch {
      // a page gone meanwhile, or on a disk that refuses the date, keeps what it has
    }
  }
}

// The two steps, in milliseconds.
function move(set, born, changed) {
  set(born / 1000);
  set(changed / 1000);
}

module.exports = { dayOf, keepDate, putRight };
