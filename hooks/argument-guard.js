"use strict";
// The argument guard's hook (row E11): hooks.json runs this file before every connector call of
// the session (PreToolUse), with the call as JSON on stdin. The shapes it holds each role to are
// engine/live/shapes.js's; this file only reads the call, keeps the time, and answers. Exit 0
// hands the call on to the permissions as usual; exit 2 refuses it, and the one line on stderr
// is what the model reads. A call let through with a line to say (the guard stood aside: the
// session has no desk) says it as a PreToolUse hook says a line on a call it lets through: one
// JSON object on stdout whose hookSpecificOutput carries the line as additionalContext, and no
// permission decision, so the permissions decide the call as usual.
//
// It fails closed: a call not decided within BUDGET_MS, a read of stdin that fails, and any fault
// at all are refused, never passed. A fault while the engine's files load is caught by the try
// around main(); a fault after, while the call is read and decided in stdin's callbacks, by the
// uncaughtException handler main() sets once they are loaded. Built-in modules only, and the
// engine's own block on the network (engine/lib/guard.js) is installed before any other engine
// file is loaded.
//
// On a machine with no Node this file cannot start at all, and nothing in it runs. hooks.json says
// what happens then (E10-L): the hook's entry carries onFailure "block" (Claude Code 2.1.295 or
// later), so the harness refuses the guarded call instead of letting it pass unchecked. The same
// field refuses the call when a hook times out, exits with a code other than 0 or 2, or writes a
// line the harness cannot read; this file does none of those when it runs. The entry's matcher
// leaves outside only names of the record server, whose tools are served over the web and need no
// Node. It knows the server two ways. One is by one of its two prefixes (the plugin's
// celorus-data server, or the desktop app's directory connector for the same address), then any
// non-empty tool name that neither starts nor ends with an underscore and holds no double one, the app's
// sign-in tools there included. The other is
// by an id the desktop app assigns
// (a UUID in lower case, not the same on every install), then exactly one of the tools the
// record server declares. Every other connector call stays inside, a name with a second double
// underscore after either prefix included, because shapes.js's roleOf reads a connector up to the
// last double underscore and would take such a name for a connector of its own. The id form has
// a cost: a call of another connector under an id, whose tool has one of those names, is never
// checked. No mail or calendar tool the guard checks or lets by has such a name; e11 tests that.

const path = require("path");

const ENGINE = path.join(__dirname, "..", "engine");
// The time the guard has to decide, in milliseconds. The harness's own timeout for the hook
// (hooks.json) is longer, so this refusal always comes first.
const BUDGET_MS = 3000;
const REFUSE = 2;
const FAULT = "the guard could not decide this call";

// A supervised Codex worker must report an actual decision before its launcher
// can release the call. A runtime wrapper exiting successfully is insufficient.
const WINDOWS = process.argv[2] === "--codex" && process.argv[3] === "--windows-worker";
const REPORT = process.argv[2] === "--codex" && process.argv[3] === "--report";

// THE SWITCH for Gmail reads in a desk under Codex on Windows. False, as it ships: reads
// (search_threads, get_thread and Codex's own Gmail search and thread read) are checked as on Mac
// and Linux, with drafts and calendar calls. True: the worker refuses every desk read and still
// checks drafts and calendar calls, the quick way back if a read check shows a problem there.
// Flipping it also means changing the Windows session line (scripts/codex_hook_matcher.py), the
// public README and the tests that pin both (tests/test_codex_hook_matcher.py).
const WINDOWS_PAUSES_GMAIL_READS = false;
function report(line, code) {
  process.stdout.write(line + "\n", () => process.exit(code));
}

function reportRefusal(reason) {
  report("DENY " + reason.replace(/[\r\n]+/g, " "), REFUSE);
}

function refuse(reason) {
  const message = `Refused by the desk's argument guard: ${reason}. Nothing was called.`;
  if (REPORT) return reportRefusal(message);
  process.stderr.write(`${message}\n`);
  process.exit(REFUSE);
}

function main() {
  const deadline = performance.now() + BUDGET_MS;
  const timer = setTimeout(() => refuse(`${FAULT} in time`), BUDGET_MS);
  require(path.join(ENGINE, "lib", "guard.js")).install("the desk's argument guard");
  const { run } = require(path.join(ENGINE, "live", "shapes.js"));
  const codex = process.argv[2] === "--codex";
  process.on("uncaughtException", () => refuse(FAULT));
  const chunks = [];
  process.stdin.on("data", (chunk) => chunks.push(chunk));
  process.stdin.on("error", () => refuse("the call could not be read"));
  process.stdin.on("end", () => {
    // PowerShell puts a byte-order mark first on a computer set to UTF-8: decoding leaves it out
    const { code, message, said } = run(new TextDecoder().decode(Buffer.concat(chunks)), {
      codex,
      skipEmptyFolder: WINDOWS,
      pauseMailReads: WINDOWS && WINDOWS_PAUSES_GMAIL_READS,
    });
    clearTimeout(timer);
    if (codex && performance.now() >= deadline) return refuse(`${FAULT} in time`);
    if (REPORT) {
      if (code !== 0) return reportRefusal(message || FAULT);
      if (!said) return report("ALLOW", 0);
      const context = { hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: said } };
      return report("CONTEXT " + JSON.stringify(context), 0);
    }
    // A normal exit from a runtime wrapper is not a decision. Only the actual
    // Windows worker gives these private statuses, after the shared guard ran.
    const status = WINDOWS ? (code === 0 ? 42 : 43) : code;
    if (message) return process.stderr.write(`${message}\n`, () => process.exit(status));
    if (!said) process.exit(status);
    // the line is written whole before the hook ends
    const line = JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: said } });
    process.stdout.write(`${line}\n`, () => process.exit(status));
  });
}

try {
  main();
} catch {
  refuse(FAULT);
}

module.exports = { BUDGET_MS };
