"use strict";
// `show_network`: the picture of who the person knows and who can introduce them, as one page in
// ~/.celorus/network/ on their own computer, made again from the desk each time it is asked for. It
// writes nothing on the desk, it is never carried over the link (link/lib/make.js STAY) and our server
// has no such tool, so no name on it leaves the computer.

const os = require("node:os");
const path = require("node:path");
const { readDesk, DESK_ARGUMENT } = require("../lib/desk.js");
const { Refusal } = require("../lib/refusal.js");
const { ownFolder, slugOf, writePage } = require("../lib/ownpage.js");
const { ModelUnreadable } = require("../check/model.js");
const { leftOutSaid } = require("../paths/page.js");
const { todayInIst } = require("../render/index.js");
const { readNetwork } = require("./read.js");
const { buildPage } = require("./page.js");

const TOOL = "show_network";
const FOLDER = [".celorus", "network"];
const FOLDER_SAID = "The folder for this page, .celorus/network in your home folder, is a link or not a folder, so the page was not written.";
const CLOSED_SAID = "The page could not be saved in .celorus/network in your home folder: this computer did not allow it, or its disk is full. Nothing was changed.";

function showNetwork(args = {}, { home = os.homedir(), today = todayInIst() } = {}) {
  // Required lazily: lib/tools.js requires this file to register the tool.
  const { deskFor, onlyArguments } = require("../lib/tools.js");
  onlyArguments(TOOL, args, ["desk"]);
  const found = deskFor(args.desk);
  let net;
  try {
    net = readNetwork(readDesk(found), today);
  } catch (err) {
    if (!(err instanceof ModelUnreadable)) throw err;
    throw new Refusal(`The desk's model cannot be read from ${err.rel}, so no page was made. \`check_desk\` lists that page; mend it, then ask again.`);
  }
  const counts = { people: net.count.all.person, companies: net.count.all.firm, calls: net.count.all.conversation };
  if (!counts.people && !counts.companies) {
    const said = "Nobody is on your desk yet, so there is no picture to show. Log a call or open today's leads first.";
    return { tool: TOOL, file: null, said, ...counts, summary: said };
  }
  const page = buildPage(net);
  const file = `${slugOf(path.basename(path.resolve(found)), "desk")}.html`;
  try {
    writePage(ownFolder(home, FOLDER, FOLDER_SAID), file, page.html, "network", FOLDER_SAID);
  } catch (err) {
    throw err.syscall ? new Refusal(CLOSED_SAID) : err; // the computer's own words name its folders
  }
  const leftOut = leftOutSaid(net);
  return {
    tool: TOOL,
    // the name alone, as write_research_brief answers: the folder is fixed and outside every desk
    file,
    said: page.said,
    ...counts,
    ...(leftOut.length ? { left_out: leftOut } : {}),
    ...(net.unread ? { unread: net.unread } : {}),
    summary: `${page.said} Made the picture as ${file} in the network folder. Nothing on the desk changed.`,
  };
}

const TOOLS = [
  {
    name: TOOL,
    description:
      'Answer "show my network": makes one page of everyone on the desk, the calls and ties that join them, how it grew, ' +
      "and the leads someone the person has spoken with can introduce them to, with whom to ask. The page is written to " +
      "~/.celorus/network/ on this computer and nothing on the desk changes. Returns the file's name to open, `said`, the page's " +
      "own headline to say, how many people, companies and calls the desk holds, `left_out`, a sentence for each person the " +
      "desk has stopped, and `unread` where the never-say page could not be read. `file` is null where nobody is on the desk yet.",
    inputSchema: { type: "object", properties: { desk: DESK_ARGUMENT }, additionalProperties: false },
    run: showNetwork,
  },
];

module.exports = { TOOLS, TOOL, showNetwork };
