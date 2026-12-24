"use strict";
// The names no page we make may have, in small letters. They are kept in the engine, as our server
// has the engine alone; the link reads its own list from here (link/lib/paths.js).

// The files an agent reads as its instructions: the link refuses a whole answer that writes one.
const INSTRUCTION_FILES = Object.freeze(["agent.md", "agents.md", "agents.override.md", "claude.md", "claude.local.md", "crush.md", "gemini.md", "qwen.md", "warp.md"]);
// The names Windows keeps for itself: it makes no file of one, whatever its ending.
const DEVICES = ["con", "prn", "aux", "nul", ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((n) => [`com${n}`, `lpt${n}`])];

const BARRED = Object.freeze([...INSTRUCTION_FILES.map((file) => file.replace(/\.md$/u, "")), ...DEVICES]);

module.exports = { BARRED, INSTRUCTION_FILES };
