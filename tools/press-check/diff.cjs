#!/usr/bin/env node
// Copyright (c) 2026 Gimongo LLC
// SPDX-License-Identifier: MIT
// Press Check diff: what a run changed between two snapshots.
// Usage: node diff.cjs <before.json> <after.json>
const fs = require('fs');
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
if (!a || !b) { console.error('Usage: node diff.cjs <before.json> <after.json>'); process.exit(1); }

const map = (s) => Object.fromEntries(s.pages.filter((p) => p.status >= 200 && p.status < 400).map((p) => [p.path, p]));
const A = map(a), B = map(b);
const lines = [];
const say = (s) => lines.push(s);

const added = Object.keys(B).filter((p) => !A[p]), removed = Object.keys(A).filter((p) => !B[p]);
if (added.length) say(`Pages added: ${added.join(', ')}`);
if (removed.length) say(`⚠ Pages removed: ${removed.join(', ')} (check redirects)`);

for (const path of Object.keys(B).filter((p) => A[p])) {
  const x = A[path], y = B[path], notes = [];
  if (x.title !== y.title) notes.push(`title "${x.title}" → "${y.title}"`);
  if (x.description !== y.description) notes.push('description changed');
  if (x.ogImage !== y.ogImage) notes.push('share image changed');
  const hx = x.headings.map((h) => `h${h.level} ${h.text}`), hy = y.headings.map((h) => `h${h.level} ${h.text}`);
  const hGone = hx.filter((h) => !hy.includes(h)), hNew = hy.filter((h) => !hx.includes(h));
  if (hGone.length || hNew.length) notes.push(`headings: ${hGone.map((h) => '−' + h).concat(hNew.map((h) => '+' + h)).join('; ')}`);
  const nx = x.nav.map((n) => `${n.text} → ${n.href}`), ny = y.nav.map((n) => `${n.text} → ${n.href}`);
  const nGone = nx.filter((n) => !ny.includes(n)), nNew = ny.filter((n) => !nx.includes(n));
  if (nGone.length || nNew.length) notes.push(`⚠ navigation: ${nGone.map((n) => '−' + n).concat(nNew.map((n) => '+' + n)).join('; ')}`);
  const cx = x.ctas.map((c) => c.text), cy = y.ctas.map((c) => c.text);
  const cGone = cx.filter((c) => !cy.includes(c)), cNew = cy.filter((c) => !cx.includes(c));
  if (cGone.length || cNew.length) notes.push(`calls to action: ${cGone.map((c) => '−' + c).concat(cNew.map((c) => '+' + c)).join('; ')}`);
  const tx = new Set(x.texts), ty = new Set(y.texts);
  const tChanged = [...ty].filter((t) => !tx.has(t)).length, tRemoved = [...tx].filter((t) => !ty.has(t)).length;
  if (tChanged || tRemoved) notes.push(`text blocks: ${tChanged} new or edited, ${tRemoved} removed or edited`);
  if (notes.length) { say(`${path}`); notes.forEach((n) => say(`  ${n}`)); }
}

const key = (i) => `${i.from} → ${i.to}`;
const newBroken = b.issues.broken.filter((i) => !a.issues.broken.some((j) => key(j) === key(i)));
const fixed = a.issues.broken.filter((i) => !b.issues.broken.some((j) => key(j) === key(i)));
if (newBroken.length) { say(`⚠ Newly broken links or anchors: ${newBroken.length}`); newBroken.forEach((i) => say(`  ${key(i)} ("${i.text}"): ${i.problem}`)); }
if (fixed.length) say(`Fixed links: ${fixed.length}`);
const rk = (r) => r.kind + (r.phrase || r.text);
const newRepeats = b.issues.repeats.filter((r) => !a.issues.repeats.some((s) => rk(s) === rk(r)));
if (newRepeats.length) { say(`New repeats: ${newRepeats.length}`); newRepeats.slice(0, 8).forEach((r) => say(`  [${r.kind}] ${r.phrase || r.text}`)); }

const dk = (d) => d.page + d.pattern;
const newDated = (b.issues.dated || []).filter((d) => !(a.issues.dated || []).some((e) => dk(e) === dk(d)));
if (newDated.length) { say(`⚠ New dated patterns: ${newDated.length}`); newDated.forEach((d) => say(`  ${d.page}: ${d.pattern} → ${d.alternative}`)); }
console.log(lines.length ? lines.join('\n') : 'No differences in pages, navigation, calls to action or text.');
