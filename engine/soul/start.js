"use strict";
// How the assistant speaks on a desk, for the text a chat starts with, so no chat spends a call on
// read_soul: hooks/session-start and hooks/windows.ps1 run it with the desk folder and the
// seat. Only the desk's desk.md and the two manner pages are read. Anything amiss prints nothing,
// and the start text then names read_soul as it always did.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { readPage } = require("../lib/desk.js");
const { persona, MANNER_KEYS } = require("../lib/persona.js");

// A desk's files can come from elsewhere and the app reads what is said here, so the free names on
// them are held to letters, digits and plain marks, as the start hook's plain_name holds its own.
// A name or a form of address is four words at most with no comma: a longer one is a sentence, and
// read_soul says it.
const PLAIN = /^[\p{L}\p{M}\p{N}\u200c\u200d .,&()'-]*$/u;
const NAME = /^[^\s,]*(?:\s+[^\s,]+){0,3}$/;
const HANDLE = /^[a-z0-9-]+$/;

function pointer(id) {
  if (!HANDLE.test(id)) return undefined;
  try {
    const file = path.join(os.homedir(), ".celorus", `seat-${id}`);
    if (!fs.statSync(file).isFile()) return undefined;
    return fs.readFileSync(file, "utf8").split("\n")[0].trim();
  } catch {
    return undefined;
  }
}

function startLines(root, claimed) {
  const page = readPage(path.join(root, "celorus"), "desk.md");
  if (page.problem || !page.head) return "";
  const desk = { root, stamps: page.head, pages: [] };
  // the start hook's own order: a seat's graph names its seat, then the one passed, then the one
  // set for this chat, then this computer's
  const env = process.env;
  const named = [page.head.layout_version === 3 && page.head.seat, claimed, env.CELORUS_SEAT, pointer(page.head.desk_id)];
  const seat = named.find((one) => HANDLE.test(one || ""));
  const who = persona({ desk, seat });
  if (![who.name, who.manner.address || ""].every((said) => NAME.test(said))) return "";
  if (![who.name, who.manner.address || "", who.manner.language || ""].every((said) => PLAIN.test(said))) return "";
  const manner = MANNER_KEYS.filter((key) => who.manner[key] !== null).map((key) => `${key}: ${who.manner[key]}`);
  return `Speak on this desk as this says, from your first answer:\n${who.soul}This seat's manner: ${manner.join(", ") || "nothing set"}.`;
}

try {
  process.stdout.write(startLines(...process.argv.slice(2)));
} catch {
  process.exitCode = 1;
}
