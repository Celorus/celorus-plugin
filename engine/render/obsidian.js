"use strict";
// The Obsidian vault settings that ship with the views (demo item 11), for a person who opens the
// desk folder, the one above celorus/: the graph is the one celorus/ opens on, from the same page
// (install-desk/obsidian.md), and the file explorer does not show the model.
// render_view writes them beside the first page it draws, and never into a folder that a person has
// opened in Obsidian: that folder may be their own notes.

const path = require("node:path");
const { plainFolder, plainFile, readPlain } = require("./files.js");
const { settingNow, graphAboveNow, refuseLinks } = require("../update/update.js");
const { GRAPH, settingsFiles } = require("../lib/settings.js");

// Whether one of the files we write is there with other words than ours, or cannot be read.
function theirs(root, rel, text) {
  try {
    return readPlain(root, rel) !== text;
  } catch {
    return true;
  }
}

// The settings to write, as files.writeAll takes them, so a render opens and checks them with its
// page before anything is written: each one the desk folder does not have yet, and none where one
// that is there is not ours, which is how a person who opened the folder is known. Only these files
// are asked, as our server is sent no other (link/lib/workingset.js) and must answer the same.
// Looked at before anything is written: a linked .obsidian or snippets folder, or a settings path
// that is a link or not a plain file, is refused by its path. A plain file already there stays.
function settingsDue(root) {
  const due = [];
  let person = false;
  for (const [rel, text] of Object.entries(settingsFiles())) {
    const parts = rel.split("/");
    let folders = true;
    for (let i = 1; i < parts.length && folders; i += 1) folders = plainFolder(root, parts.slice(0, i).join("/"));
    if (!folders || !plainFile(root, rel)) due.push({ rel, text, replace: false });
    else if (theirs(root, rel, text)) person = true;
  }
  return person ? [] : due;
}

// Whether the desk, opened at celorus/ or at the folder above it, still opens on a graph or
// bookmarks we wrote before, which nobody changed: what "update my desk" brings up to date. One
// that is not there, or that cannot be read, is not due; nor is any on a desk the update refuses
// for a link in it, or the morning's line would come back every day.
function graphBehind(root) {
  const old = (rel) => {
    try {
      return plainFolder(root, path.posix.dirname(rel)) && plainFile(root, rel) && settingNow(rel, () => readPlain(root, rel)) !== null;
    } catch {
      return false;
    }
  };
  if (!old(`celorus/${GRAPH}`) && !old("celorus/.obsidian/bookmarks.json") && graphAboveNow(root) === null) return false;
  try {
    refuseLinks(root);
    return true;
  } catch {
    return false;
  }
}

module.exports = { settingsFiles, settingsDue, graphBehind };
