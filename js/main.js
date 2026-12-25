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
  const tick = () => { clearTimeout(tm); if (on && seen) tm = setTimeout(() => { go(cur + 1); tick(); }, 5600); dots.classList.toggle('run', on && seen); };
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
$$('.yb img').forEach(im => { im.onerror = () => im.remove(); if (im.complete && !im.naturalWidth) im.remove(); });

/* hero: a cut list. Each player is woken early behind the visible one, so YouTube's own bars are gone by the time we cut to it */
let heroOn = () => {}; const heroReady = new Promise(ok => heroOn = ok);
{
  const box = $('.stg'), op = $('#opener'), sc = $$('.sc[data-v]', box), LEAD = 5;
  const SH = [[0, 32, 35.4], [1, 32, 35.4], [2, 26, 29.4], [0, 47, 50.4], [1, 42, 45.2], [2, 43, 46.4], [0, 15, 18], [1, 50, 53], [2, 12, 15.4]];
  const pl = [null, null, null], want = [null, null, null], still = [0, 0, 0]; let n = -1, seen = true, fails = 0;
  const top = el => { [...sc, op].forEach(b => b.classList.toggle('top', b === el)); };
  const run = p => p && p.getPlayerState() === 1, good = k => { const [i, a, z] = SH[k], p = pl[i]; if (!run(p) || still[i] < 32) return false; const t = p.getCurrentTime(); return t >= a - .15 && t < z - .8; };
  const wake = (k, wait) => { const [i, a] = SH[k], p = pl[i]; if (!p || want[i] === k) return; want[i] = k; still[i] = 0; p.seekTo(Math.max(0, a - wait), true); p.playVideo(); };
  const tick = () => {
    if (!seen || document.hidden) return; sc.forEach((_, i) => { still[i] = run(pl[i]) ? still[i] + 1 : 0; });
    if (n < 0) { /* our own clip is on: go to the first shot that is ready */
      for (let i = 0; i < 3; i++) if (pl[i] && want[i] === null) wake(i, LEAD); for (let k = 0; k < 3; k++) if (good(k)) { n = k; want.fill(null); want[SH[k][0]] = k; top(sc[SH[k][0]]); heroOn(); op.pause(); return; }
      for (let i = 0; i < 3; i++) if (pl[i] && want[i] !== null && run(pl[i]) && pl[i].getCurrentTime() > SH[want[i]][2]) want[i] = null; return; }
    const [i, , z] = SH[n], p = pl[i], left = run(p) ? z - p.getCurrentTime() : 0; let acc = Math.max(0, left);
    for (let d = 1; d < 3; d++) { const k = (n + d) % SH.length; if (acc <= LEAD) wake(k, Math.max(acc, 3.9)); acc += SH[k][2] - SH[k][1]; }
    if (left <= 0) { let k = -1; for (let d = 1; d < 3; d++) if (good((n + d) % SH.length)) { k = (n + d) % SH.length; break; }
      if (k >= 0) { n = k; fails = 0; top(sc[SH[k][0]]); want[i] = null; if (SH[k][0] !== i && p) p.pauseVideo(); op.pause(); }
      else if (!run(p) || ++fails > 12) { /* nothing ready: never show a still, fall back to our clip */ fails = 0; n = -1; want.fill(null); op.play().catch(() => {}); top(op); } }
  };
  if (RM.matches) op.pause(); else {
    op.play().catch(() => {}); sc.forEach((b, i) => clip($('.yt', b), b.dataset.v, Math.floor(SH[i][1] - LEAD), 'คลิปเกม ' + b.dataset.n).then(p => pl[i] = p).catch(() => {})); setInterval(tick, 100);
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { want.fill(null); if (n < 0) op.play().catch(() => {}); else { n = -1; top(op); op.play().catch(() => {}); } } else { op.pause(); pl.forEach(q => q && q.pauseVideo()); } }, { threshold: .05 }).observe(box);
  }
  window.__reel = () => ({ n, top: box.querySelector('.top').dataset.n || 'opener' });
}

/* same foundation: three clips looping side by side */
{
  const tv = $$('.tv'); let made = false, seen = innerWidth > 860, first = seen; const ps = [], run = [], off = [];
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
  $$('.yb').forEach(b => { b.onclick = () => { const v = b.dataset.yt; $('#dlgt').textContent = b.dataset.n; $('#dlgl').href = 'https://www.youtube.com/watch?v=' + v; const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&rel=0`; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = b.dataset.n; dv.replaceChildren(f); dlg.showModal(); }; });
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
