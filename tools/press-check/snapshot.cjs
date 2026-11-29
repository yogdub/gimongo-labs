#!/usr/bin/env node
// Copyright (c) 2026 Gimongo LLC
// SPDX-License-Identifier: MIT
// Press Check snapshot: what a visitor can reach and read.
// Usage: node snapshot.cjs <start-url> [out.json] [--also /old-path,/other] [--max 40]
// Needs Playwright (require('playwright')). Read-only: it only loads pages.
const { chromium } = require('playwright');
const fs = require('fs');

const args = process.argv.slice(2);
const start = args.find((a) => /^https?:\/\//.test(a));
if (!start) { console.error('Usage: node snapshot.cjs <start-url> [out.json] [--also /a,/b] [--max 40]'); process.exit(1); }
const out = args.find((a) => a.endsWith('.json'));
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const also = (flag('--also') || '').split(',').filter(Boolean);
const max = Number(flag('--max') || 40);

const VAGUE = /^(learn more|read more|click here|submit|more|details|go|continue|here|see more)$/i;
const GENERIC = /\b(elevate|seamless(ly)?|unlock|empower|leverage|cutting[- ]edge|game[- ]chang\w*|in today'?s (fast-paced )?world|next[- ]level|supercharge|revolutioni[sz]e|synerg\w*|world[- ]class|best[- ]in[- ]class|robust solution)\b/i;
const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

(async () => {
  const origin = new URL(start).origin;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const queue = [new URL(start).pathname], seen = new Set(), pages = [];

  while (queue.length && pages.length < max) {
    const path = queue.shift(); if (seen.has(path)) continue; seen.add(path);
    const p = await ctx.newPage();
    let status = 0;
    try { const r = await p.goto(origin + path, { waitUntil: 'networkidle', timeout: 30000 }); status = r ? r.status() : 0; } catch { status = -1; }
    if (status < 200 || status >= 400) { pages.push({ path, status }); await p.close(); continue; }
    const data = await p.evaluate(() => {
      const vis = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0; };
      const text = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      const meta = (sel) => document.querySelector(sel)?.getAttribute('content') || null;
      const headings = [...document.querySelectorAll('h1, h2, h3')].filter(vis).map((h) => ({ level: +h.tagName[1], text: text(h) }));
      const navEl = document.querySelector('header nav, nav[aria-label], nav');
      const nav = navEl ? [...navEl.querySelectorAll('a[href]')].map((a) => ({ text: text(a), href: a.getAttribute('href') })) : [];
      const links = [...document.querySelectorAll('a[href]')].map((a) => ({ text: text(a) || a.getAttribute('aria-label') || '', href: a.href, raw: a.getAttribute('href'), visible: vis(a) }));
      const ctas = [...document.querySelectorAll('.button, button, [role="button"], a.cta')].filter(vis).map((b) => ({ text: text(b) || b.getAttribute('aria-label') || '', href: b.getAttribute('href') || null }));
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      const BLOCK = 'h1, h2, h3, p, li, label, summary, figcaption, blockquote, button, .button, textarea[placeholder], input[placeholder]';
      // Innermost blocks only, so a list item is not compared with the question and answer inside it.
      const blocks = [...document.querySelectorAll(BLOCK)]
        .filter((e) => !e.querySelector(BLOCK))
        .filter((e) => vis(e) || e.placeholder)
        .map((e, i) => ({ i, tag: e.tagName.toLowerCase(), chrome: !!e.closest('header, footer, nav, form'), text: e.placeholder && !text(e) ? e.placeholder : text(e) }))
        .filter((b) => b.text.length > 0);
      const imgsNoAlt = [...document.querySelectorAll('img')].filter((im) => !im.hasAttribute('alt')).length;
      return { title: document.title, description: meta('meta[name="description"]'), ogImage: meta('meta[property="og:image"]'), canonical: document.querySelector('link[rel="canonical"]')?.href || null, headings, nav, links, ctas, ids, blocks, imgsNoAlt };
    });
    // Currency: dated patterns and recent clichés that can be measured. Wait so delayed pop-ups appear.
    await p.waitForTimeout(3000);
    data.dated = await p.evaluate(() => {
      const found = [], add = (pattern, detail, alt) => found.push({ pattern, detail, alternative: alt });
      const vis = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && el.getClientRects().length > 0; };
      const all = [...document.querySelectorAll('body *')];
      const cls = (el) => (typeof el.className === 'string' ? el.className : '') + ' ' + (el.id || '');
      const scripts = [...document.scripts].map((x) => x.src || '').join(' ');
      const vw = innerWidth, vh = innerHeight;
      if (all.some((el) => /\b(carousel|slider|slick|swiper|owl-carousel|glide|splide|flickity)\b/i.test(cls(el)) && vis(el)) || /(slick|swiper|owl\.carousel|glide|splide|flickity)/i.test(scripts))
        add('Carousel or slider', 'a rotating carousel or slider component', 'Show the strongest items in a calm grid or sequence');
      if (all.some((el) => /\b(preloader|page-loader|loading-screen|loader-wrap)\b/i.test(cls(el)) && vis(el)))
        add('Preloader', 'a loading screen or spinner on a static page', 'Make the first screen fast enough not to need one');
      const overlays = all.filter((el) => { const st = getComputedStyle(el); if (st.position !== 'fixed' || !vis(el) || el.closest('header, nav') || /skip/i.test(cls(el))) return false; const r = el.getBoundingClientRect(); return r.width * r.height > vw * vh * 0.35; });
      if (overlays.length || document.querySelector('dialog[open]'))
        add('Pop-up on load', 'a large overlay or dialog is open after load', 'Let visitors read first; invite them inline');
      if (all.some((el) => { const st = getComputedStyle(el); return st.position === 'fixed' && vis(el) && /cookie/i.test(el.textContent || '') && (el.textContent || '').length < 600; }))
        add('Cookie banner', 'a cookie notice (only needed if the site sets tracking cookies)', 'Avoid tracking cookies and drop the banner');
      const navLinks = [...document.querySelectorAll('header nav a, nav a')].filter(vis);
      const burger = [...document.querySelectorAll('button, [role="button"]')].find((b) => vis(b) && /(menu|hamburger|nav-toggle|burger)/i.test(cls(b) + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '')) && !/close/i.test(b.getAttribute('aria-label') || ''));
      if (vw >= 1024 && burger && navLinks.length === 0)
        add('Hamburger menu on desktop', 'navigation hidden behind a menu button at desktop width', 'Show the few destinations as plain links');
      if (/(fullpage|pagepiling|scrollify|locomotive-scroll|skrollr|rellax|parallax)/i.test(scripts))
        add('Scroll-jacking or parallax library', 'a script that takes over or layers the scroll', 'Keep native scroll; use one light, purposeful effect');
      if (all.some((el) => getComputedStyle(el).backgroundAttachment === 'fixed' && vis(el)))
        add('Fixed-background parallax', 'background-attachment: fixed', 'Let backgrounds scroll with the page');
      const fonts = new Set(all.slice(0, 1500).map((el) => getComputedStyle(el).fontFamily));
      if ([...fonts].some((f) => /(font ?awesome|icomoon|glyphicons|fontello)/i.test(f)))
        add('Icon font', 'icons drawn with an icon font', 'Use inline SVG icons from one consistent set');
      const paras = [...document.querySelectorAll('main p, article p, section p')].filter(vis);
      if (paras.some((x) => getComputedStyle(x).textAlign === 'justify'))
        add('Justified text', 'paragraphs set justified', 'Set paragraphs flush left');
      const centered = paras.filter((x) => { const st = getComputedStyle(x); const lh = parseFloat(st.lineHeight) || parseFloat(st.fontSize) * 1.2; return st.textAlign === 'center' && x.getBoundingClientRect().height > lh * 2.6; });
      if (centered.length) add('Long centered paragraphs', `${centered.length} paragraph(s) of 3+ lines centered`, 'Center only short lines; set paragraphs flush left');
      const sizes = paras.map((x) => parseFloat(getComputedStyle(x).fontSize)).sort((a, b) => a - b);
      if (sizes.length >= 3 && sizes[Math.floor(sizes.length / 2)] < 15.5)
        add('Small body text', `body paragraphs at about ${sizes[Math.floor(sizes.length / 2)]}px`, 'Set body text at 16px or larger');
      const glass = all.filter((el) => /blur\(/.test(getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter || '') && vis(el) && !el.closest('header, nav'));
      if (glass.length >= 2) add('Glassmorphism', `${glass.length} frosted-glass panels`, 'Use solid surfaces with clear contrast');
      if (all.some((el) => { const st = getComputedStyle(el); return /gradient/.test(st.backgroundImage) && (st.backgroundClip === 'text' || st.webkitBackgroundClip === 'text') && vis(el); }))
        add('Gradient text', 'text filled with a gradient', 'Set type in one solid color; let size and weight do the work');
      const hidden = [...document.querySelectorAll('main h1, main h2, main h3, main p, main img')].filter((el) => { const st = getComputedStyle(el); const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0 && +st.opacity < 0.05 && !el.closest('[aria-hidden="true"], .sr-only'); });
      if (hidden.length) add('Content hidden until it animates', `${hidden.length} element(s) in the first screen still invisible after load`, 'Show content at rest; animate from a visible state');
      const h1 = (document.querySelector('h1')?.innerText || '') + ' ' + (document.querySelector('main p')?.innerText || '');
      if (/\b(welcome to|we are passionate|our mission is)\b/i.test(h1))
        add('Dated opening line', 'opens with "Welcome to", "We are passionate" or "Our mission is"', 'Open with what you do and for whom, in your own words');
      return found;
    }).catch(() => []);
    // Phone: does the navigation stay usable, and does anything scroll sideways?
    const m = await phone.newPage();
    try { await m.goto(origin + path, { waitUntil: 'networkidle', timeout: 30000 }); } catch {}
    const phoneCheck = await m.evaluate(() => ({
      sidewaysScroll: document.documentElement.scrollWidth > innerWidth + 1,
      smallTargets: [...document.querySelectorAll('a[href], button')].filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && r.height < 24 && s.display !== 'inline' && el.closest('nav, header, .button, button'); }).map((el) => (el.innerText || el.getAttribute('aria-label') || '').trim()).slice(0, 10),
    })).catch(() => ({}));
    await m.close(); await p.close();
    pages.push({ path, status, ...data, phone: phoneCheck });
    for (const l of data.links) {
      try { const u = new URL(l.href); if (u.origin === origin && !seen.has(u.pathname) && !/\.(png|jpe?g|webp|avif|svg|pdf|zip|xml|txt)$/i.test(u.pathname)) queue.push(u.pathname); } catch {}
    }
  }

  // Resolve every internal link: does the page exist, and does the anchor exist on it?
  const byPath = Object.fromEntries(pages.map((p) => [p.path, p]));
  const statusCache = {};
  const req = await ctx.request;
  const statusOf = async (path) => {
    if (byPath[path]) return byPath[path].status;
    if (statusCache[path] != null) return statusCache[path];
    try { const r = await req.get(origin + path, { maxRedirects: 0 }); statusCache[path] = r.status(); } catch { statusCache[path] = -1; }
    return statusCache[path];
  };
  const broken = [];
  for (const p of pages) for (const l of p.links || []) {
    let u; try { u = new URL(l.href); } catch { continue; }
    if (u.origin !== origin) continue;
    const st = await statusOf(u.pathname);
    if (st >= 400 || st < 0) { broken.push({ from: p.path, to: u.pathname + u.hash, text: l.text, problem: `status ${st}` }); continue; }
    if (u.hash && u.hash.length > 1) {
      const target = byPath[u.pathname];
      const id = decodeURIComponent(u.hash.slice(1));
      if (target && target.ids && !target.ids.includes(id)) broken.push({ from: p.path, to: u.pathname + u.hash, text: l.text, problem: 'anchor missing' });
    }
  }
  const redirects = [];
  for (const path of also) {
    try { const r = await req.get(origin + path, { maxRedirects: 0 }); redirects.push({ path, status: r.status(), location: r.headers()['location'] || null }); } catch (e) { redirects.push({ path, status: -1 }); }
  }

  // Content: repeats within a page (neighbors) and across pages, vague buttons, generic wording.
  const repeats = [], seenSent = {};
  for (const p of pages) {
    const blocks = p.blocks || [];
    for (const b of blocks) for (const s of b.text.split(/(?<=[.!?])\s+/)) {
      const n = norm(s); if (n.split(' ').length < 4) continue;
      (seenSent[n] = seenSent[n] || []).push({ page: p.path, block: b.i, chrome: b.chrome, text: s });
    }
    // Neighboring blocks (within 4) sharing a 5-word phrase.
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < Math.min(blocks.length, i + 5); j++) {
      const a = norm(blocks[i].text).split(' '), bset = new Set();
      const bw = norm(blocks[j].text).split(' ');
      for (let k = 0; k + 5 <= bw.length; k++) bset.add(bw.slice(k, k + 5).join(' '));
      for (let k = 0; k + 5 <= a.length; k++) { const g = a.slice(k, k + 5).join(' '); if (bset.has(g)) { repeats.push({ page: p.path, kind: 'neighbor phrase', phrase: g, a: blocks[i].text.slice(0, 90), b: blocks[j].text.slice(0, 90) }); break; } }
    }
  }
  for (const [n, hits] of Object.entries(seenSent)) {
    const uniq = new Set(hits.map((h) => h.page + ':' + h.block));
    const samePage = hits.every((h) => h.page === hits[0].page);
    // Shared site chrome (header, footer, nav, forms) repeats across pages by design; skip those.
    if (!samePage && hits.every((h) => h.chrome)) continue;
    if (uniq.size > 1) repeats.push({ kind: hits.every((h) => h.page === hits[0].page) ? 'sentence repeated on page' : 'sentence repeated across pages', text: hits[0].text, where: [...new Set(hits.map((h) => h.page))] });
  }
  const vague = [], generic = [];
  for (const p of pages) {
    for (const c of p.ctas || []) if (VAGUE.test(c.text)) vague.push({ page: p.path, text: c.text });
    for (const b of p.blocks || []) { const m = b.text.match(GENERIC); if (m) generic.push({ page: p.path, word: m[0], text: b.text.slice(0, 100) }); }
  }

  await browser.close();
  const snapshot = {
    start, takenAt: new Date().toISOString(),
    pages: pages.map(({ blocks, ids, ...rest }) => ({ ...rest, idCount: ids ? ids.length : 0, textBlocks: blocks ? blocks.length : 0, texts: blocks ? blocks.map((b) => b.text) : [] })),
    issues: { broken, redirects, repeats, vagueButtons: vague, genericWording: generic, dated: pages.flatMap((p) => (p.dated || []).map((d) => ({ page: p.path, ...d }))) },
  };
  if (out) fs.writeFileSync(out, JSON.stringify(snapshot, null, 2));

  // Plain summary.
  const ok = pages.filter((p) => p.status >= 200 && p.status < 400);
  console.log(`Press check snapshot of ${origin}`);
  console.log(`Pages: ${ok.length} reachable${pages.length > ok.length ? `, ${pages.length - ok.length} failing` : ''}`);
  for (const p of ok) console.log(`  ${p.path}  "${p.title}"  h1: ${(p.headings.find((h) => h.level === 1) || {}).text || '(none)'}  nav: ${p.nav.length}  links: ${p.links.length}${p.phone && p.phone.sidewaysScroll ? '  ⚠ scrolls sideways on phones' : ''}`);
  console.log(`Broken links or anchors: ${broken.length}`); broken.slice(0, 10).forEach((b) => console.log(`  ${b.from} → ${b.to} ("${b.text}"): ${b.problem}`));
  if (redirects.length) { console.log('Checked old paths:'); redirects.forEach((r) => console.log(`  ${r.path} → ${r.status}${r.location ? ' ' + r.location : ''}`)); }
  console.log(`Repeats: ${repeats.length}`); repeats.slice(0, 8).forEach((r) => console.log(`  [${r.kind}] ${r.phrase ? '"' + r.phrase + '" in "' + r.a + '" / "' + r.b + '"' : '"' + r.text + '" on ' + r.where.join(', ')}${r.page ? ' (' + r.page + ')' : ''}`));
  console.log(`Vague buttons: ${vague.length}`); vague.forEach((v) => console.log(`  ${v.page}: "${v.text}"`));
  console.log(`Generic wording: ${generic.length}`); generic.slice(0, 8).forEach((g) => console.log(`  ${g.page}: "${g.word}" in "${g.text}"`));
  const dated = pages.flatMap((p) => (p.dated || []).map((d) => ({ page: p.path, ...d })));
  console.log(`Dated patterns: ${dated.length}`); dated.forEach((d) => console.log(`  ${d.page}: ${d.pattern} (${d.detail}) → ${d.alternative}`));
  if (out) console.log(`Saved ${out}`);
})().catch((e) => { console.error(e); process.exit(1); });
