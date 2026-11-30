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

// Icons: Solar Icon Set by 480 Design (github.com/480-Design/Solar-Icon-Set), CC BY 4.0, via @iconify-json/solar.
// Linear glyphs for actions, line-duotone for concepts. All drawn in currentColor so they follow the theme.
// keep: check-circle-linear, reject: close-circle-linear, notmine: forbidden-circle-linear, undo: undo-left-round-linear, copy: copy-linear, copied: copy-check-linear, eye: eye-linear, eyeoff: eye-closed-linear, heat: fire-line-duotone, signature: fingerprint-line-duotone, generic: ghost-line-duotone, mixed: danger-triangle-line-duotone, phone: smartphone-2-linear, desktop: monitor-linear, copytext: text-field-linear, style: palette-linear, decisions: clipboard-check-line-duotone
const ICON = {
 "keep": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path stroke-linejoin=\"round\" d=\"M8.5 12.5L10.5 14.5L15.5 9.5\"/></g>",
 "reject": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M14.5 9.50002L12 12M12 12L9.5 14.5M12 12L9.49998 9.5M12 12L14.5 14.5\"/></g>",
 "notmine": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M18.5 5.5L5.50002 18.4998\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/></g>",
 "undo": "<path fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M4 7H15C17.7614 7 20 9.23857 20 12C20 14.7614 17.7614 17 15 17H8.00001M7 10L4 7L7 4\"/>",
 "copy": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M12 22H15C17.8284 22 19.2426 22 20.1213 21.1213C21 20.2426 21 18.8284 21 16V11C21 8.17157 21 6.75736 20.1213 5.87868C19.2426 5 17.8284 5 15 5H12C9.17157 5 7.75736 5 6.87868 5.87868C6 6.75736 6 8.17157 6 11V16C6 18.8284 6 20.2426 6.87868 21.1213C7.75736 22 9.17157 22 12 22Z\"/><path d=\"M6 19C4.34315 19 3 17.6569 3 16V10C3 6.22876 3 4.34315 4.17157 3.17157C5.34315 2 7.22876 2 11 2H15C16.6569 2 18 3.34315 18 5\"/></g>",
 "copied": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M12 22H15C17.8284 22 19.2426 22 20.1213 21.1213C21 20.2426 21 18.8284 21 16V11C21 8.17157 21 6.75736 20.1213 5.87868C19.2426 5 17.8284 5 15 5H12C9.17157 5 7.75736 5 6.87868 5.87868C6 6.75736 6 8.17157 6 11V16C6 18.8284 6 20.2426 6.87868 21.1213C7.75736 22 9.17157 22 12 22Z\"/><path d=\"M6 19C4.34315 19 3 17.6569 3 16V10C3 6.22876 3 4.34315 4.17157 3.17157C5.34315 2 7.22876 2 11 2H15C16.6569 2 18 3.34315 18 5\"/><path stroke-linejoin=\"round\" d=\"M10.25 13.9875L12.1071 15.9375L16.75 11.0625\"/></g>",
 "eye": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M12 4C7.81811 4 4.97196 6.49956 3.27489 8.70433C2.42496 9.80853 2 10.3606 2 12C2 13.6394 2.42496 14.1915 3.27489 15.2957C4.97196 17.5004 7.81811 20 12 20C16.1819 20 19.028 17.5004 20.7251 15.2957C21.575 14.1915 22 13.6394 22 12C22 10.3606 21.575 9.80853 20.7251 8.70433C19.028 6.49956 16.1819 4 12 4Z\"/><path d=\"M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z\"/></g>",
 "eyeoff": "<path fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M2 7C2 7 2.94141 9.19661 5 11.1288C6.61629 12.6459 8.92126 14 12 14M22 7C22 7 21.0586 9.19661 19 11.1288C18.0872 11.9856 16.9547 12.7904 15.5872 13.3287C14.5334 13.7435 13.34 14 12 14M12 14V16.5M5 11.1288L3.5 12.6288M15.5872 13.3287L17 15.5M19 11.1288L20.5 12.6288M8.41281 13.3287L7 15.5\"/>",
 "heat": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M10.9333 22C13.9556 22 20 20.2222 20 13.1111C20 8.58427 17.1653 5.35127 14.6023 3.49767C13.4438 2.65985 12 3.58 12 5.00971V5.33334C12 6.7752 11.3938 9.40705 9.70932 10.5017C8.84932 11.0606 7.92052 10.2241 7.816 9.20382L7.73017 8.36598C7.6304 7.39197 6.63841 6.80069 5.85996 7.39454C4.46147 8.46138 3 10.3295 3 13.1111C3 20.2222 8.28889 22 10.9333 22Z\"/><path d=\"M11.7333 22C10.4889 22 8 21.2889 8 18.4445C8 16.6814 9.10649 15.4091 10.1389 14.6589C10.6539 14.2847 11.2941 14.6968 11.2941 15.3333C11.2941 15.7956 11.2941 16.5638 11.5944 17.0759C11.9228 17.6359 12.5675 17.2437 12.7459 16.6195C12.8828 16.1408 13.4424 15.872 13.8404 16.1713C14.4107 16.6002 15 17.3434 15 18.4445C15 21.2889 12.8222 22 11.7333 22Z\" opacity=\".5\"/></g>",
 "signature": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path d=\"M5.75026 17.1001C5.60026 15.1001 5.75026 13.1001 5.75026 11.6001C5.75026 8.1483 8.54846 5.3501 12.0003 5.3501C15.4521 5.3501 18.2503 8.1483 18.2503 11.6001C18.2503 13.1001 18.3003 14.1001 18.1003 15.1001M12 11.6001C12 15.1001 12.1 18.6001 12.9 21.9001M18.5996 18.4001C18.7996 19.1001 18.9996 19.7001 19.2996 20.3001\" opacity=\".5\"/><path d=\"M3.07227 8.3509C4.43827 4.598 8.00557 2.1001 11.9994 2.1001C15.9932 2.1001 19.5605 4.598 20.9265 8.3509\"/><path d=\"M9.40035 20.6001C8.90035 17.6001 9.00035 14.1001 9.00035 11.6001C9.00035 9.9432 10.3436 8.6001 12.0005 8.6001C13.6574 8.6001 15.0005 9.9432 15.0005 11.6001C15.0005 14.1001 15.2005 16.6001 15.9005 19.1001\"/><path d=\"M21.4008 14.1001C21.3008 15.6001 21.1008 16.7001 20.8008 17.9001\"/><path d=\"M2.59961 14.1001C2.59961 15.1001 2.69961 16.1001 2.89961 17.1001\"/></g>",
 "generic": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\"><path stroke-width=\"1.5\" d=\"M22 12.3006V19.723C22 21.0453 20.649 21.9054 19.5008 21.314C18.5727 20.836 17.4672 20.9069 16.6039 21.4998C15.6326 22.1667 14.3674 22.1667 13.3961 21.4998L13.0435 21.2576C12.4116 20.8237 11.5884 20.8237 10.9565 21.2576L10.6039 21.4998C9.63264 22.1667 8.36736 22.1667 7.39614 21.4998C6.5328 20.9069 5.42726 20.836 4.4992 21.314C3.35098 21.9054 2 21.0453 2 19.723V12.3006C2 6.61173 6.47715 2 12 2C17.5228 2 22 6.61173 22 12.3006Z\" opacity=\".5\"/><path d=\"M15.5 10.5C15.5 11.0523 15.2761 11.5 15 11.5C14.7239 11.5 14.5 11.0523 14.5 10.5C14.5 9.94772 14.7239 9.5 15 9.5C15.2761 9.5 15.5 9.94772 15.5 10.5Z\"/><ellipse cx=\"9\" cy=\"10.5\" rx=\".5\" ry=\"1\"/></g>",
 "mixed": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M11.6363 21H12.3637C17.7864 21 20.4978 21 21.5937 19.428C22.6897 17.856 21.4771 15.7061 19.0519 11.4063L18.6883 10.7615C15.7699 5.58716 14.3107 3 12 3C9.68925 3 8.23007 5.58716 5.31171 10.7615L4.94805 11.4063C2.52291 15.7061 1.31034 17.856 2.40626 19.428C3.50217 21 6.21356 21 11.6363 21Z\" opacity=\".5\"/><path d=\"M12 8V13\"/><path stroke-linejoin=\"round\" d=\"M12 16H12.0001\"/></g>",
 "phone": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\"><path stroke-width=\"1.5\" d=\"M12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V10C4 6.22876 4 4.34315 5.17157 3.17157C6.34315 2 8.22876 2 12 2C15.7712 2 17.6569 2 18.8284 3.17157C20 4.34315 20 6.22876 20 10V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22Z\"/><path stroke-width=\"1.5\" d=\"M15 5H9\"/><circle cx=\"12\" cy=\"19\" r=\"1\"/></g>",
 "desktop": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M8 17H16C18.8284 17 20.2426 17 21.1213 16.1213C22 15.2426 22 13.8284 22 11V10C22 6.22876 22 4.34315 20.8284 3.17157C19.6569 2 17.7712 2 14 2H10C6.22876 2 4.34315 2 3.17157 3.17157C2 4.34315 2 6.22876 2 10V11C2 13.8284 2 15.2426 2.87868 16.1213C3.75736 17 5.17157 17 8 17Z\"/><path d=\"M16 22H8\"/><path d=\"M12 17L12 22\"/><path d=\"M22 13H2\"/></g>",
 "copytext": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M2 12C2 8.22876 2 6.34315 3.17157 5.17157C4.34315 4 6.22876 4 10 4H14C17.7712 4 19.6569 4 20.8284 5.17157C22 6.34315 22 8.22876 22 12C22 15.7712 22 17.6569 20.8284 18.8284C19.6569 20 17.7712 20 14 20H10C6.22876 20 4.34315 20 3.17157 18.8284C2 17.6569 2 15.7712 2 12Z\"/><path stroke-linejoin=\"round\" d=\"M9 8.5H7.925C7.05492 8.5 6.61989 8.5 6.33575 8.75249C6.30638 8.77858 6.27858 8.80638 6.25249 8.83575C6 9.11989 6 9.55492 6 10.425M9 8.5H10.075C10.9451 8.5 11.3801 8.5 11.6643 8.75249C11.6936 8.77858 11.7214 8.80638 11.7475 8.83575C12 9.11989 12 9.55492 12 10.425M9 8.5V15.5M9 15.5H7M9 15.5H11\"/></g>",
 "style": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M6 22C4.59987 22 3.8998 22 3.36502 21.7275C2.89462 21.4878 2.51217 21.1054 2.27248 20.635C2 20.1002 2 19.4001 2 18V6C2 4.59987 2 3.8998 2.27248 3.36502C2.51217 2.89462 2.89462 2.51217 3.36502 2.27248C3.8998 2 4.59987 2 6 2C7.40013 2 8.1002 2 8.63498 2.27248C9.10538 2.51217 9.48783 2.89462 9.72752 3.36502C10 3.8998 10 4.59987 10 6V18C10 19.4001 10 20.1002 9.72752 20.635C9.48783 21.1054 9.10538 21.4878 8.63498 21.7275C8.1002 22 7.40013 22 6 22Z\"/><path d=\"M7 19H5\"/><path d=\"M11.1716 7.07109L13.3137 4.929C14.3037 3.93896 14.7987 3.44394 15.3695 3.25847C15.8717 3.09532 16.4125 3.09532 16.9146 3.25847C17.4855 3.44394 17.9805 3.93896 18.9705 4.929C19.9606 5.91904 20.4556 6.41406 20.6411 6.98489C20.8042 7.48699 20.8042 8.02786 20.6411 8.52997C20.4556 9.10079 19.9606 9.59581 18.9705 10.5859L10 19.5564L10 9.89952C10 9.08202 10 8.67327 10.1522 8.30573C10.3045 7.93818 10.5935 7.64915 11.1716 7.07109Z\"/><path d=\"M6 22L18 22C19.4001 22 20.1002 22 20.635 21.7275C21.1054 21.4878 21.4878 21.1054 21.7275 20.635C22 20.1002 22 19.4001 22 18C22 16.5999 22 15.8998 21.7275 15.365C21.4878 14.8946 21.1054 14.5122 20.635 14.2725C20.1002 14 19.4001 14 18 14H15.5\"/></g>",
 "decisions": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.5\"><path d=\"M16 4C18.175 4.01211 19.3529 4.10856 20.1213 4.87694C21 5.75562 21 7.16983 21 9.99826V15.9983C21 18.8267 21 20.2409 20.1213 21.1196C19.2426 21.9983 17.8284 21.9983 15 21.9983H9C6.17157 21.9983 4.75736 21.9983 3.87868 21.1196C3 20.2409 3 18.8267 3 15.9983V9.99826C3 7.16983 3 5.75562 3.87868 4.87694C4.64706 4.10856 5.82497 4.01211 8 4\" opacity=\".5\"/><path stroke-linejoin=\"round\" d=\"M9 13.4L10.7143 15L15 11\"/><path d=\"M9.5 6H14.5C15.3284 6 16 5.32843 16 4.5V3.5C16 2.67157 15.3284 2 14.5 2H9.5C8.67157 2 8 2.67157 8 3.5V4.5C8 5.32843 8.67157 6 9.5 6Z\"/></g>"
};
const svg = (name, size = 18) => `<svg class="si" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

// One self-contained page: the page as shot, heat on top, numbered notes beside it. Toggle heat with H.
function review(views, src) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tab = (v, i) => `<button role="tab" aria-selected="${i === 0}" data-i="${i}" data-d="${v.width < 600 ? 'Phone' : 'Desktop'}">${svg(v.width < 600 ? 'phone' : 'desktop')}<span>${v.width < 600 ? 'Phone' : 'Desktop'} · ${esc(reading(v.score, v.sigScore))}</span></button>`;
  const sheet = (v, i) => `<section class="view" data-i="${i}" ${i ? 'hidden' : ''}>
  <div class="frame" style="width:${v.width}px"><img src="${v.shot}" width="${v.width}" height="${v.h}" alt="The page as reviewed"><canvas width="${v.width}" height="${v.h}" data-f='${esc(JSON.stringify(v.findings))}' data-s='${esc(JSON.stringify(v.sigs))}'></canvas>
  ${v.sigs.map((g, n) => `<a class="pin sig" href="#s${i}-${n}" data-id="${g.id}" data-t="${esc(g.move)}" data-n="${esc(g.note)}" data-q="" style="left:${Math.min(v.width - 12, g.x + g.w + 4)}px;top:${Math.max(12, g.y - 2)}px" aria-label="Signature ${LETTERS[n]}">${LETTERS[n]}</a>`).join('')}
  ${v.findings.map((f, n) => `<a class="pin w${f.weight}" href="#n${i}-${n}" data-id="${f.id}" data-t="${esc(f.rule)}" data-n="${esc(((f.notes || [f.note])[0] || '').split(/(?<=[.?!])\s/)[0])}" data-q="${esc((f.text || '').slice(0, 90))}" style="left:${Math.max(12, f.x - 15)}px;top:${Math.max(12, f.y - 4)}px" aria-label="Note ${n + 1}">${n + 1}</a>`).join('')}</div>
  <div class="side"><div class="reading" data-i="${i}"><b>${esc(reading(v.score, v.sigScore))}</b><span>Heat ${v.score} · Signature ${v.sigScore}</span>${v.sigScore < 3 && v.score < 6 ? '<p>Nothing here is borrowed, and nothing here is yours yet. Name one move only this site would make, and make it on the main path.</p>' : ''}</div>
  <h2>${svg('signature', 20)}Signature</h2><ol class="notes sigs" type="A">${v.sigs.map((g, n) => `<li id="s${i}-${n}" data-id="${g.id}" data-k="sig"><b>${esc(g.move)}</b><p>${esc(g.note)}</p><div class="acts"></div></li>`).join('') || '<li class="clear">No signature move found. Clean is not the same as yours.</li>'}</ol>
  <h2>${svg('heat', 20)}Heat</h2><ol class="notes">${v.findings.map((f, n) => `<li id="n${i}-${n}" class="w${f.weight}" data-id="${f.id}" data-k="heat"><b>${esc(f.rule)}</b> <span class="k">${f.kind.split(' + ').map((k) => svg(k === 'copy' ? 'copytext' : 'style', 14) + k).join(' ')}</span><p>${esc(f.note)}</p>${f.text ? `<q>${esc(f.text)}</q>` : ''}<div class="acts"></div></li>`).join('') || '<li class="clear">No generated tells found at this width.</li>'}</ol></div></section>`;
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
.tip{position:fixed;z-index:10;max-width:240px;padding:8px 10px;border-radius:10px;background:var(--ground);color:var(--ink);font-size:.82rem;line-height:1.4;box-shadow:0 0 0 1px var(--rule),0 8px 24px rgba(13,17,50,.22);pointer-events:none;border-left:3px solid var(--hot)}.tip.c{border-left-color:var(--cool)}.tip b{display:block;font-size:.85rem}.tip p{margin:3px 0 0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.tip i[hidden]{display:none}.tip i{display:block;margin-top:5px;font-style:normal;font-size:.72rem;color:var(--muted)}.tip q{margin-top:4px;color:var(--muted);font-size:.76rem;overflow:hidden;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical}.tip q:empty{display:none}
.pin:focus-visible{transform:scale(1.15);outline:none;box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ink)}.pin{transition:transform .12s}.notes li{padding:10px 0;border-top:1px solid var(--rule)}.notes li::marker{color:var(--hot);font-weight:600}.notes .w1::marker{color:var(--warm)}.notes p{margin:2px 0}.notes q{display:block;color:var(--muted);font-size:.9rem}.k{font-size:.75rem;color:var(--muted)}.notes li:target{background:color-mix(in srgb,var(--amber) 14%,transparent)}
.acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.pin,.ib{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.ib{display:inline-grid;place-items:center;width:34px;height:34px;padding:0;border-radius:9px;border:1px solid var(--rule);background:none;color:inherit;cursor:pointer;transition:border-color .12s,background .12s}
.ib:focus-visible{outline:2px solid var(--cool);outline-offset:2px}
@media (hover:hover) and (pointer:fine){.ib:hover{border-color:var(--ink)}.ib[data-a=kept]:hover{color:#1d7a46;border-color:#1d7a46}.ib[data-a=rejected]:hover,.ib[data-a=notmine]:hover{color:var(--hot);border-color:var(--hot)}.pin:hover{transform:scale(1.15);box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ink)}}
@media (pointer:coarse){.ib{width:44px;height:44px}}
.heat-t,.tabs button,#dec-btn{display:inline-flex;align-items:center;gap:7px}.si{flex:none}
.side h2{display:flex;align-items:center;gap:6px}.side h2 .si{color:var(--ink)}.side h2:first-of-type .si{color:var(--cool-ink)}.side h2:last-of-type .si{color:var(--hot)}
.k .si{vertical-align:-2px;margin-right:2px}
.reading{display:flex;gap:10px;align-items:flex-start}.reading>.si{margin-top:2px}.reading[data-r=heat]>.si{color:var(--hot)}.reading[data-r=signature]>.si{color:var(--cool-ink)}.reading[data-r=generic]>.si,.reading[data-r=mixed]>.si{color:var(--muted)}.toggle.ib{width:40px;min-height:40px}.acts .st{font-size:.78rem;color:var(--muted);align-self:center}
.notes li.clear{list-style:none;margin-left:-1.6em}.notes li.off{opacity:.55}.notes li.off b{text-decoration:line-through;text-decoration-thickness:1px}.pin.off{display:none}
.decs{margin-top:12px;padding:12px 14px;border-radius:10px;box-shadow:0 0 0 1px var(--rule);max-width:720px}.decs p{margin:0 0 8px;color:var(--ink)}.decs pre{margin:0 0 8px;max-height:200px;overflow:auto;font-size:.78rem;white-space:pre-wrap;overflow-wrap:anywhere}
@media (max-width:900px){.view{display:block}.side{position:static;max-height:none;margin-top:16px}}
</style>
<header><h1>Generated, or yours?</h1><p class="src">${esc(src)}</p><p>Warm red pools over copy and styling that carry the signs of AI defaults. Cyan rings mark signature moves, the things only this site does. Press H to hide both.</p>
<div class="tabs" role="tablist">${views.map(tab).join('')}<button class="toggle heat-t" type="button" aria-pressed="false">${svg('eyeoff')}<span>Hide heat</span></button><button class="toggle" id="dec-btn" type="button" aria-expanded="false">${svg('decisions')}<span>Decisions (0)</span></button></div>
<div class="decs" id="decs" hidden><p>Your calls on this review. Save as <code>decisions.json</code> and run again with <code>--decisions decisions.json</code>, or paste into Claude to log them in the ledger.</p><pre id="dec-json"></pre><button class="toggle ib" type="button" id="dec-copy" aria-label="Copy decisions" data-t="Copy" data-n="Copy the decisions as JSON." data-q="">${svg('copy')}</button> <span id="dec-msg" class="k"></span></div></header>
${views.map(sheet).join('')}
<div class="tip" role="tooltip" id="tip" hidden><b></b><p></p><q></q><i>Click for detail and to keep or dismiss</i></div>
<script>${heatScript};
document.querySelectorAll('.frame canvas').forEach(c=>heat(c,JSON.parse(c.dataset.f),JSON.parse(c.dataset.s)));
const views=[...document.querySelectorAll('.view')],tabs=[...document.querySelectorAll('[role=tab]')];
tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-selected',x===t));views.forEach(v=>v.hidden=v.dataset.i!==t.dataset.i)});
const tg=document.querySelector('.heat-t');const flip=()=>{const on=tg.getAttribute('aria-pressed')!=='true';tg.setAttribute('aria-pressed',on);tg.innerHTML=(on?ICONS.eye:ICONS.eyeoff)+'<span>'+(on?'Show heat':'Hide heat')+'</span>';document.querySelectorAll('.frame').forEach(f=>f.classList.toggle('cold',on))};
tg.onclick=flip;
// Fit wide shots beside the notes; the pins scale with the frame.
const fit=()=>views.forEach(v=>{const f=v.querySelector('.frame'),w=+f.style.width.replace('px',''),narrow=innerWidth<=900,avail=v.clientWidth-32-(narrow?0:328);f.style.zoom=Math.min(1,Math.max(.3,avail/w));});
fit();addEventListener('resize',fit);
// Decisions: keep a spot on purpose, reject a false positive, or say a signature isn't yours.
// Decided items leave the map and the score; everything can be undone and exported.
const reading=${reading.toString()};
const SRC=${JSON.stringify(src)};const KEY='press-check-decisions:'+SRC;
const LABEL={kept:'Kept on purpose',rejected:'Not a tell',notmine:'Not a signature'};
const ICONS=${JSON.stringify(Object.fromEntries(Object.keys(ICON).map((k) => [k, svg(k)])))};
// An icon button: its name is spoken and shown in the hover card, never only implied by the glyph.
const B=(icon,label,hint,action)=>'<button type="button" class="ib" data-a="'+(action||icon)+'" aria-label="'+label+'" data-t="'+label+'" data-n="'+hint+'" data-q="">'+ICONS[icon]+'</button>';
const dec=new Map(${JSON.stringify(Object.values(decisions).map((d) => [d.id, d]))});
try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');saved.forEach(d=>dec.set(d.id,d));}catch(e){}
const meta={};document.querySelectorAll('.notes li[data-id]').forEach(li=>{meta[li.dataset.id]={kind:li.dataset.k,title:li.querySelector('b').textContent,text:(li.querySelector('q')||{}).textContent||''};});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...dec.values()]))}catch(e){}};
const render=()=>{
  document.querySelectorAll('.notes li[data-id]').forEach(li=>{const d=dec.get(li.dataset.id),a=li.querySelector('.acts');li.classList.toggle('off',!!d);
    a.innerHTML=d?'<span class="st">'+LABEL[d.status]+'</span>'+B('undo','Undo','Bring it back into the map and the score.'):(li.dataset.k==='sig'?B('notmine','Not mine','Not a deliberate move. Leaves the signature score.'):B('keep','Keep it','Intended. Stays out of the score and goes in the ledger.','kept')+B('reject','Not a tell','Wrong call. Leaves the map and the score.','rejected'));});
  document.querySelectorAll('.pin[data-id]').forEach(p=>p.classList.toggle('off',dec.has(p.dataset.id)));
  views.forEach((v,i)=>{const c=v.querySelector('canvas'),fs=JSON.parse(c.dataset.f).filter(f=>!dec.has(f.id)),ss=JSON.parse(c.dataset.s).filter(g=>!dec.has(g.id));heat(c,fs,ss);
    const h=fs.reduce((a,f)=>a+f.weight,0),g=ss.reduce((a,x)=>a+x.weight,0),r=reading(h,g),box=v.querySelector('.reading'),n=JSON.parse(c.dataset.f).length+JSON.parse(c.dataset.s).length-fs.length-ss.length;
    const ri=/generated/i.test(r)&&!/habits/.test(r)?'heat':/generic|faint|no clear/i.test(r)?'generic':/made/i.test(r)?'signature':'mixed';box.dataset.r=ri;box.innerHTML=ICONS[ri].replace('width="18" height="18"','width="28" height="28"')+'<div><b></b><span></span>'+(g<3&&h<6?'<p>Nothing here is borrowed, and nothing here is yours yet. Name one move only this site would make, and make it on the main path.</p>':'');
    box.querySelector('b').textContent=r;box.querySelector('span').textContent='Heat '+h+' · Signature '+g+(n?' · '+n+' set aside':'');
    tabs[i].querySelector('span').textContent=tabs[i].dataset.d+' · '+r;});
  const list=[...dec.values()].map(d=>({id:d.id,status:d.status,kind:(meta[d.id]||{}).kind||d.kind,finding:(meta[d.id]||{}).title||d.finding,text:(meta[d.id]||{}).text||d.text||undefined}));
  document.getElementById('dec-btn').querySelector('span').textContent='Decisions ('+list.length+')';
  document.getElementById('dec-json').textContent=JSON.stringify({source:SRC,decidedAt:new Date().toISOString().slice(0,10),decisions:list},null,2);};
document.addEventListener('click',e=>{const b=e.target.closest('.acts button');if(!b)return;const id=b.closest('li').dataset.id;
  if(b.dataset.a==='undo')dec.delete(id);else dec.set(id,{id,status:b.dataset.a});save();render();});
const db=document.getElementById('dec-btn'),dp=document.getElementById('decs');
db.onclick=()=>{dp.hidden=!dp.hidden;db.setAttribute('aria-expanded',!dp.hidden)};
document.getElementById('dec-copy').onclick=async()=>{const m=document.getElementById('dec-msg');try{await navigator.clipboard.writeText(document.getElementById('dec-json').textContent);m.textContent='Copied.';const cb=document.getElementById('dec-copy');cb.innerHTML=ICONS.copied;setTimeout(()=>{cb.innerHTML=ICONS.copy},1600);}catch(e){const r=document.createRange();r.selectNodeContents(document.getElementById('dec-json'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);m.textContent='Selected. Copy it with your keyboard.';}};
render();

// Hover or focus a pin: a compact card beside it, flipped to stay on screen.
const tip=document.getElementById('tip');
const show=(a,touch)=>{tip.querySelector('b').textContent=a.dataset.t;tip.querySelector('p').textContent=a.dataset.n;tip.querySelector('q').textContent=a.dataset.q;tip.classList.toggle('c',a.classList.contains('sig'));tip.querySelector('i').hidden=!a.classList.contains('pin');tip.hidden=false;
  const r=a.getBoundingClientRect(),t=tip.getBoundingClientRect();let x=r.right+10,y=r.top-6;
  // Under a thumb the card goes above the finger, centred and kept on screen.
  if(touch){x=Math.min(Math.max(8,r.left+r.width/2-t.width/2),innerWidth-t.width-8);y=r.top-t.height-12;if(y<8)y=r.bottom+12;tip.style.left=x+'px';tip.style.top=y+'px';return;}if(x+t.width>innerWidth-8)x=r.left-t.width-10;if(x<8)x=8;if(y+t.height>innerHeight-8)y=innerHeight-t.height-8;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px';};
const hide=()=>{tip.hidden=true};
// Cards open on hover (mouse, pen), on keyboard focus, and on long-press (touch). A tap stays a tap.
const markOf=(e)=>e.target.closest&&e.target.closest('.pin,.ib');
document.addEventListener('pointerover',e=>{const m=markOf(e);if(m&&e.pointerType!=='touch')show(m)});
document.addEventListener('pointerout',e=>{const m=markOf(e);if(m&&e.pointerType!=='touch'&&!m.contains(e.relatedTarget))hide()});
document.addEventListener('focusin',e=>{const m=markOf(e);if(m&&m.matches(':focus-visible'))show(m)});
document.addEventListener('focusout',e=>{if(markOf(e))hide()});
let press=null,linger=0,swallow=false;
const endPress=()=>{if(!press)return;clearTimeout(press.t);if(press.shown){clearTimeout(linger);linger=setTimeout(hide,1500)}press=null;};
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;const m=markOf(e);if(!m)return;swallow=false;
  press={m,x:e.clientX,y:e.clientY,shown:false,t:setTimeout(()=>{if(!press)return;press.shown=true;swallow=true;clearTimeout(linger);show(m,true);if(navigator.vibrate)try{navigator.vibrate(8)}catch(_){}},450)};});
document.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){clearTimeout(press.t);press=null}},{passive:true});
document.addEventListener('pointerup',endPress);document.addEventListener('pointercancel',endPress);
// A long-press shows the card; it must not also press the button or follow the pin.
document.addEventListener('click',e=>{const m=markOf(e);if(!m)return;if(swallow){swallow=false;e.preventDefault();e.stopImmediatePropagation();return}if(m.classList.contains('ib'))hide()},true);
document.addEventListener('contextmenu',e=>{if(markOf(e))e.preventDefault()});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!markOf(e))hide()});
addEventListener('scroll',hide,{passive:true});tabs.forEach(t=>t.addEventListener('click',fit));addEventListener('keydown',e=>{if(e.key==='h'||e.key==='H')flip()});
</script></html>`;
}
