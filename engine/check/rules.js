"use strict";
// The desk check, rules C01 to C25. It lists; it never blocks. It reads the desk's own model
// pages under celorus/model/, so a desk one model version behind is checked against its own
// words. A finding is { page, rule, message }: the page under celorus/, the rule's id, and what
// is wrong, in words the person can act on.

const fs = require("node:fs");
const path = require("node:path");
const { readPage, readCommon, NO_HEADER, NOT_UTF8, PAGE_UNREAD, STAMP_NOT_ONE_VALUE } = require("../lib/desk.js");
const values = require("./values.js");
const text = require("./text.js");
const model = require("./model.js");
const { checkCitations } = require("../cite/cite.js");
const { pathsSaid } = require("../render/screen.js");

const { own, hasOwn, truthy, isEmpty, show, same, items, holds, strip, splitLines, head, compareText, sortedText } =
  values;
const { Page, linksIn, hasLink, proofMatch, headingOf, isHeading, sectionSpan, sectionOf } = text;
const { persona } = require("../lib/persona.js");
const { Firms } = require("../lib/firmname.js");
const { partOf, commonOfGraph } = require("../layout/layout.js");
const { readTable, unlink: unlinkCell } = require("../render/desk.js");

const RULES = {
  C01: "unknown kind",
  C02: "missing must-have detail",
  C03: "word on no list",
  C04: "own word with no match",
  C05: "link that points at nothing",
  C06: "connection with no proof line",
  C07: "guess drawn as a line",
  C08: "contact details on a named-only person",
  C09: "name with no source",
  C10: "may be the same",
  C11: "file name used twice",
  C12: "layout",
  C13: "evidence link drawn as a line",
  C14: "no Connections section",
  C15: "connections on a page that draws no line",
  C16: "cited line that is not there",
  C17: "the soul and manner pages are the desk's own",
  C18: "soul text that is not read",
  C19: "assistant name the pages cannot say",
  C20: "lead id that is not ours",
  C21: "two personas match the same leads",
  C22: "a part of the profile that finds no one",
  C23: "page with no timestamp",
  C24: "path from this computer on a page",
  C25: "no type on a page of the model, views or merges",
};
// C20 (Track G, row G1): a store lead id is the lead store's own id for one listing, the
// SHA-256 hex of its source (people/leads.py lead_id): exactly 64 characters of 0 to 9 and a to f.
// assign_lead holds its lead_id to this shape before it writes (write/writers.js), and C20 reads
// the names-supplied list's lead_id cells back against it. The one shape both read.
const STORE_LEAD_ID = /^[0-9a-f]{64}$/u;
const SUPPLIED = "queues/supplied.md";
const STORE_ID_SAID = "64 characters of 0 to 9 and a to f";
// The list the nightly placement's rows carry (write/writers.js PLACE_LIST).
const PLACED_LIST = "icp-record";

// C20's findings on a names-supplied list's text: (a) a lead_id cell that is neither the blank mark
// nor a store lead id's shape, one finding per row; (b) one store lead id on rows for two or more
// different desk pages, one finding per id; (c) a row the nightly placement made (its list
// icp-record) whose lead_id is the blank mark: the placed row has lost its store lead id. A blank
// lead_id on another list is clean, as is a desk assignment of an earlier placed row for the
// same page. The list's first table is read, as the writer reads it,
// through the desk's one table reader (render/desk.js readTable: a blank mark is null, and so is a
// cell a short row lacks). A list with no lead_id column has nothing to read. A finding names the row
// and its lead, never the cell's value: the value may be anything written by hand, and an id is not
// shown on the desk. A lead is the page its link names, read as the desk's link reader reads one
// (check/text.js linkName: the name stripped), so `[[ a ]]` and `[[a]]` are one page. A finding of
// (b) names the rows the id is on, so two ids each on the same pages' rows are two findings.
const andList = (said) => `${said.slice(0, -1).join(", ")} and ${said[said.length - 1]}`;
function leadIdsNotOurs(body) {
  const lines = splitLines(body);
  const first = lines.findIndex((line) => line.startsWith("|"));
  if (first === -1) return [];
  let end = first;
  while (end < lines.length && lines[end].startsWith("|")) end += 1;
  const rows = readTable(lines.slice(first, end).join("\n"));
  if (!rows.length || !Object.hasOwn(rows[0], "lead_id")) return [];
  const out = [];
  const onId = new Map();
  const placedPages = new Set();
  rows.forEach((row, i) => {
    const id = row.lead_id;
    const page = typeof row.lead === "string" ? strip(unlinkCell(row.lead)) : "";
    // the lead named as every rule names a page, by its link
    const lead = page === "" ? "no lead" : `[[${page}]]`;
    const placed = typeof row.list === "string" && strip(row.list) === PLACED_LIST;
    if (id === null) {
      const copy = ["assigned", "contacted", "met", "researched"].includes(row.state) &&
        (!Object.hasOwn(row, "seat") || Boolean(row.seat)) &&
        row.tier == null && row.persona == null && placedPages.has(page);
      if (placed && !copy) {
        out.push(`row ${i + 1} (${lead}): its lead_id is the blank mark ·, and its list ${PLACED_LIST} says the lead store placed it`);
      }
      return;
    }
    if (!STORE_LEAD_ID.test(id)) {
      out.push(`row ${i + 1} (${lead}): its lead_id is neither the blank mark · nor a store lead id, ${STORE_ID_SAID}`);
      return;
    }
    // assignLead supplies a destination where the column exists, with blank persona and tier.
    const worked = row.state != null && !["new", "withdrawn"].includes(row.state);
    const placedCells = Object.hasOwn(row, "persona") ? ordinal(row.persona) !== null :
      row.seat === null || (!Object.hasOwn(row, "seat") && PROFILE_TIERS.includes(row.tier));
    const original = (row.state === "new" && row.seat == null) ||
      (worked && placedCells);
    if (placed && original && page !== "") placedPages.add(page);
    if (!onId.has(id)) onId.set(id, { pages: new Set(), rows: [] });
    onId.get(id).rows.push(i + 1);
    if (page !== "") onId.get(id).pages.add(page);
  });
  for (const { pages, rows: at } of onId.values()) {
    if (pages.size < 2) continue;
    const named = sortedText([...pages]).map((slug) => `[[${slug}]]`);
    out.push(`${andList(named)} carry one store lead id, on rows ${andList(at.map(String))}, so more than one desk page claims one store lead`);
  }
  return out;
}
// C21 and C22 (Track G, row G10): the ideal client profile as the nightly placement found it, on
// the desk head's graph. Both list on the placement's status page (write/writers.js PLACE_STATUS),
// which stays a generated page no rule checks: it is read here as data, as C20 reads the list.
// A persona is named by its ordinal and the profile's version, never by a name (8.1-I). Neither
// reads the profile page under context/.
const STATUS_PAGE = "views/icp-placement.md";
const PROFILE_TIERS = ["P0", "P1", "P2"];
// Seven mornings in a row: the morning a persona's pool first read dry, and six more.
const DRY_MORNINGS = 7;
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ordinal = (value) => (/^[1-9][0-9]{0,5}$/u.test(String(value === null || value === undefined ? "" : value).trim()) ? Number(String(value).trim()) : null);
const dayOf = (value) => {
  const text = String(value === null || value === undefined ? "" : value).trim().slice(0, 10);
  return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`)) ? text : null;
};
const dayWords = (iso) => `${Number(iso.slice(8, 10))} ${SHORT_MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const daysFrom = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

// C21: the leads placed under one persona that matched another too (the placement's also_matched
// on each lead page, R2's overlap), of the version the status page was placed from alone, so a
// pair from an older version is not listed for good: one finding a pair of personas, never one a
// lead.
const headOf = (page) => (page.head !== null && typeof page.head === "object" && !Array.isArray(page.head) ? page.head : {});
function overlapsOf(pages, statusPage) {
  const version = ordinal(headOf(statusPage).icp_version);
  if (version === null) return [];
  const pairs = new Map();
  for (const page of pages) {
    const head = page.head;
    if (head === null || typeof head !== "object" || Array.isArray(head) || head.role !== "lead") continue;
    const placedUnder = ordinal(head.persona);
    const tier = typeof head.tier === "string" && PROFILE_TIERS.includes(head.tier.trim()) ? head.tier.trim() : null;
    if (placedUnder === null || ordinal(head.icp_version) !== version || tier === null || !Array.isArray(head.also_matched)) continue;
    for (const other of new Set(head.also_matched.map(ordinal).filter((n) => n !== null && n !== placedUnder))) {
      const [a, b] = placedUnder < other ? [placedUnder, other] : [other, placedUnder];
      const key = `${a}\n${b}`;
      if (!pairs.has(key)) pairs.set(key, { a, b, leads: 0, under: new Set(), tiers: new Set() });
      const pair = pairs.get(key);
      pair.leads += 1;
      pair.under.add(placedUnder);
      pair.tiers.add(tier);
    }
  }
  return [...pairs.values()]
    .sort((x, y) => x.a - y.a || x.b - y.b)
    .map((pair) => {
      const one = pair.under.size === 1 && pair.tiers.size === 1;
      const placed = one ? `each was placed under persona ${[...pair.under][0]} (${[...pair.tiers][0]})` : "each was placed under one of the two";
      return (
        `Personas ${pair.a} and ${pair.b} of version ${version} both matched ${pair.leads} of the leads placed; ${placed}. ` +
        "The next revision of your ideal client profile can draw the two apart."
      );
    });
}

// C22: (a) a persona of the version the status page was placed from whose pool on our record reads
// dry with a dry_since at least six days before the page's own run: seven days spanned, not seven
// runs. The night job carries dry_since from one written status page to the next while the
// persona's ordinal reads dry, across a night with no run and across a new version, so the words
// claim only that every run since that day found the pool dry, under this version or an earlier
// one; (b) a tier with no persona in that version. A pool that is not available (a persona outside
// India among them) or whose room went to another is never dry, so never listed here.
function gapsOf(page) {
  const head = headOf(page);
  const version = ordinal(head.icp_version);
  const runOn = dayOf(head.run_on);
  if (version === null || runOn === null || typeof page.body !== "string") return [];
  const rows = readTable(page.body).filter((row) => ordinal(row.persona) !== null);
  if (!rows.length) return [];
  const out = [];
  for (const row of rows) {
    const since = dayOf(row.dry_since);
    const tier = typeof row.tier === "string" ? strip(row.tier) : "";
    if (typeof row.record !== "string" || strip(row.record) !== "dry" || since === null || daysFrom(since, runOn) < DRY_MORNINGS - 1) continue;
    out.push(
      `Persona ${ordinal(row.persona)} of version ${version} (${tier}): every run since ${dayWords(since)}, under this version or an earlier one, ` +
        `found no leads in our data to add for persona ${ordinal(row.persona)}, over seven days or more. ` +
        "The next revision of your ideal client profile can widen its lines or its geography line.",
    );
  }
  const held = new Set(rows.map((row) => (typeof row.tier === "string" ? strip(row.tier) : "")));
  for (const tier of PROFILE_TIERS.filter((t) => !held.has(t))) {
    out.push(`Version ${version} of your ideal client profile has no persona in ${tier}, so nothing is placed as ${tier}. The next revision can add one.`);
  }
  return out;
}

// C18 (DESK-156, F7): the page the soul's written copy is on, and what the check says when its text
// is not the soul the assistant speaks from. `name` is the desk's assistant name as lib/persona.js
// answers it. The founder's words (c/5908751152).
const SOUL_COPY = "soul.md";
const soulNotRead = (name) =>
  "soul.md's text differs from the soul this plugin ships, so it is not read: " +
  `${name} speaks from the shipped soul. Its text is a copy for reading. To change how ${name} ` +
  "speaks, give feedback in your own words.";
// C19 (DESK-156, done-when 10): what the check says when desk.md sets an assistant_name the pages
// cannot say. `reason` is the persona's `refused`, in words, never the value; `name` is the name
// every page says instead. The founder's words (c/5910700954).
const nameNotSaid = (reason, name) =>
  `desk.md sets assistant_name to a value the pages cannot say (${reason}), so every page says ${name}; ` +
  "write a name a reader can see, with no control or invisible characters, markup, slashes or line " +
  "breaks, and at most 40 characters.";
const NO_SECTION = "no `## Connections` heading; connection lines are read only there";
const SECOND_SECTION = "a second `## Connections` heading; only the first is read";
const UNCLOSED_FENCE = "a fenced block was opened and never closed, so the lines after it were not read";
// The rule that says a connection the person named in a header has no proof line.
const UNBACKED = "C06";
// The pages a desk must hold. celorus/index.md is not listed: it is what makes a folder a desk,
// so the door decides it, and a folder without it is refused before the check runs.
const REQUIRED = [
  "desk.md",
  "log.md",
  "desk-log.md",
  "motion-spec.md",
  "register.md",
  "marks.md",
  "queues/supplied.md",
  "queues/follow-ups.md",
  "queues/book.md",
  "crm/README.md",
  "context/tone.md",
  "context/never-say.md",
  "context/notes.md",
  "rules/rulebook.md",
  "model/model.md",
  "model/connections.md",
  "model/own-words.md",
];
// The pages a seat's graph must hold on layout 3 (engine/layout): the desk-wide pages are the
// common space's, and the two queues each seat keeps sit in their parts.
const REQUIRED_V3 = [
  "desk.md",
  "log.md",
  "desk-log.md",
  "marks.md",
  "shared/queues/follow-ups.md",
  "personal/queues/book.md",
  "rules/rulebook.md",
  "model/model.md",
  "model/connections.md",
];
// The folders the check does not read as pages: the model (read as the model), the generated
// views and the merge records.
const SKIP_TOP = new Set(["model", "views", "merges"]);
const NAME_SOURCE_KINDS = new Set(["conversation", "sent", "brief", "research"]);
// A log line: its title, a dated heading, or a timed entry.
const LOG_LINE = new RegExp(
  `^(?:# Log|## [0-9]{4}-[0-9]{2}-[0-9]{2}|\\* [0-9]{2}:[0-9]{2}${values.BLANK_CLASS}*\\u00b7${values.BLANK_CLASS}*.+)?$`,
  "u",
);
// The supplied forms of a name source; the list part in either case.
const NAME_SOURCE_FORM = /^(?:supplied-[A-Za-z0-9-]+|book|crm-export-[0-9]{4}-[0-9]{2}-[0-9]{2})$/u;

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

// A page as a model page is opened: its problem, or "no header" when it has none.
function problemOf(root, rel) {
  const page = readPage(root, rel);
  return page.problem || (page.head === null ? NO_HEADER : null);
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function titlesOf(page) {
  const aliases = own(page.head, "aliases");
  return [own(page.head, "title"), ...items(truthy(aliases) ? aliases : [])].filter(truthy).map(show);
}

// The words of a page's title and aliases, each set of words in order, for C10.
function namesOf(page) {
  return new Set(titlesOf(page).map((n) => (n.toLowerCase().match(/[a-z0-9]+/g) || []).sort().join(" ")));
}

// For C10 too: the firm pages one name apart from a page by its legal ending alone (lib/firmname.js).
function firmsAlike(group) {
  const firms = new Firms();
  for (const page of group) for (const title of titlesOf(page)) firms.add(title, page);
  return new Map(group.map((page) => [page, new Set(titlesOf(page).map((title) => firms.pageOf(title, page)))]));
}

// The file names a page is remembered as not the same as, always as a list.
function notSameAs(pageHead) {
  const value = own(pageHead, "not_same_as");
  if (value === undefined || value === null || value === "") return [];
  return Array.isArray(value) ? value.map(show) : [show(value)];
}

function compareFindings(a, b) {
  return compareText(a.page, b.page) || compareText(a.rule, b.rule) || compareText(a.message, b.message);
}

// The check's pages: every page under celorus/ but the model, the views and the merge records,
// from the desk reader's pages (lib/desk.js readDesk). A page with no header carries no problem
// here: having none is the rules' to say. Nor does a stamps page whose stamp is not one value:
// its header parsed, so every rule runs on it as on any page, and the stamp problem rides
// beside as `stampProblem`, which the rules list as a C12 of its own.
function checkPages(readPages) {
  return readPages
    .filter((page) => !SKIP_TOP.has(page.rel.split("/")[0]))
    .map((page) => {
      const own = page.problem === NO_HEADER || page.problem === STAMP_NOT_ONE_VALUE ? null : page.problem;
      const checked = new Page(page.rel, values.asPython(page.head), page.body, own);
      checked.stampProblem = page.problem === STAMP_NOT_ONE_VALUE ? page.problem : null;
      return checked;
    });
}

// The findings kept by a scope: those on the pages it names and, when `linked` is given (the
// page rules ran), on the pages those link, one hop. A filter over one run's findings.
function narrowFindings(findings, scope, linked) {
  const wanted = new Set(scope);
  if (linked) {
    for (const rel of scope) for (const other of linked(rel)) wanted.add(other);
  }
  return findings.filter((finding) => wanted.has(finding.page));
}

// C23 to C25 (DESK-394): the three things the old verify mode of install-desk checked by hand, which
// DESK-378 moved onto this check. Each lists a page and never blocks, writes or changes it.
// - C23: a page with a header but no timestamp. The old mode's pages: every page under celorus/
//   outside model/ and views/ (merges/ counted, so it does here), but the index and the log, which
//   the old mode set apart (an index has only okf_version; the log has no header). The soul's page
//   and a seat's manner page are set apart too: the set-up writes them with no timestamp (C17, the
//   desk's own). A page whose header carries generated_by is set apart too: the engine wrote it, and
//   its writer decides its header (a firm card and a placed lead page carry no timestamp by design).
//   A timestamp that is empty is none, as C02 reads an empty type or title.
// - C24: an absolute path written on a page, header or body, a line in a fenced block too, since it
//   still names this computer's folders. It is found by the one path finder (render/screen.js
//   pathsSaid: a drive, a home folder or a scratch folder, but not a ~/ path), so no second finder
//   stands beside it, with two more starts that finder does not know (a /Volumes/ or /mnt/ path),
//   and a path inside a web link is a link's, not this computer's. The finding names the lines,
//   never the path.
// - C25: a page under model/, views/ or merges/ (which the rules above do not read as pages) whose
//   header lost its type. Outside those folders C02 says it.
const PATH_LINES_NAMED = 10;
// A home-relative path (~/folder) names no user and reads the same on any machine, and the set-up
// writes one into desk.md (the seat pointer), so C24 leaves it out; pathsSaid still says it for its
// other callers.
const HOME_RELATIVE = /(?<![\p{L}\p{N}_.~\\/-])~[\\/][^\s"'`<>|]*/gu;
// A web link's address (an http or https link) holds a path that is the site's, not this
// computer's, so a line is read with its web links taken out. Any other scheme names a place a
// machine reaches (a file, a share, a remote folder), so its path stays in and pathsSaid reads it.
// A link ends at white space, a quote, a bracket, "," or "|", and at "=" when a slash follows it
// (a query's value that is a path: ?p=/folder is no part of the site).
const WEB_LINK = /\bhttps?:\/{2}(?:[^\s"'`<>)\]|,=]|=(?![\\/]))*/giu;
// The two starts of a machine's path the one finder does not say: a mounted volume (macOS) and a
// mount (Linux, WSL). Found at a root only, so "work/mnt/x" in a sentence is no path, and also
// after a file link's scheme or host, and after an editor link's file host (a volume path written
// into either). /opt/ is left out: a program's folder is on a site as often as on a
// computer.
const MOUNT_PATH =
  /(?:(?<![\p{L}\p{N}_.~\\/:-])|(?<=\bfile:(?:[\\/]{2}[^\\/\s"'<>]*)?)|(?<=:\/{2}file))[\\/]+(?:Volumes|mnt)[\\/]+[^\\/\s"'`<>|]/iu;
const TIMELESS_ONLY = new Set(["index.md", "log.md"]);
const isFolderPage = (page) => typeof page.rel !== "string" || page.rel.endsWith("/");
const leafOf = (rel) => rel.slice(rel.lastIndexOf("/") + 1);

// The lines of a page's own text (header and body), 1-based, whose text holds a path.
function pathLinesOf(root, rel) {
  let raw;
  try {
    // Only a regular file is opened, as the reader opens one (lib/desk.js readPage): a named pipe
    // is named by the reader and never read here, where it would wait for ever.
    const file = path.join(root, ...rel.split("/"));
    if (!fs.statSync(file).isFile()) return [];
    raw = fs.readFileSync(file);
  } catch {
    return [];
  }
  const lines = new TextDecoder("utf-8", { fatal: false, ignoreBOM: true }).decode(raw).replace(/\r\n?/g, "\n").split("\n");
  const found = [];
  lines.forEach((line, index) => {
    // A path holds a separator, a tilde or, written out, a percent escape or a look-alike
    // separator; any other line cannot hold one, so it is not read.
    if (!/[\\/~%\u0080-￿]/u.test(line)) return;
    const held = line.replace(WEB_LINK, "x").replace(HOME_RELATIVE, "x");
    if (pathsSaid(held) !== held || MOUNT_PATH.test(held)) found.push(index + 1);
  });
  return found;
}

function pathLinesSaid(lines) {
  const shown = lines.slice(0, PATH_LINES_NAMED).map(String);
  const more = lines.length - shown.length;
  const named =
    more > 0 ? `${shown.join(", ")} and ${more} more` : shown.length === 1 ? shown[0] : andList(shown);
  const one = lines.length === 1;
  return `${one ? "line" : "lines"} ${named} ${one ? "holds" : "hold"} a path from this computer; write the file's name alone`;
}

function nameThree(root, readPages, add, isSoul) {
  for (const page of readPages) {
    if (isFolderPage(page)) continue;
    const top = page.rel.split("/")[0];
    const leaf = leafOf(page.rel);
    const head = values.isMapping(page.head) ? values.asPython(page.head) : null;
    if (head !== null && !TIMELESS_ONLY.has(leaf)) {
      if (
        top !== "model" &&
        top !== "views" &&
        isEmpty(own(head, "timestamp")) &&
        isEmpty(own(head, "generated_by")) &&
        !isSoul({ rel: page.rel, type: own(head, "type") })
      ) {
        add("C23", page.rel, "no timestamp; write the day and time the page was made in its header");
      }
      if (SKIP_TOP.has(top) && isEmpty(own(head, "type"))) {
        add("C25", page.rel, "no type; write the page's type in its header");
      }
    }
    const lines = pathLinesOf(root, page.rel);
    if (lines.length) add("C24", page.rel, pathLinesSaid(lines));
  }
}

// Checks the desk at `desk` (its folder) whose pages under celorus/ are `readPages`, in path
// order. `scope`, when given, keeps the findings on those pages and on the pages they link;
// where the rules stop at the layout they read no page, so it keeps those pages' findings alone.
// Returns the findings, sorted by page, rule and message. `read`, when given, is told which
// pages the rules read: `read.pages`, the paths under celorus/ of the model's pages and of
// every page the page rules ran on, or null when desk.md or the model is missing or cannot be
// read and the rules stopped at the desk's layout; `read.rules`, the rules that ran: C12
// alone when the rules stopped at the layout, since only its layout checks ran, and every
// rule otherwise; and `read.linked`, the paths of the pages a page links (one hop), or null
// when the page rules did not run. A scope applied later with narrowFindings(findings, scope,
// read.linked) keeps what this run would have kept for it.
function checkDesk(desk, readPages, scope = null, read = {}) {
  const root = path.join(desk, "celorus");
  const found = new Map();
  let modelShort = false;
  read.pages = null;
  read.rules = ["C12"];
  read.linked = null;

  // `fromModel` marks a finding that reads a part of the model kept on its own page; when a
  // page under model/ cannot be read, that part is missing, not empty, and says nothing.
  // A finding quotes a page's line as the page holds it, but for a path in it, said as "(a path)"
  // (R73: no answer repeats a path; 0.19.0 K4b): the page, the rule and the rest of the line stay.
  function add(rule, rel, raw, fromModel = false) {
    if (fromModel && modelShort) return;
    const message = pathsSaid(raw);
    const finding = { page: rel, rule, message };
    found.set(JSON.stringify([rel, rule, message]), finding);
  }

  // Every finding with no scope; with one, those kept for it.
  function done() {
    const all = [...found.values()].sort(compareFindings);
    return scope === null ? all : narrowFindings(all, scope, read.linked);
  }

  // A seat's graph (layout 3) holds its pages in parts and reads the common space beside it.
  const graph = isFile(path.join(root, "desk.md")) && same(own(values.asPython(readPage(root, "desk.md").head) || {}, "layout_version"), 3);
  for (const rel of graph ? REQUIRED_V3 : REQUIRED) {
    if (!isFile(path.join(root, ...rel.split("/")))) add("C12", rel, "missing");
  }
  if (!["desk.md", "model/model.md", "model/connections.md"].every((rel) => isFile(path.join(root, ...rel.split("/"))))) {
    return done();
  }
  const broken = [];
  for (const rel of ["model/model.md", "model/connections.md"]) {
    const why = problemOf(root, rel);
    if (why) broken.push([rel, why]);
  }
  for (const [rel, why] of broken) add("C12", rel, why);
  if (broken.length) return done();
  let m;
  try {
    m = model.loadDeskModel(root);
  } catch (err) {
    if (!(err instanceof model.ModelUnreadable)) throw err;
    add("C12", err.rel, "the model cannot be read from this page");
    return done();
  }
  for (const [rel, why] of m.unreadable) add("C12", rel, why);
  // A page under model/ that cannot be read may be the page that held the kinds, the lists or
  // the desk's own words, so the rules that read those stand down; the page is named above.
  modelShort = m.unreadable.size > 0;
  const drawsSet = new Set(m.draws);
  if (!m.draws.length) add("C12", "model/connections.md", "names no draws, so no connection draws a line");
  for (const conn of sortedText(m.draws.filter((c) => !m.connEnds.has(c)))) {
    add("C12", "model/connections.md", `${conn} draws a line but no entry names its ends`);
  }
  if (m.draws.length) {
    for (const conn of sortedText(m.drawsAny.filter((c) => !drawsSet.has(c)))) {
      add("C12", "model/connections.md", `${conn} says it draws a line but is not in \`draws\``);
    }
  }
  const proofRequired = new Set(m.proofRequired.filter((c) => typeof c === "string"));
  for (const conn of sortedText(new Set(m.draws.filter((c) => !proofRequired.has(c))))) {
    add("C12", "model/connections.md", `${conn} draws a line but is not in \`proof_required\``);
  }
  for (const conn of sortedText(m.connEnds.keys())) {
    const ends = m.connEnds.get(conn);
    for (const word of sortedText(new Set([...ends[0], ...ends[1]].filter((w) => !m.kinds.has(w))))) {
      add("C12", "model/connections.md", `${conn}: ${word} is not a kind of page`, true);
    }
  }
  if (!m.kinds.has("firm")) {
    add("C12", "model/connections.md", 'no kind is named "firm", so the rule about leaving one reads from nothing', true);
  }

  // The connections page states every connection twice: in its header, which the desk runs on,
  // and as a list under the text. The two are compared.
  const connectionsPage = readPage(root, "model/connections.md");
  const connectionsHead = values.asPython(connectionsPage.head);
  const header = new Map();
  for (const entry of items(truthy(own(connectionsHead || {}, "connections")) ? own(connectionsHead, "connections") : []).map(show)) {
    const at = entry.indexOf(": ");
    if (at === -1) continue;
    header.set(entry.slice(0, at), model.said(entry.slice(at + 2)));
  }
  const prose = model.proseEntries(connectionsPage.body);
  if (header.size) {
    const either = new Set([...header.keys(), ...prose.keys()]);
    for (const conn of sortedText([...either].filter((c) => header.has(c) !== prose.has(c)))) {
      const missing = header.has(conn) ? "the list under the text" : "the header";
      add("C12", "model/connections.md", `${conn} is not in ${missing}`);
    }
  }
  for (const conn of sortedText([...header.keys()].filter((c) => prose.has(c)))) {
    if (header.get(conn) !== prose.get(conn)) {
      add("C12", "model/connections.md", `${conn} is written twice and the two disagree`);
    }
  }
  for (const word of sortedText(new Set(m.systemTypes.filter((w) => typeof w === "string" && m.kinds.has(w))))) {
    add("C12", "model/model.md", `${word} is both a system type and a kind of page`);
  }
  const deskHead = values.asPython(readPage(root, "desk.md").head) || {};
  if (!same(own(deskHead, "layout_version"), 2) && !graph) add("C12", "desk.md", "layout_version is not 2");
  for (const entry of m.ownUnread) add("C04", m.ownWordsPage, `${entry}: cannot be read as a list word`);
  for (const [listName, words] of m.ownPack) {
    const standard = m.lists.get(listName) || [];
    for (const [word, target] of words) {
      if (holds(standard, word)) {
        add(
          "C04",
          m.ownWordsPage,
          `${listName}: ${word} is now also a standard word; the desk's meaning is kept, decide which`,
          true,
        );
      }
      if (!holds(standard, target)) {
        add("C04", m.ownWordsPage, `${listName}: ${word} -> ${target}: ${target} is not a ${listName} word`, true);
      }
    }
  }

  const pages = checkPages(readPages);
  read.pages = [...m.files.map((name) => `model/${name}`), ...pages.map((page) => page.rel)];
  read.rules = Object.keys(RULES);
  const byStem = new Map();
  for (const page of pages) {
    if (!byStem.has(page.stem)) byStem.set(page.stem, []);
    byStem.get(page.stem).push(page);
  }
  // A link on a graph opens a page of the graph or of the common space beside it.
  const commonAt = graph ? commonOfGraph(desk) : null;
  const common = commonAt === null ? null : readCommon(commonAt);
  const commonStems = new Set(common ? common.pages.filter((p) => p.rel.endsWith(".md")).map((p) => p.rel.slice(p.rel.lastIndexOf("/") + 1, -3)) : []);
  const opens = (stem) => byStem.has(stem) || commonStems.has(stem);
  const kindOf = new Map();
  for (const page of pages) if (model.isKind(m, page.type)) kindOf.set(page.stem, page.type);
  const namedFor = model.namedFor(m);
  const drawn = model.drawnKinds(m);
  const isSystem = (page) => model.furniture(m, page);
  // The file names only furniture answers to: the walk reaches no page of that name.
  const furniture = new Set();
  for (const [stem, group] of byStem) if (group.every((p) => isSystem(p))) furniture.add(stem);
  // The walk's view of the desk: the file names a path may run through, and each one's kind.
  const reached = new Map();
  for (const page of pages) if (model.walked(m, page)) reached.set(page.stem, page.type);

  // C15: a line the census counts is a line this check lists, with the line.
  function c15(page, listedByLayout) {
    const name = page.name;
    let what = name === "index.md" ? "an index" : truthy(page.type) ? `a ${show(page.type)} page` : "";
    what = what || "this page";
    const lines = splitLines(page.outside);
    const span = sectionSpan(lines, "Connections");
    const under = span ? lines.slice(span[0], span[1]) : [];
    lines.forEach((raw, index) => {
      if (span && span[0] <= index && index < span[1]) return;
      const read = proofMatch(raw);
      if (read === null || !model.turnedAway(m, read)) return;
      const heads = (span ? lines.slice(span[1], index) : []).map(headingOf).filter((h) => h !== null);
      const last = heads[heads.length - 1];
      const second = heads.length > 0 && last[0] === 2 && last[1] === "Connections";
      const where = second ? "under a second Connections heading" : "outside the Connections section";
      add("C15", page.rel, `a proof line ${where}: ${strip(raw)}`);
    });
    const onWalk = model.walked(m, page);
    const here = reached.get(page.stem);
    for (const raw of under) {
      const line = strip(raw);
      if (!line) continue;
      const read = proofMatch(raw);
      if (listedByLayout && (read === null || (read.proof !== "guessed" && !hasLink(read.target)))) continue;
      if (!onWalk) {
        if (read === null || model.turnedAway(m, read)) {
          add("C15", page.rel, `under Connections on ${what}, which draws no line: ${line}`);
        }
        continue;
      }
      if (read === null) {
        add("C15", page.rel, `under Connections, not read as a proof line: ${line}`);
        continue;
      }
      if (!model.turnedAway(m, read) || model.endsOf(m, read.conn) === null) continue;
      const conn = read.conn;
      if (!model.drawsOn(m, here, conn)) {
        add("C15", page.rel, `${conn} does not join ${what}, so it draws no line here: ${line}`);
        continue;
      }
      const links = linksIn(read.target);
      if (!links.length) {
        add("C15", page.rel, `the target is not a link, so the walk takes the line nowhere: ${line}`);
        continue;
      }
      const far = links.filter((end) => end !== page.stem);
      if (!far.length) {
        add("C15", page.rel, `[[${page.stem}]] is this page itself, so the line draws no line: ${line}`);
      }
      for (const end of far) {
        if (!opens(end)) {
          add("C15", page.rel, `[[${end}]] is no page on this desk, so the line draws nothing to it: ${line}`);
        } else if (!reached.has(end)) {
          const why = furniture.has(end)
            ? "is part of the desk itself and draws no line"
            : "has no kind and sits outside every kind's folder, so the walk never reaches it";
          add("C15", page.rel, `[[${end}]] ${why}: ${line}`);
        } else if (!(model.leaves(m, here, reached.get(end), conn) || model.leaves(m, reached.get(end), here, conn))) {
          add("C15", page.rel, `${conn} does not run from a firm to a firm, so it draws no line to [[${end}]]: ${line}`);
        }
      }
    }
  }

  const listed = namedList();
  for (const page of pages) {
    const name = page.name;
    if (page.problem !== NOT_UTF8) {
      const kindPage = page.head !== null && model.isKind(m, page.type);
      c15(page, !page.problem && kindPage && name !== "index.md" && name !== "log.md");
    }
    if (page.stampProblem) add("C12", page.rel, page.stampProblem);
    if (page.problem) {
      add("C12", page.rel, page.problem);
      continue;
    }
    if (name === "index.md") {
      if (page.rel === "index.md") {
        if (!same(page.head, { okf_version: "0.2" })) add("C12", page.rel, 'the index header holds only okf_version "0.2"');
      } else if (page.head !== null) {
        add("C12", page.rel, "an index below the root has no header");
      }
      if (page.fenceOpen) add("C12", page.rel, UNCLOSED_FENCE);
      continue;
    }
    if (name === "log.md") {
      if (page.head !== null) add("C12", page.rel, "the log has no header");
      for (const line of splitLines(page.body)) {
        if (!LOG_LINE.test(line)) add("C12", page.rel, `log line of another shape: ${head(line, 60)}`);
      }
      continue;
    }
    if (page.head === null) {
      add("C12", page.rel, "no header");
      continue;
    }
    // A fence opened and never closed takes the lines below it; the two rules that would have
    // to assume something about those lines stand down on this page (C06, and C05 for links
    // in the body).
    if (page.fenceOpen) add("C12", page.rel, UNCLOSED_FENCE);
    const headerLinks = linksIn(Object.values(page.head));
    const bodyLinks = page.fenceOpen ? [] : linksIn(page.outside);
    for (const target of new Set([...headerLinks, ...bodyLinks])) {
      if (!opens(target)) add("C05", page.rel, `[[${target}]] points at nothing`);
    }
    for (const key of m.everyPageMust) {
      if (isEmpty(own(page.head, key))) add("C02", page.rel, `no ${show(key)}`);
    }
    const t = page.type;
    if (!truthy(t)) continue;
    const kind = model.isKind(m, t) ? m.kinds.get(t) : null;
    if (kind === null && !isSystem(page)) {
      add("C01", page.rel, `${show(t)} is not a kind of page`, true);
      continue;
    }
    for (const key of Object.keys(page.head)) {
      const value = page.head[key];
      if (
        key === "sources" &&
        Array.isArray(value) &&
        value.every((v) => values.isMapping(v) && hasOwn(v, "resource"))
      ) {
        continue;
      }
      if (values.isMapping(value) || (Array.isArray(value) && value.some((v) => values.isMapping(v) || Array.isArray(v)))) {
        add("C12", page.rel, `${key} is nested; headers are flat`);
      }
    }
    const outsideLines = splitLines(page.outside);
    const span = sectionSpan(outsideLines, "Connections");
    if (kind === null) continue;
    const packs = items(truthy(own(kind, "packs")) ? own(kind, "packs") : []);
    if (packs.length && m.pack && !holds(packs, m.pack)) {
      add("C01", page.rel, `${t} belongs to the ${packs.map(show).join(" or ")} pack; this desk runs ${m.pack}`);
    }
    if (graph) {
      // On a graph a page sits in a part, under its kind's folder there.
      const at = partOf(page.rel);
      const inner = at === null ? null : at.inner.includes("/") ? at.inner.slice(0, at.inner.lastIndexOf("/")) : ".";
      if (!same(inner, kind.folder)) add("C12", page.rel, `a ${t} page belongs in shared/${show(kind.folder)}/ or personal/${show(kind.folder)}/`);
    } else if (!same(page.folder, kind.folder)) add("C12", page.rel, `a ${t} page belongs in ${show(kind.folder)}/`);
    if (drawn.has(t)) {
      for (const key of Object.keys(page.head)) {
        if (drawsSet.has(key) || namedFor.get(t).has(key)) continue;
        for (const target of linksIn(page.head[key])) {
          add("C13", page.rel, `${key} [[${target}]] in the header would draw a line`);
        }
      }
    }
    for (const key of items(kind.must_have)) {
      if (isEmpty(own(page.head, key))) add("C02", page.rel, `no ${show(key)}`);
    }
    if (holds(m.accountKinds, t)) {
      const held = m.accountFields.filter((k) => truthy(own(page.head, k)));
      if (held.length && held.length !== m.accountFields.length) {
        const missing = m.accountFields.filter((k) => !held.some((h) => same(h, k)));
        add("C02", page.rel, `the account role needs all three: no ${missing.map(show).join(", ")}`);
      }
    }
    for (const [field, listName] of m.fieldLists) {
      if (!hasOwn(page.head, field)) continue;
      const standard = m.lists.get(listName) || [];
      const pack = m.ownPack.get(listName) || new Map();
      const deskWords = m.ownDesk.get(listName) || [];
      if (!standard.length && !pack.size && !deskWords.length) continue;
      const valid = new Set([...standard.filter((w) => typeof w === "string"), ...pack.keys(), ...deskWords]);
      const value = page.head[field];
      for (const one of Array.isArray(value) ? value : [value]) {
        if (one === null || one === "") continue; // an empty detail is C02's to list
        if (!valid.has(show(one))) add("C03", page.rel, `${field} ${show(one)} is on no list`, true);
      }
    }
    if (t === "sent" && truthy(own(page.head, "file"))) {
      const file = show(page.head.file);
      // On the desk server, a file the link did not send (not text, or a folder) is read from the
      // list the link sends with the call (`namedList`). A known difference from
      // the laptop, accepted as it stands: a `file:` with a part that starts
      // with a dot (`.attach/x.pdf`) is never sent or listed, as nothing with a dot part leaves
      // the laptop, so on the server it reads as not there while the laptop looks it up. A second,
      // accepted the same way: a `file:` the header reads as anything but text (`1.0`,
      // `yes`) is never sent or listed, as the link takes text only, so on the server it reads as
      // not there while the laptop looks up what the check prints (`1.0`, `True`).
      const found = lookedFor(file) ? (whatIsAt(atDesk(desk, file)) ?? listedAs(listed, page.head.file)) : null;
      if (found === null) add("C05", page.rel, `file ${file} is not there`);
      else if (found !== "a file") add("C05", page.rel, `file ${file} is ${found}, not a file`);
    }
    const foundSection = sectionOf(page.outside, "Connections");
    if (drawn.has(t) && foundSection === null && !page.fenceOpen) add("C14", page.rel, NO_SECTION);
    if (span && outsideLines.slice(span[1]).some((line) => isHeading(line, 2, "Connections"))) {
      add("C12", page.rel, SECOND_SECTION);
    }
    const section = foundSection || "";
    const proofLines = splitLines(section).map(proofMatch).filter((r) => r !== null);
    for (const r of proofLines) {
      if (r.proof === "guessed" && hasLink(r.target)) add("C07", page.rel, `${r.conn} ${r.target}: a guess drawn as a line`);
    }
    for (const raw of splitLines(section)) {
      if (!strip(raw)) continue;
      const read = proofMatch(raw);
      if (read === null) {
        add("C12", page.rel, `under Connections, not read as a proof line: ${strip(raw)}`);
        continue;
      }
      if (m.connWords.length && !m.connWords.includes(read.conn)) {
        add("C03", page.rel, `${read.conn} is on no list of connections`, true);
      } else if (read.proof !== "guessed" && !hasLink(read.target)) {
        add("C12", page.rel, `the target is not a link: ${strip(raw)}`);
      }
    }
    // Stood down on an open fence: the lines below it could not be read.
    for (const conn of page.fenceOpen ? [] : m.proofRequired) {
      for (const target of linksIn(own(page.head, conn))) {
        const matching = proofLines.filter(
          (r) => same(r.conn, conn) && (linksIn(r.target).includes(target) || slug(r.target) === target),
        );
        if (!matching.length) add(UNBACKED, page.rel, `${show(conn)} [[${target}]] has no proof line`);
        else if (matching.every((r) => r.proof === "guessed")) {
          add("C07", page.rel, `${show(conn)} [[${target}]] is in the header on a guess`);
        }
      }
    }
    if (t === "person") {
      if (same(own(page.head, "standing"), "named-only") && !m.switchOn) {
        const filled = text.coordinatesFilled(page);
        if (text.holdsContactDetails(page)) {
          // On a page whose structure could not be read, the row says so, and only about the
          // half that is unsure.
          const unsure = page.fenceOpen && filled && !text.contactInText(page);
          const said = unsure
            ? "a fenced block on this page was never closed, so its structure could not be read; " +
              "there may be contact details on a named-only person here while the desk's switch is off"
            : "contact details on a named-only person while the desk's switch is off";
          add("C08", page.rel, said);
        }
      }
      // The plain file name of the page the name came from, never a link.
      const source = own(page.head, "name_source");
      if (!isEmpty(source)) {
        const namedPage = show(source);
        // A firm page is the name's source only for a person whose own header works_at links
        // that firm; any other firm page is no source.
        const ownFirm =
          kindOf.get(namedPage) === model.FIRM && linksIn(own(page.head, "works_at")).includes(namedPage);
        const known = NAME_SOURCE_KINDS.has(kindOf.get(namedPage)) || ownFirm;
        if (linksIn(source).length) {
          add("C09", page.rel, "name_source is a link; write the page's plain file name");
        } else if (!known && !NAME_SOURCE_FORM.test(namedPage)) {
          add(
            "C09",
            page.rel,
            `name_source ${namedPage} names no conversation, sent item, brief, research page, list or book`,
            true,
          );
        }
      }
    }
  }

  for (const kindName of ["person", "firm", "family"]) {
    const group = pages.filter((p) => truthy(p.head) && p.type === kindName);
    const alike = firmsAlike(kindName === "firm" ? group : []);
    for (let i = 0; i < group.length; i += 1) {
      for (const b of group.slice(i + 1)) {
        const a = group[i];
        const apart = notSameAs(a.head).includes(b.stem) || notSameAs(b.head).includes(a.stem);
        const bNames = namesOf(b);
        const one = [...namesOf(a)].some((n) => bNames.has(n)) || (alike.has(a) && (alike.get(a).has(b) || alike.get(b).has(a)));
        if (one && !apart) {
          add("C10", a.rel, `may be the same ${kindName} as ${b.rel}`);
          add("C10", b.rel, `may be the same ${kindName} as ${a.rel}`);
        }
      }
    }
  }
  for (const [stem, group] of byStem) {
    const kinded = group.filter((p) => model.isKind(m, p.type));
    if (kinded.length > 1) {
      for (const p of kinded) add("C11", p.rel, `the file name ${stem} is used by ${kinded.length} pages`);
    }
  }
  for (const f of checkCitations(desk, pages).findings) add(f.rule, f.page, f.message);

  // C17 lists nothing: the soul's page and each manner page are known to the model by path and
  // type (check/model.js furniture), so the rules above read those pages as furniture.
  // C18 and C19 read the persona as the one reader answers it (lib/persona.js), from this desk on
  // this call: its name, why a set name was refused, and the soul the assistant speaks from.
  const deskHeadRaw = readPage(root, "desk.md").head;
  const stamps = deskHeadRaw !== null && typeof deskHeadRaw === "object" && !Array.isArray(deskHeadRaw) ? deskHeadRaw : null;
  const who = persona({ desk: { root: desk, stamps, pages: readPages } });
  // C18: soul.md's body is a copy for reading, never the soul (F7); one that is not the shipped
  // soul is named, once. The comparison allows the name substitution (F6): the copy may say the
  // desk's own name where the shipped soul says the default, or the default as the set-up wrote
  // it before the desk was named (the persona of this desk read with no name set). A desk with no
  // soul.md has nothing here.
  const unnamed = persona({ desk: { root: desk, stamps: null, pages: readPages } }).soul;
  const copy = readPages.find((page) => page.rel === SOUL_COPY);
  if (copy && copy.problem !== PAGE_UNREAD && copy.body !== who.soul && copy.body !== unnamed) {
    add("C18", SOUL_COPY, soulNotRead(who.name));
  }
  // C19: a set name the pages cannot say, so the fall back to the default is never silent. An
  // absent, empty or blank field is no refusal and draws nothing.
  if (who.refused) add("C19", "desk.md", nameNotSaid(who.refused, who.name));

  // C20 (Track G, row G1): the store lead id on the names-supplied list, read back. On a seat's
  // graph the list is the firm's common space's.
  const suppliedPage = graph ? (common ? common.pages.find((p) => p.rel === SUPPLIED) : null) : readPages.find((p) => p.rel === SUPPLIED);
  if (suppliedPage && typeof suppliedPage.body === "string") {
    for (const message of leadIdsNotOurs(suppliedPage.body)) add("C20", graph ? `common/${SUPPLIED}` : SUPPLIED, message);
  }
  // C21 and C22 (Track G, row G10): on the graph that holds the placement's status page.
  const statusPage = readPages.find((p) => p.rel === STATUS_PAGE && p.problem !== PAGE_UNREAD);
  if (statusPage) {
    for (const message of overlapsOf(pages, statusPage)) add("C21", STATUS_PAGE, message);
    for (const message of gapsOf(statusPage)) add("C22", STATUS_PAGE, message);
  }

  // C23 to C25 (DESK-394), on every page the reader read.
  nameThree(root, readPages, add, (page) => (page.type === "soul" || page.type === "manner") && model.furniture(m, page));

  // One hop: the pages a page links, read when a scope asks. A page no rule reads (under views/
  // or merges/, or in a folder below model/) is in the same read of the desk, `readPages`, and
  // its links are followed the same way, so a scope naming it keeps the findings on the pages it
  // links. The model's own pages, which the rules read as the model, are followed as before.
  const byRel = new Map(pages.map((page) => [page.rel, page]));
  const ruled = new Set(read.pages);
  for (const page of readPages) {
    if (!ruled.has(page.rel)) byRel.set(page.rel, { head: values.asPython(page.head), body: page.body });
  }
  read.linked = (rel) => {
    const page = byRel.get(rel);
    if (!page) return [];
    const out = [];
    for (const target of [...linksIn(Object.values(page.head || {})), ...linksIn(page.body)]) {
      for (const p of byStem.get(target) || []) out.push(p.rel);
    }
    return out;
  };
  return done();
}

// The path a sent item's `file:` names: under the desk folder, or itself when written in full.
// Joined as Python's pathlib joins `desk / file`: an empty part (a doubled or a trailing
// slash) and a `.` part are dropped, and nothing else is tidied, so `..` is the disk's to read.
function atDesk(desk, file) {
  const root = path.isAbsolute(file) ? path.parse(file).root : "";
  const parts = file
    .slice(root.length)
    .split(path.sep === "/" ? "/" : /[\\/]/)
    .filter((part) => part !== "" && part !== ".");
  return root ? `${root}${parts.join(path.sep)}` : [desk, ...parts].join(path.sep);
}

// The setting the desk server gives every engine it starts.
const SERVED = "CELORUS_DESK_SERVED";

// Whether a sent item's `file:` is looked up. On the desk server, one written in full, or one with
// any part that is exactly `..` (split as `atDesk` splits), reads as not there and is never looked
// up, so a page cannot ask whether a path exists on the server; a sent item's attachment has no
// use for either. Every other `file:` is looked up under the desk folder. On a laptop every
// `file:` is looked up as it is written. Such a path can leave the desk folder only through a
// link, and the server writes none into it: a change that lets a link into the server's desk
// folder must revisit this rule.
function lookedFor(file, env = process.env) {
  if (env[SERVED] !== "1") return true;
  if (path.isAbsolute(file)) return false;
  return !file.split(path.sep === "/" ? "/" : /[\\/]/).includes("..");
}

// The setting naming the file the desk server writes beside the desk folder, never in it: the
// files the call's sent items name that the link did not send, each by its path in the desk
// folder with what it is on the laptop (the list). The server writes it only when the call
// carries such a list, after its own checks (the render service's `_named`).
const NAMED = "CELORUS_DESK_NAMED";
const LISTED_AS = Object.freeze({ file: "a file", folder: "a folder", other: "something other than a file or a folder" });

// The list as path to what is there, or null: on a laptop always null, as only the server sets
// these; on the server null with no list, or one that cannot be read as an object of path to kind.
// lstat asks for a plain file before the read (e4c_read_scan's B4), so a link or anything else at
// the setting's path reads as no list.
function namedList(env = process.env) {
  if (env[SERVED] !== "1" || !env[NAMED]) return null;
  let list;
  try {
    if (!fs.lstatSync(env[NAMED]).isFile()) return null;
    list = JSON.parse(fs.readFileSync(env[NAMED], "utf8"));
  } catch {
    return null;
  }
  if (list === null || typeof list !== "object" || Array.isArray(list)) return null;
  const out = new Map();
  for (const [rel, kind] of Object.entries(list)) if (Object.hasOwn(LISTED_AS, kind)) out.set(rel, LISTED_AS[kind]);
  return out;
}

// A `file:` as the list names it: its parts as `atDesk` splits them, an empty or `.` part dropped.
function listKey(file) {
  return file
    .split(path.sep === "/" ? "/" : /[\\/]/)
    .filter((part) => part !== "" && part !== ".")
    .join("/");
}

// What the list says is at a sent item's `file:` (its header value) the disk does not hold, or
// null. Only a `file:` the header reads as text is ever listed, as the link lists no other
// (lib/workingset.js `attachments`); one read as a number, or as yes or no, reads from the disk
// alone.
function listedAs(listed, value) {
  return listed === null || typeof value !== "string" ? null : (listed.get(listKey(value)) ?? null);
}

// On the desk server, whether the call's list names a path no sent item on the desk names: the
// server then refuses the call (a second check, after the render service's own checks on the list). A sent
// item names a path only when C05 would read it from the list: its `file:` reads as text and `lookedFor`
// takes it (not written in full, no `..` part), by its text as `listedAs` keys it, from every page the
// reader holds (`pagesOf()`, the desk's pages before the check sets any folder aside). So a list the link
// builds (lib/workingset.js, text only, never in full or with a dot part, by the same reader's header) is
// never refused, and a list naming any other `file:` always is. False on a laptop, with no list, and when
// `pagesOf()` is null (a desk that cannot be read, which the tool meets too); the desk is read only when
// there is a list.
function namesUnsent(pagesOf, env = process.env) {
  const listed = namedList(env);
  if (listed === null) return false;
  const pages = pagesOf();
  if (pages === null) return false;
  const named = new Set();
  for (const page of pages) {
    const head = page.head;
    if (head === null || typeof head !== "object" || !Object.hasOwn(head, "file")) continue;
    if (show(own(head, "type")) !== "sent" || typeof head.file !== "string" || head.file === "") continue;
    if (!lookedFor(head.file, env)) continue;
    named.add(listKey(head.file));
  }
  return [...listed.keys()].some((rel) => !named.has(rel));
}

// What is at `file`, following links, as the sent item's `file:` is read: "a file", "a folder",
// "something other than a file or a folder", or null when nothing is. A sent item cites a file
// a reader can open, so only "a file" answers it; the finding says which of the others it met.
function whatIsAt(file) {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return null;
  }
  if (stat.isFile()) return "a file";
  return stat.isDirectory() ? "a folder" : "something other than a file or a folder";
}

module.exports = {
  RULES,
  NO_SECTION,
  SECOND_SECTION,
  UNCLOSED_FENCE,
  UNBACKED,
  REQUIRED,
  REQUIRED_V3,
  checkDesk,
  checkPages,
  narrowFindings,
  namesUnsent,
  NAMED,
  STORE_LEAD_ID,
};
