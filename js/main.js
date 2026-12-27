(() => {
const { Sim, Stage, ready, readyInk, clamp, rng, shape } = RTS;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const RM = matchMedia('(prefers-reduced-motion:reduce)');
const wFor = a => Math.round(clamp(a, .72, 4) * 560);
const warm = (s, sec) => { for (let i = 0; i < sec * 60; i++) s.step(1 / 60); return s; };

ready.then(() => document.documentElement.classList.add('go'));

/* ---------- highlight carousel ---------- */
{
  const tr = $('#hltrack'), sl = $$('.hs', tr), dots = $('#hldots'), pl = $('#hlplay'); let cur = 0, on = !RM.matches, tm = 0, seen = false;
  sl.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'ไฮไลต์ที่ ' + (i + 1)); b.onclick = () => { go(i); stop(); }; dots.append(b); });
  const mark = i => { cur = i; [...dots.children].forEach((b, k) => b.setAttribute('aria-current', k === i)); sl.forEach((s, k) => s.classList.toggle('on', k === i)); };
  const go = i => { i = (i + sl.length) % sl.length; tr.scrollTo({ left: sl[i].offsetLeft - sl[0].offsetLeft, behavior: RM.matches ? 'auto' : 'smooth' }); mark(i); };
  const tick = () => { clearTimeout(tm); if (on && seen) tm = setTimeout(() => { go(cur + 1); tick(); }, 7000); dots.classList.toggle('run', on && seen); };
  const stop = () => { on = false; pl.classList.add('off'); pl.setAttribute('aria-label', 'เล่นอัตโนมัติ'); tick(); };
  pl.onclick = () => { if (on) stop(); else { on = true; pl.classList.remove('off'); pl.setAttribute('aria-label', 'หยุดเล่นอัตโนมัติ'); go(cur + 1); tick(); } };
  pl.classList.toggle('off', !on); let st; tr.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { let b = 0, bd = 1e9; sl.forEach((s, k) => { const d = Math.abs(s.offsetLeft - sl[0].offsetLeft - tr.scrollLeft); if (d < bd) { bd = d; b = k; } }); if (tr.scrollLeft + tr.clientWidth > tr.scrollWidth - 8 && innerWidth > 1700) b = Math.max(b, cur); if (b !== cur) { mark(b); tick(); } }, 110); }, { passive: true });
  tr.addEventListener('pointerdown', () => on && stop()); new IntersectionObserver(e => { seen = e[0].isIntersecting; tick(); }, { threshold: .35 }).observe(tr); mark(0);
  $$('canvas[data-mode]', tr).forEach((cv, i) => { let s; const m = +cv.dataset.mode; new Stage(cv, { resize(st, a) { const W = wFor(a); if (!s || Math.abs(s.W - W) > 40) s = warm(new Sim({ W, seed: 21 + i * 7 }), m === 4 ? 40 : 7); }, step: d => s.step(d), draw: (c, st) => s.draw(c, m, st.h / 560) }); });
}

/* ---------- official clips, streamed from YouTube, muted ---------- */
const YTR = new Promise((ok, no) => { window.onYouTubeIframeAPIReady = () => ok(YT); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s); setTimeout(no, 12000); });
const clip = (el, id, start, title) => YTR.then(Y => new Promise(ok => { const p = new Y.Player(el, { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', videoId: id, playerVars: { autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0, disablekb: 1, iv_load_policy: 3, fs: 0, start, origin: location.origin },
  events: { onReady() { p.mute(); p.getIframe().title = title; p.getIframe().tabIndex = -1; p.playVideo(); ok(p); }, onApiChange() { try { p.setOption('captions', 'track', {}); p.unloadModule('captions'); } catch (e) {} } } }); }));
const PHONE = innerWidth <= 860; let hlOn = () => {}; const hlReady = new Promise(ok => hlOn = ok);
$$('.yb img').forEach(im => { im.onerror = () => im.remove(); if (im.complete && !im.naturalWidth) im.remove(); });

/* hero: a cut list across famous games. A few players take turns: while one is on screen the others load the next shots
   behind it and roll early, so YouTube's own bars are gone by the time we cut */
let heroOn = () => {}; const heroReady = new Promise(ok => heroOn = ok);
{
  const box = $('.stg'), op = $('#opener'), sc = $$('.sc[data-k]', box), GS = 'LzSdDHq8Lr8', TFT = 'liNLLx874g4', LC = 'ZNR_pzTNAQk', MC = 'MmB9b5njVbA';
  const SH = [[GS, 32], [TFT, 32], ['uHGShqcAHlQ', 49.5], [LC, 26], [MC, 32], ['wGQHQc_3ycE', 33.6], ['IhhjcB2ZjIM', 21.5], ['lMdsrZ1otlA', 13.8], [GS, 47], ['6XGeJwsUP9c', 18.6], [TFT, 42], ['ot7uXNQskhs', 46], [LC, 43], ['Bz8l935Bv0Y', 48.6], ['sc4_dXjkCl8', 38.6], [MC, 37]], LEN = 3.2;
  const OWN = {}; $$('.yb').forEach(b => OWN[b.dataset.yt] = `${b.dataset.n} © ${b.dataset.o}`); OWN.sc4_dXjkCl8 = OWN.rTNfgIAi3pY; OWN[GS] = 'Golden Spatula © Riot Games'; const cr = $('#cr'), MINE = cr.textContent;
  const T0 = performance.now(), slots = [], bad = new Set(); let n = -1, cur = null, seen = true, hold = 0;
  const top = el => { [...sc, op].forEach(b => b.classList.toggle('top', b === el)); cr.textContent = el === op || n < 0 ? MINE : OWN[SH[n][0]]; };
  const nx = (k, d) => { let c = 0; for (let q = 0; q < SH.length * 2; q++) { k = (k + 1) % SH.length; if (!bad.has(SH[k][0]) && ++c === d) return k; } return 0; };
  const run = s => s.p.getPlayerState() === 1, good = s => { if (s.k === null || !run(s) || s.still < 33) return false; const t = s.p.getCurrentTime() - SH[s.k][1]; return t > -1.6 && t < LEN - .7; };
  const wake = (s, k, eta) => { s.k = k; s.still = 0; s.age = 0; const at = Math.max(0, SH[k][1] - Math.max(eta, 4.4) + 1.1); if (s.v === SH[k][0]) { s.p.seekTo(at, true); s.p.playVideo(); } else { s.v = SH[k][0]; s.p.loadVideoById({ videoId: s.v, startSeconds: at }); } };
  const drop = s => { s.k = null; s.p.pauseVideo(); };
  const cut = s => { const old = cur; cur = s; n = s.k; hold = 0; top(s.el); op.pause(); if (old && old !== s) drop(old); slots.forEach(q => { if (q !== s && q.k !== null && ![1, 2, 3].some(d => nx(n, d) === q.k)) drop(q); }); heroOn(); };
  const tick = () => {
    if (!seen || document.hidden || !slots.length) return;
    for (const s of slots) { s.still = run(s) ? s.still + 1 : 0; if (s !== cur && s.k !== null) { s.age++; if (s.age > 130 || run(s) && s.p.getCurrentTime() > SH[s.k][1] + LEN) s.k = null; } }
    const left = cur ? (run(cur) ? SH[n][1] + LEN - cur.p.getCurrentTime() : 0) : 0; let eta = Math.max(0, left);
    for (let d = 1; d < slots.length + (cur ? 0 : 1); d++) { const k = nx(n, d); if (!slots.some(s => s.k === k)) { const f = slots.find(s => s !== cur && s.k === null); if (f) wake(f, k, cur ? eta : 4.4); } eta += LEN; }
    if (left > 0) return;
    if (n < 0 && performance.now() - T0 < 7600) return; // the first picture is a student's game: let it play through once
    for (let d = 1; d <= 3; d++) { const s = slots.find(q => q !== cur && q.k === nx(n, d)); if (s && good(s)) return cut(s); }
    if (cur && ++hold > 30) { const s = cur; cur = null; drop(s); hold = 0; op.play().catch(() => {}); top(op); }
  };
  if (RM.matches) op.pause(); else {
    op.play().catch(() => {}); const start = () => sc.slice(0, PHONE ? 3 : 4).forEach((b, i) => clip($('.yt', b), SH[i][0], Math.floor(SH[i][1] - 4), 'คลิปเกมจากช่องทางการ').then(p => { const s = { p, el: b, k: null, v: SH[i][0], still: 0, age: 0 }; p.addEventListener('onError', () => { bad.add(s.v); s.k = null; s.v = ''; }); slots.push(s); }).catch(() => {}));
    // phones: the highlight clips get the connection first, the student's game is already playing up here
    if (PHONE) Promise.race([hlReady, new Promise(ok => setTimeout(ok, 9000))]).then(() => { const w = setInterval(() => { if (seen && !document.hidden) { clearInterval(w); start(); } }, 300); }); else start();
    setInterval(tick, 100);
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { if (!cur || !run(cur)) { if (cur) cur.k = null; cur = null; top(op); op.play().catch(() => {}); } } else { op.pause(); slots.forEach(s => { s.k = null; s.p.pauseVideo(); }); cur = null; top(op); } }, { threshold: .05 }).observe(box);
  }
  window.__reel = () => ({ n, on: cur ? SH[n][0] : 'opener', bad: [...bad] });
}

/* highlight clips: loaded first of all, in slide order, and shown the moment they move.
   Phones roll only the slide on screen and the next one; the others wait, already buffered */
if (!RM.matches) {
  const tr = $('#hltrack'), hs = $$('.hs', tr), L = $$('.hv', tr).map(b => ({ b, i: hs.indexOf(b.closest('.hs')), s: +b.dataset.s, e: +b.dataset.e, p: null, run: 0, off: 0, primed: false })); let go = false;
  const load = () => { if (go) return; go = true; L.forEach((q, i) => setTimeout(() => clip($('.yt', q.b), q.b.dataset.v, q.s, 'คลิปเกม').then(p => { q.p = p; p.addEventListener('onError', () => { q.p = null; q.primed = true; q.b.classList.remove('play'); }); }).catch(() => {}), PHONE ? i * 900 : 1200 + i * 350)); $$('video[data-src]', tr).forEach(v => setTimeout(() => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } }, 6000)); };
  load();
  setInterval(() => { if (document.hidden) return; const past = tr.getBoundingClientRect().bottom < -900, cur = hs.findIndex(h => h.classList.contains('on'));
    if (L[0].primed && L[1].primed) hlOn();
    for (const q of L) { if (!q.p) continue; const st = q.p.getPlayerState(), near = !PHONE || q.i === cur || q.i === (cur + 1) % hs.length;
      if (past || !near && q.primed) { q.run = 0; q.b.classList.remove('play'); if (st === 1 || st === 3) q.p.pauseVideo(); continue; }
      if (st === 1) { q.off = 0; if (++q.run > 2) { q.primed = true; q.b.classList.add('play'); } if (q.p.getCurrentTime() >= q.e) q.p.seekTo(q.s, true); }
      else if (st === 3) q.off = 0; else { q.run = 0; q.b.classList.remove('play'); if (++q.off % 16 === 0) q.p.loadVideoById({ videoId: q.b.dataset.v, startSeconds: q.s }); else q.p.playVideo(); } } }, 250);
}

/* same foundation: three clips looping side by side */
{
  const tv = $$('.tri .tv'); let made = false, seen = innerWidth > 860, first = seen; const ps = [], run = [], off = [];
  const make = () => { if (made) return; made = true; tv.forEach((b, i) => clip($('.yt', b), b.dataset.v, +b.dataset.s, 'คลิปเกม').then(p => { ps[i] = p; if (!seen) setTimeout(() => !seen && p.pauseVideo(), 1500); }).catch(() => {}));
    setInterval(() => { if (!seen || document.hidden) return; ps.forEach((p, i) => { const t = p.getCurrentTime(), on = p.getPlayerState() === 1; run[i] = on ? (run[i] || 0) + 1 : 0; if (run[i] > 14) tv[i].classList.add('play'); else if (!on) { tv[i].classList.remove('play'); off[i] = (off[i] || 0) + 1; if (off[i] % 14 === 0) p.loadVideoById({ videoId: tv[i].dataset.v, startSeconds: +tv[i].dataset.s }); else if (p.getPlayerState() !== 3) p.playVideo(); } if (on) off[i] = 0; if (t >= +tv[i].dataset.e) { tv[i].classList.remove('play'); run[i] = 0; p.seekTo(+tv[i].dataset.s, true); } }); }, 250); };
  if (!RM.matches) { if (first) Promise.race([heroReady, new Promise(r => setTimeout(r, 9000))]).then(() => setTimeout(make, 1500)); new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (first && !v) return; first = false; seen = v; if (seen) make(); ps.forEach(p => seen ? p.playVideo() : p.pauseVideo()); }, { rootMargin: innerWidth > 860 ? '1900px 0px' : '1300px 0px' }).observe($('.tri')); }
}

/* ---------- checkpoints: a map with the same battle drawn at six stages ---------- */
{
  const map = $('#map'), road = $('#road'), sp = $$('.sp', map), cv = sp.map(s => $('canvas', s)), sq = $$('#squad img', map), dpr = () => Math.min(devicePixelRatio || 1, 1.6);
  let sim = null, on = false, last = 0, acc = 0, fr = 0, pts = [], stop = [], len = 0, wide = true, vis = new Set(); const ks = [], WW = () => Math.round(cv[0].width / ks[0]);
  const at = d => { d = clamp(d, 0, len); let i = 1; while (i < pts.length - 1 && pts[i][2] < d) i++; const a = pts[i - 1], b = pts[i], f = (d - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const size = () => {
    const r = map.getBoundingClientRect(), W = r.width, H = r.height; if (!W) return; const was = wide; wide = getComputedStyle($('.stops')).display === 'grid'; if (was !== wide) { mark(wide ? 0 : -1); pos = wide ? -60 : 0; tgt = 0; wait = 0; } const R = sp.map(s => ({ x: s.offsetLeft, y: s.offsetTop, w: s.offsetWidth, h: s.offsetHeight })), raw = [], ext = wide ? Math.ceil((innerWidth - W) / 2) + 24 : 0;
    if (wide) { const y0 = Math.max(R[0].y + R[0].h, R[2].y + R[2].h), y1 = R[1].y, m = (y0 + y1) / 2 + 10; for (let i = 0; i <= 90; i++) { const x = -ext + (W + ext * 2) * i / 90; raw.push([x, m + Math.sin(x / W * Math.PI * 6.5) * 9]); } }
    else for (let i = 0; i <= 120; i++) raw.push([31 + Math.sin(i / 120 * 24) * 5, H * i / 120]);
    len = 0; pts = raw.map((p, i) => { if (i) len += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); return [p[0], p[1], len]; });
    stop = R.map(q => { const c = wide ? q.x + q.w / 2 : q.y + q.h / 2; let b = pts[0]; for (const p of pts) if (Math.abs(p[wide ? 0 : 1] - c) < Math.abs(b[wide ? 0 : 1] - c)) b = p; return b[2]; });
    const k = dpr(); road.style.left = -ext + 'px'; road.style.width = W + ext * 2 + 'px'; road.width = (W + ext * 2) * k; road.height = H * k; const g = road.getContext('2d'); g.scale(k, k); g.translate(ext, 0); const hw = wide ? W * .034 : 23, up = [], dn = [];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; up.push([p[0] + nx * hw, p[1] + ny * hw]); dn.unshift([p[0] - nx * hw, p[1] - ny * hw]); });
    if (wide) R.forEach((q, i) => { const x = q.x + q.w / 2, y = at(stop[i])[1]; shape(g, i % 2 ? [[x - 20, y + 20], [x + 20, y + 20], [x + 23, q.y + 20], [x - 23, q.y + 20]] : [[x - 23, q.y + q.h - 20], [x + 23, q.y + q.h - 20], [x + 20, y - 20], [x - 20, y - 20]], '#E2C38A', 60 + i, 5); });
    else R.forEach((q, i) => { const y = q.y + q.h / 2; shape(g, [[30, y - 15], [q.x + 14, y - 17], [q.x + 14, y + 17], [30, y + 15]], '#E2C38A', 60 + i, 5); });
    shape(g, [...up, ...dn], '#E2C38A', 31, 6); const q = rng(12); g.fillStyle = '#C9A668'; for (let i = 0; i < len / 9; i++) { const p = at(q() * len); g.fillRect(p[0] + (q() - .5) * hw * (wide ? .4 : 1.3), p[1] + (q() - .5) * hw * (wide ? 1.3 : .4), 3 + q() * 6, 2); }
    if (wide) R.forEach((_, i) => { const p = at(stop[i]); g.fillStyle = '#6E4E19'; g.font = `700 ${clamp(W * .0165, 15, 20)}px ${RTS.FONT}`; g.textAlign = 'center'; g.fillText($('small', sp[i]).textContent, p[0], p[1] + 7); });
    cv.forEach((x, i) => { const w = Math.round(x.offsetWidth * k), h = Math.round(x.offsetHeight * k); if (x.width !== w || x.height !== h) { x.width = w; x.height = h; } ks[i] = h / 560; }); if (sim) { sim.W = WW(); sim.bg = {}; } walk(0); if (sim) cv.forEach((_, i) => draw(i));
  };
  const draw = i => sim.draw(cv[i].getContext('2d'), i, ks[i]);
  /* squad: walks to a checkpoint, waits, goes on by itself. On phones three hamsters patrol the long road. */
  let pos = -60, tgt = 0, wait = 0, ph = 0;
  const mark = i => sp.forEach((s, k) => s.classList.toggle('on', k === i));
  const put = (im, d, x, mv, k) => { const p = at(d), n = Math.floor((ph * 11 + k * 1.7) * 2) / 2, h = im.offsetHeight, w = im.offsetWidth; im.style.transform = `translate(${(p[0] - w / 2 + (x || 0)).toFixed(1)}px,${(p[1] - h + (wide ? 26 : 14) + (mv ? -Math.abs(Math.sin(n)) * 6 : 0)).toFixed(1)}px) rotate(${(mv ? Math.sin(n) * 6 : 0).toFixed(1)}deg)`; };
  const walk = dt => {
    if (!len) return; ph += dt;
    if (wide) {
      if (wait > 0) { wait -= dt; if (wait <= 0) { tgt++; if (tgt > 6) { tgt = 0; pos = -60; } } }
      else { const goal = tgt > 5 ? len + 170 : stop[tgt], d = goal - pos, st = Math.min(Math.abs(d), 165 * dt); pos += Math.sign(d) * st; if (Math.abs(goal - pos) < .5) { if (tgt > 5) wait = .4; else { wait = 2.6; mark(tgt); } } }
      const mv = wait <= 0; sq.forEach((im, k) => { const d = pos - (2 - k) * sq[0].offsetHeight * .8 + 40; const e = clamp(d, 0, len); put(im, e, d - e, mv, k); });
    } else {
      pos = (pos + dt * 62) % len; sq.forEach((im, k) => { const d = (pos + len + k * len / 3) % len; put(im, d, 0, true, k); });
    }
  };
  sp.forEach((s, i) => s.addEventListener('click', () => { if (wide) { tgt = i; wait = 0; mark(i); } }));
  const loop = now => { if (!on) return; requestAnimationFrame(loop); if (document.hidden) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; if (RM.matches) return; acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 4) { sim.step(1 / 60); acc -= 1 / 60; } if (n >= 4) acc = 0; walk(dt); fr++; cv.forEach((c, i) => { if (wide ? sp[i].classList.contains('on') : vis.has(c) && i % 2 === fr % 2) draw(i); }); };
  const vo = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)), { rootMargin: '40px' }); cv.forEach(c => vo.observe(c));
  size(); new ResizeObserver(size).observe(map); Promise.all([ready, readyInk(), document.fonts ? document.fonts.ready : 0]).then(() => { size(); if (RM.matches) { sim = warm(new Sim({ W: WW(), seed: 5 }), 24); size(); if (wide) { pos = stop[0]; walk(0); } } });
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !on) { if (!sim) { sim = warm(new Sim({ W: WW(), seed: 5 }), 24); sim.mini = true; size(); } on = true; last = 0; requestAnimationFrame(loop); } else if (!v) on = false; }, { rootMargin: '200px' }).observe(map);
  window.__map = () => ({ pos, tgt, wide, len, stop });
}

/* ---------- why RTS: official trailers, tap to watch ---------- */
{
  const dlg = $('#dlg'), dv = $('.dv', dlg);
  $$('.yb').forEach(b => { b.onclick = () => { const v = b.dataset.yt; $('#dlgt').textContent = `${b.dataset.n} © ${b.dataset.o}`; $('#dlgl').href = 'https://www.youtube.com/watch?v=' + v; const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&rel=0`; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = b.dataset.n; dv.replaceChildren(f); dlg.showModal(); }; });
  dlg.addEventListener('close', () => dv.replaceChildren()); $('#dlgx').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const c = $('.cov'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { c.classList.add('in'); setTimeout(() => c.classList.add('set'), 1300); o.disconnect(); } }, { threshold: .25 }).observe(c);
}

/* ---------- clips play only while on screen ---------- */
{
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!RM.matches) v.play().catch(() => {}); } else if (v.src) v.pause(); }), { rootMargin: '80px', threshold: .15 });
  $$('video[data-src]').forEach(v => io.observe(v));
}

/* ---------- heading reveals, header button ---------- */
{
  const top = $('#topCta'), hero = $('#hero'), reg = $('#ready'); let q = false;
  const f = () => { q = false; top.classList.toggle('away', scrollY < hero.offsetHeight * .7 || reg.getBoundingClientRect().top < innerHeight * .7); };
  const rq = () => { if (!q) { q = true; requestAnimationFrame(f); } }; addEventListener('scroll', rq, { passive: true }); addEventListener('resize', rq); f();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 }); $$('.rv').forEach(e => io.observe(e));
  const ar = new IntersectionObserver(e => $$('#army>div,#army img').forEach(x => x.style.animationPlayState = e[0].isIntersecting ? '' : 'paused')); ar.observe($('#army'));
}
})();
