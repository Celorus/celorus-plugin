"use strict";
// The day a page came to the desk, by its own words: the earliest day its header says it was
// placed, named or written, or a line of it was said or read. The link dates a page's file by it
// (link/lib/dates.js), and the week's new pages are counted by it (growth.js).

const DESKS_SINCE = "2026-09-01"; // the month the plugin could first set a desk up: no page is older
const DAY = /^\d{4}-\d\d-\d\d(?![\d-])/u;
const SOURCES = ["yours", "web"];

const isDay = (day) => {
  const at = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().startsWith(day);
};

// The days a line was said or read: the first one after its "yours" or "web". After "record" it is
// the day the record is of, and a day with no such word before it is only a fact the line tells.
function lineDays(line) {
  let said = false;
  const days = [];
  for (const part of line.split(" · ")) {
    if (SOURCES.includes(part)) said = true;
    else if (DAY.test(part)) {
      if (said) days.push(part.slice(0, 10));
      said = false;
    }
  }
  return days;
}

// Of a page's header, as the desk reader reads it, and its text: YYYY-MM-DD, or null for none.
function firstDay(head, text) {
  const { placed_on: placed, name_source: named, timestamp: written } = head || {};
  const stamps = [placed, named, written].map((value) => /^\d{4}-\d\d-\d\d/u.exec(typeof value === "string" ? value : "")?.[0] ?? "");
  const days = [...stamps, ...text.split("\n").flatMap(lineDays)].filter((day) => isDay(day) && day >= DESKS_SINCE);
  return days.sort()[0] ?? null;
}

module.exports = { firstDay, isDay };
