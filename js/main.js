(() => {
const { Sim, Stage, ready, readyInk, T, clamp, rng, shape } = RTS;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const RM = matchMedia('(prefers-reduced-motion:reduce)');
const wFor = a => Math.round(clamp(a, .72, 4) * 560);
const warm = (s, sec) => { for (let i = 0; i < sec * 60; i++) s.step(1 / 60); return s; };

/* ---------- hero: the playable battle ---------- */
{
  const cv = $('#game'), hud = $('#hud'), coins = $('#coins'), msg = $('#gmsg'), hint = $('#hint'), ult = $('#ult'), cdn = $('.cdn', ult);
  let sim = null, mine = false, idle = 0, over = false, t0 = 0, slow = 0; const dims = a => a < 1.25 ? [Math.round(clamp(a, .72, 4) * 560), 560] : [Math.round(Math.min(a, 4) * 480), 480];
  const mk = ([W, H]) => { const s = new Sim({ W, H, auto: !mine, seed: 11, hero: 1 }); s.onover = r => { slow = 1.1; if (!mine) return; for (let i = 0; i < 70; i++) s.bit(W * s.R(), H * .3 * s.R(), ['#FF6B00', '#FFE27A', '#F8F4EA', '#2E77B5'][i % 4], 240); const n = Math.round(s.t - t0); setTimeout(() => { if (!mine || !s.over) return; msg.hidden = false; $('#gtitle').textContent = r > 0 ? 'ชนะแล้ว!' : 'ฐานแตกแล้ว'; $('#gtext').textContent = r > 0 ? `พังหอปีศาจใน ${Math.floor(n / 60) ? Math.floor(n / 60) + ' นาที ' : ''}${n % 60} วินาที เกมแบบนี้แหละที่น้องจะได้ทำเอง` : 'ลองส่งค้อนยักษ์ไปยืนหน้า แล้วใช้ฝนธนูตอนปีศาจรวมกลุ่ม'; }, 1300); }; return s; };

  /* before anyone plays, a cursor shows how: drag over the hamsters, then send them */
  const G = { t: 0, a: null, on: false }, ghost = dt => {
    if (over || mine || !sim) { if (G.on) { sim.box = null; G.on = false; } return; } G.t += dt; const own = sim.units.filter(u => !u.side && u.hp > 0), touch = sim.W < 760;
    if (G.t < 1.2 || own.length < 3 || sim.over) { G.on = false; if (own.length < 3) G.t = 0; return; }
    if (!G.on) { G.on = true; const f = own.slice().sort((a, b) => a.x - b.x).slice(0, 6), x = f.map(u => u.x), y = f.map(u => u.y); G.a = [Math.min(...x) - 46, Math.min(...y) - 96, Math.max(...x) + 46, Math.max(...y) + 18]; const e = sim.units.filter(u => u.side && u.hp > 0).sort((a, b) => a.x - b.x)[0]; G.b = e ? [clamp(e.x, 60, sim.W - 130), clamp(e.y, 100, sim.H - 50)] : [sim.W * .6, sim.H * .5]; G.sel = G.cmd = 0; G.t = 1.2; if (touch) G.t = 2.6; G.p = touch ? G.b : [G.a[0], G.a[1]]; }
    const s = G.t - 1.2, E = v => v * v * (3 - 2 * v);
    if (s < .5) G.p = [G.a[0], G.a[1]]; else if (s < 1.4) { const k = E((s - .5) / .9); G.p = [G.a[0] + (G.a[2] - G.a[0]) * k, G.a[1] + (G.a[3] - G.a[1]) * k]; sim.box = [G.a[0], G.a[1], ...G.p]; }
    else { if (!G.sel) { G.sel = 1; if (!touch) sim.selectBox(...G.a); sim.box = null; } if (s < 2.5) { const k = E(clamp((s - 1.55) / .8)), o = touch ? G.b : [G.a[2], G.a[3]]; G.p = [o[0] + (G.b[0] - o[0]) * k, o[1] + (G.b[1] - o[1]) * k]; } else { if (!G.cmd) { G.cmd = 1; sim.command(...G.b); } if (s > 3.9) { G.on = false; G.t = -2.2; sim.units.forEach(u => u.sel = 0); } } }
  };
  const cursor = (c, k) => { if (!G.on || mine) return; const s = G.t - 1.2, dn = s > .4 && s < 1.4 || s > 2.4 && s < 2.7, tx = s < 1.5 && sim.W >= 760 ? 'ลากคลุมหนู' : 'คลิกสั่งไปตี', small = sim.W < 760; c.save(); c.scale(k, k); c.translate(G.p[0], G.p[1]); const z = dn ? .86 : 1; c.save(); c.scale(z * 1.25, z * 1.25); c.beginPath(); [[0, 0], [0, 27], [6.5, 21], [11, 31], [16, 29], [11.5, 19], [20, 19]].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.lineJoin = 'round'; c.shadowColor = '#0007'; c.shadowBlur = 6; c.shadowOffsetY = 4; c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.shadowColor = '#0000'; c.fillStyle = '#1A1A1A'; c.fill(); c.restore();
    const f = small ? 19 : 18, label = small ? 'แตะสั่งไปตี' : tx; c.font = `700 ${f}px ${RTS.FONT}`; const w = c.measureText(label).width + 22, flip = G.p[0] + 40 + w > sim.W; c.fillStyle = '#FF6B00'; c.fillRect(flip ? -w - 12 : 32, 14, w, f * 1.75); c.fillStyle = '#1A1A1A'; c.fillText(label, (flip ? -w - 12 : 32) + 11, 14 + f * 1.22); c.restore(); };

  const stage = new Stage(cv, {
    resize(st, a) { const d = dims(a); if (!sim || Math.abs(sim.W - d[0]) > 40 || sim.H !== d[1]) { const was = mine; mine = false; sim = mk(d); warm(sim, 6); if (was) { hint.classList.remove('off'); msg.hidden = true; } } else sim.W = d[0]; },
    step(dt) { if (slow > 0) { slow -= dt; dt *= .3; } sim.step(dt); ghost(dt); if (mine) { idle += dt; if (idle > 60) { mine = false; sim = mk([sim.W, sim.H]); warm(sim, 5); msg.hidden = true; hint.classList.remove('off'); } } },
    draw(ctx, st) { const k = st.h / sim.H; sim.draw(ctx, 5, k); cursor(ctx, k); const c = Math.floor(sim.coins); if (coins._v !== c) { coins._v = c; coins.textContent = c; $$('[data-buy]', hud).forEach(b => b.classList.toggle('poor', c < T[b.dataset.buy].cost)); }
      const cd = clamp(1 - (sim.t - sim.rainT) / 12); if (ult._v !== cd) { ult._v = cd; cdn.style.transform = `scaleY(${cd.toFixed(3)})`; ult.classList.toggle('ready', cd === 0 && mine); } }
  });
  const take = () => { idle = 0; if (mine) return; if (sim.over) { mine = true; sim = mk([sim.W, sim.H]); ['knight', 'knight', 'archer'].forEach(x => sim.spawn(x)); } mine = true; G.on = false; hint.classList.add('off'); sim.auto = false; sim.box = null; for (const b of sim.base) b.hp = b.max; sim.units.forEach(u => { u.sel = 0; u.cmd = null; }); sim.wave = 0; sim.bossed = 0; sim.nextWave = sim.t + 3; sim.coins = 120; sim.rainT = -99; t0 = sim.t; };
  const pulse = (b, ok) => { b.classList.remove('ok', 'no'); void b.offsetWidth; b.classList.add(ok ? 'ok' : 'no'); };
  const buy = b => { take(); pulse(b, sim.buy(b.dataset.buy)); }, rain = () => { take(); pulse(ult, sim.volley()); };
  $$('[data-buy]', hud).forEach(b => b.addEventListener('click', () => buy(b))); ult.addEventListener('click', rain);
  addEventListener('keydown', e => { if (!mine || !stage.on || e.ctrlKey || e.metaKey || e.altKey) return; const b = $$('[data-buy]', hud)[+e.key - 1]; if (b) buy(b); else if (e.key === '4') rain(); });
  $('#again').addEventListener('click', () => { msg.hidden = true; mine = true; idle = 0; slow = 0; sim = mk([sim.W, sim.H]); sim.coins = 120; t0 = 0; ['knight', 'knight', 'archer'].forEach(x => sim.spawn(x)); });
  const P = e => { const r = cv.getBoundingClientRect(), k = sim.H / r.height; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  let d0 = null;
  cv.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { over = true; } }); cv.addEventListener('pointerleave', () => { over = false; G.t = 0; });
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
$$('.yb img').forEach(im => { im.onerror = () => im.remove(); if (im.complete && !im.naturalWidth) im.remove(); });

/* same foundation: three clips looping side by side */
{
  const tv = $$('.tv'); let made = false, seen = innerWidth > 860, first = seen; const ps = [], run = [], off = [];
  const make = () => { if (made) return; made = true; tv.forEach((b, i) => clip($('.yt', b), b.dataset.v, +b.dataset.s, 'คลิปเกม').then(p => { ps[i] = p; if (!seen) setTimeout(() => !seen && p.pauseVideo(), 1500); }).catch(() => {}));
    setInterval(() => { if (!seen || document.hidden) return; ps.forEach((p, i) => { const t = p.getCurrentTime(), on = p.getPlayerState() === 1; run[i] = on ? (run[i] || 0) + 1 : 0; if (run[i] > 14) tv[i].classList.add('play'); else if (!on) { tv[i].classList.remove('play'); off[i] = (off[i] || 0) + 1; if (off[i] % 14 === 0) p.loadVideoById({ videoId: tv[i].dataset.v, startSeconds: +tv[i].dataset.s }); else if (p.getPlayerState() !== 3) p.playVideo(); } if (on) off[i] = 0; if (t >= +tv[i].dataset.e) { tv[i].classList.remove('play'); run[i] = 0; p.seekTo(+tv[i].dataset.s, true); } }); }, 250); };
  if (!RM.matches) { if (first) addEventListener('load', () => setTimeout(make, 900)); new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (first && !v) return; first = false; seen = v; if (seen) make(); ps.forEach(p => seen ? p.playVideo() : p.pauseVideo()); }, { rootMargin: innerWidth > 860 ? '1900px 0px' : '1300px 0px' }).observe($('.tri')); }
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
