#!/usr/bin/env node
// Copyright (c) 2026 Gimongo LLC
// SPDX-License-Identifier: MIT
// Press Check heat map: where a page reads as generated.
// Warm red pools over copy and styling that carry the usual signs of AI defaults:
// stock phrasing, contrast framing, emoji labels, gradient text, purple glows, frosted cards,
// eyebrow labels, icon-in-a-circle feature grids. Cool areas are left clean.
//
// Usage: node heatmap.cjs <url> [out-dir] [--phone | --desktop] [--max-height 6000] [--label "name shown on the review"]
// Writes, per width: <name>-<width>.png (page with heat), and one review.html that layers
// the heat over the page with numbered, clickable notes. Also findings.json.
// Needs Playwright. Read-only: it only loads the page.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const url = args.find((a) => /^(https?|file):\/\//.test(a));
if (!url) { console.error('Usage: node heatmap.cjs <url> [out-dir] [--phone|--desktop] [--max-height 6000]'); process.exit(1); }
const flagVal = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const flagArgs = new Set(['--max-height', '--label'].map(flagVal).filter(Boolean));
const outDir = args.find((a) => !a.startsWith('-') && a !== url && !flagArgs.has(a)) || 'press-check-heat';
const label = flagVal('--label') || url; // What the review page names as its source.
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

// Paints heat into a canvas inside a blank page, then screenshots page + heat as one image.
function paint({ shot, w, h, findings, pins }) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body{margin:0;background:#fff}#s{display:block;width:${w}px}canvas{position:absolute;left:0;top:0}.pin{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#b3261e;color:#fff;font:600 12px/22px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}</style>
<img id="s" src="${shot}"><canvas id="c" width="${w}" height="${h}"></canvas>
${pins ? findings.map((f, i) => `<div class="pin" style="left:${Math.max(12, f.x - 15)}px;top:${Math.max(12, f.y - 4)}px">${i + 1}</div>`).join('') : ''}
<script>${heatScript}; heat(document.getElementById('c'), ${JSON.stringify(findings)});</script>`;
}
const heatScript = `function heat(cv, fs){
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
  cv.getContext('2d').putImageData(dst,0,0);}`;

const level = (score) => (score >= 14 ? 'Reads as generated' : score >= 6 ? 'Some generated tells' : 'Reads as made');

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
    const h = Math.min(height, maxH);
    const shot = 'data:image/jpeg;base64,' + (await page.screenshot({ fullPage: true, type: 'jpeg', quality: 78, clip: { x: 0, y: 0, width, height: h } })).toString('base64');
    const kept = findings.filter((f) => f.y < h).sort((a, b) => a.y - b.y || b.weight - a.weight);
    // Paint in a plain desktop context at 2x so the image is exactly the page's width, and sharp.
    const paintCtx = await browser.newContext({ viewport: { width, height: Math.min(h, 900) }, deviceScaleFactor: 2 });
    const p2 = await paintCtx.newPage();
    await p2.setContent(paint({ shot, w: width, h, findings: kept, pins: true }), { waitUntil: 'load' });
    const png = path.join(outDir, `${name}-${width}.png`);
    await p2.screenshot({ path: png, fullPage: true });
    const score = kept.reduce((s, f) => s + f.weight, 0);
    views.push({ width, h, shot, findings: kept, score, title });
    console.log(`${width}px  ${level(score)} (heat ${score})  ${kept.length} spot(s)  → ${png}`);
    for (const [i, f] of kept.entries()) console.log(`  ${i + 1}. [${f.kind}] ${f.rule}${f.text ? ` · “${f.text.slice(0, 60)}”` : ''}`);
    await paintCtx.close();
    await ctx.close();
  }
  await browser.close();

  fs.writeFileSync(path.join(outDir, 'findings.json'), JSON.stringify({ url, takenAt: new Date().toISOString(), views: views.map(({ shot, ...v }) => ({ ...v, level: level(v.score) })) }, null, 2));
  fs.writeFileSync(path.join(outDir, 'review.html'), review(views, label));
  console.log(`Review layer: ${path.join(outDir, 'review.html')}`);
})().catch((e) => { console.error(e); process.exit(1); });

// One self-contained page: the page as shot, heat on top, numbered notes beside it. Toggle heat with H.
function review(views, src) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tab = (v, i) => `<button role="tab" aria-selected="${i === 0}" data-i="${i}">${v.width < 600 ? 'Phone' : 'Desktop'} · ${esc(level(v.score))}</button>`;
  const sheet = (v, i) => `<section class="view" data-i="${i}" ${i ? 'hidden' : ''}>
  <div class="frame" style="width:${v.width}px"><img src="${v.shot}" width="${v.width}" height="${v.h}" alt="The page as reviewed"><canvas width="${v.width}" height="${v.h}" data-f='${esc(JSON.stringify(v.findings))}'></canvas>
  ${v.findings.map((f, n) => `<a class="pin w${f.weight}" href="#n${i}-${n}" style="left:${Math.max(12, f.x - 15)}px;top:${Math.max(12, f.y - 4)}px" aria-label="Note ${n + 1}">${n + 1}</a>`).join('')}</div>
  <ol class="notes">${v.findings.map((f, n) => `<li id="n${i}-${n}" class="w${f.weight}"><b>${esc(f.rule)}</b> <span class="k">${f.kind}</span><p>${esc(f.note)}</p>${f.text ? `<q>${esc(f.text)}</q>` : ''}</li>`).join('') || '<li class="clear">No generated tells found at this width.</li>'}</ol></section>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Press Check heat map</title>
<style>
:root{--ground:#f5f5f2;--ink:#12207f;--muted:#5b6399;--hot:#b3261e;--warm:#e3602c;--amber:#f0a43a;--rule:rgba(18,32,127,.14)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--ground:#0c1024;--ink:#e3e6ff;--muted:#a4acd8;--rule:rgba(227,230,255,.16)}}
:root[data-theme=dark]{--ground:#0c1024;--ink:#e3e6ff;--muted:#a4acd8;--rule:rgba(227,230,255,.16)}
*{box-sizing:border-box}body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.5 system-ui,-apple-system,sans-serif}
header{padding:20px 16px 8px;max-width:1500px;margin:auto}.src{font-size:.85rem;overflow-wrap:anywhere;margin-bottom:6px!important}h1{font:500 1.6rem/1.1 Georgia,serif;margin:0 0 4px}header p{margin:0;color:var(--muted)}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.tabs button,.toggle{font:inherit;font-size:.9rem;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--rule);background:none;color:inherit;cursor:pointer}.tabs [aria-selected=true]{border-color:var(--hot);color:var(--hot)}
.view{display:flex;gap:28px;align-items:flex-start;padding:16px;max-width:1500px;margin:auto}.frame{position:relative;flex:none;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px var(--rule)}.frame img{display:block}.frame canvas{position:absolute;inset:0;pointer-events:none;transition:opacity .2s}.cold canvas{opacity:0}.cold .pin{opacity:.25}
.pin{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:var(--hot);color:#fff;font:600 12px/24px system-ui;text-align:center;text-decoration:none;box-shadow:0 0 0 2px #fff}.pin.w1{background:var(--warm)}
.notes{position:sticky;top:12px;flex:1;min-width:260px;max-height:calc(100vh - 24px);overflow:auto;margin:0;padding:0 0 0 1.6em}.notes li{padding:10px 0;border-top:1px solid var(--rule)}.notes li::marker{color:var(--hot);font-weight:600}.notes .w1::marker{color:var(--warm)}.notes p{margin:2px 0}.notes q{display:block;color:var(--muted);font-size:.9rem}.k{font-size:.75rem;color:var(--muted)}.notes li:target{background:color-mix(in srgb,var(--amber) 14%,transparent)}
@media (max-width:900px){.view{display:block}.notes{position:static;max-height:none;margin-top:16px}}
</style>
<header><h1>Where this page reads as generated</h1><p class="src">${esc(src)}</p><p>Warm red pools over copy and styling that carry the signs of AI defaults. Numbers match the notes. Press H to hide the heat.</p>
<div class="tabs" role="tablist">${views.map(tab).join('')}<button class="toggle" type="button" aria-pressed="false">Hide heat</button></div></header>
${views.map(sheet).join('')}
<script>${heatScript};
document.querySelectorAll('.frame canvas').forEach(c=>heat(c,JSON.parse(c.dataset.f)));
const views=[...document.querySelectorAll('.view')],tabs=[...document.querySelectorAll('[role=tab]')];
tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-selected',x===t));views.forEach(v=>v.hidden=v.dataset.i!==t.dataset.i)});
const tg=document.querySelector('.toggle');const flip=()=>{const on=tg.getAttribute('aria-pressed')!=='true';tg.setAttribute('aria-pressed',on);tg.textContent=on?'Show heat':'Hide heat';document.querySelectorAll('.frame').forEach(f=>f.classList.toggle('cold',on))};
tg.onclick=flip;
// Fit wide shots beside the notes; the pins scale with the frame.
const fit=()=>views.forEach(v=>{const f=v.querySelector('.frame'),w=+f.style.width.replace('px',''),narrow=innerWidth<=900,avail=v.clientWidth-32-(narrow?0:328);f.style.zoom=Math.min(1,Math.max(.3,avail/w));});
fit();addEventListener('resize',fit);tabs.forEach(t=>t.addEventListener('click',fit));addEventListener('keydown',e=>{if(e.key==='h'||e.key==='H')flip()});
</script></html>`;
}
