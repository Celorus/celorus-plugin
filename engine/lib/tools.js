"use strict";
// The desk tools: one list, served by both doors. The server lists and calls these; the
// command line runs the same `run` functions. On the laptop the list is the published plugin's
// (TOOLS below); on our server the host's doors widen it to the whole table (widen, host/tools.js).
// A tool is { name, description, inputSchema,
// run(args) }: `run` returns a plain object (numbers and rows the model repeats, never
// counts itself) or throws a Refusal naming the valid values.
//
// Tool names are the demo's or the checker oracle's, so each port is testable against them.
// `check_desk` reads the desk through the shared reader and runs rules C01 to C25
// (check/rules.js) over it. It is read-only unless asked to record (`record: true`): then a
// whole-desk check writes `checked_with: <version>` and `checked_findings: <n>` into desk.md
// (lib/stamp.js), clean or not.

const fs = require("node:fs");
const path = require("node:path");
const {
  findDesk,
  resolveDesk,
  readDesk,
  PAGE_UNREAD,
  NO_HEADER,
  HEADER_UNREAD,
  NOT_UTF8,
  STAMP_NOT_ONE_VALUE,
  LINK_FOLDER,
  comparePaths,
  deskShown,
  DESK_ARGUMENT: DESK_ARGUMENT_SHARED,
} = require("./desk.js");
const { Refusal } = require("./refusal.js");
const { pluginVersion } = require("./version.js");
const { RULES, checkDesk: runRules, checkPages, narrowFindings } = require("../check/rules.js");
const { stampCheckedWith } = require("./stamp.js");
const paths = require("../paths/index.js");
const { SNAPSHOT_TOOL, todayInIst } = require("../render/index.js");
const { graphBehind } = require("../render/obsidian.js");
const { growth } = require("./growth.js");
const { RECONCILE_TOOL } = require("../render/reconcile.js");
const { TOOLS: READ_TOOLS } = require("../read/tools.js");
const { TOOLS: SYNC_TOOLS } = require("../sync/tool.js");
const { TOOLS: SETUP_TOOLS } = require("../scaffold/tools.js");
const { TOOLS: ROUTINE_TOOLS } = require("../routines/tool.js");
const { TOOLS: HOLD_TOOLS } = require("../hold/hold.js");
const { TOOLS: OWN_TOOLS } = require("../live/own.js");
const { TOOLS: SOUL_TOOLS } = require("../soul/read.js");
const { TOOLS: CONVERT_TOOLS } = require("../convert/tool.js");
// DESK-381: the research brief as a page, in ~/.celorus/briefs/, outside every desk.
const { TOOLS: BRIEF_TOOLS } = require("../brief/brief.js");
const { TOOLS: NETWORK_TOOLS } = require("../network/network.js");

// Refuses an argument the tool does not take, naming the ones it does.
function onlyArguments(tool, args, allowed) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    throw new Refusal(`${tool} takes its input as an object: ${allowed.join(", ")}.`);
  }
  const extra = Object.keys(args).filter((key) => !allowed.includes(key));
  if (extra.length) {
    throw new Refusal(`${tool} does not take ${extra.join(", ")}. It takes: ${allowed.join(", ")}.`);
  }
}

// The plugin folder: this file is <plugin>/engine/lib/tools.js.
const PLUGIN_ROOT = path.resolve(__dirname, "..", "..");

// The folder the work started in, or null when it is not known. A harness may start this
// server inside the plugin folder (Kimi's declaration runs it with `cwd` the plugin folder),
// and then the server's working folder says nothing about where the person works: walking up
// from it would find no desk, or someone else's above the install. So there the desk must be
// named by a full path, and nothing is guessed.
function workingFolder(cwd = process.cwd()) {
  const rel = path.relative(PLUGIN_ROOT, path.resolve(cwd));
  const inside = rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  return inside ? null : cwd;
}

const NAME_IT_IN_FULL =
  "This desk server was started in the plugin folder, so it does not know the folder you " +
  "work in. Name the desk folder (the one holding celorus/index.md) as `desk`, written as a " +
  "full path, or set CELORUS_DESK to its full path.";

// The desk CELORUS_DESK names, when the server started in the plugin folder and that setting
// is all it has to go on: a full path is read by findDesk, as from any other folder, so both
// doors give one answer (the desk, or the refusal naming what is wrong with that folder); a
// relative one is refused, since there is no working folder to read it from.
function deskFromEnv(named, writes) {
  if (!path.isAbsolute(named)) {
    throw new Refusal(`CELORUS_DESK is ${JSON.stringify(named)}, not a full path. ${NAME_IT_IN_FULL}`);
  }
  return findDesk({ start: null, env: { CELORUS_DESK: named }, writes });
}

// What a chat is told as this server starts, where the app says nothing of the working folder and may
// run no start hook (Codex on Windows): which folder to name as the desk, and how Milan speaks
// (soul/default.js). Null anywhere else: the start hook says it.
function startWords({ cwd = process.cwd() } = {}) {
  if (workingFolder(cwd) !== null) return null;
  return (
    "Give the full path of the folder this chat is open in as `desk` to every desk tool.\n\n" +
    `When the person calls Milan, or asks about Celorus, leads, the desk or selling, speak to them as ` +
    `this says. In any other chat, work as you always do and never bring Milan up.\n\n${require("../soul/default.js").shippedSoul()}`
  );
}

// The desk a tool works on: the one named, or the one found from where the work started.
// `writes` says the tool writes on it (for a recorded check, only when asked to record): a live
// link to a folder with no readable index.md is then refused in the linked-root words.
function deskFor(named, { cwd = process.cwd(), env = process.env, writes = false } = {}) {
  const base = workingFolder(cwd);
  if (named !== undefined && named !== null) {
    if (typeof named !== "string" || named.trim() === "") {
      throw new Refusal("`desk` is the path of a desk folder, as text.");
    }
    if (base === null && !path.isAbsolute(named)) {
      throw new Refusal(`\`desk\` is ${JSON.stringify(named)}, not a full path. ${NAME_IT_IN_FULL}`);
    }
    return resolveDesk(named, base === null ? PLUGIN_ROOT : base);
  }
  if (base === null && env.CELORUS_DESK) return deskFromEnv(env.CELORUS_DESK, writes);
  const found = findDesk({ start: base, env, writes });
  if (found) return found;
  if (base === null) throw new Refusal(`No desk was named. ${NAME_IT_IN_FULL}`);
  // The working folder is named in words, never by its path; CELORUS_DESK as the person set it
  // (a set one that names no desk is refused by findDesk before this). The sentence is true: the
  // walk stops at the first folder holding a `celorus` entry, so it ended here only because no
  // folder on it holds one.
  const setting = env.CELORUS_DESK === undefined ? "is not set" : `is ${JSON.stringify(env.CELORUS_DESK)}`;
  throw new Refusal(
    `No desk was named and none was found: CELORUS_DESK ${setting}, and the walk up from the ` +
      "working folder found no folder that holds celorus/index.md. Name the desk folder as " +
      "`desk`, or set CELORUS_DESK to it.",
  );
}

const DESK_ARGUMENT = DESK_ARGUMENT_SHARED;

// The pages a check is narrowed to: a list of page paths under celorus/, or absent.
function scopeOf(scope) {
  if (scope === undefined || scope === null) return null;
  if (!Array.isArray(scope) || !scope.every((rel) => typeof rel === "string")) {
    throw new Refusal(
      "`scope` is a list of page paths under the desk's celorus folder, as " +
        '["people/meera-sample.md"]; leave it out to check the whole desk.',
    );
  }
  if (!scope.length) {
    throw new Refusal(
      "`scope` is an empty list, which names no page: a check narrowed to it would keep no " +
        'finding and read as clean. Name the pages to check, as ["people/meera-sample.md"], or ' +
        "leave scope out to check the whole desk.",
    );
  }
  return scope;
}

// What a page no page rule reads is read for (DESK-394); a page below model/ is named by its own folder.
const READ_FOR = (rels) => `read only for a missing type and a path from this computer${rels.some((rel) => rel.split("/")[0] === "merges") ? ", merges/ also for a missing timestamp" : ""}`;
function folderOf(rel) {
  const parts = rel.split("/");
  return parts[0] === "model" && parts.length > 2 ? `model/${parts[1]}` : parts[0];
}

// The page under the desk's celorus folder `dir` that a scope entry names, or null: the entry
// as written; a relative entry read by posix path rules ("./" dropped, ".." resolved), from the
// celorus folder, or from the desk folder when celorus/ is in front, and taken only while it
// stays inside the celorus folder; or a full path inside `dir` (read with and without the links
// in it followed, as a skill may name a page either way). Letter case is matched as written.
function pageNamed(entry, dir, listed) {
  if (listed.has(entry)) return entry;
  if (!path.isAbsolute(entry)) {
    const parts = entry.split("/").filter((part) => part !== "." && part !== "");
    if (!parts.length) return null;
    const clean = path.posix.normalize(parts.join("/"));
    const fromDesk = parts[0] === "celorus";
    if (fromDesk && !clean.startsWith("celorus/")) return null;
    const rel = fromDesk ? clean.slice("celorus/".length) : clean;
    // Outside the folder is a first part of "..": a page file named "..odd.md" is inside.
    if (rel.split("/")[0] === "..") return null;
    return listed.has(rel) ? rel : null;
  }
  const real = (file) => {
    try {
      return fs.realpathSync(file);
    } catch {
      return null;
    }
  };
  for (const folder of [dir, real(dir)]) {
    for (const file of [path.resolve(entry), real(entry)]) {
      if (folder === null || file === null) continue;
      const rel = path.relative(folder, file);
      // Outside the folder is a first part of "..": a page file named "..odd.md" is inside.
      if (rel === "" || rel.split(path.sep)[0] === ".." || path.isAbsolute(rel)) continue;
      const named = rel.split(path.sep).join("/");
      if (listed.has(named)) return named;
    }
  }
  return null;
}

// Why no rule reads `rel`, a page the reader read: it is generated (under views/ or merges/),
// it sits in a folder below model/, or, as a guard, no rule read it.
function unreadKind(rel) {
  const folder = folderOf(rel);
  if (folder === "views" || folder === "merges") return "generated";
  return folder !== rel.split("/")[0] ? "below-model" : "unread";
}

// The summary's clause naming the pages of a scope that no rule reads (path under celorus/ to
// its kind), or "": each carries no rules, and the findings on the pages it links were kept.
function skippedLine(skipped) {
  const one = (n, a, b) => (n === 1 ? a : b);
  const why = {
    generated: (n, rels) => `${one(n, "is", "are")} generated and ${one(n, "is", "are")} ${READ_FOR(rels)}`,
    "below-model": (n, rels) => `${one(n, "is", "are")} in a folder below model/ and ${one(n, "is", "are")} ${READ_FOR(rels)}`,
    unread: (n) => `${one(n, "carries", "carry")} no rules, since no rule read ${one(n, "it", "them")}`,
  };
  const parts = [];
  for (const kind of Object.keys(why)) {
    const rels = [...skipped].filter(([, k]) => k === kind).map(([rel]) => rel).sort();
    if (rels.length) parts.push(`${andList(rels)} ${why[kind](rels.length, rels)}`);
  }
  if (!parts.length) return "";
  return ` Of those, ${parts.join(", and ")}; the findings on the pages ${one(skipped.size, "it links", "they link")} were kept.`;
}

// Why a scope entry naming `rel`, a page the reader read, is refused when the scope names no
// page the rules read: no rule reads that page, so a scope must also name one they read. It
// makes no claim about what a check narrowed to the page would hold: named beside a page the
// rules read, it keeps the findings on the pages it links.
const { pathsSaid } = require("../render/screen.js");
// A scope entry (text, :115): a full path, as the reader reads one (pageNamed), or a path whole, as "a path"; any other through the ONE pathsSaid (R72, R73; K4b; R101 (b), K4g).
function entrySaid(entry) {
  return typeof entry !== "string" ? JSON.stringify(entry) : path.isAbsolute(entry) || path.win32.isAbsolute(entry) || pathsSaid(entry) === "(a path)" ? "a path" : JSON.stringify(pathsSaid(entry));
}

function notReadByRules(entry, rel) {
  const named = `\`scope\` names ${entrySaid(entry)}`;
  const folder = folderOf(rel);
  const remedy = "a scope must also name a page the rules read. Name one beside it, or leave scope out to check the whole desk.";
  if (unreadKind(rel) === "generated") {
    return `${named}, a page under ${folder}/, which is generated: it is ${READ_FOR([rel])}, so ${remedy}`;
  }
  if (unreadKind(rel) === "below-model") {
    return `${named}, a page in ${folder}/, a folder below model/: it is ${READ_FOR([rel])}, so ${remedy}`;
  }
  // Every other page the reader read is one the rules read (a scope is only held to the pages
  // when they read past the layout), so this is a guard, said without a reason it cannot know.
  return `${named}, a page no rule read, so ${remedy}`;
}

// Why the check could not read all the links of `page`, a page the reader read, or null when it
// read them all. `page.problem` is the reader's own word for the page (lib/desk.js). A page with
// no header at all is read in full, its body and the links in it; one whose header reads as
// something other than keys and values (`headerNotMapping`) has that header's text unread, and
// the links in it with it. A stamps page whose stamp is not one value keeps its parsed header and
// body. On layout 2 that page is desk.md, the rules run on it (check/rules.js), and its links are
// all known. On layout 1 it is index.md only where desk.md is missing, and then the rules stop at
// the layout, so this function is never reached. Any other problem, one this function does not
// know among them, leaves the page's links not all known.
function linksUnknown(page) {
  if (!page || !page.problem) return null;
  if (page.problem === NO_HEADER) return page.headerNotMapping ? "its header does not read as keys and values" : null;
  if (page.problem === STAMP_NOT_ONE_VALUE) return null;
  const said = {
    [PAGE_UNREAD]: "it cannot be read",
    [HEADER_UNREAD]: "its header does not parse",
    [NOT_UTF8]: "it is not readable as UTF-8",
  };
  return said[page.problem] || `the reader says of it "${page.problem}"`;
}

// A folder link the reader met under celorus/ (readDesk's `links`), as the check names it: its
// path under celorus/ with a slash after it, what it is, and why, naming it by its path under the
// desk. A link to a folder: its pages were read through it, and a tool that writes refuses to
// change one (lib/linkedroot.js). A link to a folder already read: read there, once.
function linkRow(link) {
  const shown = `celorus/${link.rel}`;
  if (link.kind === LINK_FOLDER) {
    return {
      page: link.rel,
      problem: link.kind,
      why: `${shown} is a link, and the pages under it were read through it; a desk tool that writes changes no page under it, and refuses a change that would`,
      remedy: "Put a plain folder in its place, so the desk tools can write the pages under it.",
    };
  }
  return {
    page: link.rel,
    problem: link.kind,
    why: `${shown} leads to ${link.readAt}, whose pages were read there, so it was not read again`,
    remedy: "Move the link out of the desk folder.",
  };
}

// The summary's clause for a scope that was not applied because the links of some page it names
// are not all known (path under celorus/ to why): the pages, and why for each.
function linksUnknownLine(unknown) {
  const rels = [...unknown.keys()].sort();
  const why = rels.length === 1 ? unknown.get(rels[0]) : rels.map((rel) => `${rel}: ${unknown.get(rel)}`).join("; ");
  return ` The scope was not applied, since the links of ${andList(rels)} are not all known (${why}).`;
}

// The scope as the rules read it: `pages`, each entry as the path under the desk's celorus
// folder of a page the rules read (`byRules`; never called when they stopped at the layout), or
// of a page the whole check put a finding on (`found`), such as a required page that is missing;
// and `skipped`, the pages the reader read but no rule reads (generated, or below model/), each
// path to its kind, which the summary names; they carry no finding, and the findings on the
// pages they link are kept. Where any page the scope names, read by the rules or not, has links
// the check could not all read (linksUnknown), the findings on the pages it links cannot be
// kept, so the scope is not applied: the answer is `{ linksUnknown }`, each such page to why.
// Otherwise a scope whose every page is skipped is refused by name. An entry naming no page the
// check read is refused by name, never dropped, whatever else the scope names. Two spellings of
// one page are one page.
function scopePages(scope, read, byRules, found) {
  if (scope === null) return null;
  const dir = path.join(read.root, "celorus");
  const taken = new Set([...(byRules || []), ...found.map((finding) => finding.page)]);
  const listed = new Set(read.pages.map((page) => page.rel));
  const pageOf = new Map(read.pages.map((page) => [page.rel, page]));
  const pages = new Set();
  const skipped = new Map();
  const unknown = new Map();
  const note = (rel) => {
    const why = linksUnknown(pageOf.get(rel));
    if (why !== null) unknown.set(rel, why);
  };
  let firstSkipped = null;
  for (const entry of scope) {
    const rel = pageNamed(entry, dir, taken);
    if (rel !== null) {
      note(rel);
      pages.add(rel);
      continue;
    }
    const unread = pageNamed(entry, dir, listed);
    if (unread !== null) {
      note(unread);
      if (firstSkipped === null) firstSkipped = notReadByRules(entry, unread);
      skipped.set(unread, unreadKind(unread));
      continue;
    }
    // The folder the check read is said as the desk's celorus folder, never by its path (0.19.0
    // K4b), and the entry by entrySaid.
    throw new Refusal(
      `\`scope\` names ${entrySaid(entry)}, which matches no page path this check read ` +
        "under the desk's celorus folder, spelled as given, nor a required page the check found missing. Name each " +
        'page by its path under the desk\'s celorus folder, as "people/meera-sample.md" (with ' +
        "celorus/ in front, or as its full path, is taken too); leave scope out to check the " +
        "whole desk.",
    );
  }
  if (unknown.size) return { linksUnknown: unknown };
  if (!pages.size) throw new Refusal(firstSkipped);
  return { pages: [...pages], skipped };
}

// Whether a check may write its stamp: only when asked to record; read-only otherwise.
function recordOf(record) {
  if (record === undefined || record === null) return false;
  if (typeof record !== "boolean") {
    throw new Refusal(
      "`record` is true or false: true writes checked_with and checked_findings into desk.md " +
        "after a whole-desk check; false, the default, keeps the run read-only.",
    );
  }
  return record;
}

// "a, b and c".
function andList(words) {
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

// The summary's account of the desk's pages: how many the rules read, and the rest in words.
// `byRules` is the rules' own list of the pages they read (check/rules.js checkDesk), null when
// desk.md or the model is missing or cannot be read and the rules stopped at the layout: then
// the line names no count of rules, since only the layout rule ran. The pages the rules never read are those under views/ and merges/, which are generated, and any
// in a folder below model/; the model's own pages are read as the model and can carry findings.
// So a page below model/ is named by its own folder, as model/old/, never as model/, which would
// read as the model carrying no rules.
function pagesLine(pages, byRules, name, rules) {
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  if (byRules === null) {
    return (
      `Checked only the layout of ${name}, since desk.md or the model is ` +
      `missing or cannot be read (its ${count(pages.length, "page was", "pages were")} not checked beyond that)`
    );
  }
  const read = new Set(byRules);
  const checked = pages.filter((page) => read.has(page.rel));
  const rest = pages.filter((page) => !read.has(page.rel));
  const line = `Checked ${count(checked.length, "page", "pages")} of ${name} against ${rules} rules`;
  if (!rest.length) return line;
  const folders = [...new Set(rest.map((page) => folderOf(page.rel)))].sort();
  const one = rest.length === 1;
  const generated = folders.every((folder) => folder === "views" || folder === "merges");
  const what = `${generated ? `${one ? "is" : "are"} generated and ` : ""}${one ? "is" : "are"} ${READ_FOR(rest.map((page) => page.rel))}`;
  return `${line} (the other ${rest.length}, under ${andList(folders.map((folder) => `${folder}/`))}, ${what})`;
}

function checkDesk(args = {}) {
  onlyArguments("check_desk", args, ["desk", "scope", "record"]);
  const asked = scopeOf(args.scope);
  const record = recordOf(args.record);
  const found = deskFor(args.desk, { writes: record });
  const read = readDesk(found);
  // One read of the desk and one run of the rules: the rules' own list of the pages they read,
  // and where its findings land, are what a scope entry is held to, and a scope then narrows
  // that same run's findings. rules_run, the pages and the summary all describe this one run.
  const byRules = {};
  const whole = runRules(read.root, read.pages, null, byRules);
  // Where the rules stopped at the layout they read no page, so a scope has nothing to narrow;
  // where a page the scope names has links the check could not all read, the findings on the
  // pages it links cannot be kept. Either way the check answers as the whole check does and
  // says the scope was not applied, and why.
  const atLayout = asked !== null && byRules.pages === null;
  const narrowed = atLayout ? null : scopePages(asked, read, byRules.pages, whole);
  const unknownLinks = narrowed && narrowed.linksUnknown ? narrowed.linksUnknown : null;
  const scope = unknownLinks ? null : narrowed;
  // The reader's own account of each page it could not read: why, and the remedy. The rules
  // see these pages too (C12), but a rule's message does not carry the reader's why. A page
  // with no header is not among them: whether it should have one is the rules' to say (log.md
  // and an index below the root must not; any other page gets the C12 "no header").
  // Each folder link the reader met is named here too, by its path under celorus/ with a slash
  // after it, as a folder that cannot be listed is (the base's ruling R64): the check reads the
  // pages under it, and says that a tool that writes changes none of them.
  const problems = [
    ...read.pages
      .filter((page) => page.problem && page.problem !== NO_HEADER)
      .map((page) => {
        const row = { page: page.rel, problem: page.problem };
        if (page.why) Object.assign(row, { why: page.why, remedy: page.remedy });
        return row;
      }),
    ...read.links.map(linkRow),
  ].sort((a, b) => comparePaths(a.page, b.page));
  // A page the scope names that the page rules do not read is read only for what READ_FOR says, so
  // it carries no other finding of its own, and the findings on the pages it links are kept, from
  // the links the same read holds (check/rules.js).
  const kept = scope === null ? whole : narrowFindings(whole, [...scope.pages, ...scope.skipped.keys()], byRules.linked);
  // DESK-378: a finding names its rule in words (RULES), never by its id. Claude shows a tool's
  // answer to the person as it shows it to the model; the ids stay inside the engine, where
  // paths/walk.js, merge.js and cite.js key on them.
  const findings = kept.map((finding) => ({
    page: finding.page,
    rule: RULES[finding.rule],
    message: finding.message,
  }));
  const byRule = {};
  for (const finding of findings) byRule[finding.rule] = (byRule[finding.rule] || 0) + 1;
  // A stamps page that cannot be read leaves the desk's name and id unknown, and the layout
  // too on a desk with desk.md (see readDesk): they are null, and the summary says which page
  // to mend, never a default in their place.
  const unread = read.stampsUnread;
  const name = unread ? null : read.stamps.desk || read.stamps.title || "This desk";
  const unknown = read.layout === null ? "name, id and layout are" : "name and id are";
  const stampsLine = unread
    ? `The desk's stamps page, ${unread.rel}, ${unread.problem === PAGE_UNREAD ? "cannot be read" : `carries "${unread.problem}"`}, so the desk's ${unknown} not known; mend that page first. `
    : "";
  // The count is of every page the scope names, those no rule reads too.
  const named = scope === null ? 0 : scope.pages.length + scope.skipped.size;
  const scoped = atLayout
    ? " The scope was not applied, since the rules stopped at the desk's layout."
    : unknownLinks
      ? linksUnknownLine(unknownLinks)
      : scope === null
      ? ""
      : ` Narrowed to ${named} page${named === 1 ? "" : "s"} and what they link.` + skippedLine(scope.skipped);
  const version = pluginVersion();
  // A run asked for a scope never stamps, applied or not; its reason says which.
  const stamp = stampCheckedWith(read, {
    record,
    scoped: asked !== null,
    applied: scope !== null,
    findings: findings.length,
    version,
  });
  return {
    // Kept (DESK-378): the plugin's own version, for whoever reads the check.
    plugin_version: version,
    desk: name,
    // The one id kept (DESK-378): the workday skills read the seat from ~/.celorus/seat-<desk_id>.
    desk_id: unread ? null : read.stamps.desk_id || null,
    layout: read.layout,
    stamps_unread: unread ? unread.rel : null,
    // The desk as the caller named it, or its folder's name (R72).
    root: deskShown(args.desk, found).root,
    pages_read: read.pages.length,
    pages_with_problems: problems,
    rules_run: byRules.rules.length,
    findings_by_rule: byRule,
    findings,
    checked_with: stamp,
    // For day-open's line on a newer desk model. A seat's graph has no update yet, so it never says it.
    ...(read.layout === 2 && graphBehind(read.root) ? { update_ready: true } : {}),
    // Said to the person on a Friday (day-open) and after the views are rebuilt (check-desk).
    growth: growth(checkPages(read.pages), todayInIst()),
    summary:
      stampsLine +
      `${pagesLine(read.pages, byRules.pages, name || "the desk", byRules.rules.length)}; ` +
      (findings.length
        ? `${findings.length} to look at. The check lists; it never blocks.`
        : "nothing to look at.") +
      scoped +
      (stamp.written ? ` Wrote ${stamp.written.join(" and ")} into ${stamp.page}.` : ""),
  };
}

const TOOLS = [
  {
    name: "check_desk",
    description:
      "Check a desk against its rules and list what to look at, each finding with its page, its " +
      "rule in words and its message. It lists; it never blocks. Only when record is true, a " +
      "whole-desk check writes checked_with: <version> and checked_findings: <n> into desk.md." +
      " What the seat says about themselves is never written to the desk: leave it out of every field.",
    inputSchema: {
      type: "object",
      properties: {
        desk: DESK_ARGUMENT,
        scope: {
          type: "array",
          items: { type: "string" },
          description:
            "Page paths under the desk's celorus folder, as people/meera-sample.md (with " +
            "celorus/ in front, or as the page's full path, is taken too): the check keeps the " +
            "findings on those pages and on the pages they link. A required page that is missing " +
            "may be named, as the check puts its finding there. A relative path is read with ./ " +
            "dropped and .. resolved inside the celorus folder; letter case is matched as written. " +
            "A page the page rules do not read (under views/ or merges/, or in a folder below model/) is " +
            "read only for a missing type and a path from this computer, and in merges/ a missing timestamp; when the list also names a page the rules read, the findings on the " +
            "pages it links are kept and the summary names it. " +
            "Refused first: an empty list, and a path that matches no page path the check read " +
            "(where the rules read past the desk's layout). Next, the scope is not applied, and the " +
            "answer is the whole check's with the summary saying why, where the rules stopped at the " +
            "desk's layout, or where a page the list names has links the check could not all read: " +
            "the page cannot be read, its header does not parse or does not read as keys and values, " +
            "or it is not UTF-8. Only then is a list of pages the page rules do not read alone refused. Leave it " +
            "out to check the whole desk.",
        },
        record: {
          type: "boolean",
          description:
            "True lets a whole-desk check write checked_with: <version> and " +
            "checked_findings: <n> into desk.md. " +
            "Leave it out, or false, to keep the run read-only.",
        },
      },
      additionalProperties: false,
    },
    run: checkDesk,
  },
  ...paths.TOOLS,
  // row E6: the snapshot held to the views it was drawn from
  RECONCILE_TOOL,
  SNAPSHOT_TOOL,
  ...READ_TOOLS,
  ...SYNC_TOOLS,
  ...SETUP_TOOLS,
  ...ROUTINE_TOOLS,
  ...HOLD_TOOLS,
  ...OWN_TOOLS,
  ...SOUL_TOOLS,
  ...CONVERT_TOOLS,
  ...BRIEF_TOOLS,
  ...NETWORK_TOOLS,
];

// E5b-1 (the base's verdict c/6284330827 V1): TOOLS above is the laptop's table, the
// one the published plugin serves. The making tools are made on our server, one engine and one
// version: host/tools.js, which the plugin never publishes, holds them, and the
// host's doors (host/server.js, host/cli.js) call widen with the whole table before they load a
// door. TOOLS is widened in place, so findTool, the doors and the guard read the one table. The
// whole table holds this one first, in its order, and adds; nothing published calls widen, and
// it is taken once.
let widened = false;
function widen(table) {
  if (widened) throw new Error("The desk tools' table is widened once, by the host's door.");
  const kept = TOOLS.every((tool, at) => table[at] === tool);
  const names = new Set(table.map((tool) => tool.name));
  if (!kept || names.size !== table.length) {
    throw new Error("The whole table holds the laptop's tools first, in their order, and names each tool once.");
  }
  widened = true;
  TOOLS.push(...table.slice(TOOLS.length));
}

// Every tool the doors find runs behind heldBack (below): a converted desk or a graph is refused
// before the tool reads a page. findTool hands out one guarded copy of each tool, made the first
// time the tool is found and kept, so a test that stands in for a found tool's run stands in for
// the one the doors call; TOOLS keeps each tool's own run, as the source rules read it. The copy
// is made when a door asks, never as this file loads: the tool is found by its name as TOOLS
// holds it at the call, as before the guard.
const GUARDED = new WeakMap();
function guarded(tool) {
  if (!GUARDED.has(tool)) {
    GUARDED.set(tool, {
      ...tool,
      run: (args, ...rest) => {
        heldBack(tool.name, args);
        return tool.run(args, ...rest);
      },
    });
  }
  return GUARDED.get(tool);
}

// Slice E6b: what each tool may do on a desk the converter has touched. A desk whose
// desk.md says `converted:` is history (gtm design, Addendum 19 section 6): every tool that
// writes in the desk refuses it, check_desk only reads it, and desk_sync still sends it, the
// switch line with it. A seat's graph, on layout 3, is read by the tools in GRAPH_TAUGHT (below);
// every other tool refuses it, before it reads a page. convert_desk is the converter's own door
// and refuses a desk on layout 3 itself. Every tool of the whole table (host/tools.js), the
// laptop's and the server's, is in exactly one of the two lists, pinned by test
// (desk_engine/convert.test.js).
const WRITERS = new Set([
  "render_views",
  "merge_pages",
  "undo_merge",
  "update_desk",
  "render_view",
  "render_snapshot",
  "who_can_introduce",
  "write_conversation",
  "log_action",
  "add_follow_up",
  "assign_lead",
  "write_brief",
  // W2-2 minimal: the record card on a firm page writes the page and log.md
  "write_firm_card",
  "take_leads",
  "scaffold_desk",
  "overnight_reconcile",
  "write_board",
  "register_routine",
  "propose_hold",
  "own_mail",
  "soul_feedback",
]);
const READERS = new Set([
  "check_desk",
  "check_reconcile",
  "introductions_from",
  "desk_count",
  "team_rollup",
  "book_query",
  "family_facts",
  "desk_sync",
  "take_down",
  "list_routines",
  "read_soul",
  "convert_desk",
  // DESK-381: reads and writes no desk; its page goes to ~/.celorus/briefs/, so a desk kept as
  // history does not refuse it (engine/brief/brief.js)
  "write_research_brief",
  // reads the desk and writes its page to ~/.celorus/network/ (engine/network/network.js)
  "show_network",
]);

// Slice E6b-2a: the tools that read a seat's graph, each through its parts and the
// common space beside it (engine/layout/graph.js), and the five writers among them that write only
// the graph's own generated files and scratch (views/, .views/, .celorus/) and the sent lists in its
// shared and personal parts. Slice E6b-2b: the writers that write a page into its kind's part, never
// from-my-team, for the graph's own seat alone, and the firm's common space for the desk head alone
// (write/facts.js placedAt, seatHeld, commonFor). Slice E6b-2c: overnight_reconcile on the graph's
// own pages and the firm's name list, and write_board, the day's board in the personal part
// (overnight/overnight.js, board/board.js). The rest stay refused with their own words (GRAPH_KEPT,
// the base's ruling K9, c/6212179305). Pinned by test (desk_engine/graph_reader.test.js,
// graph_writers.test.js, graph_overnight.test.js, graph_board.test.js).
const GRAPH_TAUGHT = new Set([
  "check_desk",
  "introductions_from",
  "desk_count",
  "book_query",
  "family_facts",
  "take_down",
  "list_routines",
  "read_soul",
  "render_views",
  "render_view",
  "render_snapshot",
  "who_can_introduce",
  "propose_hold",
  "own_mail",
  "write_conversation",
  "log_action",
  "add_follow_up",
  "assign_lead",
  "write_brief",
  // W2-2 minimal: the firm page in its kind's part, never from-my-team, for the graph's
  // own seat (writers.js writeFirmCard: placed, heldSeat); pinned by desk_engine/firm_card.test.js
  "write_firm_card",
  "take_leads",
  "merge_pages",
  "undo_merge",
  "soul_feedback",
  "register_routine",
  "overnight_reconcile",
  "write_board",
  // DESK-381: reads and writes no desk, so a seat's graph is no reason to refuse it
  "write_research_brief",
  "show_network",
]);
const GRAPH_KEPT = Object.freeze({
  check_reconcile:
    "check_reconcile counts a whole team, and a graph holds one seat's work: the team's figures read " +
    "from-my-team, which the graph job fills from a later wave.",
  scaffold_desk:
    "scaffold_desk makes a new desk, and this folder is a seat's graph already; a person's first graph " +
    "is made by its own slice.",
  team_rollup:
    "team_rollup rolls up a whole team, and a graph holds one seat's work: the team's roll-up reads " +
    "from-my-team, which the graph job fills from a later wave.",
  desk_sync:
    "A graph is kept in Celorus's storage and written by its server, never sent by this machine's git, " +
    "so desk_sync sends nothing from it.",
  update_desk:
    "update_desk makes a desk current on layout 2 and would write a layout 2 desk; a graph is made " +
    "current by the converter until a layout 3 update exists.",
});

// The desk a call names, as its tool would find it, and what its desk.md says of the converter:
// `converted` (the switch line's date) and `graph` (layout 3). Null when no desk is found or its
// desk.md cannot be read: the tool itself then refuses or reads as it does.
function convertedState(name, args) {
  // Input that is not an object names no desk, and the tool refuses it on its own: nothing is
  // looked for here. Input left out is none given, and the tool finds its desk as it finds one
  // from {} (the working folder, or CELORUS_DESK), so this looks there too. It looks as a reader
  // does, for every tool: a writer's look only adds refusals, never another folder, and a writer
  // that finds its desk as a reader would (propose_hold) must not pass because this look refused.
  if (args === null || (args !== undefined && (typeof args !== "object" || Array.isArray(args)))) return null;
  let root;
  try {
    root = deskFor(args === undefined ? undefined : args.desk, { writes: false });
  } catch {
    return null;
  }
  const { readPage } = require("./desk.js");
  const page = readPage(path.join(root, "celorus"), "desk.md");
  const head = page && page.head && typeof page.head === "object" && !Array.isArray(page.head) ? page.head : null;
  // The copy the conversion leaves of a desk (DESK-391) is known by its folder's name, read before
  // its desk.md: a copy cut short may hold no readable desk.md at all.
  const dated = datedCopy(root);
  if (head === null) return dated === null ? null : { converted: null, graph: false, dated };
  // A seat's graph says layout 3, as the reader and the checker read it, whether or not its firm
  // folder's common space is beside it: a graph a stopped conversion left before the common space,
  // or one opened away from its firm folder, is held back all the same.
  const graph = head.layout_version === 3;
  // A `converted:` with no value is still the switch line, with no date to say.
  let converted = null;
  if (Object.hasOwn(head, "converted")) converted = head.converted === null || head.converted === undefined ? "" : String(head.converted);
  return { converted, graph, dated };
}

// The copy the conversion leaves beside a desk (engine/convert/convert.js copyName):
// <desk>-before-convert-<YYYY-MM-DD>[-<n>], and that name plus `.partial` when the copy was cut
// short. It is told by the desk folder's name alone and nothing is written in it, so a copy
// renamed back to the desk's own name is a desk again. This is the engine's one copy of the
// pattern; link/lib/seed.js and the session-start hook hold the same one, pinned to agree by
// test (tests/test_dated_copy_patterns_agree.py).
const DATED_COPY = /^.+-before-convert-\d{4}-\d{2}-\d{2}(-\d+)?(\.partial)?$/u;
const BEFORE_CONVERT = "-before-convert-";

// The date the name carries and whether the copy was cut short, or null for any other folder.
function datedCopy(root) {
  // The folder's real name, as the session-start hook reads it (a link, a trailing slash or `.`
  // never hides it); the name as given when the folder cannot be resolved.
  let real;
  try {
    real = fs.realpathSync(root);
  } catch {
    real = path.resolve(root);
  }
  const name = path.basename(real);
  if (!DATED_COPY.test(name)) return null;
  const at = name.lastIndexOf(BEFORE_CONVERT) + BEFORE_CONVERT.length;
  return { date: name.slice(at, at + 10), partial: name.endsWith(".partial") };
}

// What a refusal says of a dated copy: the hook's words (hooks/session-start), made for a tool.
function datedCopyWords(dated, name) {
  if (dated.partial) {
    return (
      `This folder is a copy the conversion started on ${dated.date} and did not finish. It is not a ` +
      `desk: write nothing in it, and do not restore from it. ${name} writes. Nothing was changed.`
    );
  }
  return (
    `This folder is a copy of the desk as it stood before the conversion on ${dated.date}, kept as it ` +
    `was. It is not the live desk: write nothing in this folder. ${name} writes. The live desk is your ` +
    `seat's graph, in the firm folder the conversion made beside the desk. To open it, start a session ` +
    `in your seat's own folder there and make the change again. If your seat has no folder there, it ` +
    `was not converted: ask whoever ran the conversion. Nothing was changed.`
  );
}

function heldBack(name, args) {
  if (name === "convert_desk") {
    // A conversion out of a dated copy reads the copy and writes into a new folder, so it may run;
    // `switch` would write the switch line into the copy itself, which is never written in.
    if (args !== null && typeof args === "object" && args.switch === true) {
      const copy = convertedState(name, args);
      if (copy !== null && copy.dated !== null) throw new Refusal(datedCopyWords(copy.dated, name));
    }
    return;
  }
  const state = convertedState(name, args);
  if (state === null) return;
  const recording = name === "check_desk" && args && args.record === true;
  // A dated copy of a desk is never written in, whatever its desk.md says (DESK-391).
  // desk_sync is refused too: a copy holds no git history of its own to send.
  if (state.dated !== null && (WRITERS.has(name) || recording || name === "desk_sync")) {
    throw new Refusal(datedCopyWords(state.dated, name));
  }
  // check_desk reads a graph, recorded or not: the stamp it would write goes only on a desk at
  // layout 2 (lib/stamp.js whyNot), so a recorded check of a graph writes nothing and says why.
  if (state.graph && !GRAPH_TAUGHT.has(name)) {
    const why = Object.hasOwn(GRAPH_KEPT, name)
      ? GRAPH_KEPT[name]
      : `${name} is not taught a seat's graph, so it refuses one.`;
    throw new Refusal(`This desk is a seat's graph, on layout 3. ${why} Nothing was changed.`);
  }
  if (state.converted !== null && (WRITERS.has(name) || recording)) {
    const on = state.converted === "" ? "" : ` on ${state.converted}`;
    throw new Refusal(
      `This desk was converted to layout 3${on} and is kept as history, so ` +
        `nothing is written in it: ${name} writes. The live desk is your seat's graph, in the firm folder the ` +
        `conversion made beside this folder. New work goes there, not here: start a session in your seat's own ` +
        `folder there and make the change again. If your seat has no folder there, it was not converted: ` +
        `ask whoever ran the conversion. Nothing was changed.`,
    );
  }
}

// The tool with this name, or a refusal naming every tool there is. Both doors find a tool here
// (cli.js, lib/mcp.js), and the one found is its guarded copy, which runs behind heldBack.
function findTool(name) {
  const tool = TOOLS.find((candidate) => candidate.name === name);
  if (tool) return guarded(tool);
  throw new Refusal(
    `There is no desk tool named ${JSON.stringify(name)}. The desk tools are: ` +
      `${TOOLS.map((candidate) => candidate.name).join(", ")}.`,
  );
}

// The desk as the caller gave it, for the paths an answer names (R72, lib/desk.js deskShown): the
// `desk` argument; else the CELORUS_DESK findDesk read the desk from (lib/desk.js envDesk, from
// the same working folder deskFor reads it from), which counts as passed, in the form the
// variable gave it (0.19.0 K1k, the base's ruling R101 (C); R75: the hook's desk path is the
// caller's own context); else undefined, for a desk the walk found.
function deskNamed(named, { cwd = process.cwd(), env = process.env } = {}) {
  if (named !== undefined && named !== null) return named;
  const { envDesk } = require("./desk.js");
  return envDesk(env, workingFolder(cwd));
}

module.exports = { TOOLS, WRITERS, READERS, GRAPH_TAUGHT, GRAPH_KEPT, widen, findTool, deskFor, deskNamed, startWords, onlyArguments, linksUnknown };
