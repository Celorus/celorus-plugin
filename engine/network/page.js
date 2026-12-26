"use strict";
// The "Your network" page as one file: the approved drawing's words and look over what read.js found
// and where place.js put it. It asks nothing of any network: its policy lets in the fonts and marks it
// carries and the styles and scripts it was written with, each by its own hash, and nothing else, so a
// name on a desk can never be run as code.

const path = require("node:path");
const { Refusal } = require("../lib/refusal.js");
const { counted } = require("../lib/growth.js");
const { esc, marksOf, readOwn } = require("../lib/ownpage.js");
const { compareText } = require("../check/values.js");
const { sha256 } = require("../update/digest.js");
const { dayWords } = require("./read.js");
const { isFew, places } = require("./place.js");

const SKILLS = path.resolve(__dirname, "..", "..", "skills");
const FILES = {
  fonts: path.join(SKILLS, "celorus-design", "assets", "embedded-fonts.css"),
  tokens: path.join(SKILLS, "celorus-design", "assets", "foundation-block.css"),
  look: path.join(SKILLS, "check-desk", "assets", "network-page.css"),
  move: path.join(SKILLS, "check-desk", "assets", "network-page.js"),
};
// The computer's own setting picks the light or the dark look, and print is always light.
const THEME =
  "(function(){var r=document.documentElement,q=matchMedia('(prefers-color-scheme: dark)');" +
  "var s=function(){r.setAttribute('data-theme',q.matches?'dark':'light');};s();q.addEventListener('change',s);" +
  "addEventListener('beforeprint',function(){r.setAttribute('data-theme','light');});addEventListener('afterprint',s);})();";
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const word = (n) => WORDS[n] || String(n);
const PLAY = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M5 2.5l10 6.5-10 6.5z"/></svg>';
const TOOL = (id, label, d) => `<button id="${id}" aria-label="${label}" title="${label}"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="${d}"/></svg></button>`;
const KEY = (group, marks, words) => `<li><svg viewBox="0 0 20 18" aria-hidden="true"><g class="${group}">${marks}</g></svg>${words}</li>`;
const LINE = (kind) => `<path d="M0 9h20" class="e ${kind}"/>`;
const DOT = (r) => `<circle cx="10" cy="9" r="${r}" class="dot"/>`;
const HOW =
  '<li class="how"><h3>How an introduction gets here</h3><ol><li>You log a call.</li>' +
  "<li>Milan notes who was named, who they know and where they work.</li>" +
  "<li>When that leads to one of your leads, the lead stands here with the person to ask.</li></ol></li>";

const LARGE = " Your network is large, so this picture shows introductions through one person. Ask Milan about someone for the longer ways.";

// Code and styles stand in the page as written, so neither may hold what would end its own tag, and
// each is held to one line ending, the one a browser hashes.
function sheet(name) {
  const text = readOwn(FILES[name]).replace(/\r\n?/gu, "\n");
  if (/<\/(?:style|script)/iu.test(text)) throw new Refusal(`The page's own file ${path.basename(FILES[name])} cannot sit in a page, so the network page was not made.`);
  return text;
}
const hashOf = (text) => `'sha256-${Buffer.from(sha256().update(text).hex(), "hex").toString("base64")}'`;

// What the page says first, and the introductions under it, by how far the desk has come.
function wordsOf(net) {
  const { count, held: calls, nodes, you } = net;
  const people = nodes.filter((node) => node.k === "p");
  const here = ({ person, firm }) => counted({ person, firm, conversation: 0 });
  const spoken = people.filter((node) => node.spoke);
  const lastCall = (node) => node.calls[node.calls.length - 1] || "";
  const newest = (key) => (a, b) => compareText(key(b), key(a)) || compareText(a.n, b.n) || compareText(a.id, b.id);
  const waiting = people.filter((node) => node.lead && !node.spoke && !node.stopped);
  const can = waiting.filter((node) => node.ways.length).sort(newest((node) => node.ways[0].day));
  const intro = can.slice(0, 3);
  const about = (node) => {
    const work = [node.pt, node.co].filter(Boolean).join(", ");
    return `<p class="who">${esc(node.n)}</p>${node.ev || work ? `<p class="ev">${esc([node.ev, work].filter(Boolean).join(". "))}.</p>` : ""}`;
  };
  const at = (node) => nodes.indexOf(node);
  const words = { intro, next: null, tell: "" };

  if (intro.length) {
    const asker = (node) => net.by.get(node.ways[0].asker).n;
    const fresh = here(count.fresh);
    words.head = [`${fresh || "Nobody new"} joined in the last seven days.`, `Ask ${asker(intro[0])} first.`];
    words.nums = `${counted(count.all)} so far.`;
    words.sub = can.length > 3 ? `Three of the ${word(can.length)} you can ask for, newest call first.` : can.length > 1 ? "Newest call first." : "One so far.";
    const row = (node, i) =>
      `<li class="intro" data-lead="${at(node)}"><span class="chip">${i + 1}</span>${about(node)}` +
      `<div class="line"><p class="ask">Ask ${esc(asker(node))}</p><button class="link" data-see="${at(node)}" aria-label="Show ${esc(node.n)} in the picture">Show me</button></div>` +
      `<p class="why">${esc(node.ways[0].why)}</p></li>`;
    words.rows = `<ol class="rows">${intro.map(row).join("")}</ol>`;
    words.tell = `<p class="tell">Tell Milan: <q>Write to ${esc(asker(intro[0]))} and ask to meet ${esc(intro[0].n)}.</q></p>`;
    return words;
  }

  words.sub = "None yet. One appears here when someone you have spoken with knows a lead you have not reached.";
  if (!calls) {
    words.head = [`Your desk has ${here(count.all)}.`, "Log your first call to find who can introduce you."];
    words.nums = "No calls yet.";
    words.rows = `<ol class="rows few">${HOW}</ol>`;
    return words;
  }
  const lead = waiting.sort(newest((node) => node.d))[0];
  const first = calls === 1 ? "Your first call brought" : calls < WORDS.length ? `Your first ${word(calls)} calls brought` : `Your ${calls} calls brought`;
  words.head = [`${first} ${here(count.all) || "nobody new yet"}.`, lead ? `Next, ask about ${lead.n}.` : "Log your next call to find who can introduce you."];
  words.nums = "Every call you log adds the people and companies named on it.";
  const [one, two] = spoken.filter((node) => !node.stopped).sort(newest(lastCall));
  let card = "";
  if (lead && one) {
    words.next = lead;
    const on = [one, two].filter((node) => node && node.calls.length).map((node) => [node, dayWords(lastCall(node), net.today)]);
    const spoke = you("You spoke", "Your desk spoke");
    const met =
      on.length === 2
        ? on[0][1] === on[1][1] ? `${spoke} with both on ${on[0][1]}. ` : `${spoke} with ${on[0][0].n} on ${on[0][1]} and with ${on[1][0].n} on ${on[1][1]}. `
        : on.length ? `${spoke} with ${two ? on[0][0].n : "them"} on ${on[0][1]}. ` : "";
    card =
      `<li class="intro first" data-lead="${at(lead)}"><span class="chip">?</span>${about(lead)}` +
      `<div class="line"><p class="ask">Ask ${esc([one, two].filter(Boolean).map((node) => node.n).join(" or "))}</p></div>` +
      `<p class="why">${esc(`${met}Ask who ${lead.co ? `they know at ${lead.co}` : `knows ${lead.n}`}. If they name someone, tell Milan and the line is drawn.`)}</p></li>`;
  }
  words.rows = `<ol class="rows few">${card}${HOW}</ol>`;
  return words;
}

// What the page's script draws from: each dot, each line, the two sets of places, the introductions.
function dataOf(net, words) {
  const { nodes, edges, days } = net;
  const ix = new Map(nodes.map((node, i) => [node.id, i]));
  const on = new Map(days.map((day, i) => [day, i]));
  const askers = new Set(words.intro.map((node) => node.ways[0].asker));
  const dot = (node) => {
    const out = { k: node.k, n: node.n, d: on.get(node.d) };
    if (node.k !== "p") return out;
    if (node.spoke) out.sp = 1;
    if (node.calls.length) out.cl = node.calls.map((day) => on.get(day));
    else if (node.spoke) out.st = net.you("You are in conversation.", "Your desk is in conversation.");
    if (node.lead) out.ld = 1;
    for (const [key, value] of [["ev", node.ev], ["pt", node.pt], ["co", node.co], ["kn", node.known]]) if (value) out[key] = value;
    if (node.stopped) out.stop = 1; // never `x`: the picture keeps a dot's own place there
    if (!node.spoke && node.named.length) out.nb = node.named.map((one) => [one.by === null ? null : ix.get(one.by), on.get(one.d)]);
    if (node.ways.length) out.in = node.ways.map((way) => [ix.get(way.asker), way.why]);
    const no = words.intro.indexOf(node);
    if (no >= 0) out.no = no + 1;
    if (askers.has(node.id)) out.ask = 1;
    return out;
  };
  return {
    days,
    n: nodes.map(dot),
    e: edges.map((edge) => ({ a: ix.get(edge.a), b: ix.get(edge.b), t: edge.t, d: on.get(edge.d) })),
    ...places(net),
    intro: words.intro.map((node) => ({ lead: ix.get(node.id), way: node.ways[0].way.map((id) => ix.get(id)) })),
    calls: net.held,
    ...(net.large ? { large: 1 } : {}),
    met: net.you("You spoke on ", "Your desk spoke on "),
    spoke: nodes.filter((node) => node.k === "p" && node.calls.length).length,
    ...(words.next ? { next: ix.get(words.next.id) } : {}),
  };
}

// The people the desk had, day by day, as the bars under the picture.
function barsOf(net) {
  const people = net.nodes.filter((node) => node.k === "p");
  const wide = 100 / net.days.length;
  const bar = (day, i) => {
    const high = (people.filter((node) => node.d <= day).length / (people.length || 1)) * 27;
    return `<rect class="bar" x="${(i * wide + wide * 0.12).toFixed(2)}" y="${(29 - high).toFixed(1)}" width="${(wide * 0.76).toFixed(2)}" height="${high.toFixed(1)}"/>`;
  };
  return net.days.map(bar).join("");
}

function listOf(net) {
  const { you } = net;
  const who = (node) => {
    if (node.stopped) return "";
    if (node.spoke) return node.calls.length ? you("You have spoken", "Your desk has spoken") : you("You are in conversation", "Your desk is in conversation");
    if (node.known) return node.known.replace(/\.$/u, "");
    return node.ways.length ? net.by.get(node.ways[0].asker).n : net.large ? "Ask Milan" : "No one yet";
  };
  return net.nodes
    .filter((node) => node.k === "p")
    .sort((a, b) => compareText(a.n, b.n) || compareText(a.id, b.id))
    .map((node) => `<tr><td>${esc(node.n)}</td><td>${esc(node.co || "Not known yet")}</td><td>${node.calls.map((day) => dayWords(day, net.today)).join(", ") || "None yet"}</td><td>${esc(who(node))}</td></tr>`)
    .join("");
}

function buildPage(net) {
  const { count, nodes } = net;
  const words = wordsOf(net);
  const one = net.days.length === 1;
  const few = isFew(net);
  const data = JSON.stringify(dataOf(net, words)).replace(/[<\u2028\u2029]/gu, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
  const marks = marksOf();
  const styles = [sheet("fonts"), sheet("tokens"), `:root{--stage-h:${few ? 542 : 650}px}@media (max-width:820px){:root{--stage-h:${few ? 420 : 560}px}}\n${sheet("look")}`];
  const move = sheet("move");
  const policy = `default-src 'none'; img-src data:; font-src data:; style-src ${styles.map(hashOf).join(" ")}; script-src ${[THEME, move].map(hashOf).join(" ")}; base-uri 'none'; form-action 'none'`;
  const mark = (kind) => (marks[kind] ? `<img class="wm wm-${kind}" src="${marks[kind]}" alt="Celorus">` : "");
  const calls = net.held;
  const held = counted({ ...count.all, conversation: 0 });
  const about = !one
    ? "You are in the middle. It reads like a clock, from your first day round to today."
    : `You are in the middle. The people and companies ${calls ? "from your calls" : "on your desk"} stand around you.`;
  const said = `${held}${calls ? `, joined by ${counted({ person: 0, firm: 0, conversation: calls })} and by what was said on them` : ""}. The same names stand in the list below.`;
  const key = [
    KEY("p", DOT(4.2), "Person"),
    KEY("p", DOT(6.5), "Person you have spoken with"),
    KEY("f", '<rect x="6" y="5" width="8" height="8" rx="1.5" class="dot"/>', "Company"),
    KEY("c", LINE("call") + DOT(2.2), "Call"),
    KEY("", LINE("named"), "Named on that call"),
    KEY("", LINE(""), "Works there, or knows them"),
    KEY("", LINE("family"), "One family"),
    ...(words.next ? [KEY("ask", '<circle cx="10" cy="9" r="8" class="ring"/><text x="10" y="13" class="q">?</text>', "Ask about them next")] : []),
    ...(one ? [] : [KEY("p new", `${DOT(4.2)}<circle cx="10" cy="9" r="6.8" class="halo"/>`, "Joined in the last seven days")]),
    ...(words.intro.length ? [KEY("", LINE("way"), "A way to an introduction")] : []),
  ].join("");
  const last = net.days.length - 1;
  const grow = one
    ? `<button class="play" disabled>${PLAY}Watch it grow</button><p class="sub first">This is day one. From tomorrow, this plays your network from today onwards, day by day.</p>`
    : `<button class="play">Watch it grow</button><div class="track"><svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">${barsOf(net)}</svg><input id="day" type="range" min="0" max="${last}" value="${last}" aria-label="Day shown"></div><p class="sub wide">People you had, day by day.</p>`;
  const names = nodes.filter((node) => node.k === "p" || node.k === "f").map((node) => `<option value="${esc(node.n)}">`).join("");
  const today = dayWords(net.today, "");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="celorus-surface" content="collateral">
<title>Your network · Celorus</title>${marks.icon ? `<link rel="icon" type="image/svg+xml" href="${marks.icon}">` : ""}
${styles.map((text) => `<style>${text}</style>`).join("\n")}
<script>${THEME}</script></head>
<body>
<div class="topbar"><div class="brand">${mark("light")}${mark("dark")}<span>Milan</span></div><div class="today">${today}</div></div>
<div class="page"><main class="main"><div class="side">
<section class="lead"><div><div class="ew">Your network</div><h1>${words.head[0]} <em>${esc(words.head[1])}</em></h1></div><p class="nums">${words.nums}</p></section>
<section class="intros"><h2>Introductions you can ask for today</h2><p class="sub">${words.sub}${net.large ? LARGE : ""}</p>${words.rows}${words.tell}</section></div>
<section class="picture" aria-label="The picture"><div class="phead"><div><h2>Your people and companies</h2><p class="sub">${about}</p></div><div class="tools"><input id="find" list="all" placeholder="Find a name" aria-label="Find a person or a company" autocomplete="off"><datalist id="all">${names}</datalist>${TOOL("zout", "Move away", "M4 9h10")}${TOOL("zin", "Move closer", "M4 9h10M9 4v10")}${TOOL("zall", "Whole picture", "M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4")}</div></div>
<p class="sub" id="none" role="status" hidden></p>
<div class="view"><div class="stage"><svg class="net" role="img" aria-label="${said}"></svg><div class="tip" hidden></div></div><div class="when"><b></b><span></span></div><div class="card" tabindex="-1" role="group" aria-label="The one you chose" hidden></div></div>
<ul class="key">${key}</ul>
<div class="grow">${grow}</div></section></main>
<details class="list"><summary>Read it as a list</summary><div class="scroll" tabindex="0" role="region" aria-label="Everyone in your network"><table><thead><tr><th>Person</th><th>Company</th><th>Calls</th><th>Who can introduce you</th></tr></thead><tbody>${listOf(net)}</tbody></table></div></details>
<footer><p>The same folder opens in the free app Obsidian.</p><p>Generated by Celorus · ${today} · from the pages on your own computer</p></footer></div>
<script type="application/json" id="d">${data}</script><script>${move}</script></body></html>
`;
  return { html, said: words.head.join(" ") };
}

module.exports = { FILES, buildPage };
