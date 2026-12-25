(() => {
const { Sim, Stage, ready, readyInk, T, clamp, rng, shape } = RTS;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const RM = matchMedia('(prefers-reduced-motion:reduce)');
const wFor = a => Math.round(clamp(a, .72, 4) * 560);
const warm = (s, sec) => { for (let i = 0; i < sec * 60; i++) s.step(1 / 60); return s; };

/* ---------- hero: the playable battle ---------- */
{
  const cv = $('#game'), hud = $('#hud'), coins = $('#coins'), msg = $('#gmsg'), hint = $('#hint');
  let sim = null, mine = false, idle = 0;
  const mk = W => { const s = new Sim({ W, auto: !mine, seed: 11 }); s.onover = r => { if (!mine) return; msg.hidden = false; $('#gtitle').textContent = r > 0 ? 'ชนะแล้ว!' : 'ฐานแตกแล้ว'; $('#gtext').textContent = r > 0 ? 'เกมแบบนี้แหละ ที่น้องจะได้ทำเองใน 2 สัปดาห์' : 'ลองส่งค้อนยักษ์ไปยืนหน้า แล้วให้นักธนูยิงจากข้างหลัง'; }; return s; };
  const stage = new Stage(cv, {
    resize(st, a) { const W = wFor(a); if (!sim || Math.abs(sim.W - W) > 40) { sim = mk(W); warm(sim, mine ? .1 : 5); } else sim.W = W; },
    step(dt) { sim.step(dt); if (mine) { idle += dt; if (idle > 45) { mine = false; sim = mk(sim.W); msg.hidden = true; hint.classList.remove('off'); } } },
    draw(ctx, st) { sim.draw(ctx, 3, st.h / 560); const c = Math.floor(sim.coins); if (coins._v !== c) { coins._v = c; coins.textContent = c; $$('[data-buy]', hud).forEach(b => b.classList.toggle('poor', c < T[b.dataset.buy].cost)); } }
  });
  const take = () => { idle = 0; if (mine) return; mine = true; hint.classList.add('off'); sim.auto = false; for (const b of sim.base) b.hp = b.max; sim.over = 0; };
  $$('[data-buy]', hud).forEach(b => b.addEventListener('click', () => { take(); const ok = sim.buy(b.dataset.buy); b.classList.remove('ok', 'no'); void b.offsetWidth; b.classList.add(ok ? 'ok' : 'no'); }));
  $('#again').addEventListener('click', () => { msg.hidden = true; mine = true; idle = 0; sim = mk(sim.W); sim.auto = false; ['knight', 'knight', 'archer'].forEach(x => sim.spawn(x)); });
  const P = e => { const r = cv.getBoundingClientRect(), k = 560 / r.height; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  let d0 = null;
  cv.addEventListener('pointerdown', e => { d0 = [...P(e), e.clientX, e.clientY]; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!d0 || e.pointerType !== 'mouse') return; const p = P(e); if (Math.hypot(e.clientX - d0[2], e.clientY - d0[3]) > 8) { take(); sim.box = [d0[0], d0[1], p[0], p[1]]; } });
  cv.addEventListener('pointerup', e => { if (!d0) return; const p = P(e), far = Math.hypot(e.clientX - d0[2], e.clientY - d0[3]) > 10; if (sim.box) { sim.selectBox(...sim.box); sim.box = null; } else if (!far) { take(); sim.command(p[0], p[1]); } d0 = null; });
  cv.addEventListener('pointercancel', () => { d0 = null; if (sim) sim.box = null; });
  ready.then(() => { sim.bg = {}; stage.paint(); document.documentElement.classList.add('go'); });
  window.__hero = () => sim;
}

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
$$('.sc img,.yb img').forEach(im => { im.onerror = () => im.remove(); if (im.complete && !im.naturalWidth) im.remove(); });

/* hero: three players stacked in one box. The next one starts early underneath, then a hard cut */
{
  const box = $('.stg'), sc = $$('.sc', box), PRE = 4.8, SH = [[0, 31.5, 37], [1, 31.5, 36.3], [2, 11, 16.5], [0, 46.5, 51], [1, 40, 46], [2, 25, 31]];
  const pl = [null, null, null]; let n = 0, seen = true, armed = false, alive = false, late = 0, since = 0;
  const front = i => sc.forEach((b, k) => b.classList.toggle('top', k === i));
  const arm = k => { const [i, a] = SH[k]; if (pl[i]) { pl[i].seekTo(Math.max(0, a - PRE), true); pl[i].playVideo(); } };
  const tick = () => {
    if (!seen || document.hidden) return; const [i, a, z] = SH[n], p = pl[i]; if (!p) return; const t = p.getCurrentTime(), s = p.getPlayerState();
    if (s === 1 && t >= a - .1 && t < z + 9) { if (!alive) { alive = true; } sc[i].classList.add('play'); }
    else if (s !== 1 && s !== 3) { if (++since > 25) { since = 0; if (s === 2) p.playVideo(); else sc[i].classList.add('play'); } }
    const k = (n + 1) % SH.length, [j, b] = SH[k], q = pl[j]; if (!q) { if (t >= z) p.seekTo(a, true); return; }
    if (!armed && s === 1 && t >= z - PRE) { armed = true; late = 0; arm(k); }
    if (armed && t >= z) { const ok = q.getPlayerState() === 1 && q.getCurrentTime() >= b - .5 && q.getCurrentTime() < b + 8; if (ok || ++late > 40) { if (ok) sc[j].classList.add('play'); front(j); p.pauseVideo(); n = k; armed = false; } }
  };
  const slides = () => { let k = 0; setInterval(() => { if (alive || document.hidden) return; k = (k + 1) % 3; front(k); }, 3500); };
  if (RM.matches) { /* poster only */ } else {
    clip($('.yt', sc[0]), sc[0].dataset.v, SH[0][1] - 3.5 | 0, 'คลิปเกม ' + sc[0].dataset.n).then(p => { pl[0] = p; setInterval(tick, 120); return [1, 2].map(i => clip($('.yt', sc[i]), sc[i].dataset.v, SH[i][1] - 3, 'คลิปเกม ' + sc[i].dataset.n).then(q => { q.pauseVideo(); pl[i] = q; })); }).catch(slides);
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; const p = pl[SH[n][0]]; if (seen) p && p.playVideo(); else { pl.forEach(q => q && q.pauseVideo()); armed = false; } }, { threshold: .1 }).observe(box);
  }
  window.__reel = () => ({ n, alive, st: pl.map(p => p && [p.getPlayerState(), +p.getCurrentTime().toFixed(1)]) });
}

/* same foundation: three clips looping side by side */
{
  const tv = $$('.tv'); let made = false, seen = false; const ps = [], run = [];
  if (!RM.matches) new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen && !made) { made = true; tv.forEach((b, i) => clip($('.yt', b), b.dataset.v, +b.dataset.s, 'คลิปเกม').then(p => { ps[i] = p; if (!seen) p.pauseVideo(); }).catch(() => {})); setInterval(() => { if (!seen || document.hidden) return; ps.forEach((p, i) => { const t = p.getCurrentTime(), on = p.getPlayerState() === 1; run[i] = on ? (run[i] || 0) + 1 : 0; if (run[i] > 16) tv[i].classList.add('play'); else if (!on) tv[i].classList.remove('play'); if (t >= +tv[i].dataset.e) { tv[i].classList.remove('play'); run[i] = 0; p.seekTo(+tv[i].dataset.s, true); } }); }, 250); } else ps.forEach(p => seen ? p.playVideo() : p.pauseVideo()); }, { rootMargin: '250px' }).observe($('.tri'));
}

/* ---------- checkpoints: a map with the same battle drawn at six stages ---------- */
{
  const map = $('#map'), road = $('#road'), sp = $$('.sp', map), cv = sp.map(s => $('canvas', s)), sq = $$('#squad img', map), dpr = () => Math.min(devicePixelRatio || 1, 1.6);
  let sim = null, on = false, last = 0, acc = 0, fr = 0, pts = [], stop = [], len = 0, wide = true, vis = new Set(), kx = 1;
  const at = d => { d = clamp(d, 0, len); let i = 1; while (i < pts.length - 1 && pts[i][2] < d) i++; const a = pts[i - 1], b = pts[i], f = (d - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const size = () => {
    const r = map.getBoundingClientRect(), W = r.width, H = r.height; if (!W) return; const was = wide; wide = getComputedStyle($('.stops')).display === 'grid'; if (was !== wide) { mark(wide ? 0 : -1); pos = wide ? -60 : 0; tgt = 0; wait = 0; } const R = sp.map(s => ({ x: s.offsetLeft, y: s.offsetTop, w: s.offsetWidth, h: s.offsetHeight })), raw = [], ext = wide ? Math.ceil((innerWidth - W) / 2) + 24 : 0;
    if (wide) { const y0 = Math.max(R[0].y + R[0].h, R[2].y + R[2].h), y1 = R[1].y, m = (y0 + y1) / 2 + 10; for (let i = 0; i <= 90; i++) { const x = -ext + (W + ext * 2) * i / 90; raw.push([x, m + Math.sin(x / W * Math.PI * 6.5) * 13]); } }
    else for (let i = 0; i <= 120; i++) raw.push([31 + Math.sin(i / 120 * 24) * 5, H * i / 120]);
    len = 0; pts = raw.map((p, i) => { if (i) len += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); return [p[0], p[1], len]; });
    stop = R.map(q => { const c = wide ? q.x + q.w / 2 : q.y + q.h / 2; let b = pts[0]; for (const p of pts) if (Math.abs(p[wide ? 0 : 1] - c) < Math.abs(b[wide ? 0 : 1] - c)) b = p; return b[2]; });
    const k = dpr(); road.style.left = -ext + 'px'; road.style.width = W + ext * 2 + 'px'; road.width = (W + ext * 2) * k; road.height = H * k; const g = road.getContext('2d'); g.scale(k, k); g.translate(ext, 0); const hw = wide ? 44 : 23, up = [], dn = [];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; up.push([p[0] + nx * hw, p[1] + ny * hw]); dn.unshift([p[0] - nx * hw, p[1] - ny * hw]); });
    if (wide) R.forEach((q, i) => { const x = q.x + q.w / 2, y = at(stop[i])[1]; shape(g, i % 2 ? [[x - 26, y + 20], [x + 26, y + 20], [x + 30, q.y + 20], [x - 30, q.y + 20]] : [[x - 30, q.y + q.h - 20], [x + 30, q.y + q.h - 20], [x + 26, y - 20], [x - 26, y - 20]], '#E2C38A', 60 + i, 5); });
    else R.forEach((q, i) => { const y = q.y + q.h / 2; shape(g, [[30, y - 15], [q.x + 14, y - 17], [q.x + 14, y + 17], [30, y + 15]], '#E2C38A', 60 + i, 5); });
    shape(g, [...up, ...dn], '#E2C38A', 31, 6); const q = rng(12); g.fillStyle = '#C9A668'; for (let i = 0; i < len / 9; i++) { const p = at(q() * len); g.fillRect(p[0] + (q() - .5) * hw * (wide ? .4 : 1.3), p[1] + (q() - .5) * hw * (wide ? 1.3 : .4), 3 + q() * 6, 2); }
    if (wide) R.forEach((_, i) => { const p = at(stop[i]); g.fillStyle = '#B98F4E'; g.strokeStyle = '#F8F4EA'; g.lineWidth = 5; g.beginPath(); g.ellipse(p[0], p[1] + 8, 24, 11, 0, 0, 7); g.stroke(); g.fill(); });
    const c = cv[0].getBoundingClientRect(), w = Math.round(cv[0].offsetWidth * k), h = Math.round(cv[0].offsetHeight * k); cv.forEach(x => { if (x.width !== w || x.height !== h) { x.width = w; x.height = h; } }); kx = h / 560; if (sim) sim.W = Math.round(w / kx); walk(0); if (sim) cv.forEach((_, i) => draw(i));
  };
  const draw = i => sim.draw(cv[i].getContext('2d'), i, kx);
  /* squad: walks to a checkpoint, waits, goes on by itself. On phones three hamsters patrol the long road. */
  let pos = -60, tgt = 0, wait = 0, ph = 0;
  const mark = i => sp.forEach((s, k) => s.classList.toggle('on', k === i));
  const put = (im, d, x, mv, k) => { const p = at(d), n = Math.floor((ph * 11 + k * 1.7) * 2) / 2, h = im.offsetHeight, w = im.offsetWidth; im.style.transform = `translate(${(p[0] - w / 2 + (x || 0)).toFixed(1)}px,${(p[1] - h + 14 + (mv ? -Math.abs(Math.sin(n)) * 6 : 0)).toFixed(1)}px) rotate(${(mv ? Math.sin(n) * 6 : 0).toFixed(1)}deg)`; };
  const walk = dt => {
    if (!len) return; ph += dt;
    if (wide) {
      if (wait > 0) { wait -= dt; if (wait <= 0) { tgt++; if (tgt > 6) { tgt = 0; pos = -60; } } }
      else { const goal = tgt > 5 ? len + 170 : stop[tgt], d = goal - pos, st = Math.min(Math.abs(d), 165 * dt); pos += Math.sign(d) * st; if (Math.abs(goal - pos) < .5) { if (tgt > 5) wait = .4; else { wait = 2.6; mark(tgt); } } }
      const mv = wait <= 0; sq.forEach((im, k) => { const d = pos - (2 - k) * 74 + 40; const e = clamp(d, 0, len); put(im, e, d - e, mv, k); });
    } else {
      pos = (pos + dt * 62) % len; sq.forEach((im, k) => { const d = (pos + len + k * len / 3) % len; put(im, d, 0, true, k); });
    }
  };
  sp.forEach((s, i) => s.addEventListener('click', () => { if (wide) { tgt = i; wait = 0; mark(i); } }));
  const loop = now => { if (!on) return; requestAnimationFrame(loop); if (document.hidden) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; if (RM.matches) return; acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 4) { sim.step(1 / 60); acc -= 1 / 60; } if (n >= 4) acc = 0; walk(dt); fr++; cv.forEach((c, i) => { if (wide ? sp[i].classList.contains('on') : vis.has(c) && i % 2 === fr % 2) draw(i); }); };
  const vo = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)), { rootMargin: '40px' }); cv.forEach(c => vo.observe(c));
  size(); new ResizeObserver(size).observe(map); Promise.all([ready, readyInk(), document.fonts ? document.fonts.ready : 0]).then(() => { size(); if (RM.matches) { sim = warm(new Sim({ W: Math.round(cv[0].width / kx), seed: 5 }), 24); size(); if (wide) { pos = stop[0]; walk(0); } } });
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !on) { if (!sim) { sim = warm(new Sim({ W: Math.round(cv[0].width / kx), seed: 5 }), 24); sim.mini = true; size(); } on = true; last = 0; requestAnimationFrame(loop); } else if (!v) on = false; }, { rootMargin: '200px' }).observe(map);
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
