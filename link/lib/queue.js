"use strict";
// The link's offline queue: a write made while the desk server could not be reached, kept in the
// desk's .celorus/link-queue/ and made at the next making call, in the order it came. Each
// entry is one call, the tool and its arguments only (never pages, never the token), in a file
// of its own (000001.json, 000002.json, ...), 0600 in a 0700 folder, never written through a
// link.
//
// .celorus/ is the seat's own folder: never sent (lib/workingset.js), and kept out of the
// desk's git by the desk's .gitignore. A desk whose .gitignore does not keep it out gets no
// queue: the write is refused instead, and the answer says why.
//
// Only a call that reached nothing is queued. An answer the server gave (refused, payment
// required, or one this link does not know) is never queued, so nothing is replayed without
// end. A queued call the server, or the desk, refuses when it is made is set aside in
// link-queue/refused/, with its reason, and never sent again nor removed by the link: the
// person reads it and removes it.
//
// Each entry says whether the storage may have kept it (`sent`): "never", the call never
// left this computer; "answered", the server answered that it kept nothing; "maybe", the
// call may have reached the server and its answer been lost. An entry that does not say is
// "maybe", and once "maybe" an entry stays so. A "maybe" entry met by a storage that has
// moved since its pages were read is set aside, never made again (it may be made twice).
// A "maybe" entry holds the base it was sent over (`read_base`, or none): once the desk is read
// at another base, it is set aside unsent, as the read may hold it already.
//
// An entry is made over only when it is the link's own as the link writes it: on a Mac or Linux,
// mode 0600 and this user's (lib/paths.js ownFile); on Windows, which reports neither, a plain file
// with the `mac` this device's key makes of it (lib/token.js), as the desk's .celorus/ may be synced
// in from another device or shared. An entry that is not is passed over (UNTRUSTED): it is left
// where it is, never made, never moved and never removed, as moving it would sync back and take it
// from the device that wrote it.
//
// Only the link's own entries count: the queue's size (MAX_WAITING) and the next number are those of
// entries that pass the check above, so files planted in the folder neither fill the queue nor
// push its numbers up. Numbers stop at 999999.
//
// On Windows a mac also covers the entry's file name and the desk it belongs to (the id in the
// desk's link-base.json, which is itself bound to the desk's folder), and this device keeps, outside
// the desk, the highest number of a queued call made or set aside, and the numbers of calls started
// above it (lib/token.js marks): a file restored from the folder's history, as an entry already
// made or under another name, is passed over; one started before is read as one that may have been
// kept ("maybe"), whatever the file says.

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { LinkError } = require("./errors.js");
const P = require("./paths.js");
const T = require("./token.js");

const SEAT = ".celorus";
const QUEUE = "link-queue";
const REFUSED = "refused";
const ENTRY = /^[0-9]{6}\.json$/u;
const MAX_WAITING = 100;
const MAX_NUMBER = 999999;
const BASE_FILE = "link-base.json";
const BASE_VERSION = 1;
// What read answers for an entry that is not this link's own: passed over, and left as it is.
const UNTRUSTED = Object.freeze({ untrusted: true });
const sentOf = (value) => (value === "never" || value === "answered" ? value : "maybe");
const baseOf = (value) => (typeof value === "string" ? value : null);

function queueRel() {
  return `${SEAT}/${QUEUE}`;
}

const baseRel = () => `${SEAT}/${BASE_FILE}`;
const nameOf = (number) => `${String(number).padStart(6, "0")}.json`;
const numberOf = (name) => Number(name.slice(0, 6));

// The desk's .gitignore's text, or null.
function gitignoreText(root) {
  const st = P.standing(root, ".gitignore");
  if (st === "absent" || !st.isFile()) return null;
  return P.textOf(fs.readFileSync(path.join(root, ".gitignore")));
}

// Whether the desk's .gitignore keeps .celorus/ out of git.
function keptOutOfGit(root) {
  return P.ignoresSeat(gitignoreText(root));
}

// Why a queue is refused when the .gitignore does not keep .celorus/ out: its line is missing,
// or a `!` line could let the folder back in.
function notIgnored(root) {
  const lines = P.ignoreLines(gitignoreText(root)) || [];
  const why = lines.some(P.backIn)
    ? "has a line starting with ! (with a wildcard, an escape, or .celorus in it) that could let .celorus/ back into git, so a queued change could reach the desk's git. Take that line out of the desk's .gitignore,"
    : "has no .celorus/ line, so a queued change could reach the desk's git. Add the line .celorus/ to the desk's .gitignore,";
  return new LinkError("queue_not_ignored", `The desk server could not be reached, and the change was not queued: the desk's .gitignore ${why} or make the change when you are online. Nothing was written.`);
}

// A folder of the seat's own, made 0700 where it is not there; a link refuses.
function folder(root, rel) {
  const st = P.standing(root, rel);
  if (st === "absent") {
    fs.mkdirSync(path.join(root, rel), { mode: 0o700 });
    fs.chmodSync(path.join(root, rel), 0o700);
  } else if (!st.isDirectory()) {
    throw P.linkInside(rel);
  }
  return path.join(root, rel);
}

// Every queued file by name, in order, whoever wrote it.
function allNames(root) {
  const st = P.standing(root, queueRel());
  if (st === "absent") return [];
  if (!st.isDirectory()) throw P.linkInside(queueRel());
  return fs.readdirSync(path.join(root, queueRel())).filter((name) => ENTRY.test(name)).sort();
}

// The queued calls waiting, by file name, in order: those that are the link's own (a file that is
// not is passed over, and neither counted nor numbered). On Windows `home` is where this device's
// key and marks are.
function waiting(root, home = undefined) {
  const ctx = trust(root, home);
  return allNames(root).filter((name) => {
    try {
      return load(root, `${queueRel()}/${name}`, home, ctx) !== UNTRUSTED;
    } catch (err) {
      // a link, or a folder, at an entry's place is no entry of the link's
      if (err instanceof LinkError) return false;
      throw err;
    }
  });
}

function writeNew(file, text) {
  const { O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants;
  const fd = fs.openSync(file, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600);
  try {
    fs.fchmodSync(fd, 0o600);
    fs.writeSync(fd, text);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

// Queues one call, marked with whether the storage may have kept it, and the base it was sent
// over (on Windows, with the mark of this device's key, kept under `home`). Answers how many calls
// now wait.
function add(root, tool, args, nowSeconds, sent = "maybe", readBase = null, home = undefined) {
  if (!keptOutOfGit(root)) throw notIgnored(root);
  folder(root, SEAT);
  const dir = folder(root, queueRel());
  const names = waiting(root, home);
  if (names.length >= MAX_WAITING) {
    throw new LinkError("queue_full", `The desk server could not be reached, and ${MAX_WAITING} changes already wait, so this one was not queued. Nothing was written.`);
  }
  // numbered after the entries that are the link's own, and after the last made on Windows; a name
  // that is taken by any file, the link's or not, is passed
  const desk = T.proofNeeded() ? deskOf(root, home, { create: true }) : null;
  const made = desk === null ? 0 : Math.max(T.deskMark(home, desk, "drained"), ...T.madeNumbers(home, desk));
  const taken = new Set([...allNames(root), ...listRefused(root)]);
  let next = Math.max(names.length ? numberOf(names[names.length - 1]) : 0, made) + 1;
  while (taken.has(nameOf(next))) next += 1;
  if (next > MAX_NUMBER) {
    throw new LinkError("queue_full", "The desk server could not be reached, and this desk's queue has run out of numbers, so this change was not queued. Nothing was written.");
  }
  const name = nameOf(next);
  const entry = { tool, arguments: args, queued_at: new Date(nowSeconds * 1000).toISOString(), sent: sentOf(sent), read_base: baseOf(readBase) };
  writeNew(path.join(dir, name), JSON.stringify(marking(home, entry, name, desk, root)));
  return names.length + 1;
}

function listRefused(root) {
  const rel = `${queueRel()}/${REFUSED}`;
  const st = P.standing(root, rel);
  if (st === "absent" || !st.isDirectory()) return [];
  return fs.readdirSync(path.join(root, rel));
}

const NO_KEY = "The link could not make or read this device's key in ~/.celorus/link/, or this desk's id, so it could not keep this change as its own. Nothing was written.";

const NO_FOLDER = "The link could not find this desk's folder on this computer's disk (the disk may not say where a folder is), so it could not keep this change as its own. Nothing was written.";

// `entry`, file `name`, with this device's mark where Windows needs one (lib/token.js), bound to the
// desk `desk`.
function marking(home, entry, name, desk, root = null) {
  if (!T.proofNeeded()) return entry;
  // where the desk's own folder cannot be resolved, the key is not what is missing: say the folder
  if (desk === null && root !== null && placeOf(root) === null) throw new LinkError("desk_folder", NO_FOLDER);
  const marked = desk === null ? null : T.markEntry(home, entry, { role: "queue", name, desk });
  if (marked === null) throw new LinkError("device_key", NO_KEY);
  return marked;
}

// What decides whether a queued file is the link's own, once for a look at the queue: on Windows,
// the desk's id and the highest number made; null elsewhere (the file's mode and owner decide).
function trust(root, home) {
  if (!T.proofNeeded()) return null;
  const desk = deskOf(root, home, { create: false });
  return { desk, drained: desk === null ? 0 : T.deskMark(home, desk, "drained"), started: new Set(desk === null ? [] : T.madeNumbers(home, desk)) };
}

// The entry at `rel` as an object when it is the link's own; null when there is none or it does
// not read as one (on a Mac or Linux); UNTRUSTED when it is not the link's own. On Windows an entry
// whose call was started before reads as "maybe" (`raw` answers the file's own word instead).
function load(root, rel, home, ctx = trust(root, home), { raw = false } = {}) {
  const st = P.standing(root, rel);
  if (st === "absent") return null;
  if (st.isFile() && !P.ownFile(st)) return UNTRUSTED;
  const data = P.readBytes(root, rel);
  if (data === null) return null;
  // where a mark proves who wrote it, a file that does not read as an entry is not this one's
  const unread = ctx === null ? null : UNTRUSTED;
  if (data === P.TOO_BIG) return unread;
  let entry;
  try {
    entry = JSON.parse(P.textOf(data));
  } catch {
    return unread;
  }
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return unread;
  if (ctx === null) return entry;
  const name = path.posix.basename(rel);
  // this desk's, under this name, and not one already made or set aside
  if (ctx.desk === null || numberOf(name) <= ctx.drained) return UNTRUSTED;
  if (!T.entryWritten(home, entry, { role: "queue", name, desk: ctx.desk })) return UNTRUSTED;
  // a call started before may have been kept: the file's own word that it never left is not taken
  return !raw && ctx.started.has(numberOf(name)) && entry.sent !== "maybe" ? { ...entry, sent: "maybe" } : entry;
}

// One queued call, { tool, arguments, sent, read_base }; null when the file is not one; UNTRUSTED
// when it is not the link's own.
function read(root, name, home = undefined) {
  const entry = load(root, `${queueRel()}/${name}`, home);
  if (entry === null || entry === UNTRUSTED) return entry;
  const ok =
    entry !== null &&
    typeof entry === "object" &&
    typeof entry.tool === "string" &&
    entry.arguments !== null &&
    typeof entry.arguments === "object" &&
    !Array.isArray(entry.arguments);
  return ok ? { tool: entry.tool, arguments: entry.arguments, sent: sentOf(entry.sent), read_base: baseOf(entry.read_base) } : null;
}

// The entry at `rel` as an object, or null when it does not read as one.
function entryAt(root, rel) {
  const data = P.readBytes(root, rel);
  try {
    const entry = data === null || data === P.TOO_BIG ? null : JSON.parse(P.textOf(data));
    return entry !== null && typeof entry === "object" && !Array.isArray(entry) ? entry : null;
  } catch {
    return null;
  }
}

// `entry` written at `file` (in the queue, or set aside), a fresh file moved over the old, marked
// with this device's key where Windows needs it (an entry set aside is never made again, so it is
// not marked).
function rewrite(root, file, entry, home, { mark = true } = {}) {
  const next = `${file}.next`;
  fs.rmSync(next, { force: true });
  const text = mark ? marking(home, entry, path.basename(file), T.proofNeeded() ? deskOf(root, home, { create: false }) : null, root) : T.entryWithoutMac(entry);
  writeNew(next, JSON.stringify(text));
  P.renameOver(next, file);
}

// A queued call whose answer was lost once more after it was sent over `readBase`: it may have
// been kept.
function mayBeKept(root, name, readBase = null, home = undefined) {
  const rel = `${queueRel()}/${name}`;
  const entry = load(root, rel, home, undefined, { raw: true });
  if (entry === null || entry === UNTRUSTED || entry.sent === "maybe") return;
  rewrite(root, path.join(root, rel), { ...entry, sent: "maybe", read_base: baseOf(readBase) }, home);
}

// A queued call stopped once more by a failure that may be its own: the count is kept in its file
// (a fresh file moved over it), and answered. A file that cannot be read back counts as stopped
// for good.
function stopped(root, name, home = undefined) {
  const rel = `${queueRel()}/${name}`;
  const entry = load(root, rel, home, undefined, { raw: true });
  // an entry that is not the link's own is not counted, and not written over
  if (entry === UNTRUSTED) return 0;
  if (entry === null) return Infinity;
  entry.stopped = (Number.isInteger(entry.stopped) && entry.stopped > 0 ? entry.stopped : 0) + 1;
  rewrite(root, path.join(root, rel), entry, home);
  return entry.stopped;
}

// A queued call made or set aside, as this device remembers it (on Windows): its number is the
// highest made, so the same file restored from the folder's history is passed over.
function remember(root, name, home) {
  if (!T.proofNeeded()) return;
  const desk = deskOf(root, home, { create: false });
  if (desk === null) return;
  const number = numberOf(name);
  // a call made or set aside while a lower one still waits would put that one under the mark and
  // lose it, so only the lowest that waits raises it
  if (waiting(root, home).some((one) => numberOf(one) < number)) return;
  T.raiseMark(home, desk, "drained", number);
}

// Before a queued call is made (Windows): its number is kept as started, written to disk first, so
// an answer lost, or its file put back from the folder's history, never lets it be made as one that
// never left. Answers false, and the call is not to be made, when that cannot be kept; "new" when
// it is kept now (and where nothing is needed, a Mac or Linux); "again" when it was started before.
function begin(root, name, home = undefined) {
  if (!T.proofNeeded()) return "new";
  const desk = deskOf(root, home, { create: false });
  if (desk === null) return false;
  // one started before (its answer lost, or the link stopped mid-call) stays one that may have been kept
  if (T.madeNumbers(home, desk).includes(numberOf(name))) return "again";
  return T.startMade(home, desk, numberOf(name)) ? "new" : false;
}

// After a call that is known not to have been kept and stays queued (never sent, or answered as not
// kept): it is no longer one that may have been kept.
function release(root, name, home = undefined) {
  if (!T.proofNeeded()) return;
  const desk = deskOf(root, home, { create: false });
  if (desk !== null) T.endMade(home, desk, numberOf(name));
}

// How many queued files are passed over: named as an entry, and not the link's own (so not made,
// counted or numbered, and left as they are).
function passedOver(root, home = undefined) {
  try {
    return allNames(root).length - waiting(root, home).length;
  } catch {
    return 0;
  }
}

// How many of the files passed over may have been sent: the file's own word is "maybe" (or says
// nothing the link knows), or the file cannot be read at all, so that nothing says it never left.
// On a Mac or Linux the link keeps no record of its own, and a file is passed over there only when
// its mode or owner changed (put back or copied by a sync service), so every one counts. On Windows
// the device's own record counts before the file's word: a file that is one of the numbers started,
// or whose number is at or under the highest made or set aside and which this desk and this device
// wrote under this name, was a call this device made (a copy put back from the folder's history,
// whatever it says), so it may have been kept. A word of "never" or "answered" in any other file the
// link does not vouch for is read as it says. `passed` is how many are passed over, as the caller
// has read it: where the folder cannot be looked at again, all of them count.
function passedOverMaybe(root, home = undefined, passed = 0) {
  try {
    const own = new Set(waiting(root, home));
    const ctx = trust(root, home);
    let n = 0;
    for (const name of allNames(root)) {
      if (own.has(name)) continue;
      if (ctx === null || ctx.started.has(numberOf(name))) {
        n += 1;
        continue;
      }
      let entry = null;
      try {
        entry = entryAt(root, `${queueRel()}/${name}`);
      } catch {
        entry = null;
      }
      // the drained mark speaks only of this desk's own files: after a desk's id changed (its folder
      // moved or copied, or the device key renewed) it says nothing of another desk's numbers
      const madeHere = entry !== null && ctx.desk !== null && numberOf(name) <= ctx.drained && T.entryWritten(home, entry, { role: "queue", name, desk: ctx.desk });
      if (madeHere || entry === null || sentOf(entry.sent) === "maybe") n += 1;
    }
    return n;
  } catch {
    return passed;
  }
}

// A queued call made: its file goes.
function done(root, name, home = undefined) {
  fs.rmSync(path.join(root, queueRel(), name), { force: true });
  remember(root, name, home);
}

// A queued call refused: its file is set aside in refused/, never sent again, and then the reason
// and the time it was set aside are written in it (a file that does not read stays as it is).
// The move comes first, so the call is out of the queue before anything else is written.
function setAside(root, name, reason, nowSeconds, home = undefined) {
  const dir = folder(root, `${queueRel()}/${REFUSED}`);
  let target = path.join(dir, name);
  if (P.lstatOrNull(target) !== null) target = path.join(dir, `${name.slice(0, 6)}-${crypto.randomBytes(3).toString("hex")}.json`);
  P.renameOver(path.join(root, queueRel(), name), target);
  remember(root, name, home);
  if (typeof reason !== "string") return;
  const entry = entryAt(root, path.relative(root, target).split(path.sep).join("/"));
  if (entry === null) return;
  const at = Number.isFinite(nowSeconds) ? new Date(nowSeconds * 1000).toISOString() : undefined;
  rewrite(root, target, { ...entry, set_aside: { reason: reason.slice(0, 600), at } }, undefined, { mark: false });
}

// How many queued calls are set aside in refused/.
function setAsideCount(root) {
  return listRefused(root).filter((name) => name.endsWith(".json")).length;
}

// ---- the desk's link-base.json, as the queue needs it (its id), and as base.js writes it ----

// The desk's folder as it really is on this computer (its id is bound to it), or null.
// Some Windows virtual disks (RAM disks among them) refuse the native lookup with EISDIR, and the
// plain one answers there.
function placeOf(root) {
  try {
    return fs.realpathSync.native(root);
  } catch {
    try {
      return fs.realpathSync(root);
    } catch {
      return null;
    }
  }
}

// On Windows: this desk's link-base.json as this device wrote it (its mac matches), whatever its
// generation: { desk, gen, entry }; null when it is not there, is not a plain file, or does not
// carry this device's mac, made for this desk's folder (a base copied to another folder is none
// there). (A file whose generation is below the mark is still this desk's: its id
// is what a queued call is bound to.)
function authenticBase(root, home) {
  if (!T.proofNeeded()) return null;
  try {
    const st = P.standing(root, baseRel());
    if (st === "absent" || !st.isFile() || !P.ownFile(st)) return null;
    const data = P.readBytes(root, baseRel());
    if (data === null || data === P.TOO_BIG) return null;
    const entry = JSON.parse(P.textOf(data));
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return null;
    const place = placeOf(root);
    if (place === null || !T.entryWritten(home, entry, { role: "base", name: BASE_FILE, desk: entry.desk, place })) return null;
    if (!Number.isSafeInteger(entry.gen) || entry.gen < 1) return null;
    return { desk: entry.desk, gen: entry.gen, entry };
  } catch {
    return null;
  }
}

// Writes the desk's link-base.json from `entry` (a fresh file moved over the old). On Windows it is
// the desk's own id (kept from the file this device wrote, else new) and a generation above every
// one seen, both inside the mac, and the generation is then remembered; elsewhere `entry` as it is.
// Answers false, writing nothing, where the mark cannot be made.
function writeBaseFile(root, entry, home) {
  const dir = folder(root, SEAT);
  const next = path.join(dir, `${BASE_FILE}.next`);
  let text = entry;
  let desk = null;
  let gen = 0;
  if (T.proofNeeded()) {
    const prior = authenticBase(root, home);
    desk = prior === null ? T.newDeskId() : prior.desk;
    gen = Math.max(prior === null ? 0 : prior.gen, T.deskMark(home, desk, "gen")) + 1;
    const place = placeOf(root);
    text = place === null ? null : T.markEntry(home, { ...entry, desk, gen }, { role: "base", name: BASE_FILE, desk, place });
    if (text === null) return false;
  }
  fs.rmSync(next, { force: true });
  writeNew(next, JSON.stringify(text));
  P.renameOver(next, path.join(dir, BASE_FILE));
  if (desk !== null) T.raiseMark(home, desk, "gen", gen);
  return true;
}

// This desk's id (Windows): the one in its link-base.json; where there is none this device wrote,
// and `create`, an empty base is written to hold one. null when there is none.
function deskOf(root, home, { create }) {
  const have = authenticBase(root, home);
  if (have !== null) return have.desk;
  if (!create) return null;
  if (!writeBaseFile(root, { version: BASE_VERSION, base: null, pages: {}, cleared: true }, home)) return null;
  const made = authenticBase(root, home);
  return made === null ? null : made.desk;
}

module.exports = {
  BASE_FILE,
  BASE_VERSION,
  authenticBase,
  baseRel,
  placeOf,
  writeBaseFile,
  MAX_WAITING,
  MAX_NUMBER,
  REFUSED,
  begin,
  passedOver,
  passedOverMaybe,
  release,
  SEAT,
  UNTRUSTED,
  add,
  done,
  folder,
  keptOutOfGit,
  mayBeKept,
  queueRel,
  read,
  setAside,
  setAsideCount,
  stopped,
  waiting,
  writeNew,
};
