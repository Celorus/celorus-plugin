"use strict";
// The Obsidian vault settings that ship with the views (demo item 11), for a person who opens the
// desk folder, the one above celorus/: the graph is the one celorus/ opens on, from the same page
// (install-desk/obsidian.md), and the file explorer does not show the model.
// render_view writes each one that the desk does not have yet, beside the first page it draws,
// and never overwrites one that is there.
//
// The other three are byte for byte those of the demo kit's obsidian.py (row E5).

const { plainFolder, plainFile, readPlain } = require("./files.js");
const { obsidianBlocks, settingNow } = require("../update/update.js");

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

// The settings to write, as files.writeAll takes them, so a render opens and checks them with its
// page before anything is written: each one the desk folder does not have yet. Looked at before
// anything is written: a linked .obsidian or snippets folder, or a settings path that is a link or
// not a plain file, is refused by its path. A plain file already there stays, unread.
function settingsDue(root) {
  const due = [];
  for (const [rel, text] of Object.entries(settingsFiles())) {
    const parts = rel.split("/");
    let folders = true;
    for (let i = 1; i < parts.length && folders; i += 1) folders = plainFolder(root, parts.slice(0, i).join("/"));
    if (!folders || !plainFile(root, rel)) due.push({ rel, text, replace: false });
  }
  return due;
}

// Whether celorus/ still opens on a graph or bookmarks we wrote before, which nobody changed: what
// "update my desk" brings up to date. One that is not there, or that cannot be read, is not due.
function graphBehind(celorus) {
  const old = (rel) => plainFile(celorus, rel) && settingNow(rel, () => readPlain(celorus, rel)) !== null;
  try {
    return plainFolder(celorus, ".obsidian") && [GRAPH, ".obsidian/bookmarks.json"].some(old);
  } catch {
    return false;
  }
}

module.exports = { settingsFiles, settingsDue, graphBehind };
