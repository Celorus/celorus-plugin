"use strict";
// One company, by its name (agent-native-base, 23 Dec 2026): "Sample Steel", as a call says it, is
// "Sample Steel Limited", as our server names it. Two legal endings are never one company, and a
// short name that could be two is none of them. For firm pages only.

const LIMITED = /^(.*?[^\s,])(?:[\s,]+|(?=\())(?:(private|pvt\.?|\(p\.?\))\s*)?(?:limited|ltd\.?)$/u;
const LLP = /^(.*?[^\s,])[\s,]+l\.?l\.?p\.?$/u;

// The word "and" is "&", while the spaces still show it is a word: "S & S" is never "Sands". Our
// server compares two names the same way: change the two together.
const keyOf = (title) => title.toLowerCase().replace(/\s+and\s+/gu, "&").replace(/\s+/gu, "");

// A name's words without its legal ending, and the ending: "" for none.
function partsOf(title) {
  const name = title.toLowerCase().trim();
  const limited = LIMITED.exec(name);
  if (limited) return { base: keyOf(limited[1]), ending: limited[2] ? "private limited" : "limited" };
  const llp = LLP.exec(name);
  return llp ? { base: keyOf(llp[1]), ending: "llp" } : { base: keyOf(name), ending: "" };
}

// The desk's firms, each title and alias added with its page.
class Firms {
  constructor() {
    this.held = new Map();
    this.named = new Map();
  }

  add(title, page) {
    const { base, ending } = partsOf(title);
    if (!this.held.has(base)) this.held.set(base, []);
    this.held.get(base).push({ ending, page });
    const key = keyOf(title);
    this.named.set(key, [...(this.named.get(key) || []), page]);
  }

  // The page of the company `title` names, other than `but`; undefined for none, or for two it
  // could be. The very name wins, however its ending is spaced, then the one with its ending, then
  // the one that differs by it.
  pageOf(title, but) {
    const exact = (this.named.get(keyOf(title)) || []).find((page) => page !== but);
    if (exact !== undefined) return exact;
    const { base, ending } = partsOf(title);
    const held = (this.held.get(base) || []).filter(({ page }) => page !== but);
    const alike = held.filter((firm) => firm.ending === ending);
    const endings = new Set([ending, ...held.map((firm) => firm.ending)].filter(Boolean));
    const pages = new Set((alike.length ? alike : endings.size === 1 ? held : []).map(({ page }) => page));
    return pages.size === 1 ? [...pages][0] : undefined;
  }
}

module.exports = { Firms };
