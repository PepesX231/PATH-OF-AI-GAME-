(() => {
const { Sim, Stage, ART, ready, readyInk, T, clamp, rng, shape, FONT, HAND, MONO } = RTS;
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

/* ---------- checkpoints: one battle, six stages of development, wiped by torn paper ---------- */
{
  const sec = $('#check'), cv = $('#evo'), cards = $$('.ck'), pins = $$('.pin'), runner = $('#trek'), line = $('#trekline'), end = $('#evoend'); let s = null, p = 0, tp = 0, cur = -1, moved = 0;
  const N = 6, rag = rng(77), RAG = Array.from({ length: 64 }, () => rag() - .5);
  const read = () => { const r = sec.getBoundingClientRect(); tp = clamp(-r.top / Math.max(1, r.height - innerHeight)) * (N - 1); };
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read(); p = tp;
  const st = new Stage(cv, {
    force: true,
    resize(x, a) { const W = wFor(a); if (!s || Math.abs(s.W - W) > 40) s = warm(new Sim({ W, seed: 5 }), 14); },
    step(dt) { if (!RM.matches) s.step(dt); const d = tp - p; p += Math.abs(d) < .0005 ? d : d * Math.min(1, dt * 9); moved = Math.abs(d) > .004 ? .25 : Math.max(0, moved - dt); },
    draw(c, x) {
      const i = Math.min(N - 2, Math.floor(p)), f = clamp((p - i - .3) / .4), k = x.h / 560;
      if (f <= 0) s.draw(c, i, k); else if (f >= 1) s.draw(c, i + 1, k); else {
        const e = f < .5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f), edge = x.w * (1.12 - e * 1.24), n = 40, amp = x.h * .05, pts = Array.from({ length: n + 1 }, (_, j) => [edge + (n / 2 - j) / n * x.h * .16 + RAG[j] * amp, j / n * x.h]);
        s.draw(c, i, k);
        c.save(); c.beginPath(); pts.forEach((q, j) => c[j ? 'lineTo' : 'moveTo'](q[0] - x.h * .022 + RAG[j + 9] * amp * .5, q[1])); c.lineTo(x.w * 1.2, x.h); c.lineTo(x.w * 1.2, 0); c.shadowColor = '#000a'; c.shadowBlur = x.h * .04; c.shadowOffsetX = -x.h * .012; c.fillStyle = '#F8F4EA'; c.fill(); c.restore();
        c.save(); c.beginPath(); pts.forEach((q, j) => c[j ? 'lineTo' : 'moveTo'](q[0], q[1])); c.lineTo(x.w * 1.2, x.h); c.lineTo(x.w * 1.2, 0); c.closePath(); c.clip(); s.draw(c, i + 1, k); c.restore();
      }
      const now = Math.round(p); if (now !== cur) { cur = now; cards.forEach((q, j) => { q.classList.toggle('on', j === now); q.classList.toggle('was', j < now); q.toggleAttribute('inert', j !== now); }); pins.forEach((q, j) => { q.classList.toggle('done', j <= now); q.setAttribute('aria-current', j === now ? 'step' : 'false'); }); end.classList.toggle('on', now === N - 1); }
      const pc = p / (N - 1) * 100; runner.style.left = pc + '%'; line.style.transform = `scaleX(${p / (N - 1)})`; runner.classList.toggle('walk', moved > 0); runner.classList.toggle('back', tp < p - .004);
    }
  });
  readyInk().then(() => { s && (s.bg = {}); st.paint(); });
  pins.forEach((b, i) => b.addEventListener('click', () => { const r = sec.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * i / (N - 1), behavior: RM.matches ? 'auto' : 'smooth' }); }));
}

/* ---------- why RTS: four systems you can poke ---------- */
{
  const cv = $('#sys'), tabs = $$('.sy'), cap = $('#syscap'); let W = 1000, H = 560, mode = 0, t = 0, D = {}, sprite = Sim.prototype.sprite, g = new Sim({ W: 1000, props: false });
  const mat = (c, k) => { c.setTransform(1, 0, 0, 1, 0, 0); if (!mat.c || mat.k !== k + ':' + W) { const m = mat.c = document.createElement('canvas'); mat.k = k + ':' + W; m.width = W * k; m.height = H * k; const x = m.getContext('2d'); x.scale(k, k); x.fillStyle = '#1F6B5D'; x.fillRect(0, 0, W, H); for (let i = 0; i <= W; i += 28) { x.strokeStyle = i % 140 ? '#ffffff14' : '#ffffff30'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i <= H; i += 28) { x.strokeStyle = i % 140 ? '#ffffff14' : '#ffffff30'; x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); } } c.drawImage(mat.c, 0, 0); c.setTransform(k, 0, 0, k, 0, 0); };
  const put = (c, n, x, y, h, f = 1, r = 0) => { c.fillStyle = '#04201a55'; c.beginPath(); c.ellipse(x + 4, y - 1, h * .34, h * .1, 0, 0, 7); c.fill(); sprite(c, ART[n], x, y, h, { f, r }); };
  const wob = (ph, on) => on ? Math.sin(Math.floor(ph * 2) / 2) * .11 : 0, hop = (ph, on) => on ? -Math.abs(Math.sin(Math.floor(ph * 2) / 2)) * 6 : 0;
  const label = (c, s, x, y, bg = '#F8F4EA', fg = '#1A1A1A', z = 19) => { c.font = `600 ${z}px ${FONT}`; const w = c.measureText(s).width + 24; c.save(); c.shadowColor = '#0005'; c.shadowBlur = 5; c.shadowOffsetY = 3; c.fillStyle = bg; c.fillRect(x - w / 2, y - z, w, z * 1.75); c.restore(); c.fillStyle = fg; c.textAlign = 'center'; c.fillText(s, x, y + z * .3); c.textAlign = 'left'; };
  const DEMO = [
    { /* targets itself */
      init() { this.s = warm(new Sim({ W, seed: 33 }), 6); }, step(d) { this.s.step(d); }, draw(c, k) { this.s.draw(c, 3, k); },
      tap(x, y) { this.s.spawn('heavy', clamp(x, 40, W - 40), clamp(y, 90, H - 20)); } },
    { /* path finding */
      init() { this.cs = 56; this.cw = Math.floor(W / 56); this.rh = 10; this.ox = (W - this.cw * 56) / 2; this.wall = new Set(); const m = this.cw >> 1; for (let y = 2; y < 8; y++) this.wall.add(m + ',' + y); if (this.cw > 13) { for (let y = 0; y < 5; y++) this.wall.add((m - 4) + ',' + y); for (let y = 5; y < 10; y++) this.wall.add((m + 4) + ',' + y); } this.go(); },
      go() { const q = [[0, 5]], from = { '0,5': null }, ord = []; const end = (this.cw - 1) + ',5'; while (q.length) { const [x, y] = q.shift(), k = x + ',' + y; ord.push([x, y]); if (k === end) break; for (const [a, b] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) { const nx = x + a, ny = y + b, nk = nx + ',' + ny; if (nx < 0 || ny < 0 || nx >= this.cw || ny >= this.rh || this.wall.has(nk) || nk in from) continue; from[nk] = k; q.push([nx, ny]); } } if (!(end in from)) return false; const path = []; for (let k = end; k; k = from[k]) path.unshift(k.split(',').map(Number)); this.path = path; this.ord = ord; this.t = 0; return true; },
      step(d) { this.t += d; if (this.t > 1.5 + this.path.length * .2 + 1.6) this.t = 0; },
      px(i) { const a = this.path[Math.min(this.path.length - 1, Math.floor(i))], b = this.path[Math.min(this.path.length - 1, Math.floor(i) + 1)], f = i % 1; return [this.ox + (a[0] + (b[0] - a[0]) * f + .5) * 56, (a[1] + (b[1] - a[1]) * f + .5) * 56, b[0] - a[0]]; },
      draw(c, k) { mat(c, k); const T1 = 1.5, n = clamp(this.t / T1) * this.ord.length; for (let i = 0; i < n; i++) { const o = this.ord[i], age = clamp((n - i) / 14); c.fillStyle = `rgba(255,226,122,${.5 - age * .3})`; c.fillRect(this.ox + o[0] * 56 + 3, o[1] * 56 + 3, 50, 50); }
        if (this.t > T1) { c.strokeStyle = '#F8F4EA'; c.lineWidth = 12; c.lineJoin = c.lineCap = 'round'; c.beginPath(); this.path.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](this.ox + (q[0] + .5) * 56, (q[1] + .5) * 56)); c.stroke(); c.strokeStyle = '#FF6B00'; c.lineWidth = 6; c.setLineDash([2, 14]); c.stroke(); c.setLineDash([]); }
        const L = [...this.wall].map(w => w.split(',').map(Number)).sort((a, b) => a[1] - b[1]); const i = clamp((this.t - T1) / .2, 0, this.path.length - 1), m = this.px(i), mv = this.t > T1 && i < this.path.length - 1; let done = false; const mon = () => { put(c, 'runner', m[0], m[1] + 24 + hop(t * 11, mv), 62, m[2] < 0 ? -1 : 1, wob(t * 11, mv)); done = true; };
        for (const w of L) { const y = w[1] * 56 + 54; if (!done && y > m[1] + 24) mon(); sprite(c, ART.rock, this.ox + (w[0] + .5) * 56, y, 62, { f: (w[0] + w[1]) % 2 ? 1 : -1 }); } if (!done) mon();
        put(c, 'knight', this.ox + (this.cw - .5) * 56, 5.5 * 56 + 28, 84, -1, i >= this.path.length - 1 ? Math.sin(t * 30) * .06 : 0); label(c, 'แตะวางหรือเก็บก้อนหิน', W / 2, 40); },
      tap(x, y) { const cx = Math.floor((x - this.ox) / 56), cy = Math.floor(y / 56), k = cx + ',' + cy; if (cx < 1 || cx > this.cw - 2 || cy < 0 || cy > 9) return; const had = this.wall.has(k); had ? this.wall.delete(k) : this.wall.add(k); if (!this.go()) this.wall.delete(k); } },
    { /* gather and build */
      init() { this.n = 0; this.b = 0; this.w = Array.from({ length: 3 }, (_, i) => ({ i: i / 3, ph: i * 2 })); this.pop = -9; }, step(d) { for (const w of this.w) { const o = w.i; w.i = (w.i + d * .17) % 1; w.ph += d * 11; if (o < .5 && w.i >= .5) { this.n++; if (this.n % 5 === 0) { this.b = this.b >= 3 ? 1 : this.b + 1; this.pop = t; } } } },
      draw(c, k) { mat(c, k); const x0 = W * .16, x1 = W * .53, y = H * .62; shape(c, [[x0 - 30, y - 34], [x1, y - 42], [x1, y + 30], [x0 - 30, y + 26]], '#E2C38A', 3); put(c, 'coins', x0 - 14, y - 26, 118); put(c, 'castle', x1 + 6, y - 22, 220);
        for (let i = 0; i < 3; i++) { const x = W * (.71 + i * .105), up = i < this.b, p = i === this.b - 1 ? clamp((t - this.pop) / .5) : 1; c.strokeStyle = '#ffffff80'; c.setLineDash([8, 7]); c.lineWidth = 2; c.strokeRect(x - 38, y - 26, 76, 40); c.setLineDash([]); if (up) { c.save(); c.translate(x, y + 6); c.scale(1, p < .7 ? p / .7 * 1.15 : 1.15 - (p - .7) * .5); put(c, 'watch', 0, 0, 160); c.restore(); } }
        const L = this.w.map(w => { const go = w.i < .5, f = go ? w.i * 2 : 2 - w.i * 2; return { x: x0 + 40 + (x1 - x0 - 150) * f, y: y + (go ? -8 : 34), go, ph: w.ph }; }).sort((a, b) => a.y - b.y); for (const w of L) { const yy = w.y + hop(w.ph, 1); put(c, 'knight', w.x, yy, 80, w.go ? 1 : -1, wob(w.ph, 1)); if (w.go) sprite(c, ART.coins, w.x - 4, yy - 70, 34); }
        label(c, `เก็บได้ ${this.n % 5} จาก 5 เม็ด`, x0 + 40, y - 168); label(c, 'ครบแล้วสร้างป้อม', W * .815, H * .2); }, tap() { this.w.forEach(w => { w.i = (w.i + .06) % 1; }); } },
    { /* plan then clash */
      init() { this.t = 0; this.deal(); }, deal() { this.m = this.m ? [this.m[1], this.m[2], this.m[0]] : [1, 0, 2]; this.v = [0, 1, 2].map(() => 4 + (Math.random() * 9 | 0)); this.e = [0, 1, 2].map(() => 3 + (Math.random() * 9 | 0)); }, step(d) { this.t += d; if (this.t > 6) { this.t = 0; this.deal(); } },
      draw(c, k) { mat(c, k); const A = ['knight', 'archer', 'heavy'], B = ['runner', 'slime', 'tv'], Y = [H * .34, H * .62, H * .9], xa = W * .2, xb = W * .8, T0 = this.t, plan = T0 < 3, z = clamp((T0 - 3.1) / .55), back = clamp((T0 - 4.6) / .7), g2 = (z * z) * (1 - back);
        if (plan || z < 1) for (let i = 0; i < 3; i++) { const p = clamp((T0 - .3 - i * .7) / .6), y0 = Y[i] - 40, y1 = Y[this.m[i]] - 40; if (p <= 0) continue; const cx = W / 2, cy = (y0 + y1) / 2 - 70; c.strokeStyle = '#F8F4EA'; c.lineWidth = 11; c.lineCap = 'round'; const q = [xa + 60, y0]; for (let pass = 0; pass < 2; pass++) { c.strokeStyle = pass ? '#FF6B00' : '#F8F4EA'; c.lineWidth = pass ? 5 : 12; c.beginPath(); c.moveTo(...q); let lx = 0, ly = 0, px = 0, py = 0; for (let s = .04; s <= p + .001; s += .04) { px = lx; py = ly; lx = (1 - s) * (1 - s) * q[0] + 2 * (1 - s) * s * cx + s * s * (xb - 70); ly = (1 - s) * (1 - s) * q[1] + 2 * (1 - s) * s * cy + s * s * y1; c.lineTo(lx, ly); } c.stroke(); if (pass && p >= 1) { const a = Math.atan2(ly - py, lx - px); c.fillStyle = '#FF6B00'; c.beginPath(); c.moveTo(lx + 16 * Math.cos(a), ly + 16 * Math.sin(a)); c.lineTo(lx + 13 * Math.cos(a + 2.4), ly + 13 * Math.sin(a + 2.4)); c.lineTo(lx + 13 * Math.cos(a - 2.4), ly + 13 * Math.sin(a - 2.4)); c.fill(); } } }
        for (let i = 0; i < 3; i++) { const j = this.m[i], win = this.v[i] >= this.e[j], x = xa + (xb - 110 - xa) * g2, y = Y[i] + (Y[j] - Y[i]) * g2, hit = T0 > 3.6 && T0 < 4.2; put(c, A[i], x, y, i === 2 ? 124 : 100, 1, z > 0 && z < 1 ? .2 : hit && !win ? -.3 : 0); put(c, B[j], xb + (hit && win ? 16 : 0), Y[j], j ? 118 : 84, -1, hit && win ? .3 : Math.sin(t * 3 + j) * .02); if (T0 > 3.6 && T0 < 5.2) { label(c, this.v[i] + ' ต่อ ' + this.e[j], xb - 60, Y[j] - 128, win ? '#FF6B00' : '#8A4FC4', win ? '#1A1A1A' : '#fff', 23); } }
        label(c, plan ? 'ช่วงวางแผน: ใครตีใคร' : 'ช่วงปะทะ: ทุกตัวออกพร้อมกัน', W / 2, 40); }, tap() { this.t = 0; this.deal(); } }
  ];
  const TXT = ['เกมอย่าง <b>TFT</b> และ <b>Golden Spatula</b> ก็ให้ตัวละครหาเป้าแล้วสู้กันเองแบบนี้', 'มอนสเตอร์ใน <b>Minecraft</b> ก็หาทางเดินอ้อมกำแพงมาหาเราแบบนี้', 'เกมอย่าง <b>Oxygen Not Included</b> ก็ให้ตัวละครแบ่งงานกันเก็บของและสร้างแบบนี้', 'เกมอย่าง <b>Limbus Company</b> ก็ให้วางแผนก่อนว่าใครตีใคร แล้วค่อยปะทะแบบนี้'];
  const set = (i, focus) => { mode = i; DEMO[i].init(); tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); cap.innerHTML = TXT[i]; cap.parentElement.classList.remove('pop'); void cap.offsetWidth; cap.parentElement.classList.add('pop'); if (focus) tabs[i].focus(); };
  const st = new Stage(cv, { resize(x, a) { W = wFor(a); set(mode); }, step(d) { t += d; DEMO[mode].step(d); }, draw(c, x) { DEMO[mode].draw(c, x.h / 560); c.setTransform(1, 0, 0, 1, 0, 0); } });
  tabs.forEach((b, i) => { b.addEventListener('click', () => set(i)); b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set((mode + d + 4) % 4, true); } }); });
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), k = 560 / r.height; DEMO[mode].tap((e.clientX - r.left) * k, (e.clientY - r.top) * k); });
  ready.then(() => st.paint()); window.__sys = set;
}

/* ---------- clips play only while on screen ---------- */
{
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!RM.matches) v.play().catch(() => {}); } else if (v.src) v.pause(); }), { rootMargin: '80px', threshold: .15 });
  $$('video[data-src]').forEach(v => io.observe(v));
}

/* ---------- scroll-linked wall, reveals, header ---------- */
{
  const rows = $$('.row'), wall = $('#wall'), top = $('#topCta'), hero = $('#hero'), reg = $('#ready'), army = $('#army'); let q = false;
  const f = () => { q = false; const y = scrollY, vh = innerHeight; if (innerWidth > 860 && !RM.matches) { const r = wall.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height)); rows.forEach((w, i) => { const x = w.scrollWidth - innerWidth; w.style.transform = `translate3d(${-(i ? 1 - p : p) * Math.max(0, x)}px,0,0)`; }); } else rows.forEach(w => w.style.transform = '');
    const g = reg.getBoundingClientRect(); top.classList.toggle('away', y < hero.offsetHeight * .7 || g.top < vh * .7); const a = clamp((vh - g.top) / (vh * 1.1)); army.style.setProperty('--m', a.toFixed(3)); };
  const rq = () => { if (!q) { q = true; requestAnimationFrame(f); } }; addEventListener('scroll', rq, { passive: true }); addEventListener('resize', rq); f();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 }); $$('.rv').forEach(e => io.observe(e));
}
})();
