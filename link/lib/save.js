"use strict";
// The link's save: a copy of the desk in its person's own Drive (the desk server's desk_save).
//
// The desk stays on this computer, in its one shape; the storage holds a copy of its pages under
// the seat's folder, in desk/. Each page is compared with what both sides held at the last save
// (LIST): changed here goes up, changed there comes down, changed on both keeps ours and puts
// theirs beside the desk (BESIDE), said once. A page missing on one side comes back from the
// other: only one a desk tool removed leaves the copy, so a lost folder never empties it. A page that
// cannot go, up or down, is left out and named once, and every other page goes. Only the account of
// the first save moves anything, and never over the copy of another desk. Where no Drive is known
// of, nothing is said. The log carries counts and reasons, never a page's path.

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const { headOf } = require("../../engine/lib/desk.js");
const { refuseLinkedRoot } = require("../../engine/lib/linkedroot.js");
const { LinkError } = require("./errors.js");
const { writePage } = require("./apply.js");
const base = require("./base.js");
const { putRight } = require("./dates.js");
const M = require("./make.js");
const P = require("./paths.js");
const { GITIGNORE_LINES, settingsHere } = require("./pull.js");
const { BATCH, BATCH_BYTES, DATED_COPY } = require("./seed.js");
const token = require("./token.js");
const { placesOf } = require("./workingset.js");

const LIST = ".celorus/drive-copy.json";
const BESIDE = "from your Drive";
const FOLDER = "desk/";
const DESK_MD = "celorus/desk.md";
const KINDS = /\.(md|csv|txt)$/iu;
const INSTRUCTIONS = new Set([...P.INSTRUCTION_FILES.map((name) => name.split(".")[0]), "copilot-instructions", "skill"]);
// The company card on a firm page (the engine's write/firmcard.js), with its heading.
const CARD = /\r?\n(?:## (?:From our data|On the record)(?:\r?\n){2})?(<!-- generated:record -->\r?\n[\s\S]*?<!-- \/generated:record -->)(?:\r?\n)?/gu;
const NAMED = 5;
// The refusals that say there is no Drive to save to, and those that say there is one.
const NO_DRIVE = Object.freeze(["not_connected", "no_seat", "not_basic", "account_unread", "seat_ended"]);
const A_DRIVE = Object.freeze(["connect_again", "gone_at_provider", "too_large", "too_large_to_list"]);

// What a save says of a stop that mends itself, of a sign-in that ended, of a save part way, and of a desk that another account
// set up and never saved.
const MENDS = "It carries on the next time.";
const SIGNED_OUT = "You're signed out of Celorus. Say 'sign in again' and I'll give you the link.\nWhen they say it, call this server's `sign_in`.";
const PARTLY = "Your desk was only partly saved to your Drive. The rest goes the next time.";
const WHOSE = "This desk was last used with another Celorus account. Save it with the one you're signed in with now?";

const sha = (text) => crypto.createHash("sha256").update(text, "utf8").digest("hex");
const tell = (words, structured, isError = false) => M.answer(`Tell the person: ${words}`, structured, isError);
const nothing = (state, reason) => M.answer("There is nothing to tell the person.", { state, reason }, false);
const named = (pages) => `${pages.slice(0, NAMED).map((rel) => M.say(rel, 120)).join(", ")}${pages.length > NAMED ? ` and ${pages.length - NAMED} more` : ""}`;

// A page that stays off the copy with no word said: a hidden one, one an assistant takes orders
// from, a dated copy, and the firm's client export, which a person removes by deleting it.
function quiet(rel) {
  const parts = rel.split("/");
  if (P.fold(parts[1] || "") === "crm" || parts.some((part) => P.fold(part).startsWith(".") || DATED_COPY.test(part))) return true;
  return INSTRUCTIONS.has(P.fold(parts[parts.length - 1]).split(".")[0]);
}

// Whether the copy holds the desk's page `rel` (the server's desk_copy.py `takes`).
function takes(rel) {
  return typeof rel === "string" && rel.startsWith("celorus/") && KINDS.test(rel) && P.writable(rel) && !quiet(rel);
}

// A path as the storage reads a clash: two names it reads as one cannot both be in the copy.
const caseless = (rel) => rel.normalize("NFC").toUpperCase().toLowerCase().normalize("NFC");

// The card is our record, so the copy goes without it and both sides are compared without it. A
// page that comes down keeps the card of the page here, where the engine puts one, to the byte.
const bare = (text) => text.replace(CARD, "");
function withCard(text, held) {
  const page = bare(text);
  const [card] = (held || "").matchAll(CARD);
  if (card === undefined) return page;
  const found = page.search(/\r?\n## Connections[ \t]*$/mu);
  const at = found < 0 ? page.length : found;
  return `${page.slice(0, at)}\n## From our data\n\n${card[1]}\n${page.slice(at)}`;
}

// A stored page's path on the desk, or null for one that is no page of the copy.
function relOf(at) {
  const found = /^seats\/\d+\/desk\/(.+)$/u.exec(at);
  return found !== null && takes(found[1]) ? found[1] : null;
}

// The page at `rel` as text, or null for none, one that is not text and one past the cap.
function pageHere(root, rel) {
  const data = P.readBytes(root, rel);
  const text = data === null || data === P.TOO_BIG ? null : P.textOf(data);
  return text === null || text.includes("\0") ? null : text;
}
const textAt = (root, rel) => (P.standing(root, rel) === "absent" ? undefined : pageHere(root, rel));

// The desk's pages on this computer by path, and those that are there and cannot be saved.
function pagesHere(root) {
  const here = new Map();
  const unread = new Set();
  const walk = (rel) => {
    for (const entry of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
      const at = `${rel}/${entry.name}`;
      if (entry.isDirectory() && !entry.name.startsWith(".")) walk(at);
      if (!entry.isFile() || !KINDS.test(at) || quiet(at)) continue;
      const text = P.writable(at) ? pageHere(root, at) : null;
      if (text === null) unread.add(at);
      else here.set(at, bare(text));
    }
  };
  if (P.standing(root, "celorus") !== "absent") walk("celorus");
  return { here, unread };
}

// The list: the desk's owner, what each page held when both sides last agreed, the storage's marks,
// the pages a desk tool removed, and what is told once: that it is saved (`told`), the pages that
// cannot be (`left`), the clashes (`beside`), each trouble since the last save that worked
// (`trouble`). `sent` is what a save sent with no answer yet. With no list `account` is null. One
// that does not read holds nothing and it is undefined: only a sign-in whose Drive holds this desk
// can take it (saveAt).
function readList(root) {
  const none = P.standing(root, LIST) === "absent";
  let held = null;
  try {
    held = none ? null : JSON.parse(fs.readFileSync(path.join(root, LIST), "utf8")); // past a page's cap on a large desk
  } catch {
    // it holds nothing
  }
  if (held === null || !base.isDigest(held.account)) held = { account: none ? null : undefined, trouble: (held || {}).trouble };
  const map = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? value : {});
  const set = (value) => new Set(Array.isArray(value) ? value : []);
  const { account, pages, marks, removed, told, left, beside, trouble, sent } = held;
  return {
    account,
    pages: new Map(Object.entries(map(pages))),
    marks: map(marks),
    removed: set(removed),
    told: told === true,
    left: set(left),
    beside: set(beside),
    trouble: set(trouble),
    sent: map(sent),
  };
}

function writeList(root, list) {
  const said = { v: 1, ...list, pages: Object.fromEntries(list.pages), removed: [...list.removed], left: [...list.left], beside: [...list.beside], trouble: [...list.trouble] };
  if (P.standing(root, ".celorus") === "absent") fs.mkdirSync(path.join(root, ".celorus"), { mode: 0o700 });
  writePage(root, LIST, Buffer.from(`${JSON.stringify(said)}\n`, "utf8"));
}

// Notes the pages a desk tool removed, for the next save to take out of the copy (make.js). The
// change is made already, and stands whatever this meets.
function noteRemoved(root, gone, d) {
  try {
    const list = readList(root);
    const saved = gone.filter((rel) => list.pages.has(rel) || Object.hasOwn(list.sent, rel));
    if (saved.length) writeList(root, { ...list, removed: new Set([...list.removed, ...saved]) });
  } catch {
    d.log("save: a removed page was not noted");
  }
}

// The account an access token names, as a hash: nothing on the desk says who it is.
function accountOf({ access_token: access }) {
  try {
    const { sub } = JSON.parse(Buffer.from(access.split(".")[1], "base64url").toString("utf8"));
    if (typeof sub === "string" && sub !== "") return sha(`celorus-desk-account:${sub}`);
  } catch {
    // refused below
  }
  throw M.refused("This sign-in does not say whose it is. Sign in to Celorus again.");
}

// The account signed in now. Every request after this one is sent under it, or not at all.
async function signedIn(d) {
  const me = accountOf(await token.current(d));
  d.checkToken = (tok) => {
    if (accountOf(tok) !== me) throw M.refused("Another Celorus account signed in here while this ran.");
  };
  return me;
}

// What the storage holds of the copy now: each page's hash, the text of those sent, the marks, and
// the pages it could not give. A page is sent again unless this computer still has it as listed.
async function readCopy(list, here, d) {
  const listedHere = (at) => relOf(at) === null || (here.has(relOf(at)) && list.pages.has(relOf(at)));
  const held = Object.fromEntries(Object.entries(list.marks).filter(([at]) => listedHere(at)));
  const marks = { ...held };
  const texts = new Map();
  for (;;) {
    const got = await M.served("desk_pull", { marks }, d);
    if (got.state !== "pulled") return { refusal: got };
    const { base: at, files, pages, seat_folder: own, skipped } = got;
    if (!base.isBase(at) || !/^seats\/\d+\/$/u.test(own) || ![files, pages, skipped].every(Array.isArray)) {
      throw M.refused("The desk server's answer was not one this link knows.");
    }
    const listed = new Map(pages.map((page) => [page.path, page.mark]));
    for (const page of files) {
      const rel = relOf(page.path);
      if (rel !== null && page.encoding === "utf-8" && typeof page.content === "string") texts.set(rel, page.content);
    }
    const read = [...files.map((page) => page.path), ...skipped].filter((one) => listed.has(one) && marks[one] !== listed.get(one));
    for (const one of read) marks[one] = listed.get(one);
    if (got.more === true && read.length) continue;
    const there = new Map();
    const unread = new Set();
    for (const [one, mark] of listed) {
      const rel = relOf(one);
      if (rel === null) continue;
      if (texts.has(rel)) there.set(rel, sha(texts.get(rel)));
      else if (held[one] === mark) there.set(rel, list.pages.get(rel));
      else unread.add(rel);
    }
    const kept = Object.fromEntries([...listed.keys()].filter((one) => Object.hasOwn(marks, one) && !unread.has(relOf(one))).map((one) => [one, marks[one]]));
    return { at, own, there, texts, unread, marks: kept };
  }
}

// Whether the copy is this desk's: its desk.md has this desk's id, asked at each save that is sent
// one. Where a side has none, only a desk saved from here before. An empty side takes the other.
function sameDesk(here, { there, texts }, known) {
  if (there.size === 0 || here.size === 0) return true;
  const [mine, theirs] = [here, texts].map((pages) => (headOf(pages.get(DESK_MD) || "") || {}).desk_id);
  return typeof mine === "string" && typeof theirs === "string" ? mine === theirs : known;
}

// A page of the copy that is here under another letter case, by a name this list does not know, was
// renamed on another computer: it takes that name here, its folders and its entry in the list too.
// One that cannot is left. Whether any did.
function takeNames(root, list, here, there, left) {
  const entry = (file) => {
    const st = fs.lstatSync(file, { bigint: true, throwIfNoEntry: false }); // a Windows number is past 2^53
    return st && `${st.dev}:${st.ino}`;
  };
  const mine = new Map([...here.keys()].map((rel) => [caseless(rel), rel]));
  let took = false;
  for (const rel of there.keys()) {
    const held = mine.get(caseless(rel));
    if (held === undefined || here.has(rel) || list.pages.has(rel)) continue;
    took = true;
    const [from, to] = [held.split("/"), rel.split("/")];
    try {
      for (let i = 1; i < to.length; i += 1) {
        const [was, now] = [from, to].map((parts) => path.join(root, ...to.slice(0, i), parts[i]));
        if (from[i] === to[i] || !entry(was)) continue; // or it moved with its folder
        if (entry(now) && entry(now) !== entry(was)) throw new Error("another page");
        P.renameOver(was, now);
      }
      if (list.pages.has(held)) list.pages.set(rel, list.pages.get(held));
      list.pages.delete(held);
    } catch {
      left.add(rel).add(held);
    }
  }
  return took;
}

// Writes a page of the copy on this computer, only over the page the comparison read. False where
// this computer cannot hold it.
function bringDown(root, rel, text, was) {
  let held;
  try {
    held = textAt(root, rel);
    if ((held && bare(held)) === was) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      writePage(root, rel, Buffer.from(withCard(text, held), "utf8"));
      return true;
    }
  } catch {
    return false;
  }
  if (held === null) return false;
  throw M.refused("A page changed while the desk was being saved. The next save carries on.");
}

// Puts a page of the copy beside the desk, never over another: its path, null when it is there, or
// false where this computer cannot hold it.
function putBeside(root, rel, text) {
  const { dir, name, ext } = path.posix.parse(`${BESIDE}/${rel.slice("celorus/".length)}`);
  for (let n = 1; ; n += 1) {
    const at = `${dir}/${name}${n === 1 ? "" : ` ${n}`}${ext}`;
    let held;
    try {
      held = textAt(root, at);
    } catch {
      return false;
    }
    if (held === undefined) return bringDown(root, at, text, undefined) && at;
    if (held === text) return null;
  }
}

// The refusals after which the Drive holds no page of the save: the check before the write. Google's
// own no to it (a full Drive) is one only where the server says it was a no (`refused_outright`): an
// older server does not say. Any other reason, or no answer, may have left a page there.
const KEPT_NOTHING = new Set(["not_basic", "no_seat", "account_unread", "not_connected", "seat_ended", "path_refused", "path_clash", "too_large", "bad_request", "stale_base", "desk_busy", "storage_refused"]);

// Google makes a folder in a full Drive too, so the first page's refusal is then a save that
// stopped part way with no page written.
function keptNothing(got) {
  if (got.state === "not_kept") return KEPT_NOTHING.has(got.reason) || (got.reason === "provider_refused" && got.refused_outright === true);
  const none = (list) => Array.isArray(list) && list.length === 0;
  return got.state === "partly_kept" && got.refused_outright === true && none(got.written) && none(got.removed);
}

// One save. `drive.known` is set once the answers prove a Drive. `copy` is one read already.
async function saveAt(root, d, drive, { copy: read, again = true } = {}) {
  const list = readList(root);
  let { here, unread } = pagesHere(root);
  putRight(root, here);
  const copy = read || (await readCopy(list, here, d));
  if (copy.refusal) return copy;
  drive.known = true;
  if (!sameDesk(here, copy, list.pages.size > 0)) {
    throw M.refused("Your Drive holds the copy of another desk, and it was left as it is. To bring that desk to this computer, open your AI in a new, empty folder and say 'Milan, set up my desk'.");
  }
  if (list.account === undefined && copy.there.size === 0) throw M.refused("This desk's note of its Celorus account cannot be read. Sign in with the account that saved it before.");
  list.account = list.account || drive.me;
  const { there, texts, own, marks } = copy;
  // a save that stopped part way put these there: a change made here since is no clash with them
  for (const [rel, hash] of Object.entries(list.sent)) if (there.get(rel) === hash) list.pages.set(rel, hash);
  list.sent = {};
  const left = new Set(copy.unread); // the pages that cannot go, up or down
  if (takeNames(root, list, here, there, left)) ({ here, unread } = pagesHere(root));
  for (const rel of unread) left.add(rel);
  const cases = new Set([...here.keys()].map(caseless));
  const up = [];
  const all = new Set([...here.keys(), ...there.keys(), ...list.pages.keys()].sort());
  try {
    // desk.md goes up first: it says whose copy this is, should the save stop part way
    for (const rel of new Set([DESK_MD, ...all])) {
      const mark = own + FOLDER + rel; // kept once both sides agree on the page
      if (left.has(rel)) {
        delete marks[mark];
        continue;
      }
      const ours = here.has(rel) ? sha(here.get(rel)) : undefined;
      const theirs = there.get(rel);
      const last = list.pages.get(rel);
      const renamed = ours === undefined && cases.has(caseless(rel)); // here under a name of another case
      if (ours !== theirs && ours === undefined && theirs === last && (renamed || list.removed.has(rel))) up.push([rel, null, theirs]);
      else if (ours === theirs || (theirs !== undefined && !renamed && (ours === undefined || ours === last))) {
        if (ours === theirs || bringDown(root, rel, texts.get(rel), here.get(rel))) {
          cases.add(caseless(rel));
          if (theirs === undefined) list.pages.delete(rel);
          else list.pages.set(rel, theirs);
          list.removed.delete(rel);
          continue;
        }
        left.add(rel);
      } else {
        const aside = theirs === undefined || theirs === last ? null : putBeside(root, rel, texts.get(rel));
        if (aside) list.beside.add(aside);
        if (aside === false) left.add(rel);
        else up.push([rel, renamed ? null : here.get(rel), theirs]);
      }
      delete marks[mark];
    }
    up.sort((a, b) => (a[1] === null ? 0 : 1) - (b[1] === null ? 0 : 1)); // an old name makes way for its new one
    list.marks = marks;
  } finally {
    writeList(root, list);
  }
  let at = copy.at;
  let saved = up.length;
  while (up.length) {
    const batch = [];
    let bytes = 0;
    while (up.length && batch.length < BATCH) {
      const size = Buffer.byteLength(up[0][1] || "", "utf8");
      if (batch.length && bytes + size > BATCH_BYTES) break;
      batch.push(up.shift());
      bytes += size;
    }
    const pages = Object.fromEntries(batch.map(([rel, text]) => [rel, text]));
    const was = Object.fromEntries(batch.filter(([, , theirs]) => theirs !== undefined).map(([rel, , theirs]) => [rel, theirs]));
    list.sent = Object.fromEntries(batch.filter(([, text]) => text !== null).map(([rel, text]) => [rel, sha(text)]));
    writeList(root, list);
    const got = await M.served("desk_save", { pages, was, read_base: at }, d);
    if (got.reason === "stale_base" && again) return saveAt(root, d, drive, { again: false });
    if (got.state !== "saved") {
      if (keptNothing(got)) writeList(root, { ...list, sent: {} });
      return { refusal: got };
    }
    at = got.kept.base;
    for (const [rel, text] of batch) {
      if (Array.isArray(got.left) && got.left.includes(rel)) {
        left.add(rel);
        saved -= 1;
        continue;
      }
      if (text === null) list.pages.delete(rel);
      else list.pages.set(rel, sha(text));
      list.removed.delete(rel);
    }
    writeList(root, list);
  }
  const did = { saved, first: !list.told && saved > 0, beside: [...list.beside], left: [...left].filter((rel) => !list.left.has(rel)).sort() };
  writeList(root, { ...list, told: list.told || saved > 0, left, beside: new Set(), trouble: new Set() });
  return did;
}

// A new computer: the copy, brought down into the new or empty folder the person picked, or null
// where there is none. The desk's seat is noted in ~/.celorus as set-up notes it, for the skills.
async function newDesk(folder, me, d, drive) {
  if (typeof folder !== "string" || !path.isAbsolute(folder)) throw M.refused("Name the new desk's folder by its full path.");
  const copy = await readCopy({ pages: new Map(), marks: {} }, new Map(), d);
  // an account that could not be read now may have a desk: that is told, never "none"
  if (copy.refusal) return NO_DRIVE.includes(copy.refusal.reason) && copy.refusal.reason !== "account_unread" ? null : copy;
  if (copy.there.size === 0) return null;
  if (!copy.texts.has(DESK_MD)) throw M.refused("The copy in your Drive has lost its desk.md. Save it once more from your other computer.");
  M.refuseHomeDesk(folder, d.home);
  fs.mkdirSync(folder, { recursive: true });
  refuseLinkedRoot(folder);
  // one that stopped part way is carried on; any other folder holding files is refused
  const list = readList(folder);
  if (list.account !== me && fs.readdirSync(folder).some((name) => name !== ".DS_Store")) {
    throw M.refused("That folder already holds files. Pick a new or an empty one.");
  }
  writeList(folder, { ...list, account: me, told: list.told || list.account === null });
  if (P.standing(folder, ".gitignore") === "absent") writePage(folder, ".gitignore", Buffer.from(`${GITIGNORE_LINES.join("\n")}\n`, "utf8"));
  const did = await saveAt(folder, d, drive, { copy });
  if (!did.refusal) settingsHere(folder);
  const { desk_id: id, seats } = headOf(copy.texts.get(DESK_MD)) || {};
  if (/^d-[a-z0-9]{8}$/u.test(id) && Array.isArray(seats) && seats.length === 1 && /^[a-z0-9]+(-[a-z0-9]+)*$/u.test(seats[0])) {
    fs.mkdirSync(path.join(d.home, ".celorus"), { recursive: true, mode: 0o700 });
    if (P.standing(d.home, `.celorus/seat-${id}`) === "absent") writePage(d.home, `.celorus/seat-${id}`, Buffer.from(`${seats[0]}\n`, "utf8"));
  }
  return did;
}

function wordsOf({ first, beside, left }) {
  const words = [];
  if (first) words.push("Your desk is saved to the Drive of the Celorus account you are signed in to here.");
  if (beside.length) words.push(`These changed in two places. Yours are as they were, and the others are beside them in your desk: ${named(beside)}.`);
  if (left.length) words.push(`These could not be copied between this computer and your Drive. Each is too large, is not plain text, or has a name or a place that one of the two cannot take: ${named(left)}.`);
  return words.join(" ");
}

// A save's trouble on a desk: each new one once until a save works again, and one that mends itself
// once a day. An ask for a saved desk (`root` null) is always told.
function troubled(root, words, structured, d, trouble = sha(`${words.endsWith(MENDS) ? new Date(d.now() * 1000).toDateString() : ""} ${words}`)) {
  try {
    const list = root === null ? { account: null, trouble: new Set() } : readList(root);
    if (list.trouble.has(trouble)) return nothing(structured.state, structured.reason);
    if (list.account !== null) writeList(root, { ...list, trouble: list.trouble.add(trouble) });
  } catch {
    // not noted: it is told again
  }
  return tell(words, structured, true);
}

async function save(input, deps) {
  const d = M.withDefaults(deps);
  const { desk, new_folder: folder, this_account: yes } = input || {};
  const failed = folder === undefined ? "Your desk was not saved to your Drive." : "Your desk was not brought from your Drive.";
  const drive = { known: folder !== undefined }; // a person who asked for their desk is told why not
  let root = null;
  try {
    let did;
    if (folder !== undefined) {
      did = await newDesk(folder, await signedIn(d), d, drive);
      if (did === null) return M.answer("There is no saved desk to bring down. Set up a new one.", { state: "none" }, false);
    } else {
      root = M.deskFor(desk, d);
      M.refuseHomeDesk(root, d.home);
      refuseLinkedRoot(root);
      if (placesOf(root).contract !== 1) return nothing("graph");
      const list = readList(root);
      drive.known = list.pages.size > 0 || Object.keys(list.sent).length > 0;
      drive.me = await signedIn(d);
      if (list.account === null) writeList(root, { ...list, account: drive.me });
      else if (list.account !== undefined && list.account !== drive.me) {
        if (drive.known) throw M.refused("This desk belongs to another Celorus account. Sign in with that one to save it.");
        // nothing is saved yet: the person is asked once for each account, and only a yes to that
        // account's own question changes the owner, once
        const asked = sha(`${drive.me} ${WHOSE}`);
        if (yes !== true || !list.trouble.has(asked)) {
          if ((await M.served("desk_pull", { marks: {} }, d)).state !== "pulled") return nothing("not_saved");
          return troubled(root, WHOSE, { state: "not_saved", reason: "another_account" }, d, asked);
        }
        writeList(root, { ...list, account: drive.me, trouble: new Set() }); // they have heard no trouble yet
        drive.known = true; // they said yes, so they are told if it is not saved
      }
      did = await saveAt(root, d, drive);
    }
    if (did.refusal) {
      const reason = M.say(did.refusal.reason, 60);
      d.log(`save: not saved (${reason})`);
      if (root !== null && !(drive.known || A_DRIVE.includes(reason))) return nothing("not_saved", reason);
      const why = root !== null && reason === "account_unread" ? MENDS : M.say(did.refusal.message);
      return troubled(root, reason === "partly_kept" ? PARTLY : `${failed} ${why}`, { state: "not_saved", reason }, d);
    }
    d.log(`save: saved ${did.saved}, beside ${did.beside.length}, left ${did.left.length}`);
    const words = wordsOf(did);
    if (folder !== undefined) return tell(`Your desk is on this computer now, from the copy in your Drive. ${words}`.trim(), { state: "brought" });
    return words === "" ? nothing("saved") : tell(words, { state: "saved" });
  } catch (err) {
    d.log(`save: failed (${(err && (err.code || err.name)) || "error"})`);
    if (err && err.code === "no_tool") return nothing("not_saved", "no_tool"); // the pages wait here for it
    if (!drive.known && yes !== true) return nothing("not_saved"); // who said yes is told
    const plain = err instanceof LinkError || (err && err.name === "Refusal");
    const out = err && err.code === "signed_out";
    const why = out ? SIGNED_OUT : plain && !err.network ? M.shown(err, d) : MENDS;
    return troubled(root, `${failed} ${why}`, { state: "not_saved", ...(out ? { reason: err.code } : {}) }, d);
  }
}

module.exports = { BESIDE, LIST, noteRemoved, save, takes };
