"use strict";
// Where each dot of the picture stands, worked out before the page is made, so the page draws at
// once and one desk always gives one picture (the chance in it is seeded). A month reads like a
// clock: the angle is the day someone joined, you are in the middle, those you have spoken with
// stand closest, and the last seven days hold a part of the clock for themselves. A first day of a
// few names has no clock: many places are tried and the clearest is kept.

// The width of each letter from the space to "~" in IBM Plex Sans, per 100 px of its size, plain and
// at weight 600, measured in the page; any other letter counts as a wide one.
const PLAIN = "24 28 42 71 60 93 69 24 34 34 45 60 27 40 27 38 60 60 60 60 60 60 60 60 60 60 29 29 60 60 60 48 89 64 65 62 67 58 56 70 71 40 51 63 50 81 71 71 61 71 64 58 57 68 61 89 61 59 58 32 38 32 60 57 60 53 58 50 58 55 32 53 57 25 25 53 27 87 57 56 58 58 37 49 35 57 49 77 51 50 46 34 31 34 60".split(" ").map(Number);
const STRONG = "24 31 47 66 60 96 71 26 34 34 56 60 30 40 30 44 60 60 60 60 60 60 60 60 60 60 32 32 60 60 60 49 90 67 66 64 69 60 58 71 72 42 55 68 52 82 72 71 64 71 66 61 58 69 64 95 66 63 60 33 44 33 60 56 60 56 60 51 60 56 35 55 59 28 28 56 29 89 59 56 60 60 39 50 37 59 52 82 54 52 50 36 38 36 60".split(" ").map(Number);
const widthOf = (name, table, size) => ([...name].reduce((sum, letter) => sum + (table[letter.codePointAt(0) - 32] ?? 80), 0) * size) / 100;

const FEW = 24; // the most dots the first day's way of placing takes
const DAY_MS = 864e5;

// Copies of the dots with their ties, so a placing never writes on the desk's own.
function start(net) {
  const nodes = net.nodes.map((node) => ({ ...node }));
  const by = new Map(nodes.map((node) => [node.id, node]));
  const edges = net.edges.map((edge) => ({ t: edge.t, a: by.get(edge.a), b: by.get(edge.b) }));
  return { nodes, by, edges, marks: nodes.filter((node) => node.k === "p" || node.k === "f"), calls: nodes.filter((node) => node.k === "c") };
}

function month(net, W, H, o) {
  const { nodes, by, edges, marks, calls } = start(net);
  const { days } = net;
  const index = new Map(days.map((day, i) => [day, i]));
  const one = days.length === 1;
  const near = new Map(nodes.map((node) => [node, new Set()]));
  for (const { a, b } of edges) {
    near.get(a).add(b);
    near.get(b).add(a);
  }
  const hop = new Map([[nodes[0], 0]]);
  for (const node of hop.keys()) for (const next of near.get(node)) if (!hop.has(next)) hop.set(next, hop.get(node) + 1);
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;

  // the angle is the day they joined; within a day, a person and those they named keep together
  const anchorOf = (node) => {
    if (node.spoke) return node.id;
    for (const next of near.get(node)) {
      if (next.spoke) return next.id;
      if (next.k === "c" && next.about) return next.about;
    }
    for (const next of near.get(node)) for (const far of near.get(next)) if (far.spoke) return far.id;
    return `~${node.k === "f" ? ([...near.get(node)][0] || node).id : node.id}`;
  };
  const angle = (part) => part * 2 * Math.PI - o.warp * Math.sin(4 * part * Math.PI) - Math.PI / 2;
  const sector = [];
  let from = 0;
  for (let i = 0; i < days.length; i += 1) {
    const groups = new Map();
    const here = marks.filter((node) => node.d === days[i]).map((node) => [anchorOf(node), node]);
    for (const [anchor, node] of here.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) groups.set(anchor, [...(groups.get(anchor) || []), node]);
    const span = one ? 1 : (here.length / (marks.length || 1)) * 0.6 + 0.4 / days.length;
    sector.push([from, span]);
    let u = 0;
    for (const group of groups.values()) {
      const wide = group.length / here.length;
      const others = group.filter((node) => !node.spoke);
      for (const node of group) node.t = angle(from + (u + wide * (0.08 + 0.84 * (node.spoke ? 0.5 : (others.indexOf(node) + 0.5) / others.length))) * span);
      u += wide;
    }
    from += span;
  }

  const [cx, cy, rx, ry] = [W / 2, H / 2, W / 2 - o.mx, H / 2 - 24];
  const square = (t) => (Math.abs(Math.cos(t)) ** 3 + Math.abs(Math.sin(t)) ** 3) ** (-1 / 3);
  const rings = { p: 0, spoke: 0 };
  for (const node of marks) {
    const steps = hop.get(node);
    if (node.spoke) node.r = 0.4 + ((rings.spoke++ % 3) - 1) * 0.075;
    else if (steps === undefined) node.r = node.k === "f" ? 0.86 : 0.96;
    else if (node.k === "f") node.r = near.get(node).size > 1 ? 0.62 : 0.7 + (steps > 3 ? 0.06 : 0);
    else node.r = 0.7 + (steps > 3 ? 0.06 : 0) + ((rings.p++ % 3) - 1) * 0.09;
    node.hx = cx + rx * node.r * square(node.t) * Math.cos(node.t);
    node.hy = cy + ry * node.r * square(node.t) * Math.sin(node.t);
    node.x = node.hx + chance();
    node.y = node.hy + chance();
    node.w = (node.spoke ? widthOf(node.n, STRONG, 12.5) : widthOf(node.n, PLAIN, 11.5)) + o.gap;
    node.s = Math.cos(node.t) >= 0 ? 1 : -1;
  }

  // past a few hundred dots the names cannot all have room, so each asks for less and the dots spread
  const asked = marks.reduce((sum, node) => sum + node.w * o.lh, 0);
  const fit = Math.min(1, (W * H * 0.75) / (asked || 1));
  for (const node of marks) node.w *= fit * fit;

  // the first day of each week stands on the rim, and a name keeps off it and off the page's words
  const week = (day) => Math.floor((Date.parse(day) / DAY_MS + 3) / 7);
  const every = Math.max(1, Math.ceil((week(days[days.length - 1]) - week(days[0])) / (days.length > 30 ? 8 : 14)));
  const weeks = [];
  for (let i = 0; i < days.length && !one; i += 1) {
    if (i && (week(days[i]) === week(days[i - 1]) || (week(days[i]) - week(days[0])) % every)) continue;
    const t = angle(sector[i][0]);
    const [c, s] = [rx * Math.cos(t), ry * Math.sin(t)];
    const k = Math.min((W / 2 - 10) / Math.abs(c || 1e-6), (H / 2 - 13) / Math.abs(s || 1e-6));
    weeks.push({ i, t, x: i ? cx + c * k : cx + 8, y: cy + s * k, s: i && Math.abs(Math.cos(t)) < 0.3 ? 0 : !i || Math.cos(t) < 0 ? 1 : -1 });
  }
  const fixed = weeks.map(({ x, y, s }) => (s === 0 ? [x - 23, y - 8, x + 23, y + 8] : s > 0 ? [x - 2, y - 8, x + 46, y + 8] : [x - 46, y - 8, x + 2, y + 8]));
  if (!one) fixed.push([cx - 88, 0, cx - 4, 24]);
  fixed.push(o.clear);

  // where the last seven days start on the clock; the newcomers stay inside, the others outside
  const firstNew = days.findIndex((day) => Date.parse(day) >= Date.parse(days[days.length - 1]) - 6 * DAY_MS);
  const isNew = (node) => index.get(node.d) >= firstNew;
  const turn = (t) => ((t + Math.PI / 2) / (2 * Math.PI) + 1) % 1;
  const cut = one || !firstNew ? null : turn(angle(sector[firstNew][0]));
  const left = (node) => node.x - (node.s > 0 ? 7 : 8 + node.w);
  const right = (node) => node.x + (node.s > 0 ? 8 + node.w : 7);
  const ties = edges.filter(({ t, a, b }) => t !== "call" && t !== "named" && a.k !== "c" && b.k !== "c" && a.k !== "y" && b.k !== "y");
  const push = (node, x, y) => {
    node.vx += x;
    node.vy += y;
  };

  // each round costs the square of the dots, so a desk of a thousand gets fewer and is made as fast
  const rounds = Math.min(1600, Math.max(60, Math.round(3e8 / (marks.length || 1) ** 2)));
  const cool = rounds * 0.62;
  const byHeight = [...marks];
  for (let round = 0; round < rounds; round += 1) {
    const heat = Math.max(0, 1 - round / cool);
    const pull = 0.035 * (round < cool ? 0.3 + heat : 0.05);
    for (const node of marks) {
      node.vx = (node.hx - node.x) * pull;
      node.vy = (node.hy - node.y) * pull;
    }
    for (const { a, b } of ties) {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const far = Math.hypot(dx, dy) || 1;
      const f = ((far - 52) / far) * 0.05 * heat * Math.min(1, 60 / far) * (far > 52 ? 1 : 0.6);
      push(a, dx * f, dy * f);
      push(b, -dx * f, -dy * f);
    }
    // names that touch move apart; only dots at one height can touch, so each looks down its own rows
    byHeight.sort((a, b) => a.y - b.y);
    for (let i = 0; i < byHeight.length; i += 1) {
      const a = byHeight[i];
      for (let j = i + 1; j < byHeight.length && byHeight[j].y - a.y <= o.lh + 10; j += 1) {
        const b = byHeight[j];
        const wide = Math.min(right(a), right(b)) - Math.max(left(a), left(b));
        const high = a.y + o.lh - b.y + 1;
        if (wide > 0 && high > 0) {
          const g = round < cool ? 0.28 : 0.42;
          if (high * o.vh < wide) {
            push(a, 0, -high * g);
            push(b, 0, high * g);
          } else {
            const way = (left(a) + right(a) - left(b) - right(b) || chance()) > 0 ? 1 : -1;
            push(a, way * wide * g, 0);
            push(b, -way * wide * g, 0);
          }
        }
        const [dx, dy] = [a.x - b.x, a.y - b.y];
        const far = Math.hypot(dx, dy) || 1;
        if (far < 15) {
          const f = ((15 - far) / far) * 0.25;
          push(a, dx * f, dy * f);
          push(b, -dx * f, -dy * f);
        }
      }
      // the middle stays clear for you
      const [dx, dy] = [a.x - cx, a.y - cy];
      const far = Math.hypot(dx / 1.25, dy) || 1;
      if (far < 74) push(a, (dx / far) * (74 - far) * 0.3, (dy / far) * (74 - far) * 0.3);
    }
    for (const node of marks) {
      node.x += Math.max(-14, Math.min(14, node.vx));
      node.y += Math.max(-14, Math.min(14, node.vy));
      for (const box of fixed) {
        const wide = Math.min(right(node), box[2]) - Math.max(left(node), box[0]);
        const high = Math.min(node.y + o.lh / 2, box[3]) - Math.max(node.y - o.lh / 2, box[1]);
        if (wide > 0 && high > 0) node.y += node.y < (box[1] + box[3]) / 2 && box[1] > 30 ? -high * 0.6 : high * 0.6;
      }
      const inside = cut !== null && turn(Math.atan2((node.y - cy) / ry, (node.x - cx) / rx)) >= cut;
      if (cut !== null && isNew(node) !== inside) {
        if (node.x > cx - 60 && node.y < cy) node.x += (cx - node.x + (isNew(node) ? -8 : 8)) * 0.7;
        else node.y += isNew(node) ? -6 : 6;
      }
      node.x += Math.max(0, 6 - left(node)) - Math.max(0, right(node) - W + 6);
      node.y = Math.max(16, Math.min(H - 16, node.y));
    }
  }

  // a call stands on the line between you and the person, one after another
  const held = new Map();
  for (const call of calls.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))) {
    const to = by.get(call.about) || { x: cx + 60, y: cy };
    const nth = held.get(call.about) || 0;
    held.set(call.about, nth + 1);
    const f = 0.18 + 0.48 * (1 - 1 / 3) ** nth;
    [call.x, call.y] = [cx + (to.x - cx) * f, cy + (to.y - cy) * f];
  }
  return { cx, cy, rx, ry, nodes, sector: sector.map(([a, span]) => [angle(a), angle(a + span)]), weeks };
}

// The first day: a dozen dots, each place judged by what it costs to read: a line through a name, two
// lines that cross, names that touch, long lines, dots in a heap.
function few(net, W, H, o) {
  const { nodes, by, edges, marks, calls } = start(net);
  const you = nodes[0];
  const [cx, cy] = [W / 2, H / 2];
  let seed = 7;
  const chance = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const seen = [...marks, you];
  const boxOf = (node) => {
    if (node === you) return [node.x - 22, node.y - 34, node.x + 22, node.y + 12];
    const wide = node.n.length * 7.4 + 16;
    return node.s > 0 ? [node.x - 9, node.y - 11, node.x + wide, node.y + 11] : [node.x - wide, node.y - 11, node.x + 9, node.y + 11];
  };
  const callsBeside = () => {
    for (const call of calls) {
      const to = by.get(call.about) || you;
      [call.x, call.y] = [cx + (to.x - cx) * 0.55, cy + (to.y - cy) * 0.55];
    }
  };
  const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  const through = (a, b, box, own) => {
    if (Math.max(a.x, b.x) <= box[0] || Math.min(a.x, b.x) >= box[2] || Math.max(a.y, b.y) <= box[1] || Math.min(a.y, b.y) >= box[3]) return false;
    for (let i = 1; i < 16; i += 1) {
      const [x, y] = [a.x + ((b.x - a.x) * i) / 16, a.y + ((b.y - a.y) * i) / 16];
      if (x > box[0] && x < box[2] && y > box[1] && y < box[3] && !(own && Math.hypot(x - own.x, y - own.y) < 11)) return true;
    }
    return false;
  };
  const reach = o.near * Math.min(W, H * 1.8);
  const cost = () => {
    callsBeside();
    let sum = 0;
    const boxes = seen.map(boxOf);
    boxes.forEach((b, i) => {
      if (b[0] < 8 || b[2] > W - 8 || b[1] < 8 || b[3] > H - 8) sum += 60;
      if (o.clear && b[0] < o.clear[2] && b[2] > o.clear[0] && b[1] < o.clear[3] && b[3] > o.clear[1]) sum += 60;
      for (let j = i + 1; j < boxes.length; j += 1) {
        const d = boxes[j];
        if (b[0] < d[2] + 6 && b[2] > d[0] - 6 && b[1] < d[3] + 5 && b[3] > d[1] - 5) sum += 50;
        sum += 0.055 / (((seen[i].x - seen[j].x) / W) ** 2 + ((seen[i].y - seen[j].y) / H) ** 2 + 0.012);
      }
    });
    edges.forEach(({ a, b }, i) => {
      const want = reach * (a.k === "y" || b.k === "y" ? 0.5 : a.k === "c" || b.k === "c" ? 0.7 : 0.85);
      sum += ((Math.hypot(a.x - b.x, a.y - b.y) - want) / want) ** 2 * 5;
      seen.forEach((node, j) => {
        const own = node === a || node === b;
        if (through(a, b, boxes[j], own ? node : null)) sum += own ? 9 : 26;
      });
      for (let j = i + 1; j < edges.length; j += 1) {
        const { a: c, b: d } = edges[j];
        if (a !== c && a !== d && b !== c && b !== d && cross(a, b, c, d)) sum += 16;
      }
    });
    const mean = (key, mid, size) => (marks.reduce((all, node) => all + node[key], 0) / marks.length - mid) / size;
    return sum + Math.hypot(mean("x", cx, W), mean("y", cy, H)) * 140;
  };

  const one = () => marks[Math.floor(chance() * marks.length)];
  [you.x, you.y] = [cx, cy];
  let best = null;
  for (let round = 0; round < 4; round += 1) {
    for (const node of marks) [node.x, node.y, node.s] = [40 + chance() * (W - 80), 20 + chance() * (H - 40), chance() > 0.5 ? 1 : -1];
    let now = cost();
    for (let i = 0; i < o.tries; i += 1) {
      const heat = 14 * (1 - i / o.tries) ** 2 + 0.02;
      const [a, b] = [one(), chance() < 0.12 ? one() : null];
      const was = [a, b || a].map((node) => [node, node.x, node.y, node.s]);
      if (b) [a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y];
      else if (chance() < 0.15) a.s = -a.s;
      else {
        const wide = Math.max(0.02, 1 - i / o.tries) * 0.5;
        a.x += (chance() - 0.5) * W * wide;
        a.y += (chance() - 0.5) * H * wide;
      }
      const next = cost();
      if (next < now || chance() < Math.exp((now - next) / heat)) now = next;
      else for (const [node, x, y, s] of was) [node.x, node.y, node.s] = [x, y, s];
    }
    if (!best || now < best.cost) best = { cost: now, at: marks.map((node) => [node.x, node.y, node.s]) };
  }
  marks.forEach((node, i) => ([node.x, node.y, node.s] = best.at[i]));
  callsBeside();
  return { cx, cy, rx: cx, ry: cy, nodes, sector: [[0, 1]], weeks: [] };
}

// Whether a desk is placed as a first day of a few names is.
const isFew = (net) => net.days.length === 1 && net.nodes.filter((node) => node.k === "p" || node.k === "f").length <= FEW;

// The two sets of places a page carries, for a wide window and for a phone, as the page's script reads
// them (move.js): three numbers a dot, its x, its y and the side its name stands on.
function places(net) {
  const sets = isFew(net)
    ? { wide: [few, 800, 440, { near: 0.26, clear: [0, 380, 170, 440], tries: 9000 }], tall: [few, 358, 420, { near: 0.3, tries: 9000 }] }
    : {
        wide: [month, 978, 650, { warp: 0.1, vh: 5, mx: 80, lh: 15, gap: 10, clear: [0, 590, 190, 650] }],
        tall: [month, 620, 960, { warp: 0.13, vh: 5, mx: 70, lh: 13, gap: 4, clear: [0, 900, 190, 960] }],
      };
  const near = (value) => Math.round(value * 10) / 10;
  const made = ([way, W, H, o]) => {
    const { cx, cy, rx, ry, nodes, sector, weeks } = way(net, W, H, o);
    return {
      W, H, cx, cy, rx, ry,
      p: nodes.flatMap((node) => (node.k === "y" ? [cx, cy, 1] : [near(node.x), near(node.y), node.s || (node.x >= cx ? 1 : -1)])),
      sector: sector.map((ends) => ends.map((end) => Number(end.toFixed(4)))),
      weeks: weeks.map(({ i, t, x, y, s }) => ({ i, t: Number(t.toFixed(4)), x: near(x), y: near(y), s })),
    };
  };
  return { wide: made(sets.wide), tall: made(sets.tall) };
}

module.exports = { isFew, places };
