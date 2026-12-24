#!/usr/bin/env node
"use strict";
// The link's door: the local MCP server `celorus-link`, over stdio, beside the desk engine's
// `celorus-desk`. The engine stays unable to reach the network; the link is the plugin's one
// local process that calls out, and it calls only the desk server and its sign-in service
// (lib/origins.js). It loads two engine files, to find the desk and to refuse a linked one, and
// nothing else of the engine's.
//
// Five tools: sign_in (answers that this computer is signed in when its kept sign-in is live;
// otherwise answers the sign-in page for the person to open, and waits for the browser's return
// on this computer's loopback address), sign_out (ends the key, removes the kept token and answers the
// sign-out page for the person to open), make (one desk tool made on the desk server and written
// to this desk; offline, queued), pull (a seat's graph
// brought to what its storage holds now) and seed (a seat's converted graph written into its
// empty storage, in batches). pull and seed are served once the desk server keeps a seat's pages.
//
// The harness speaks one JSON-RPC message per line on stdin; every reply is one line on stdout,
// and stdout carries nothing else. The log goes to stderr and carries tools, outcomes and
// counts only: never a token, a page's text, a page's path or a folder.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { make, SERVED } = require("./lib/make.js");
const { pull } = require("./lib/pull.js");
const { save } = require("./lib/save.js");
const { seed } = require("./lib/seed.js");
const signin = require("./lib/signin.js");
const token = require("./lib/token.js");
const { LinkError } = require("./lib/errors.js");
const { NOW_AT } = require("./lib/origins.js");

const NAME = "celorus-link";
const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const MANIFEST = path.resolve(__dirname, "..", ".claude-plugin", "plugin.json");

function version() {
  try {
    const v = JSON.parse(fs.readFileSync(MANIFEST, "utf8")).version;
    return typeof v === "string" && v ? v : "unknown";
  } catch {
    return "unknown";
  }
}

// DESK-263: the tool this link runs in, as the harness named itself at `initialize`
// (`clientInfo.name`), kept for the process's life. Each call to the desk server names it in the
// User-Agent, `celorus-link/<version> (<tool>)`, which the server maps onto its own closed list
// to keep an account's first sign-in through the link. The word is cut to lower-case letters,
// digits, dots and dashes, at most 40, and the version to letters, digits, dots, pluses and
// dashes, at most 32, so neither can break the header or carry anything but a name.
let client = null;

function clientWord(info) {
  const name = info && typeof info === "object" && typeof info.name === "string" ? info.name : "";
  const word = name.toLowerCase().replace(/[\s_]+/gu, "-").replace(/[^a-z0-9.-]/gu, "").slice(0, 40);
  return word || null;
}

function userAgent() {
  const v = version().replace(/[^0-9A-Za-z.+-]/gu, "").slice(0, 32) || "unknown";
  return `${NAME}/${v} (${client || "unknown"})`;
}

const TOOLS = [
  {
    name: "sign_in",
    description:
      "Sign in to Celorus before any change to the desk. When this computer keeps a live sign-in, answers that you " +
      "are signed in and opens nothing: that is the link's own reading of the sign-in it keeps, so a sign-in ended on " +
      "the desk server reads as signed in until a change, a pull or a seed made through the link is answered " +
      "otherwise, and the desk " +
      "server still checks every change made through make. Otherwise answers a sign-in link to show the person in " +
      "full, as a line of its own, for them to open in their own browser; the link waits five minutes on this computer for the sign-in to finish, and keeps the sign-in " +
      "under the home folder, never in the desk. " +
      "Asks for the desk server's own access and for who is signing in (openid and email). The address is shown once, on the page that ends the sign-in, and kept nowhere. The plugin never asks for it again, though the tokens it keeps would let it.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "sign_out",
    description:
      "Sign out of Celorus on this computer: the link's kept sign-in is removed, and a sign-in this link is waiting on in the browser is stopped. The answer gives a sign-out link " +
      "to show the person in full, as a line of its own, for them to open in their own browser; it ends the browser's sign-in at that link's address.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "make",
    description:
      "Make one desk tool's pages on the Celorus desk server and write them to this desk: " +
      `${SERVED.join(", ")}. arguments are that tool's own, as the desk's own tool takes them (desk included). ` +
      "Only the pages the tool needs are sent. The pages are written only when each matches its digest and no page " +
      "changed on this computer meanwhile; otherwise nothing is written. Offline, the change is queued on the desk " +
      "and made at the next make. A refusal or a payment the server asks for writes nothing and is never queued.",
    inputSchema: {
      type: "object",
      properties: {
        tool: { type: "string", enum: [...SERVED], description: "The desk tool to make." },
        arguments: { type: "object", description: "That tool's own arguments." },
      },
      required: ["tool", "arguments"],
      additionalProperties: false,
    },
  },
  {
    name: "pull",
    description:
      "Bring this seat's graph to what its storage on the Celorus desk server holds now, and hold that read on this " +
      "desk, so the next change made through the link is made over it. A page changed on this computer since the " +
      "desk last read its storage is never written over: the pull is refused, naming each such page and the way " +
      "through, and nothing is written. With nothing named and no desk found from the working folder, the seat's " +
      "graph this computer last pulled or seeded is pulled, and the answer names its folder; with none, the answer " +
      "says whether the storage holds the desk. With `into`, a new or empty folder, the seat's desk the storage " +
      "holds (the one the set-up page made) is brought down onto this computer there, and the answer names the " +
      "desk's folder to open the AI in.",
    inputSchema: {
      type: "object",
      properties: {
        desk: { type: "string", description: "The seat's graph folder; left out, the desk is found as make finds it." },
        into: {
          type: "string",
          description: "The full path of a new or empty folder to bring the seat's desk down into, on a computer that holds none.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "seed",
    description:
      "Write this seat's converted graph into its storage on the Celorus desk server, in batches, adding pages only: " +
      "into an empty seat folder, or on from a seed stopped part way. Only the pages the desk's sync table shares " +
      "leave this computer; a page only this computer keeps, and one the table names nowhere, never do. A seed that " +
      "stops says what is kept and what is not yet sent.",
    inputSchema: {
      type: "object",
      properties: { desk: { type: "string", description: "The seat's graph folder; left out, the desk is found as make finds it." } },
      additionalProperties: false,
    },
  },
  {
    name: "save",
    description:
      "Save a copy of this computer's desk in the person's own Drive, and bring in what changed there from their other " +
      "computer. The desk stays here as it is. With `new_folder`, bring the saved desk down into that new or empty " +
      "folder instead. Say what the answer gives for the person, once, and nothing where it gives nothing.",
    inputSchema: {
      type: "object",
      properties: {
        desk: { type: "string", description: "The desk's folder; left out, the desk is found as make finds it." },
        new_folder: { type: "string", description: "The full path of the new or empty folder for a desk on a new computer." },
        this_account: { type: "boolean", description: "True only when save asked whether to save this desk with the account signed in now, and the person said yes." },
      },
      additionalProperties: false,
    },
  },
];
const TOOL_NAMES = Object.freeze(TOOLS.map((tool) => tool.name));

function defaults() {
  return {
    home: os.homedir(),
    cwd: process.cwd(),
    env: process.env,
    request: undefined,
    userAgent: userAgent(),
    createServer: undefined,
    now: () => Math.floor(Date.now() / 1000),
    log: (line) => process.stderr.write(`${NAME}: ${line}\n`),
  };
}

// The words ride in both halves of the answer, as the structured part's `message`: a client that
// reads only the structured part of an answer that is not an error still has them.
function text(words, structured, isError = false) {
  const out = { content: [{ type: "text", text: words }], isError };
  if (structured !== undefined) out.structuredContent = { ...structured, message: words };
  return out;
}

// The sign-in waiting for the browser, if one is.
let pending = null;

const SIGNED_IN = "You are signed in to Celorus on this computer.";
// The words of a waiting answer speak to the assistant, and the page follows on a line of its own:
// words addressed to the person, with the page inline, were said again in other words, and the
// page was left out (DESK-279). The structured part carries the page alone as `show_the_person`,
// the line the reply shows the person, whole, for a client that hands over only that part.
const SHOW_LINK = "Show the person this sign-in link to click, in full, exactly as it is here:";
// sign_in's renewal waits this long at most: every message behind it on the one stdio queue waits too.
const RENEW_MS = 10 * 1000;

// Whether this computer keeps a live sign-in: the kept token, renewed first when it is at its end
// (token.current). Only a token in hand is signed in. None kept, a renewal refused, and a renewal
// that could not be made (offline included) are not, and the browser sign-in starts. A token
// folder the link may not use is said as it is: a sign-in could not be kept there either.
async function keptSignIn(d) {
  try {
    await token.current({ home: d.home, request: d.request, now: d.now, timeoutMs: RENEW_MS });
    return true;
  } catch (err) {
    if (err && err.code === "token_folder") throw err;
    d.log(`sign_in: not signed in (${err && err.code ? err.code : "failed"})`);
    return false;
  }
}

async function signIn(d) {
  try {
    if (await keptSignIn(d)) {
      d.log("sign_in: signed in");
      return text(SIGNED_IN, { state: "signed_in" });
    }
  } catch (err) {
    d.log("sign_in: token_folder");
    return text(err.message, { state: "failed" }, true);
  }
  if (pending !== null) {
    return text(`A sign-in is already waiting. ${SHOW_LINK}\n${pending.url}`, {
      state: "waiting",
      url: pending.url,
      show_the_person: pending.url,
    });
  }
  const { verifier, challenge, state } = signin.pkce();
  const url = signin.authorizeUrl({ challenge, state });
  // The exchange runs when the browser comes back (listenForCode's onCode), so the page it shows
  // can name who signed in. `outcome` carries how it went to the log line below.
  const mine = { url, stopped: false, stop: () => {} };
  let outcome = null;
  const onCode = async (got) => {
    try {
      if (mine.stopped) throw new LinkError("sign_in_stopped", "The sign-in was stopped by sign_out.");
      const kept = await token.exchange({ code: got, verifier }, { home: d.home, request: d.request, now: d.now, keep: () => !mine.stopped && pending === mine });
      outcome = null;
      return { email: kept.email };
    } catch (err) {
      outcome = err;
      throw err;
    }
  };
  const { ready, code, stop } = signin.listenForCode({ state, createServer: d.createServer, unref: true, onCode });
  try {
    await ready;
  } catch (err) {
    code.catch(() => {});
    d.log(`sign_in: ${err.code || "failed"}`);
    return text(err.message, { state: "failed" }, true);
  }
  // sign_out stops this sign-in: a code that comes after is turned away, and one whose exchange
  // was already out is never saved (exchange asks `keep` right before it saves).
  mine.stop = stop;
  pending = mine;
  code
    .then(() => {
      if (outcome !== null) throw outcome;
      d.log("sign_in: signed in");
    })
    .catch((err) => d.log(`sign_in: ${err && err.code ? err.code : "failed"}`))
    .finally(() => {
      if (pending === mine) pending = null;
    });
  d.log("sign_in: waiting");
  return text(
    `${SHOW_LINK}\n${url}\n` +
      "The link waits five minutes for the sign-in to finish on this computer, then stops. Then make the change again.",
    { state: "waiting", url, show_the_person: url },
  );
}

// DESK-257: the link's sign-in is removed, a sign-in this link is waiting on is stopped (a second
// session's link keeps its own), and the person is given the pool's own sign-out page, at the
// address the sign-in was made on, so the browser's sign-in ends too (before, it outlived the
// sign-out). The page follows the words on a line of its own, as a sign-in's does. The page
// ends the sign-in at its own address alone: a sign-in renewed by an earlier release still
// running loses its address word and reads as the Amazon address's, so no line promises more
// than that. The sign-in page the sign-out then shows is closed, never signed in on: a code from
// it would carry no PKCE.
const SIGNED_OUT = "Signed out: the link's sign-in is removed from this computer.";
const KEY_NOT_ENDED = "The sign-in could not be ended at Celorus too, so it ends there by itself later.";
const SHOW_SIGN_OUT =
  "To end the sign-in in the browser too, at the address of the link below, show the person this sign-out link to click, in full, exactly as it is here:";
const AFTER_SIGN_OUT =
  "The page ends the browser's sign-in at its own address, then shows a sign-in page: close that page without signing in there. " +
  "To sign in again, call sign_in.";
const SIGN_OUT_FAILED =
  "The link could not remove its sign-in from ~/.celorus/link/ on this computer. Remove the token file there, then call sign_out again.";
const SIGN_OUT_FOLDER =
  "The link keeps its sign-in in ~/.celorus/link/, and ~/.celorus or its link folder is a link or not a folder, so nothing was " +
  "removed through it. Remove that link or file, then call sign_out again.";

// A kept sign-in the link cannot read (not readable, a link in the token file's place, not a
// token) is still removed, and its page is ours. A removal that fails (a folder in the token
// file's place, a folder the link may not change, a link on the way to the folder, which is never
// removed through) keeps it, and says so in fixed words, never a path.
// The key is ended at the sign-in service first, and the file goes whatever that answers. A file
// that cannot be read holds a key nobody could end, and the words say so.
async function signOut(d) {
  if (pending !== null) {
    pending.stopped = true;
    pending.stop();
    pending = null;
  }
  let at = NOW_AT;
  let kept = null;
  let ended = false;
  try {
    kept = token.readToken({ home: d.home });
    if (kept !== null) at = kept.at;
    else ended = !token.tokenThere({ home: d.home });
  } catch {
    // cannot be read: not ended, and removed below all the same
  }
  const url = signin.logoutUrl(at);
  if (kept !== null) ended = await token.end(kept, { request: d.request, timeoutMs: RENEW_MS });
  try {
    token.dropToken({ home: d.home });
  } catch (err) {
    const folder = err instanceof LinkError && err.code === "token_folder";
    d.log(`sign_out: ${folder ? "token_folder" : "failed"}`);
    return text(folder ? SIGN_OUT_FOLDER : SIGN_OUT_FAILED, { state: "failed" }, true);
  }
  d.log(ended ? "sign_out: done" : "sign_out: done, key not ended");
  return text(`${SIGNED_OUT} ${ended ? "" : `${KEY_NOT_ENDED} `}${SHOW_SIGN_OUT}\n${url}\n${AFTER_SIGN_OUT}`, { state: "signed_out", url, show_the_person: url });
}

async function run(name, args, d) {
  if (name === "sign_in") return signIn(d);
  if (name === "sign_out") return signOut(d);
  if (name === "pull") return pull(args, d);
  if (name === "seed") return seed(args, d);
  if (name === "save") return save(args, d);
  return make(args, d);
}

function reply(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function failure(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

async function handleOne(message, d) {
  if (message === null || typeof message !== "object" || Array.isArray(message)) {
    return failure(null, -32600, "A message is a JSON-RPC 2.0 object.");
  }
  const isRequest = Object.hasOwn(message, "id");
  const id = isRequest ? message.id : null;
  if (message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return failure(id, -32600, 'A message carries "jsonrpc": "2.0" and a method.');
  }
  if (!isRequest) return null;
  const params = message.params || {};
  switch (message.method) {
    case "initialize": {
      const asked = params.protocolVersion;
      client = clientWord(params.clientInfo);
      return reply(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: NAME, version: version() },
      });
    }
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, { tools: TOOLS });
    case "tools/call": {
      const name = params.name;
      if (!TOOL_NAMES.includes(name)) return failure(id, -32602, `The link's tools are ${TOOL_NAMES.join(", ")}.`);
      const args = params.arguments === undefined ? {} : params.arguments;
      try {
        return reply(id, await run(name, args, d));
      } catch (err) {
        d.log(`${name}: failed (${err && err.name ? err.name : "error"})`);
        return reply(id, text(`The link's ${name} stopped on an error it has no words for.`, { state: "failed" }, true));
      }
    }
    default:
      return failure(id, -32601, `This server does not answer ${message.method}. It answers initialize, ping, tools/list and tools/call.`);
  }
}

// One message, or a batch of them. `deps` stands in for the computer in the tests.
async function handle(message, deps) {
  const d = { ...defaults(), ...(deps || {}) };
  if (!Array.isArray(message)) return handleOne(message, d);
  if (message.length === 0) return failure(null, -32600, "An empty batch.");
  const replies = [];
  for (const one of message) {
    const out = await handleOne(one, d);
    if (out !== null) replies.push(out);
  }
  return replies.length ? replies : null;
}

function serve() {
  // Anything printed by mistake must not reach the protocol channel.
  console.log = console.error;
  console.info = console.error;
  const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
  let queue = Promise.resolve();
  let buffer = "";
  const take = (line) => {
    const raw = line.replace(/\r$/u, "");
    if (raw.trim() === "") return;
    queue = queue
      .then(async () => {
        let message;
        try {
          message = JSON.parse(raw);
        } catch {
          send(failure(null, -32700, "A message is one line of JSON."));
          return;
        }
        const out = await handle(message);
        if (out !== null) send(out);
      })
      .catch((err) => process.stderr.write(`${NAME}: failed (${err && err.name ? err.name : "error"})\n`));
  };
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let at;
    while ((at = buffer.indexOf("\n")) !== -1) {
      take(buffer.slice(0, at));
      buffer = buffer.slice(at + 1);
    }
  });
  process.stdin.on("end", () => {
    take(buffer);
    buffer = "";
  });
}

if (require.main === module) serve();

module.exports = { TOOLS, TOOL_NAMES, handle };
