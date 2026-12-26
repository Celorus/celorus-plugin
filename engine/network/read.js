"use strict";
// What the desk holds, as the picture of who you know needs it: a dot for each person, company and
// call, a line for each tie, the day each came, and for each person not spoken with who can introduce
// you, in words. The ties, the search, its order and the people it leaves out are the walk's
// (paths/walk.js), and the numbers are growth.js's, so the page, "who can introduce me to" and the
// growth line can't disagree about one desk. It writes nothing.

const { isMapping, compareText } = require("../check/values.js");
const { linkSpans, linkName, linksIn } = require("../check/text.js");
const { numbers } = require("../lib/growth.js");
const { firstDay, isDay } = require("../lib/firstday.js");
const { isLead } = require("../layout/layout.js");
const { claimsOf, factsOf, told } = require("../paths/page.js");
const { MAX_HOPS, byRank, callDay, groundOf, pathOf, search, toCome } = require("../paths/walk.js");
const { neverSayUnread } = require("../render/counts.js");
const { addDays } = require("../render/words.js");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONGEST = 60; // letters of a name the picture draws
const ROUTES = 200000; // three-step routes the page still searches: about 5 seconds
const TITLES = /^(?:mr|mrs|ms|miss|dr|prof|shri|smt|ca|adv|justice)\.?$/iu;
// The page carries no way to reach a person, whatever a line of the desk holds.
const MAIL = /[^\s<>()]+(?:@|\s*@\s*(?=[^\s<>()@]+\.\p{L}{2}))[^\s<>()]+/gu;
const PHONE = /\+?\p{Nd}(?:[\s()./\p{Pd}\u2212]*\p{Nd}){9,}/gu;

// A day in words, with its year where that is not the year of `today`.
const dayWords = (day, today) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}${day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${day.slice(0, 4)}`}`;

const bare = (text) => text.replace(MAIL, "").replace(PHONE, "").replace(/\s+/gu, " ").trim();

// A line of the desk as plain words: each link as its label, or its file's name in words.
function plain(value) {
  let out = "";
  let at = 0;
  for (const span of linkSpans(value)) {
    out += value.slice(at, span.start) + (span.tail.startsWith("|") ? span.tail.slice(1) : linkName(span).replace(/-/gu, " "));
    at = span.end;
  }
  const said = bare(out + value.slice(at));
  return said.length > LONGEST ? `${said.slice(0, LONGEST - 1).trim()}…` : said;
}

// A company's name as the picture says it, without what every company's name ends with.
const short = (name) => name.replace(/ (?:(?:Private|Pvt\.?) )?(?:Limited|Ltd\.?)$/iu, "");

const lineOf = (page, name) => (new RegExp(`^- ${name}: (.*)$`, "mu").exec(page.body) || ["", ""])[1];

// How many three-step routes the search would walk, counted without walking one: a step's routes are
// those of the pages it leads to.
function routes({ near, starts }) {
  let ahead = () => 1;
  for (let i = 0; i < MAX_HOPS; i += 1) {
    const after = ahead;
    const sums = new Map([...near].map(([stem, steps]) => [stem, steps.reduce((sum, { to }) => sum + (starts.has(to) ? 0 : after(to)), 0)]));
    ahead = (stem) => sums.get(stem) || 0;
  }
  return [...starts].reduce((sum, stem) => sum + ahead(stem), 0);
}

function readNetwork(read, today) {
  const ground = groundOf(read, today);
  const { all, near, seats, starts, stopped } = ground;
  const count = numbers(all, today);
  const you = (one, desk) => (seats.size > 1 ? desk : one);

  // ---- the dots
  const nodes = [{ id: "", k: "y", n: "You", d: null }];
  const by = new Map([["", nodes[0]]]);
  const upTo = (day) => (day > today ? today : day);
  const before = addDays(today, -7);
  const add = (page, k, more) => {
    const id = by.has(page.stem) ? page.rel : page.stem;
    const head = isMapping(page.head) ? page.head : {};
    // a page that tells no day is counted as an old one (growth.js), so it stands with the old ones
    const node = { id, k, n: plain(String(head.title || "")) || plain(page.stem.replace(/-/gu, " ")), d: upTo(firstDay(page.head, page.body) || before), ...more(head) };
    nodes.push(node);
    by.set(id, node);
  };
  const ofType = (type) => all.filter((page) => page.type === type);
  for (const page of ofType("person")) {
    add(page, "p", (head) => {
      const event = plain(lineOf(page, "Event")).replace(/([,\s]*)(\d{4}-\d\d-\d\d)$/u, (_, gap, day) => (isDay(day) ? gap + dayWords(day, today) : ""));
      const company = short(plain(lineOf(page, "Company")));
      return { lead: isLead(page), ev: event, pt: plain(lineOf(page, "Their part")), co: company, spoke: starts.has(page.stem), stopped: stopped.has(page.stem), calls: [], named: [], ways: [], role: String(head.role || "") };
    });
  }
  for (const page of ofType("firm")) {
    add(page, "f", () => ({}));
    const node = nodes[nodes.length - 1];
    node.n = short(node.n) || node.n;
  }
  const person = (stem) => (by.get(stem) || {}).k === "p";
  const spokenOn = new Map(); // a call's file -> the people on it, where a seat was on it too
  let held = 0; // the calls whose day has come
  for (const page of ofType("conversation")) {
    add(page, "c", (head) => {
      const attended = linksIn(head.attended);
      const ahead = toCome({ head }, today);
      if (!ahead) held += 1;
      // nobody has been spoken with, or named, on a call still to come
      const on = attended.some((stem) => seats.has(stem)) && !ahead ? attended.filter(person) : [];
      const about = [...on, ...linksIn(head.about), ...attended, ...linksIn(head.named)].find(person);
      spokenOn.set(page.stem, on);
      return { n: "Call", on: upTo(callDay({ head }) || firstDay(page.head, page.body) || before), about, named: ahead ? [] : linksIn(head.named).filter(person) };
    });
  }

  // ---- the lines: each tie the walk may take, one for each pair, and what each call joined
  const edges = [];
  const closer = new Set(); // two people a tie joins, so a name spoken on a call needs no line of its own
  const families = new Map();
  for (const step of [...near.values()].flat()) {
    const [a, b] = [step.from, step.to];
    if (compareText(a, b) > 0 && (near.get(b) || []).some((back) => back.to === a)) continue;
    const day = step.lines.map((line) => line.date).sort(compareText)[0];
    const family = [a, b].find((stem) => ground.kindOf.get(stem) === "family");
    if (family !== undefined) families.set(family, [...(families.get(family) || []), { stem: a === family ? b : a, day }]);
    else if (by.has(a) && by.has(b)) edges.push({ a, b, t: "tie", d: day });
    else if (seats.has(a) !== seats.has(b)) edges.push({ a: "", b: seats.has(a) ? b : a, t: "tie", d: day });
    if (person(a) && person(b)) closer.add(`${a}|${b}`).add(`${b}|${a}`);
  }
  // a lead's page links the company it was given for without saying they work there, so no way goes
  // over that link, and the picture draws it as Obsidian does
  for (const page of ofType("person")) {
    for (const stem of new Set(linksIn(lineOf(page, "Company")))) {
      const joined = (near.get(page.stem) || []).some((step) => step.to === stem);
      if (by.get(stem)?.k === "f" && !joined) edges.push({ a: page.stem, b: stem, t: "tie", d: by.get(page.stem).d });
    }
  }
  for (const members of families.values()) {
    const [first, ...rest] = members.filter((one) => person(one.stem));
    for (const one of rest) {
      edges.push({ a: first.stem, b: one.stem, t: "family", d: one.day > first.day ? one.day : first.day });
      closer.add(`${first.stem}|${one.stem}`).add(`${one.stem}|${first.stem}`);
    }
  }
  for (const call of nodes.filter((node) => node.k === "c")) {
    const on = spokenOn.get(call.id) || [];
    edges.push({ a: "", b: call.id, t: "call", d: call.d });
    for (const stem of on) {
      by.get(stem).calls.push(call.on);
      edges.push({ a: call.id, b: stem, t: "call", d: call.d });
    }
    if (call.about && !on.includes(call.about)) edges.push({ a: call.id, b: call.about, t: "named", d: call.d });
    for (const stem of new Set(call.named)) {
      if (on.includes(stem)) continue;
      by.get(stem).named.push({ by: on.length === 1 ? on[0] : null, d: call.on });
      if (stem !== call.about && !on.some((one) => closer.has(`${one}|${stem}`))) edges.push({ a: call.id, b: stem, t: "named", d: call.d });
    }
  }
  for (const node of nodes) if (node.calls) node.calls = [...new Set(node.calls)].sort(compareText);

  // ---- the days: each one something came or a call was held, and today
  const days = [...new Set([...nodes.flatMap((node) => [node.d, node.on, ...(node.calls || [])]), today].filter(Boolean))].sort(compareText);
  nodes[0].d = days[0];
  for (const edge of edges) edge.d = [upTo(edge.d), by.get(edge.a).d, by.get(edge.b).d].filter(Boolean).sort(compareText).pop();
  // a tie proved on a day nothing came has no place on the clock but the next one
  for (const edge of edges) if (!days.includes(edge.d)) edge.d = days.find((day) => day > edge.d) || today;

  // where a person works, for one the desk was not given a company line for
  for (const node of nodes) {
    if (node.k !== "p" || node.co) continue;
    const at = (near.get(node.id) || []).find((step) => person(step.from) && by.get(step.to)?.k === "f" && factsOf(step).some((fact) => fact.conn === "works_at" && fact.said === null));
    if (at) node.co = by.get(at.to).n;
  }

  // ---- who can introduce you: the walk's best way from each person who can be asked
  // On a desk with too many ties for that, only the ways through one person are looked for, and the page
  // says so.
  const best = new Map();
  const leftOut = new Set();
  const large = routes(ground) > ROUTES;
  search(ground, null, (stems, steps) => {
    const to = by.get(stems[stems.length - 1]);
    if (!to || to.k !== "p" || to.stopped) return;
    const barred = stems.filter((stem) => stopped.has(stem));
    if (barred.length) {
      if (to.lead) barred.forEach((stem) => leftOut.add(stem));
      return;
    }
    const asker = stems.slice(0, -1).find(person) ?? null;
    if (!best.has(to.id)) best.set(to.id, new Map());
    const had = best.get(to.id).get(asker);
    if (had && had.steps.length < steps.length && !had.said && !had.qualified) return;
    const path = pathOf(stems, steps);
    if (!had || byRank(path, had) < 0) best.get(to.id).set(asker, path);
  }, large ? (stems) => stems.filter(person).length < 2 : undefined);
  const step = (a, b) => (near.get(a) || []).find((one) => one.to === b);
  const shared = (a, b, kind) => (near.get(a) || []).filter((one) => ground.kindOf.get(one.to) === kind && step(one.to, b)).map((one) => [one, step(one.to, b)]);
  const called = (a, b) => {
    const [one, two] = [a, b].map((node) => node.n.split(" ")[0]);
    return TITLES.test(one) || TITLES.test(two) || one === two ? [a.n, b.n] : [one, two];
  };

  // Where the two ends of a hop to a company stand: there now, there before, or as its line says.
  const at = (hop) => {
    const said = factsOf(hop).filter((fact) => fact.said === null).map((fact) => fact.conn);
    return said.includes("works_at") ? "now" : said.includes("worked_at") ? "then" : null;
  };
  function togetherAt([one, two], A, X, name) {
    const firm = by.get(one.to).n;
    const how = `${at(one)} ${at(two)}`;
    if (how === "now now") return `Both are at ${firm}`;
    if (how === "then then") return `Both worked at ${firm}`;
    if (how === "now then") return `${A} works at ${firm}, where ${X} worked`;
    if (how === "then now") return `${A} worked at ${firm}, where ${X} is now`;
    return [one, two].map((hop) => claimsOf(hop, [], name)[0].claim).join(", and ");
  }

  function wayOf(asker, target, path) {
    const [A, X] = called(asker, target);
    const names = new Map([[asker.id, A], [target.id, X]]);
    const name = (stem) => names.get(stem) ?? (by.get(stem) || { n: stem.replace(/-/gu, " ") }).n;
    const direct = step(asker.id, target.id);
    const facts = direct ? claimsOf(direct, [], name) : [];
    const saidIt = (conn) => {
      const fact = facts.find((one) => one.conn === conn && one.said === null && (conn === "knows" || one.subject === asker.id));
      const line = fact && fact.lines.find((one) => told(one.line)?.saidBy === asker.id);
      return line && { fact, date: line.date };
    };
    const own = saidIt("knows") || saidIt("introduced_by");
    const named = target.named.filter((one) => one.by === asker.id).map((one) => one.d).sort(compareText).pop();
    const day = named || (own && asker.calls.includes(own.date) ? own.date : asker.calls[asker.calls.length - 1]);
    const firms = shared(asker.id, target.id, "firm");
    const firm = firms.find(([hop]) => path.nodes.includes(hop.to)) || firms.find((pair) => pair.every((hop) => at(hop))) || firms[0];
    const kin = shared(asker.id, target.id, "family").length > 0;
    const rest = facts.filter((fact) => !own || fact !== own.fact).map((fact) => fact.claim);
    if (firm) rest.push(togetherAt(firm, A, X, name) + (kin ? ", and they are one family" : ""));
    else if (kin) rest.push("They are one family");
    if (!direct && !firm && !kin) {
      const hops = path.steps.slice(path.nodes.indexOf(asker.id));
      const claims = hops.map((hop) => claimsOf(hop, [], name)[0]);
      const chain = claims.every((fact, i) => fact.conn === "knows" && fact.said === null && fact.subject === hops[i].from);
      rest.push(chain ? claims.map((fact, i) => (i ? `who knows ${name(fact.object)}` : fact.claim)).join(", ") : claims.map((fact) => fact.claim).join(", and "));
    }
    let said = asker.spoke ? (day ? `${you("You", "Your desk")} spoke on ${dayWords(day, today)}` : you("You are in conversation", "Your desk is in conversation")) : `${you("You know", "Your desk knows")} ${A}`;
    if (own) said += `, and ${A} said they ${own.fact.conn === "knows" ? "know" : `first met ${you("you", "your desk")} through`} ${X}`;
    else if (named) said += `, and ${A} named ${X} on that call`;
    else if (!asker.spoke && rest.length) said += `, and ${rest.shift()}`;
    const call = day && nodes.find((node) => node.k === "c" && node.on === day && (spokenOn.get(node.id) || []).includes(asker.id));
    const along = path.nodes.slice(path.nodes.indexOf(asker.id));
    if (firm && !along.includes(firm[0].to)) along.splice(1, 0, firm[0].to);
    return { asker: asker.id, day: day || "", why: bare(`${[said, ...rest].join(". ")}.`), way: ["", ...(call ? [call.id] : []), ...along.filter((stem) => by.has(stem))] };
  }

  for (const [stem, ways] of best) {
    const node = by.get(stem);
    const known = ways.get(null);
    if (known) node.known = known.steps.length === 1 ? you("You know them.", "Your desk knows them.") : `${you("You are", "Your desk is")} at ${by.get(known.nodes[1])?.n || "the same company"} too.`;
    else node.ways = [...ways].sort((a, b) => byRank(a[1], b[1])).slice(0, 2).map(([asker, path]) => wayOf(by.get(asker), node, path));
  }
  return {
    today, days, nodes, edges, by, count, held, large, you,
    leftOut: [...leftOut].sort(compareText).map((stem) => stopped.get(stem)),
    unread: neverSayUnread(ground.desk),
  };
}

module.exports = { dayWords, readNetwork };
