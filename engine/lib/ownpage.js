"use strict";
// A page a tool writes for the person alone, in a folder of ~/.celorus on their own computer and
// outside every desk: the research briefs (brief/brief.js) and the picture of who they know
// (network/network.js). What both share: the escaping, the design skill's own files, the file's name,
// the folder, and the write through a new spare file.

const fs = require("node:fs");
const path = require("node:path");
const { Refusal } = require("./refusal.js");

const DESIGN = path.resolve(__dirname, "..", "..", "skills", "celorus-design", "assets");
const MARKS = {
  light: path.join(DESIGN, "celorus-mono-white.svg"),
  dark: path.join(DESIGN, "celorus-primary.svg"),
  icon: path.join(DESIGN, "celorus-favicon.svg"),
};
const MAX_SLUG = 80;

function esc(value) {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&#x27;");
}

function readOwn(file) {
  const st = fs.statSync(file);
  if (!st.isFile()) throw new Error(`not a regular file: ${file}`);
  return fs.readFileSync(file, "utf8");
}

// Each wordmark as a data URI of the design skill's own text, percent-encoded, or null where it
// cannot be read: the mark is then left out, never drawn.
function marksOf() {
  const uri = (file) => {
    try {
      return `data:image/svg+xml,${encodeURIComponent(readOwn(file))}`;
    } catch {
      return null;
    }
  };
  return { light: uri(MARKS.light), dark: uri(MARKS.dark), icon: uri(MARKS.icon) };
}

// A page's file name: a-z, 0-9 and dashes only. A name with none of them is named by a short
// digest of itself. A name the letters and digits keep whole, case and spaces aside, is the lead's
// own, so the same lead on the same day replaces its page; where the name dropped anything (a mark,
// another script, a dash, the part past the cap), a short digest of the lead follows it, so two
// different leads never share a page.
function slugOf(lead, none = "lead") {
  const plain = lead
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, MAX_SLUG)
    .replace(/-+$/gu, "");
  // A short fixed suffix from the name, FNV-1a over its UTF-8 bytes (64 bits): it keeps two leads'
  // pages apart in the folder and is no secret, so it needs no hashing library.
  // It only names a page and secures nothing: keep it as it is, and do not swap a library in.
  const digest = (value) => {
    let h = 0xcbf29ce484222325n;
    for (const byte of Buffer.from(value, "utf8")) h = BigInt.asUintN(64, (h ^ BigInt(byte)) * 0x100000001b3n);
    return h.toString(16).padStart(16, "0").slice(0, 12);
  };
  if (plain === "") return `${none}-${digest(lead)}`;
  const key = lead.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " ");
  if (key.replace(/ /gu, "-") === plain) return plain;
  return `${plain.slice(0, MAX_SLUG - 13).replace(/-+$/gu, "")}-${digest(key)}`;
}

function lstatOrNull(file) {
  try {
    return fs.lstatSync(file);
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

// The folder of `parts` under the home folder, such as ~/.celorus/briefs/, made 0700 where it is not
// there; a link or a non-folder on the way is refused in the words of `said`.
function ownFolder(home, parts, said) {
  let at = home;
  for (const part of parts) {
    at = path.join(at, part);
    const st = lstatOrNull(at);
    if (st === null) {
      fs.mkdirSync(at, { mode: 0o700 });
    } else if (st.isSymbolicLink() || !st.isDirectory()) {
      throw new Refusal(said);
    }
  }
  return at;
}

let spares = 0;

// `what` names the page in the refusal and in its spare file's name: the brief, the network.
function writePage(folder, name, page, what, said) {
  const file = path.join(folder, name);
  if (path.dirname(file) !== folder) throw new Refusal(said);
  const st = lstatOrNull(file);
  if (st !== null && !st.isFile() && !st.isSymbolicLink()) {
    throw new Refusal(`A folder or another kind of file sits where the ${what} goes, ${file}, so the ${what} was not written.`);
  }
  // the spare's name only has to differ from another writer's, as render's spares do (Math.random
  // alone): the exclusive create below refuses anything already there
  spares += 1;
  const tag = Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, "0");
  const spare = path.join(folder, `.${what}-${Date.now()}-${spares}-${tag}.tmp`);
  const { O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants;
  const fd = fs.openSync(spare, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o600);
  // any failure from the write to the rename takes the spare file away
  try {
    try {
      fs.writeFileSync(fd, page); // all of it: writeSync may put down less than it was given
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(spare, file);
  } catch (err) {
    fs.rmSync(spare, { force: true });
    throw err;
  }
  return file;
}

module.exports = { esc, marksOf, ownFolder, readOwn, slugOf, writePage };
