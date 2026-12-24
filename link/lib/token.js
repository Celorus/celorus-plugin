"use strict";
// The link's sign-in: the desk server's access token and its refresh token, kept under the home
// folder in ~/.celorus/link/token.json, never in a desk. The folder is 0700 and the file 0600,
// written to a new file opened only if it does not exist and never through a link, then renamed
// into place. ~/.celorus, its link/ folder or the file itself being a link is refused: the token
// is never read or written through one. Nothing else is kept but the word for the address the
// sign-in was made on (`at`, lib/origins.js SIGNED_IN_AT; DESK-257): no id token, no address, no
// name. A file with no word was written by an earlier release, and is read as a sign-in on the
// Amazon address: that release signed in there, and one still running that renews a sign-in made
// here drops the word, so that sign-in is then renewed and signed out on the Amazon address.
//
// Beside it, in ~/.celorus/link/device.key, the link keeps this device's key (32 random bytes, 0600),
// which marks what the link holds in a desk on Windows (see "This device's key" below). It is never
// sent, never written to a desk and never logged.
//
// The token is sent only to the desk server (lib/make.js); the refresh token only to the
// sign-in service's token address the sign-in was made on. Neither is ever written to a desk, a
// queued call, an answer or the log.

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { LinkError, passingStatus } = require("./errors.js");
const P = require("./paths.js");
const { BEFORE_AT, CLIENT_ID, NOW_AT, REDIRECT_URI, SIGNED_IN_AT, signedInAt } = require("./origins.js");
const { post } = require("./transport.js");

const PARTS = [".celorus", "link"];
const FILE = "token.json";
// A token this close to its end is refreshed before it is used.
const SKEW_SECONDS = 60;
const DEVICE_KEY = "device.key";
const DEVICE_KEY_BYTES = 32;
const ENTRY_MAC = /^[0-9a-f]{64}$/u;
// A desk's id, made once and kept in its link-base.json; the marks kept for it under the home folder.
const DESK_ID = /^[0-9a-f]{32}$/u;
const MARKS = "desk-marks.json";
const MARKS_VERSION = 1;
const MARKS_MOST = 200;
const MADE_MOST = 400;


const FOLDER_SAID =
  "The link keeps its sign-in in ~/.celorus/link/, and ~/.celorus, its link folder or the " +
  "token file there is a link or not what it should be, so it was neither read nor written. " +
  "Remove the one that is, then call sign_in.";
const SIGNED_OUT =
  "You are not signed in to Celorus through the link, or the sign-in has ended. Call sign_in, " +
  "open the page it gives, and sign in; then make the change again. Nothing was written.";

function tokenFolder(home) {
  return path.join(home, ...PARTS);
}

function tokenFile(home) {
  return path.join(tokenFolder(home), FILE);
}

function lstatOrNull(file) {
  try {
    return fs.lstatSync(file);
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

// The token folder as it is: true when it is there, false when some part of it is not; a link
// or a non-folder on the way is refused.
function folderThere(home) {
  let at = home;
  for (const part of PARTS) {
    at = path.join(at, part);
    const st = lstatOrNull(at);
    if (st === null) return false;
    if (st.isSymbolicLink() || !st.isDirectory()) throw new LinkError("token_folder", FOLDER_SAID);
  }
  return true;
}

// The token folder, made 0700 where it is not there.
function makeFolder(home) {
  let at = home;
  for (const part of PARTS) {
    at = path.join(at, part);
    const st = lstatOrNull(at);
    if (st === null) {
      fs.mkdirSync(at, { mode: 0o700 });
      fs.chmodSync(at, 0o700);
    } else if (st.isSymbolicLink() || !st.isDirectory()) {
      throw new LinkError("token_folder", FOLDER_SAID);
    }
  }
  fs.chmodSync(at, 0o700);
  return at;
}

function shapeOk(kept) {
  return (
    kept !== null &&
    typeof kept === "object" &&
    typeof kept.access_token === "string" &&
    kept.access_token !== "" &&
    Number.isInteger(kept.expires_at) &&
    (kept.refresh_token === null || (typeof kept.refresh_token === "string" && kept.refresh_token !== "")) &&
    (kept.at === undefined || (typeof kept.at === "string" && Object.hasOwn(SIGNED_IN_AT, kept.at)))
  );
}

// Whether something sits in the token file's place, readable or not.
function tokenThere({ home }) {
  return folderThere(home) && lstatOrNull(tokenFile(home)) !== null;
}

// The kept token, or null when there is none (or what is there is not one).
function readToken({ home }) {
  if (!folderThere(home)) return null;
  const file = tokenFile(home);
  const st = lstatOrNull(file);
  if (st === null) return null;
  if (!st.isFile()) throw new LinkError("token_folder", FOLDER_SAID);
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  let text;
  try {
    text = fs.readFileSync(fd, "utf8");
  } finally {
    fs.closeSync(fd);
  }
  let kept;
  try {
    kept = JSON.parse(text);
  } catch {
    return null;
  }
  if (!shapeOk(kept)) return null;
  const at = kept.at === undefined ? BEFORE_AT : kept.at;
  return { access_token: kept.access_token, refresh_token: kept.refresh_token, expires_at: kept.expires_at, at };
}

function saveToken(token, { home }) {
  const kept = { access_token: token.access_token, refresh_token: token.refresh_token || null, expires_at: token.expires_at };
  if (token.at !== undefined) kept.at = token.at;
  if (!shapeOk(kept)) throw new LinkError("token_shape", "The sign-in service's answer was not a token the link can keep.");
  const folder = makeFolder(home);
  const file = path.join(folder, FILE);
  const st = lstatOrNull(file);
  if (st !== null && !st.isFile()) throw new LinkError("token_folder", FOLDER_SAID);
  const spare = path.join(folder, `.token-${crypto.randomBytes(8).toString("hex")}.tmp`);
  const { O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants;
  const fd = fs.openSync(spare, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600);
  try {
    fs.fchmodSync(fd, 0o600);
    fs.writeSync(fd, JSON.stringify(kept));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  P.renameOver(spare, file);
}

function dropToken({ home }) {
  if (!folderThere(home)) return;
  // rm takes a link itself away, never what it leads to
  fs.rmSync(tokenFile(home), { force: true });
}

// The kept token removed only while it is still the one that was refused (the same `field`): a
// sign-in saved meanwhile, by a browser sign-in finishing or another session's link, is kept.
function dropTokenIfStill(token, { home }, field = "access_token") {
  const kept = readToken({ home });
  if (kept === null || kept[field] !== token[field]) return;
  dropToken({ home });
}

// This device's key, and the mark it makes on what the link keeps in a desk, on Windows.
//
// On a Mac or Linux the link proves a file in the desk is its own by its mode (0600) and its owner
// (lib/paths.js ownFile). Windows reports neither (Node derives a mode from the read-only flag and
// gives no owner), and the desk's .celorus/ folder can be synced by OneDrive from another device or
// shared with another person, so what Windows can tell does not show who wrote a file there. So on
// Windows each file the link writes there that steers a change (.celorus/link-base.json, and each
// queued call in .celorus/link-queue/) carries `mac`: an HMAC-SHA256, made with this device's key,
// of the entry's canonical JSON without `mac`. A file with no mark, or a mark that does not match, is
// not this device's: it holds nothing (a base) or is passed over (a queued call), never read as the
// link's own.
//
// The key: 32 random bytes in ~/.celorus/link/device.key, beside the sign-in, outside every desk and
// so never synced with one. It is made once: written to a spare name opened only if it does not
// exist, then put in place without writing over a key that is already there, and read back, so two
// processes that make it at once end with the same key.

// Whether the proof of who wrote a file is made by this key (Windows) and not by mode and owner.
const proofNeeded = () => process.platform === "win32";

function deviceKeyFile(home) {
  return path.join(tokenFolder(home), DEVICE_KEY);
}

// The key on disk, or null when there is none (or what is there is not 32 bytes). The key file
// being a link, or not a file, is no key.
function readDeviceKey(file) {
  const st = lstatOrNull(file);
  if (st === null || !st.isFile() || st.isSymbolicLink()) return null;
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  } catch {
    return null;
  }
  try {
    const bytes = fs.readFileSync(fd);
    return bytes.length === DEVICE_KEY_BYTES ? bytes : null;
  } finally {
    fs.closeSync(fd);
  }
}

// Puts the spare file in place where there is no key, and never over one: a hard link fails when the
// name is taken (the spare is removed after either way); where the disk takes no hard links, it is
// moved only while the name is still free.
function putInPlace(spare, file) {
  try {
    fs.linkSync(spare, file);
  } catch (err) {
    if (err.code === "EEXIST") return;
    if (lstatOrNull(file) === null) P.renameOver(spare, file);
  }
}

// This device's key, made if `create` and there is none; null when there is none and none is made
// (or `home` is not a folder name).
function deviceKey(home, { create = false } = {}) {
  if (typeof home !== "string" || home === "") return null;
  if (!create && !folderThere(home)) return null;
  const file = deviceKeyFile(home);
  if (!create) return readDeviceKey(file);
  const folder = makeFolder(home);
  const there = readDeviceKey(file);
  if (there !== null) return there;
  const spare = path.join(folder, `.device-${crypto.randomBytes(8).toString("hex")}.tmp`);
  const { O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants;
  const fd = fs.openSync(spare, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600);
  try {
    fs.fchmodSync(fd, 0o600);
    fs.writeSync(fd, crypto.randomBytes(DEVICE_KEY_BYTES));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  try {
    putInPlace(spare, file);
  } finally {
    fs.rmSync(spare, { force: true });
  }
  // whichever process put its key in place first, all read that one back
  return readDeviceKey(file);
}

// `value` as JSON with every object's keys in order, so one entry always gives the same text.
function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((name) => `${JSON.stringify(name)}:${canonicalJson(value[name])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

const entryWithoutMac = (entry) => {
  const { mac, ...rest } = entry;
  return rest;
};

// What a mac covers: the entry, and what it is for: its role ("base" or "queue"), its file name, and
// the desk it belongs to (its id), and, for a desk's base, the desk's own folder (`place`, its real
// path on this computer). So an entry renamed, copied into another desk, or taken for the other
// role holds no valid mac, and a base copied to another folder is no base there, whatever id it
// carries.
function bound(bind) {
  if (bind === null || typeof bind !== "object") return false;
  if (bind.role !== "base" && bind.role !== "queue") return false;
  if (typeof bind.name !== "string" || bind.name === "" || typeof bind.desk !== "string" || !DESK_ID.test(bind.desk)) return false;
  return bind.role === "queue" ? bind.place === undefined : typeof bind.place === "string" && bind.place !== "";
}

const macOf = (bytes, entry, bind) =>
  crypto
    .createHmac("sha256", bytes)
    .update(canonicalJson({ role: bind.role, name: bind.name, desk: bind.desk, place: bind.place === undefined ? null : bind.place, entry: entryWithoutMac(entry) }))
    .digest("hex");

// `entry` with its `mac` (any it carried is replaced) where the proof is made by this key (Windows),
// for the role, file name and desk in `bind`; as it is elsewhere. Answers null where the proof is
// needed and this device's key cannot be made, or `bind` is not one.
function markEntry(home, entry, bind) {
  if (!proofNeeded()) return entry;
  if (!bound(bind)) return null;
  // Making the key touches ~/.celorus/link/: where that folder is a link or not a folder, or cannot be
  // written, there is no key, and the answer is null (the caller says nothing was written), never an
  // error out of a call whose change the storage may have kept already.
  let bytes = null;
  try {
    bytes = deviceKey(home, { create: true });
  } catch {
    return null;
  }
  if (bytes === null) return null;
  return { ...entryWithoutMac(entry), mac: macOf(bytes, entry, bind) };
}

// Whether `entry`, as read, is the one this device wrote: where the proof is made by this key
// (Windows), its mac matches; anywhere else, nothing more is asked here. A wrong mac, none, or no
// key is false (a key is never made to check: a file this device never wrote cannot be its own).
function entryWritten(home, entry, bind) {
  if (!proofNeeded()) return true;
  if (!bound(bind)) return false;
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return false;
  if (typeof entry.mac !== "string" || !ENTRY_MAC.test(entry.mac)) return false;
  let bytes;
  try {
    bytes = deviceKey(home, { create: false });
  } catch {
    return false;
  }
  if (bytes === null) return false;
  const given = Buffer.from(entry.mac, "hex");
  const wanted = Buffer.from(macOf(bytes, entry, bind), "hex");
  return given.length === wanted.length && crypto.timingSafeEqual(given, wanted);
}


// A new desk's id: 16 random bytes, in hex.
const newDeskId = () => crypto.randomBytes(16).toString("hex");

// The marks this device keeps per desk in ~/.celorus/link/desk-marks.json, never in a desk (so
// never synced): `gen`, the highest generation of a desk's link-base.json seen; `drained`, the
// highest number of a queued call made or set aside; and `made`, the numbers above `drained` of
// calls that were started (written before the call is sent, so a call whose answer was lost, or
// whose file was put back from the folder's history, is still known). A file synced back from a
// desk's history, with a mac this device made, is refused when it is at or below its mark: an older
// link-base.json, or a queued call already made; one in `made` is read as one that may have been
// kept, whatever it says of itself. The file is the link's own as desks.json is
// (lib/paths.js ownFile), 0600 as device.key is; one that does not read holds no marks.
function readMarks(home) {
  if (typeof home !== "string" || !folderThere(home)) return {};
  const file = path.join(tokenFolder(home), MARKS);
  const st = lstatOrNull(file);
  if (st === null || !st.isFile() || !P.ownFile(st)) return {};
  let entry;
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    entry = JSON.parse(fs.readFileSync(fd, "utf8"));
  } catch {
    return {};
  } finally {
    fs.closeSync(fd);
  }
  if (entry === null || typeof entry !== "object" || entry.version !== MARKS_VERSION) return {};
  const all = entry.desks;
  if (all === null || typeof all !== "object" || Array.isArray(all)) return {};
  const out = {};
  const count = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);
  for (const [desk, one] of Object.entries(all)) {
    if (!DESK_ID.test(desk) || one === null || typeof one !== "object") continue;
    const drained = count(one.drained);
    const made = (Array.isArray(one.made) ? one.made : []).filter((n) => Number.isSafeInteger(n) && n > drained).slice(0, MADE_MOST);
    out[desk] = { gen: count(one.gen), drained, made: [...new Set(made)].sort((a, b) => a - b) };
  }
  return out;
}

// The mark `field` ("gen" or "drained") of `desk`; 0 when none is kept.
function deskMark(home, desk, field) {
  try {
    const all = readMarks(home);
    return Object.hasOwn(all, desk) ? all[desk][field] : 0;
  } catch {
    return 0;
  }
}

// The numbers of calls started on `desk` and above its drained mark, in order; [] when none.
function madeNumbers(home, desk) {
  try {
    const all = readMarks(home);
    return Object.hasOwn(all, desk) ? all[desk].made : [];
  } catch {
    return [];
  }
}

// Keeps `change(mine)` (a desk's marks, copied) for `desk`: a fresh file moved over the old, fsynced.
// Answers true once it is kept; false when it cannot be (nothing is then changed).
function keepMarks(home, desk, change) {
  if (typeof home !== "string" || !DESK_ID.test(desk)) return false;
  let spare = null;
  try {
    const all = readMarks(home);
    const mine = Object.hasOwn(all, desk) ? { gen: all[desk].gen, drained: all[desk].drained, made: [...all[desk].made] } : { gen: 0, drained: 0, made: [] };
    const next = change(mine);
    if (next === null) return true;
    next.made = [...new Set(next.made)].filter((n) => n > next.drained).sort((a, b) => a - b);
    if (next.made.length > MADE_MOST) return false;
    delete all[desk];
    all[desk] = next;
    for (const old of Object.keys(all).slice(0, Math.max(0, Object.keys(all).length - MARKS_MOST))) delete all[old];
    const folder = makeFolder(home);
    const file = path.join(folder, MARKS);
    const st = lstatOrNull(file);
    if (st !== null && !st.isFile()) return false;
    spare = path.join(folder, `.marks-${crypto.randomBytes(8).toString("hex")}.tmp`);
    const { O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants;
    const fd = fs.openSync(spare, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600);
    try {
      fs.fchmodSync(fd, 0o600);
      fs.writeSync(fd, JSON.stringify({ version: MARKS_VERSION, desks: all }));
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    P.renameOver(spare, file);
    return true;
  } catch {
    try {
      if (spare !== null) fs.rmSync(spare, { force: true });
    } catch {
      // the spare stays; it is never read as the file
    }
    return false;
  }
}

// Raises the mark `field` of `desk` to `value`, never lowers it; true when it stands at `value` or
// more. A drained mark raised drops the made numbers it passes. Never throws.
function raiseMark(home, desk, field, value) {
  if (typeof home !== "string" || !DESK_ID.test(desk) || (field !== "gen" && field !== "drained") || !Number.isSafeInteger(value) || value < 0) return false;
  return keepMarks(home, desk, (mine) => (mine[field] >= value && Object.hasOwn(readMarks(home), desk) ? null : { ...mine, [field]: Math.max(mine[field], value) }));
}

// Records, before the call is sent, that call number `number` of `desk` was started: true only once
// it is kept (a call whose start cannot be kept is not sent).
function startMade(home, desk, number) {
  if (!Number.isSafeInteger(number) || number < 1) return false;
  return keepMarks(home, desk, (mine) => (mine.made.includes(number) || number <= mine.drained ? null : { ...mine, made: [...mine.made, number] }));
}

// Takes `number` out of the made numbers once the call is known not to have left this computer, or
// to have been answered as not kept. Never throws.
function endMade(home, desk, number) {
  return keepMarks(home, desk, (mine) => (mine.made.includes(number) ? { ...mine, made: mine.made.filter((n) => n !== number) } : null));
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

// The token from the sign-in service's answer to an exchange or a refresh. A refresh that
// carries no new refresh token keeps the one it was made with.
function fromAnswer(out, previous, now) {
  if (out.status === 400 || out.status === 401) throw new LinkError("signed_out", SIGNED_OUT);
  if (out.status !== 200) {
    throw new LinkError("token_failed", `The sign-in service answered ${out.status}. Nothing was written; try again.`, { passing: passingStatus(out.status) });
  }
  let body;
  try {
    body = JSON.parse(out.text);
  } catch {
    throw new LinkError("token_failed", "The sign-in service's answer was not one the link reads. Nothing was written.");
  }
  const ok =
    body !== null &&
    typeof body === "object" &&
    typeof body.access_token === "string" &&
    body.access_token !== "" &&
    typeof body.token_type === "string" &&
    body.token_type.toLowerCase() === "bearer" &&
    Number.isInteger(body.expires_in) &&
    body.expires_in > 0;
  if (!ok) throw new LinkError("token_failed", "The sign-in service's answer was not a token the link can keep. Nothing was written.");
  const refresh = typeof body.refresh_token === "string" && body.refresh_token !== "" ? body.refresh_token : previous ? previous.refresh_token : null;
  return { access_token: body.access_token, refresh_token: refresh, expires_at: now() + body.expires_in };
}

// The address an id token claims, for the sign-in page to name who signed in (DESK-305). The token
// is read, never verified, and only for display: nothing is decided or kept from it. Anything that
// is not a token with an address in it answers { email: null }.
function claimsOf(idToken) {
  try {
    const part = String(idToken).split(".")[1];
    if (!part) return { email: null };
    const claims = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    const email = claims !== null && typeof claims === "object" ? claims.email : null;
    return { email: typeof email === "string" && email !== "" ? email : null };
  } catch {
    return { email: null };
  }
}

const FORM = { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" };

// The code from the browser, exchanged for the token, which is kept. PKCE: the verifier proves
// this link started the sign-in; the public client sends no secret. `keep` is asked once the
// answer is in, right before the save: a sign-in stopped while its exchange was out (sign_out)
// is never saved, so it never lands over a sign-in made after it.
async function exchange({ code, verifier }, { home, request, now = nowSeconds, keep = () => true }) {
  const form = new URLSearchParams({ grant_type: "authorization_code", client_id: CLIENT_ID, code, redirect_uri: REDIRECT_URI, code_verifier: verifier });
  const here = signedInAt(NOW_AT);
  const out = await post(here.token, here.purpose, FORM, form.toString(), { request });
  const token = { ...fromAnswer(out, null, now), at: NOW_AT };
  if (!keep()) throw new LinkError("sign_in_stopped", "The sign-in was stopped by sign_out, so it was not kept.");
  saveToken(token, { home });
  // The id token, if the answer carried one, is read for the address alone and dropped.
  let idToken = null;
  try {
    idToken = JSON.parse(out.text).id_token;
  } catch {
    idToken = null;
  }
  return { ...token, email: claimsOf(idToken).email };
}

// A new access token from the refresh token, kept, from the address the sign-in was made on
// (DESK-257: a sign-in kept from before is renewed on the Amazon address). A refused refresh
// ends the sign-in. The renewal is kept only while the sign-in it renewed is still the one kept:
// a sign-in saved while it was out (a browser sign-in finishing, another session's link) is used
// and kept instead, and a sign-out made while it was out stands.
async function refresh(token, { home, request, now = nowSeconds, timeoutMs }) {
  if (!token.refresh_token) throw new LinkError("signed_out", SIGNED_OUT);
  const at = token.at === undefined ? BEFORE_AT : token.at;
  const here = signedInAt(at);
  const form = new URLSearchParams({ grant_type: "refresh_token", client_id: here.client, refresh_token: token.refresh_token });
  const out = await post(here.token, here.purpose, FORM, form.toString(), { request, timeoutMs });
  let fresh;
  try {
    fresh = { ...fromAnswer(out, token, now), at };
  } catch (err) {
    if (err.code === "signed_out") dropTokenIfStill(token, { home }, "refresh_token");
    throw err;
  }
  const kept = readToken({ home });
  if (kept === null) throw new LinkError("signed_out", SIGNED_OUT);
  if (kept.refresh_token !== token.refresh_token) return kept;
  saveToken(fresh, { home });
  return fresh;
}

// The key ended at the sign-in service, so a copy of it renews nothing: whether it answered that it
// is. The address and the client are those the sign-in was made with.
async function end(token, { request, timeoutMs }) {
  if (!token.refresh_token) return false;
  const here = signedInAt(token.at);
  const form = new URLSearchParams({ token: token.refresh_token, client_id: here.client });
  try {
    return (await post(here.revoke, here.ends, FORM, form.toString(), { request, timeoutMs })).status === 200;
  } catch {
    return false;
  }
}

// The token to use now: the kept one, refreshed first when it is at its end.
async function current({ home, request, now = nowSeconds, timeoutMs }) {
  const token = readToken({ home });
  if (token === null) throw new LinkError("signed_out", SIGNED_OUT);
  if (token.expires_at - SKEW_SECONDS > now()) return token;
  return refresh(token, { home, request, now, timeoutMs });
}

module.exports = {
  SIGNED_OUT,
  claimsOf,
  current,
  deviceKey,
  deskMark,
  endMade,
  deviceKeyFile,
  dropToken,
  end,
  tokenThere,
  dropTokenIfStill,
  entryWithoutMac,
  entryWritten,
  exchange,
  folderThere,
  makeFolder,
  madeNumbers,
  markEntry,
  newDeskId,
  proofNeeded,
  raiseMark,
  readMarks,
  startMade,
  readToken,
  refresh,
  saveToken,
  tokenFile,
  tokenFolder,
};
