"use strict";
// Obsidian's settings, as we write them: those of celorus/, word for word from the page that holds
// them (install-desk/obsidian.md), and those of the desk folder, the one above it: the same graph,
// and a file explorer that does not show the model. The link writes them on a desk it brings down
// (link/lib/pull.js), so nothing but the desk reader is loaded here.
//
// The three beside the graph are byte for byte those of the demo kit's obsidian.py (row E5).

const fs = require("node:fs");
const path = require("node:path");
const { readPage } = require("./desk.js");

const PAGE = path.resolve(__dirname, "..", "..", "skills/install-desk/obsidian.md");
const BLOCK = /^## `(celorus\/\.obsidian\/[a-z-]+\.json)`\n\n```json\n([\s\S]*?)\n```$/gmu;
const GRAPH = ".obsidian/graph.json";
const SNIPPET = "hide-model";
const HIDE_MODEL = `/* The desk's data model is proprietary and is not shown. Its folder stays on disk, where the
   skills and the desk checker read it, and leaves the file explorer: its row, and everything under it. */
.nav-folder:has(> .nav-folder-title[data-path="celorus/model"]),
.nav-folder-title[data-path="celorus/model"],
.nav-folder-title[data-path^="celorus/model/"],
.nav-file-title[data-path^="celorus/model/"],
.tree-item:has(> .tree-item-self[data-path="celorus/model"]),
.tree-item-self[data-path="celorus/model"],
.tree-item-self[data-path^="celorus/model/"] {
  display: none;
}
`;

function json(data) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

// The settings files obsidian.md writes, each [path, text]. The page is read by its own whole path.
function obsidianBlocks() {
  return [...readPage(PAGE, ".").body.matchAll(BLOCK)].map((m) => [m[1], m[2]]);
}

// Each settings file, by its path under the desk folder, and its text.
function settingsFiles() {
  return {
    [GRAPH]: obsidianBlocks().find(([rel]) => rel === `celorus/${GRAPH}`)[1],
    // the filter takes the model out of search, the graph and link suggestions; .views/ is never indexed
    ".obsidian/app.json": json({ userIgnoreFilters: ["celorus/model/"], propertiesInDocument: "visible", alwaysUpdateLinks: false }),
    [`.obsidian/snippets/${SNIPPET}.css`]: HIDE_MODEL,
    ".obsidian/appearance.json": json({ accentColor: "#155A6B", baseFontSize: 16, enabledCssSnippets: [SNIPPET] }),
  };
}

// The graph of the desk folder, for a person who opens that one and not celorus/: its file, or null
// where there is none we may read and write, or a link stands in its place or its folder's, which is
// the person's own. The update asks it of the desk, and the link before it sends one.
function graphAbove(desk) {
  const file = path.join(desk, GRAPH);
  try {
    for (const one of [path.dirname(file), file]) {
      if (fs.lstatSync(one).isSymbolicLink()) return null;
      fs.accessSync(one, fs.constants.R_OK | fs.constants.W_OK);
    }
    return fs.statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

module.exports = { GRAPH, graphAbove, obsidianBlocks, settingsFiles };
