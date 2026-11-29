#!/usr/bin/env node
// Print this week's event count per category from a site index.html.
// Usage: node tools/category-counts.js [week-id] [path-to-index.html]
// Flags a category with 0 or fewer than 3 events.
"use strict";

const fs = require("fs");
const path = require("path");

function extractLiteral(html, name) {
  const needle = `const ${name} = `;
  const start = html.indexOf(needle);
  if (start < 0) throw new Error(`const ${name} not found`);
  let i = start + needle.length;
  while (html[i] && /\s/.test(html[i])) i++;
  const open = html[i];
  if (open !== "[" && open !== "{") throw new Error(`const ${name} is not an array or object`);
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  for (let j = i; j < html.length; j++) {
    const ch = html[j];
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return html.slice(i, j + 1);
    }
  }
  throw new Error(`unclosed const ${name}`);
}

function load(html) {
  const WEEKS = new Function(`return (${extractLiteral(html, "WEEKS")});`)();
  const CATEGORIES = new Function(`return (${extractLiteral(html, "CATEGORIES")});`)();
  const EVENTS = new Function(`return (${extractLiteral(html, "EVENTS")});`)();
  return { WEEKS, CATEGORIES, EVENTS };
}

const args = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const weekArg = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const fileArg = args.find((a) => a !== weekArg);
const file = path.resolve(fileArg || path.join(__dirname, "..", "index.html"));
const html = fs.readFileSync(file, "utf8");
const { WEEKS, CATEGORIES, EVENTS } = load(html);
const weekId = weekArg || (WEEKS[0] && WEEKS[0].id);
if (!weekId) throw new Error("no week id");
const week = WEEKS.find((w) => w.id === weekId);
const evs = EVENTS.filter((e) => e.week === weekId);
const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
for (const ev of evs) {
  for (const id of ev.cats || []) {
    if (counts[id] == null) counts[id] = 0;
    counts[id]++;
  }
}

const label = week ? `${week.label.en} (${weekId})` : weekId;
const flags = [];
process.stdout.write(`${label}: ${evs.length} events in ${path.relative(process.cwd(), file) || file}\n`);
for (const c of CATEGORIES) {
  const n = counts[c.id] || 0;
  let flag = "";
  if (n === 0) { flag = "  FLAG 0"; flags.push(c); }
  else if (n < 3) { flag = "  FLAG <3"; flags.push(c); }
  const name = (c.label && c.label.en) || c.id;
  process.stdout.write(`${String(n).padStart(3)}  ${c.id.padEnd(14)} ${name}${flag}\n`);
}
if (flags.length) {
  process.stdout.write(
    `\nFlagged (${flags.length}): ` +
      flags.map((c) => `${c.label.en} (${counts[c.id] || 0})`).join(", ") +
      "\n"
  );
}
