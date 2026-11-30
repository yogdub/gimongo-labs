#!/usr/bin/env node
// Copyright (c) 2026 Gimongo LLC
// SPDX-License-Identifier: MIT
// Press Check heat map: where a page reads as generated, and where it reads as its own.
// Warm red pools over copy and styling that carry the usual signs of AI defaults:
// stock phrasing, contrast framing, emoji labels, gradient text, purple glows, frosted cards,
// eyebrow labels, icon-in-a-circle feature grids. Cool areas are left clean.
//
// Usage: node heatmap.cjs <url> [out-dir] [--phone | --desktop] [--max-height 6000] [--label "name shown on the review"] [--decisions decisions.json]
// Writes, per width: <name>-<width>.png (page with heat), and one review.html that layers
// the heat over the page with numbered, clickable notes. Also findings.json.
// Needs Playwright. Read-only: it only loads the page.
const { chromium } = require('playwright');
process.stdout.on('error', () => {}); // Piping into head is fine.
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const url = args.find((a) => /^(https?|file):\/\//.test(a));
if (!url) { console.error('Usage: node heatmap.cjs <url> [out-dir] [--phone|--desktop] [--max-height 6000]'); process.exit(1); }
const flagVal = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const flagArgs = new Set(['--max-height', '--label', '--decisions'].map(flagVal).filter(Boolean));
const outDir = args.find((a) => !a.startsWith('-') && a !== url && !flagArgs.has(a)) || 'press-check-heat';
const label = flagVal('--label') || url; // What the review page names as its source.
// Decisions from an earlier review (exported from review.html): kept or rejected spots stay out of the score.
const decisionsFile = flagVal('--decisions');
const decisions = decisionsFile ? Object.fromEntries((JSON.parse(fs.readFileSync(decisionsFile, 'utf8')).decisions || []).map((d) => [d.id, d])) : {};
const idOf = (...parts) => require('crypto').createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 10);
const maxH = Number(flagVal('--max-height') || 6000);
const widths = args.includes('--phone') ? [390] : args.includes('--desktop') ? [1280] : [390, 1280];
fs.mkdirSync(outDir, { recursive: true });

// Runs in the page. Returns findings with boxes in page coordinates.
function detect() {
  const out = [];
  const vis = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && r.width > 2 && r.height > 2; };
  // Text spots hug the words themselves; styling spots use the element's box.
  const box = (el, kind) => {
    let r = el.getBoundingClientRect();
    if (kind === 'copy' || el.children.length === 0) { const rg = document.createRange(); rg.selectNodeContents(el); const t = rg.getBoundingClientRect(); if (t.width > 2 && t.height > 2) r = t; }
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
  };
  const text = (el) => (el.innerText || '').replace(/\s+/g, ' ').trim();
  const add = (el, kind, rule, weight, note) => { if (vis(el)) out.push({ ...box(el, kind), kind, rule, weight, note, text: text(el).slice(0, 140) }); };
  const rgb = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
  const hue = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return { h: 0, s: 0 }; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; const l = (mx + mn) / 2; return { h, s: d / (1 - Math.abs(2 * l - 1)) }; };
  const violet = (c) => { const x = rgb(c); if (!x || x.a < 0.2) return false; const { h, s } = hue(x); return h >= 245 && h <= 320 && s > 0.35; };
  const colorsIn = (s) => s.match(/rgba?\([^)]+\)/g) || [];

  // Copy: innermost readable blocks only.
  const BLOCK = 'h1,h2,h3,h4,p,li,a,button,span,label,figcaption,blockquote,small,div';
  const blocks = [...document.querySelectorAll(BLOCK)].filter((el) => {
    if (!vis(el)) return false;
    const t = text(el); if (t.length < 2 || t.length > 600) return false;
    // Only elements that hold their own words, so a section is not blamed for its children.
    return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
  });
  const BUZZ = /\b(elevate[sd]?|seamless(ly)?|unlock(s|ing)?|empower(s|ing)?|leverage|cutting[- ]edge|game[- ]chang\w*|next[- ]level|supercharge\w*|revolutioni[sz]\w*|synerg\w*|world[- ]class|best[- ]in[- ]class|unleash\w*|harness\w*|delve|tapestry|effortless(ly)?|streamline[sd]?|reimagin\w*|transformative|all[- ]in[- ]one|innovative|powerful|robust|state[- ]of[- ]the[- ]art|take (it|your \w+) to the next level|in today'?s (fast[- ]paced |digital )?world)\b/i;
  const CONTRAST = /\b(not (just|only|merely) (a|an|the)?\s*[\w' -]{1,30}[,;—–-]+\s*(it'?s|it is|but|we'?re)\b|isn'?t (just|about) [\w' -]{1,30}[.,;—–-]+\s*(it'?s|it is)\b)/i;
  const OPENER = /^(welcome to|we are passionate|our mission is|in today'?s|whether you'?re|imagine a world|say goodbye to|meet your new)\b/i;
  const VAGUE = /^(learn more|read more|click here|get started|discover more|explore more|see more|find out more|submit)(\s*[→›»>]|\s*↗)?$/i;
  const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u; // Not ©, ® or ™.
  const TRIAD = /^([A-Z][\w']+\.\s+){2,3}[A-Z][\w']+\.$/;
  for (const el of blocks) {
    const t = text(el).replace(/[’‘]/g, "'");
    const m = t.match(BUZZ); if (m) add(el, 'copy', 'Stock phrasing', 2, `“${m[0]}” is the vocabulary of generated copy. Say what actually happens.`);
    if (CONTRAST.test(t)) add(el, 'copy', 'Contrast framing', 2, '“Not X, it’s Y” is a generated rhythm. State Y directly.');
    if (OPENER.test(t)) add(el, 'copy', 'Template opener', 2, 'Open with what you do and for whom.');
    if (/^(a|button)$/i.test(el.tagName) || el.closest('a,button')) { if (VAGUE.test(t)) add(el, 'copy', 'Vague action', 2, 'Name what happens when they click.'); }
    if (EMOJI.test(t.slice(0, 3)) || /[✨🚀⚡️🔥💡🎯]/u.test(t)) add(el, 'copy', 'Emoji as label', 2, 'Emoji bullets and sparkles read as generated. Let words carry it.');
    if (TRIAD.test(t) && t.length < 60) add(el, 'copy', 'Three-beat slogan', 1, '“Fast. Simple. Powerful.” is a stock cadence.');
    if ((t.match(/—/g) || []).length >= 2) add(el, 'copy', 'Em dash habit', 1, 'Several em dashes in one block is a generated tic.');
    if (/^(new|beta|ai[- ]powered|now with ai)\b/i.test(t) && t.length < 24) add(el, 'style', 'Hype badge', 2, 'A “New ✨” pill adds noise, not news.');
  }

  // Styling.
  const all = [...document.querySelectorAll('body *')].filter(vis).slice(0, 4000);
  const cards = [];
  for (const el of all) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const bg = s.backgroundImage || '';
    if (/gradient/.test(bg) && (s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text')) add(el, 'style', 'Gradient text', 3, 'Set type in one color; let size and weight work.');
    else if (/gradient/.test(bg) && colorsIn(bg).some(violet) && r.width * r.height > 4000) add(el, 'style', 'Purple gradient', 3, 'The violet-to-blue gradient is the default AI palette.');
    else if (violet(s.backgroundColor) && r.width * r.height > 60000) add(el, 'style', 'Violet field', 2, 'Large violet surfaces read as a template default.');
    const sh = (s.boxShadow + ' ' + s.textShadow);
    const glow = sh.match(/rgba?\([^)]+\)\s+[-\d.]+px\s+[-\d.]+px\s+(\d+)px/g) || [];
    if (glow.some((g) => { const blur = +g.match(/(\d+)px$/)[1]; const c = rgb(g); return blur >= 20 && c && hue(c).s > 0.4 && c.a > 0.15; })) add(el, 'style', 'Colored glow', 2, 'Neon glows signal “AI product” rather than your brand.');
    const bf = s.backdropFilter || s.webkitBackdropFilter || '';
    if (/blur\(/.test(bf) && !el.closest('header,nav') && r.height > 60) add(el, 'style', 'Frosted glass', 2, 'Glass cards are a recent cliché. Use a solid surface.');
    const fs = parseFloat(s.fontSize), ls = parseFloat(s.letterSpacing) || 0;
    if (s.textTransform === 'uppercase' && fs <= 14 && ls / fs >= 0.05 && text(el).length > 2 && text(el).length < 40 && !el.closest('nav,footer,button,a')) add(el, 'style', 'Eyebrow label', 1, 'Small uppercase tracked labels above every heading are a template habit.');
    if (/infinite/.test(s.animationIterationCount) && r.width < 400 && !/spin|load/i.test(el.className)) add(el, 'style', 'Pulsing decoration', 1, 'Constant motion draws the eye away from the point.');
    const rad = parseFloat(s.borderTopLeftRadius) || 0;
    if (rad >= 12 && s.boxShadow !== 'none' && r.width > 160 && r.height > 120) cards.push(el);
    if (s.textAlign === 'center' && el.tagName === 'P') { const lh = parseFloat(s.lineHeight) || fs * 1.3; if (r.height > lh * 3.5) add(el, 'style', 'Long centered text', 1, 'Center only short lines.'); }
  }
  // Feature grids: three or more sibling cards, each with an icon, a heading and a line.
  const parents = new Map();
  for (const el of all) {
    const kids = [...el.children].filter(vis);
    if (kids.length < 3 || kids.length > 8) continue;
    // A feature card leads with its icon: the icon comes before the heading and is at least 20px.
    const iconCards = kids.filter((k) => { const ic = k.querySelector('svg,img,i'), hd = k.querySelector('h3,h4,strong'); if (!ic || !hd || !k.querySelector('p')) return false; const r = ic.getBoundingClientRect(); return r.width >= 20 && (ic.compareDocumentPosition(hd) & Node.DOCUMENT_POSITION_FOLLOWING) && r.top <= hd.getBoundingClientRect().top + 4; });
    if (iconCards.length >= 3 && iconCards.length === kids.length) {
      const ws = iconCards.map((k) => Math.round(k.getBoundingClientRect().width));
      if (Math.max(...ws) - Math.min(...ws) < 8) {
        const circ = iconCards.some((k) => { const ic = k.querySelector('svg,img,i'); const w = ic.parentElement; const st = getComputedStyle(w); return parseFloat(st.borderTopLeftRadius) >= w.getBoundingClientRect().width / 2 - 1 || st.backgroundColor !== 'rgba(0, 0, 0, 0)'; });
        parents.set(el, circ);
      }
    }
  }
  for (const [el, circ] of parents) add(el, 'style', circ ? 'Icon-in-a-circle grid' : 'Feature card grid', circ ? 3 : 2, 'Three identical icon cards is the default “features” block. Show one real example instead.');
  if (cards.length >= 6) cards.forEach((el) => add(el, 'style', 'Same card everywhere', 1, `${cards.length} rounded shadow cards. When everything is a card, nothing leads.`));
  // Typeface default: Inter or the bare system stack, set on headings.
  const h = document.querySelector('h1'); if (h) { const f = getComputedStyle(h).fontFamily.split(',')[0].replace(/["']/g, '').trim(); if (/^(inter|system-ui|-apple-system|arial|helvetica)$/i.test(f)) add(h, 'style', 'Default typeface', 1, `The headline is set in ${f}, the most common default. A chosen face gives the site a voice.`); }

  // Merge duplicates on the same element (keep the heaviest), and drop children covered by a flagged parent with the same rule.
  // One spot per element: its rules are listed together and its heat rises with each extra tell, up to 3.
  const key = (f) => `${Math.round(f.x / 4)}:${Math.round(f.y / 4)}:${Math.round(f.w / 4)}:${Math.round(f.h / 4)}`;
  const byEl = new Map();
  for (const f of out) {
    const k = key(f), g = byEl.get(k);
    if (!g) { byEl.set(k, { ...f, rules: [f.rule], notes: [f.note], kinds: [f.kind] }); continue; }
    if (g.rules.includes(f.rule)) continue;
    g.rules.push(f.rule); g.notes.push(f.note); g.kinds.push(f.kind);
    g.weight = Math.min(3, Math.max(g.weight, f.weight) + 1);
  }
  const findings = [...byEl.values()].map((g) => ({ ...g, rule: g.rules.join(' + '), note: g.notes.join(' '), kind: [...new Set(g.kinds)].join(' + ') }));
  return { findings, height: document.documentElement.scrollHeight, title: document.title };
}

// Runs in the page. Signature: deliberate moves only this site makes. Heat finds borrowed defaults;
// this finds the opposite. These are candidates for a person to confirm, not a verdict on taste.
function signature() {
  const out = [];
  const vis = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && r.width > 2 && r.height > 2; };
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const add = (el, move, weight, note) => { if (el && vis(el) && !out.some((o) => o.move === move)) out.push({ ...box(el), move, weight, note }); };
  const fam = (el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
  // Faces that ship by default or by reflex. A face outside this list was probably chosen.
  const COMMON = /^(inter|inter variable|roboto|open sans|poppins|montserrat|lato|geist|geist sans|system-ui|-apple-system|blinkmacsystemfont|arial|helvetica|helvetica neue|segoe ui|sf pro( display| text)?|nunito|dm sans|plus jakarta sans|manrope|space grotesk|outfit|raleway|work sans|source sans pro|noto sans|ui-sans-serif|sans-serif|bricolage grotesque)$/i;
  const rgb = (c) => { const m = (c || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
  const sat = ({ r, g, b }) => { const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
  const hex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

  const h1 = document.querySelector('h1');
  if (h1 && vis(h1)) {
    const f = fam(h1);
    if (!COMMON.test(f)) add(h1, 'Chosen display face', 2, `The headline is set in ${f}, a face somebody picked rather than a default.`);
    const second = [...h1.querySelectorAll('*')].filter(vis).find((c) => fam(c) !== f && !COMMON.test(fam(c)));
    if (second) add(second, 'A second voice in the headline', 2, `The headline turns from ${f} to ${fam(second)} mid-thought. A pairing with intent.`);
  }
  // An emphasis mark of its own: a drawn underline, dots, a wavy rule, inside a heading.
  for (const el of document.querySelectorAll('h1 *, h2 *')) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el), after = getComputedStyle(el, '::after'), before = getComputedStyle(el, '::before');
    const drawn = [after, before].some((p) => p.content !== 'none' && p.content !== 'normal' && /gradient|url\(/.test(p.backgroundImage) && parseFloat(p.height) < parseFloat(s.fontSize) * 0.4);
    if (drawn || /dotted|wavy|dashed/.test(s.textDecorationStyle) && s.textDecorationLine.includes('underline')) { add(el, 'Its own emphasis mark', 2, 'A drawn mark under the key words, used the same way each time. Small, ownable, repeatable.'); break; }
  }
  // A drawn visual layer: a large canvas or SVG in the first screens, not an icon, not a stock photo.
  const vw = innerWidth, vh = innerHeight;
  const layers = [...document.querySelectorAll('canvas, svg')].filter((el) => { if (!vis(el) || el.closest('a, button') || el.parentElement.closest('svg')) return false; const r = el.getBoundingClientRect(); return r.width * r.height >= vw * vh * 0.12 && r.top + scrollY < vh * 2.5; });
  if (layers.length) { const big = layers.sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return rb.width * rb.height - ra.width * ra.height; })[0]; add(big, 'A drawn visual layer', 2, `A ${big.tagName.toLowerCase()} drawn for this site, not a stock image or a gradient. Check it carries meaning, not decoration.`); }
  // A wordmark that's drawn or set with care.
  const mark = document.querySelector('header a[href="/"], header a:first-of-type, header .logo, [class*=logo]');
  if (mark && vis(mark)) { const svg = mark.querySelector('svg, img'); const sw = svg ? svg.getBoundingClientRect().width : 0; if (sw >= 60 || (!svg && !COMMON.test(fam(mark)))) add(mark, 'A drawn wordmark', 1, 'The name is drawn or set in its own face, not typed in the body font.'); }
  // A colour of its own on the main action, away from framework defaults.
  const DEFAULTS = ['#3b82f6', '#2563eb', '#1d4ed8', '#6366f1', '#4f46e5', '#8b5cf6', '#7c3aed', '#a855f7', '#9333ea', '#0ea5e9', '#0284c7', '#10b981', '#059669', '#22c55e', '#0d6efd', '#1877f2', '#ef4444', '#f97316'].map((h) => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) }));
  const btn = [...document.querySelectorAll('.button, a[class*=btn], a[class*=cta], button, [role=button]')].filter(vis).find((b) => { const st = getComputedStyle(b); const c = rgb(st.backgroundColor); return c && c.a > 0.6 && sat(c) > 0.3 && !/gradient/.test(st.backgroundImage); });
  if (btn) { const c = rgb(getComputedStyle(btn).backgroundColor); const d = Math.min(...DEFAULTS.map((x) => Math.hypot(x.r - c.r, x.g - c.g, x.b - c.b))); if (d > 40) add(btn, 'A colour of its own', 1, `The main action is ${hex(c)}, not a framework default.`); }
  return out;
}

// Paints heat into a canvas inside a blank page, then screenshots page + heat as one image.
function paint({ shot, w, h, findings, sigs = [], pins }) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body{margin:0;background:#fff}#s{display:block;width:${w}px}canvas{position:absolute;left:0;top:0}.pin{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#b3261e;color:#fff;font:600 12px/22px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}.pin.sig{background:#19e3ff;color:#0d1132;border-radius:6px}</style>
<img id="s" src="${shot}"><canvas id="c" width="${w}" height="${h}"></canvas>
${pins ? findings.map((f, i) => `<div class="pin" style="left:${Math.max(12, f.x - 15)}px;top:${Math.max(12, f.y - 4)}px">${i + 1}</div>`).join('') : ''}
${pins ? sigs.map((g, i) => `<div class="pin sig" style="left:${Math.min(w - 12, g.x + g.w + 4)}px;top:${Math.max(12, g.y - 2)}px">${LETTERS[i]}</div>`).join('') : ''}
<script>${heatScript}; heat(document.getElementById('c'), ${JSON.stringify(findings)}, ${JSON.stringify(sigs)});</script>`;
}
const LETTERS = 'ABCDEFGH';
const heatScript = `function heat(cv, fs, sigs){
  const w=cv.width,h=cv.height,a=document.createElement('canvas');a.width=w;a.height=h;const x=a.getContext('2d');
  for(const f of fs){const cx=f.x+f.w/2,cy=f.y+f.h/2;
    // An ellipse that covers the element plus a margin, with a soft falloff all the way to its edge.
    const rx=Math.max(56,f.w/2+36),ry=Math.max(44,f.h/2+30),area=f.w*f.h;
    const k=[0,.34,.52,.72][f.weight]*Math.max(.35,Math.min(1,160000/Math.max(area,1)));
    x.save();x.translate(cx,cy);x.scale(rx/ry,1);
    const g=x.createRadialGradient(0,0,0,0,0,ry);g.addColorStop(0,'rgba(0,0,0,'+k+')');g.addColorStop(.55,'rgba(0,0,0,'+(k*.6)+')');g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,ry,0,7);x.fill();x.restore();}
  const src=x.getImageData(0,0,w,h),dst=cv.getContext('2d').createImageData(w,h);
  // Alpha ramp: clear, then amber, then a warm red. Never fully opaque, so the page reads through.
  const stops=[[0,[255,190,80,0]],[.18,[255,176,64,70]],[.45,[255,110,48,120]],[.75,[226,52,38,160]],[1,[190,24,24,185]]];
  const lerp=(t)=>{for(let i=1;i<stops.length;i++){if(t<=stops[i][0]){const [t0,c0]=stops[i-1],[t1,c1]=stops[i],u=(t-t0)/(t1-t0);return c0.map((v,j)=>v+(c1[j]-v)*u);}}return stops[stops.length-1][1];};
  for(let i=3;i<src.data.length;i+=4){const t=Math.min(1,src.data[i]/255);if(t<.02)continue;const c=lerp(t);dst.data[i-3]=c[0];dst.data[i-2]=c[1];dst.data[i-1]=c[2];dst.data[i]=c[3];}
  const o=cv.getContext('2d');o.putImageData(dst,0,0);
  // Signature: cool cyan rings, dashed, so they read as a different kind of mark from the heat.
  for(const g of sigs||[]){const p=6,x0=g.x-p,y0=g.y-p,ww=g.w+2*p,hh=g.h+2*p;
    o.save();o.lineWidth=5;o.strokeStyle='rgba(255,255,255,.75)';o.beginPath();o.roundRect(x0,y0,ww,hh,10);o.stroke();
    o.shadowColor='rgba(25,227,255,.8)';o.shadowBlur=14;o.lineWidth=2.5;o.setLineDash([8,5]);o.strokeStyle='#19e3ff';o.beginPath();o.roundRect(x0,y0,ww,hh,10);o.stroke();o.restore();}}`;

const level = (score) => (score >= 14 ? 'Reads as generated' : score >= 6 ? 'Some generated tells' : 'Reads as made');
// Heat and signature together. The one heat alone can't see: clean but generic.
const reading = (heat, sig) =>
  heat >= 14 ? (sig >= 3 ? 'Distinctive, with generated habits' : 'Reads as generated')
  : heat >= 6 ? (sig >= 3 ? 'Has a voice, some generated tells' : 'Generated tells, no clear signature')
  : sig >= 3 ? 'Reads as made' : sig >= 1 ? 'Clean, signature faint' : 'Clean but generic';

(async () => {
  const browser = await chromium.launch();
  const name = (new URL(url).pathname.replace(/\/$/, '').split('/').pop() || 'home').replace(/\.html?$/, '');
  const views = [];
  for (const width of widths) {
    const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', isMobile: width < 600, hasTouch: width < 600 });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(1200);
    const { findings, height, title } = await page.evaluate(detect);
    const sigsAll = await page.evaluate(signature);
    const h = Math.min(height, maxH);
    const shot = 'data:image/jpeg;base64,' + (await page.screenshot({ fullPage: true, type: 'jpeg', quality: 78, clip: { x: 0, y: 0, width, height: h } })).toString('base64');
    const kept = findings.filter((f) => f.y < h).sort((a, b) => a.y - b.y || b.weight - a.weight);
    for (const f of kept) { f.id = idOf('heat', f.rule, f.text || ''); if (decisions[f.id]) f.status = decisions[f.id].status; }
    const sigs = sigsAll.filter((g) => g.y < h).sort((a, b) => a.y - b.y);
    for (const g of sigs) { g.id = idOf('sig', g.move); if (decisions[g.id]) g.status = decisions[g.id].status; }
    const live = (xs) => xs.filter((x) => !x.status);
    // Paint in a plain desktop context at 2x so the image is exactly the page's width, and sharp.
    const paintCtx = await browser.newContext({ viewport: { width, height: Math.min(h, 900) }, deviceScaleFactor: 2 });
    const p2 = await paintCtx.newPage();
    await p2.setContent(paint({ shot, w: width, h, findings: live(kept), sigs: live(sigs), pins: true }), { waitUntil: 'load' });
    const png = path.join(outDir, `${name}-${width}.png`);
    await p2.screenshot({ path: png, fullPage: true });
    const score = live(kept).reduce((s, f) => s + f.weight, 0);
    const sigScore = live(sigs).reduce((s, g) => s + g.weight, 0);
    const setAside = kept.length + sigs.length - live(kept).length - live(sigs).length;
    views.push({ width, h, shot, findings: kept, sigs, score, sigScore, title });
    console.log(`${width}px  ${reading(score, sigScore)} (heat ${score}, signature ${sigScore})  ${live(kept).length} warm spot(s), ${live(sigs).length} signature move(s)${setAside ? `, ${setAside} set aside by earlier decisions` : ''}  → ${png}`);
    for (const [i, f] of kept.entries()) console.log(`  ${i + 1}. [${f.kind}] ${f.rule}${f.text ? ` · “${f.text.slice(0, 60)}”` : ''}`);
    for (const [i, g] of sigs.entries()) console.log(`  ${LETTERS[i]}. [signature] ${g.move}: ${g.note}`);
    await paintCtx.close();
    await ctx.close();
  }
  await browser.close();

  fs.writeFileSync(path.join(outDir, 'findings.json'), JSON.stringify({ url, takenAt: new Date().toISOString(), views: views.map(({ shot, ...v }) => ({ ...v, level: level(v.score), reading: reading(v.score, v.sigScore) })) }, null, 2));
  fs.writeFileSync(path.join(outDir, 'review.html'), review(views, label));
  console.log(`Review layer: ${path.join(outDir, 'review.html')}`);
})().catch((e) => { console.error(e); process.exit(1); });

// One self-contained page: the page as shot, heat on top, numbered notes beside it. Toggle heat with H.
function review(views, src) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tab = (v, i) => `<button role="tab" aria-selected="${i === 0}" data-i="${i}">${v.width < 600 ? 'Phone' : 'Desktop'} · ${esc(reading(v.score, v.sigScore))}</button>`;
  const sheet = (v, i) => `<section class="view" data-i="${i}" ${i ? 'hidden' : ''}>
  <div class="frame" style="width:${v.width}px"><img src="${v.shot}" width="${v.width}" height="${v.h}" alt="The page as reviewed"><canvas width="${v.width}" height="${v.h}" data-f='${esc(JSON.stringify(v.findings))}' data-s='${esc(JSON.stringify(v.sigs))}'></canvas>
  ${v.sigs.map((g, n) => `<a class="pin sig" href="#s${i}-${n}" data-id="${g.id}" data-t="${esc(g.move)}" data-n="${esc(g.note)}" data-q="" style="left:${Math.min(v.width - 12, g.x + g.w + 4)}px;top:${Math.max(12, g.y - 2)}px" aria-label="Signature ${LETTERS[n]}">${LETTERS[n]}</a>`).join('')}
  ${v.findings.map((f, n) => `<a class="pin w${f.weight}" href="#n${i}-${n}" data-id="${f.id}" data-t="${esc(f.rule)}" data-n="${esc(((f.notes || [f.note])[0] || '').split(/(?<=[.?!])\s/)[0])}" data-q="${esc((f.text || '').slice(0, 90))}" style="left:${Math.max(12, f.x - 15)}px;top:${Math.max(12, f.y - 4)}px" aria-label="Note ${n + 1}">${n + 1}</a>`).join('')}</div>
  <div class="side"><div class="reading" data-i="${i}"><b>${esc(reading(v.score, v.sigScore))}</b><span>Heat ${v.score} · Signature ${v.sigScore}</span>${v.sigScore < 3 && v.score < 6 ? '<p>Nothing here is borrowed, and nothing here is yours yet. Name one move only this site would make, and make it on the main path.</p>' : ''}</div>
  <h2>Signature</h2><ol class="notes sigs" type="A">${v.sigs.map((g, n) => `<li id="s${i}-${n}" data-id="${g.id}" data-k="sig"><b>${esc(g.move)}</b><p>${esc(g.note)}</p><div class="acts"></div></li>`).join('') || '<li class="clear">No signature move found. Clean is not the same as yours.</li>'}</ol>
  <h2>Heat</h2><ol class="notes">${v.findings.map((f, n) => `<li id="n${i}-${n}" class="w${f.weight}" data-id="${f.id}" data-k="heat"><b>${esc(f.rule)}</b> <span class="k">${f.kind}</span><p>${esc(f.note)}</p>${f.text ? `<q>${esc(f.text)}</q>` : ''}<div class="acts"></div></li>`).join('') || '<li class="clear">No generated tells found at this width.</li>'}</ol></div></section>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Press Check heat map</title>
<style>
:root{--ground:#f5f5f2;--ink:#12207f;--muted:#5b6399;--hot:#b3261e;--warm:#e3602c;--amber:#f0a43a;--cool:#19e3ff;--cool-ink:#0a7d96;--rule:rgba(18,32,127,.14)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--ground:#0c1024;--ink:#e3e6ff;--muted:#a4acd8;--rule:rgba(227,230,255,.16)}}
:root[data-theme=dark]{--ground:#0c1024;--ink:#e3e6ff;--muted:#a4acd8;--rule:rgba(227,230,255,.16)}
*{box-sizing:border-box}body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.5 system-ui,-apple-system,sans-serif}
header{padding:20px 16px 8px;max-width:1500px;margin:auto}.src{font-size:.85rem;overflow-wrap:anywhere;margin-bottom:6px!important}h1{font:500 1.6rem/1.1 Georgia,serif;margin:0 0 4px}header p{margin:0;color:var(--muted)}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.tabs button,.toggle{font:inherit;font-size:.9rem;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--rule);background:none;color:inherit;cursor:pointer}.tabs [aria-selected=true]{border-color:var(--hot);color:var(--hot)}
.view{display:flex;gap:28px;align-items:flex-start;padding:16px;max-width:1500px;margin:auto}.frame{position:relative;flex:none;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px var(--rule)}.frame img{display:block}.frame canvas{position:absolute;inset:0;pointer-events:none;transition:opacity .2s}.cold canvas{opacity:0}.cold .pin{opacity:.25}
.pin{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:var(--hot);color:#fff;font:600 12px/24px system-ui;text-align:center;text-decoration:none;box-shadow:0 0 0 2px #fff}.pin.w1{background:var(--warm)}
.side{position:sticky;top:12px;flex:1;min-width:260px;max-height:calc(100vh - 24px);overflow:auto}.side h2{font:600 .8rem/1.4 system-ui;letter-spacing:.02em;color:var(--muted);margin:18px 0 4px}.reading{padding:12px 14px;border-radius:10px;background:color-mix(in srgb,var(--cool) 14%,transparent)}.reading b{display:block;font:500 1.25rem/1.2 Georgia,serif}.reading span{font-size:.85rem;color:var(--muted)}.reading p{margin:6px 0 0;font-size:.92rem}.notes{margin:0;padding:0 0 0 1.6em}.notes.sigs li::marker{color:var(--cool-ink)}.pin.sig{background:var(--cool);color:#0d1132;border-radius:6px}
.tip{position:fixed;z-index:10;max-width:240px;padding:8px 10px;border-radius:10px;background:var(--ground);color:var(--ink);font-size:.82rem;line-height:1.4;box-shadow:0 0 0 1px var(--rule),0 8px 24px rgba(13,17,50,.22);pointer-events:none;border-left:3px solid var(--hot)}.tip.c{border-left-color:var(--cool)}.tip b{display:block;font-size:.85rem}.tip p{margin:3px 0 0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.tip i{display:block;margin-top:5px;font-style:normal;font-size:.72rem;color:var(--muted)}.tip q{margin-top:4px;color:var(--muted);font-size:.76rem;overflow:hidden;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical}.tip q:empty{display:none}
.pin:hover,.pin:focus-visible{transform:scale(1.15);outline:none;box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ink)}.pin{transition:transform .12s}.notes li{padding:10px 0;border-top:1px solid var(--rule)}.notes li::marker{color:var(--hot);font-weight:600}.notes .w1::marker{color:var(--warm)}.notes p{margin:2px 0}.notes q{display:block;color:var(--muted);font-size:.9rem}.k{font-size:.75rem;color:var(--muted)}.notes li:target{background:color-mix(in srgb,var(--amber) 14%,transparent)}
.acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.acts button{font:inherit;font-size:.78rem;min-height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--rule);background:none;color:inherit;cursor:pointer}.acts button:hover{border-color:var(--ink)}.acts .st{font-size:.78rem;color:var(--muted);align-self:center}
.notes li.off{opacity:.55}.notes li.off b{text-decoration:line-through;text-decoration-thickness:1px}.pin.off{display:none}
.decs{margin-top:12px;padding:12px 14px;border-radius:10px;box-shadow:0 0 0 1px var(--rule);max-width:720px}.decs p{margin:0 0 8px;color:var(--ink)}.decs pre{margin:0 0 8px;max-height:200px;overflow:auto;font-size:.78rem;white-space:pre-wrap;overflow-wrap:anywhere}
@media (max-width:900px){.view{display:block}.side{position:static;max-height:none;margin-top:16px}}
</style>
<header><h1>Generated, or yours?</h1><p class="src">${esc(src)}</p><p>Warm red pools over copy and styling that carry the signs of AI defaults. Cyan rings mark signature moves, the things only this site does. Press H to hide both.</p>
<div class="tabs" role="tablist">${views.map(tab).join('')}<button class="toggle" type="button" aria-pressed="false">Hide heat</button><button class="toggle" id="dec-btn" type="button" aria-expanded="false">Decisions (0)</button></div>
<div class="decs" id="decs" hidden><p>Your calls on this review. Save as <code>decisions.json</code> and run again with <code>--decisions decisions.json</code>, or paste into Claude to log them in the ledger.</p><pre id="dec-json"></pre><button class="toggle" type="button" id="dec-copy">Copy</button> <span id="dec-msg" class="k"></span></div></header>
${views.map(sheet).join('')}
<div class="tip" role="tooltip" id="tip" hidden><b></b><p></p><q></q><i>Click for detail and to keep or dismiss</i></div>
<script>${heatScript};
document.querySelectorAll('.frame canvas').forEach(c=>heat(c,JSON.parse(c.dataset.f),JSON.parse(c.dataset.s)));
const views=[...document.querySelectorAll('.view')],tabs=[...document.querySelectorAll('[role=tab]')];
tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-selected',x===t));views.forEach(v=>v.hidden=v.dataset.i!==t.dataset.i)});
const tg=document.querySelector('.toggle');const flip=()=>{const on=tg.getAttribute('aria-pressed')!=='true';tg.setAttribute('aria-pressed',on);tg.textContent=on?'Show heat':'Hide heat';document.querySelectorAll('.frame').forEach(f=>f.classList.toggle('cold',on))};
tg.onclick=flip;
// Fit wide shots beside the notes; the pins scale with the frame.
const fit=()=>views.forEach(v=>{const f=v.querySelector('.frame'),w=+f.style.width.replace('px',''),narrow=innerWidth<=900,avail=v.clientWidth-32-(narrow?0:328);f.style.zoom=Math.min(1,Math.max(.3,avail/w));});
fit();addEventListener('resize',fit);
// Decisions: keep a spot on purpose, reject a false positive, or say a signature isn't yours.
// Decided items leave the map and the score; everything can be undone and exported.
const reading=${reading.toString()};
const SRC=${JSON.stringify(src)};const KEY='press-check-decisions:'+SRC;
const LABEL={kept:'Kept on purpose',rejected:'Not a tell',notmine:'Not a signature'};
const dec=new Map(${JSON.stringify(Object.values(decisions).map((d) => [d.id, d]))});
try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');saved.forEach(d=>dec.set(d.id,d));}catch(e){}
const meta={};document.querySelectorAll('.notes li[data-id]').forEach(li=>{meta[li.dataset.id]={kind:li.dataset.k,title:li.querySelector('b').textContent,text:(li.querySelector('q')||{}).textContent||''};});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...dec.values()]))}catch(e){}};
const render=()=>{
  document.querySelectorAll('.notes li[data-id]').forEach(li=>{const d=dec.get(li.dataset.id),a=li.querySelector('.acts');li.classList.toggle('off',!!d);
    a.innerHTML=d?'<span class="st">'+LABEL[d.status]+'</span><button type="button" data-a="undo">Undo</button>':(li.dataset.k==='sig'?'<button type="button" data-a="notmine">Not mine</button>':'<button type="button" data-a="kept" title="Intended. Stays out of the score and goes in the ledger.">Keep it</button><button type="button" data-a="rejected" title="Wrong call. Not a generated tell.">Not a tell</button>');});
  document.querySelectorAll('.pin[data-id]').forEach(p=>p.classList.toggle('off',dec.has(p.dataset.id)));
  views.forEach((v,i)=>{const c=v.querySelector('canvas'),fs=JSON.parse(c.dataset.f).filter(f=>!dec.has(f.id)),ss=JSON.parse(c.dataset.s).filter(g=>!dec.has(g.id));heat(c,fs,ss);
    const h=fs.reduce((a,f)=>a+f.weight,0),g=ss.reduce((a,x)=>a+x.weight,0),r=reading(h,g),box=v.querySelector('.reading'),n=JSON.parse(c.dataset.f).length+JSON.parse(c.dataset.s).length-fs.length-ss.length;
    box.innerHTML='<b></b><span></span>'+(g<3&&h<6?'<p>Nothing here is borrowed, and nothing here is yours yet. Name one move only this site would make, and make it on the main path.</p>':'');
    box.querySelector('b').textContent=r;box.querySelector('span').textContent='Heat '+h+' · Signature '+g+(n?' · '+n+' set aside':'');
    tabs[i].textContent=(tabs[i].textContent.split(' · ')[0])+' · '+r;});
  const list=[...dec.values()].map(d=>({id:d.id,status:d.status,kind:(meta[d.id]||{}).kind||d.kind,finding:(meta[d.id]||{}).title||d.finding,text:(meta[d.id]||{}).text||d.text||undefined}));
  document.getElementById('dec-btn').textContent='Decisions ('+list.length+')';
  document.getElementById('dec-json').textContent=JSON.stringify({source:SRC,decidedAt:new Date().toISOString().slice(0,10),decisions:list},null,2);};
document.addEventListener('click',e=>{const b=e.target.closest('.acts button');if(!b)return;const id=b.closest('li').dataset.id;
  if(b.dataset.a==='undo')dec.delete(id);else dec.set(id,{id,status:b.dataset.a});save();render();});
const db=document.getElementById('dec-btn'),dp=document.getElementById('decs');
db.onclick=()=>{dp.hidden=!dp.hidden;db.setAttribute('aria-expanded',!dp.hidden)};
document.getElementById('dec-copy').onclick=async()=>{const m=document.getElementById('dec-msg');try{await navigator.clipboard.writeText(document.getElementById('dec-json').textContent);m.textContent='Copied.';}catch(e){const r=document.createRange();r.selectNodeContents(document.getElementById('dec-json'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);m.textContent='Selected. Copy it with your keyboard.';}};
render();

// Hover or focus a pin: a compact card beside it, flipped to stay on screen.
const tip=document.getElementById('tip');
const show=(a)=>{tip.querySelector('b').textContent=a.dataset.t;tip.querySelector('p').textContent=a.dataset.n;tip.querySelector('q').textContent=a.dataset.q;tip.classList.toggle('c',a.classList.contains('sig'));tip.hidden=false;
  const r=a.getBoundingClientRect(),t=tip.getBoundingClientRect();let x=r.right+10,y=r.top-6;if(x+t.width>innerWidth-8)x=r.left-t.width-10;if(x<8)x=8;if(y+t.height>innerHeight-8)y=innerHeight-t.height-8;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px';};
const hide=()=>{tip.hidden=true};
document.querySelectorAll('.pin').forEach(a=>{a.addEventListener('pointerenter',()=>show(a));a.addEventListener('pointerleave',hide);a.addEventListener('focus',()=>show(a));a.addEventListener('blur',hide);});
addEventListener('scroll',hide,{passive:true});tabs.forEach(t=>t.addEventListener('click',fit));addEventListener('keydown',e=>{if(e.key==='h'||e.key==='H')flip()});
</script></html>`;
}
