"use strict";
// How the desk grew, in one line, counted from its pages: the people, the companies and the calls it
// holds, and how many came in the last seven days. who-knows-whom.md opens with it and check_desk
// answers it, for a person who has no Obsidian or whose time-lapse shows no date.

const { addDays, dateLabel } = require("../render/words.js");
const { firstDay } = require("./firstday.js");

const COUNTED = [
  ["person", "person", "people"],
  ["firm", "company", "companies"],
  ["conversation", "call", "calls"],
];

// How many of each kind there are, and how many of them came in the last seven days.
function numbers(pages, day) {
  const before = addDays(day, -7);
  const fresh = pages.filter((page) => (firstDay(page.head, page.body) || before) > before);
  const of = (some) => Object.fromEntries(COUNTED.map(([type]) => [type, some.filter((page) => page.type === type).length]));
  return { all: of(pages), fresh: of(fresh) };
}

// Such numbers in words, a kind with none left out; null for none of the three.
function counted(some) {
  const said = COUNTED.map(([type, one, many]) => [some[type], one, many])
    .filter(([n]) => n)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  return said.length ? said.join(", ").replace(/, ([^,]*)$/u, " and $1") : null;
}

// `pages` as the check reads them (check/rules.js checkPages), on `day`; null for none of the three.
function growth(pages, day) {
  const held = numbers(pages, day);
  const [all, fresh] = [counted(held.all), counted(held.fresh)];
  return all && `On ${dateLabel(day)} this desk holds ${all}. ${fresh ? `New in the last seven days: ${fresh}.` : "Nothing is new in the last seven days."}`;
}

module.exports = { counted, growth, numbers };
