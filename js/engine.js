/* Paper RTS engine: one simulation, six ways to draw it (the six checkpoints of the course).
   mode 0 pencil storyboard, 1 grey-box prototype, 2 scene, 3 polished, 4 playtest heatmap, 5 finished */
(() => {
const NAMES = ['knight','archer','heavy','slime','runner','tv','castle','tower','tree','pine','rock','coins','fence','watch'];
const ART = {}, INK = {};
const load = (dir, into) => Promise.all(NAMES.map(n => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = `img/${dir}/${n}.webp`; into[n] = i; })));
const ready = load('s', ART);
let inkP = null;
const readyInk = () => inkP || (inkP = load('k', INK));

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const T = {
  knight: { side: 0, h: 78, hp: 95,  dmg: 13, range: 50,  spd: 60, cd: .8,  cost: 30, name: 'อัศวิน' },
  archer: { side: 0, h: 74, hp: 55,  dmg: 11, range: 190, spd: 56, cd: 1.1, cost: 40, name: 'นักธนู' },
  heavy:  { side: 0, h: 104,hp: 240, dmg: 34, range: 62,  spd: 40, cd: 1.5, cost: 90, name: 'ค้อนยักษ์' },
  slime:  { side: 1, h: 92, hp: 190, dmg: 17, range: 60,  spd: 30, cd: 1.3 },
  runner: { side: 1, h: 58, hp: 42,  dmg: 7,  range: 44,  spd: 84, cd: .6 },
  boss:   { side: 1, h: 176, hp: 420, dmg: 24, range: 96, spd: 22, cd: 1.7, art: 'tv' },
  tv:     { side: 1, h: 98, hp: 85,  dmg: 11, range: 175, spd: 34, cd: 1.6 },
};
const FONT = '"Kanit",sans-serif', HAND = '"Sriracha","Kanit",cursive', MONO = 'ui-monospace,Menlo,Consolas,monospace';

/* a torn-paper outline through points */
function torn(ctx, pts, amp, seed) {
  const r = rng(seed); ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 11));
    for (let k = 0; k < n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t + (r() - .5) * amp, y = a[1] + (b[1] - a[1]) * t + (r() - .5) * amp; (i || k) ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  }
  ctx.closePath();
}
function shape(ctx, pts, fill, seed, amp = 6) {
  ctx.save(); ctx.shadowColor = '#0006'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 4; torn(ctx, pts, amp, seed); ctx.fillStyle = '#F6F0E4'; ctx.fill(); ctx.restore();
  const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  torn(ctx, pts.map(p => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dx / l * 5, p[1] - dy / l * 5]; }), amp * .8, seed + 9); ctx.fillStyle = fill; ctx.fill();
}

class Sim {
  constructor(o = {}) {
    this.W = o.W || 1200; this.H = o.H || 560; this.hero = !!o.hero; this.auto = o.auto !== false; this.seed = o.seed || 7; this.R = rng(this.seed);
    this.props = o.props !== false; this.bg = {}; this.reset();
  }
  reset() {
    const { W, H } = this;
    this.t = 0; this.units = []; this.shots = []; this.fx = []; this.nums = []; this.deaths = this.deaths || []; this.trail = []; this.over = 0; this.shake = 0;
    this.coins = 60; this.wave = 0; this.nextWave = 2; this.nextOwn = .4; this.ping = null; this.box = null; this.rain = []; this.rainT = -99; this.say = null; this.bossed = 0;
    const small = W < 760;
    this.k = small ? .84 : 1;
    this.base = [ { side: 0, x: small ? 62 : 112, y: H * .5, h: small ? 150 : 190, hp: 900, max: 900, art: 'castle', bld: 1, r: small ? 46 : 66 },
                  { side: 1, x: W - (small ? 56 : 104), y: H * .5, h: small ? 176 : 222, hp: 900, max: 900, art: 'tower', bld: 1, r: small ? 38 : 48 } ];
    if (this.hero) { const f = small ? 3200 : 1500, o = small ? 1000 : 1300; this.base[0].hp = this.base[0].max = o; this.base[1].hp = this.base[1].max = f; }
    const P = small
      ? [['tree', .3, .16, 80], ['pine', .72, .2, 96], ['rock', .5, .86, 62], ['pine', .2, .9, 88], ['tree', .84, .9, 78]]
      : [['tree', .235, .2, 112], ['pine', .3, .15, 118], ['rock', .46, .24, 84], ['pine', .71, .2, 124], ['tree', .8, .18, 104], ['fence', .2, .9, 58], ['rock', .62, .84, 78], ['tree', .4, .93, 110], ['pine', .77, .93, 118], ['pine', .83, .97, 96], ['coins', .075, .88, 62]];
    this.deco = P.map(p => ({ art: p[0], x: p[1] * W, y: p[2] * H, h: p[3], r: p[0] === 'coins' || p[0] === 'fence' ? 0 : p[3] * .26 }));
  }
  spawn(type, x, y, quiet) {
    const d = T[type], b = this.base[d.side], R = this.R;
    const u = { type, d, art: d.art, rg: d.range * (d.range > 100 ? .72 + R() * .3 : 1), side: d.side, x: x ?? b.x + (d.side ? -1 : 1) * (b.r + 14 + R() * 26), y: y ?? clamp(b.y + (R() - .5) * 240, 90, this.H - 40), hp: d.hp, max: d.hp, cd: R() * .5, flip: d.side ? -1 : 1, ph: R() * 6, born: quiet ? -9 : this.t, st: 'idle', hit: -9, atk: -9, sel: 0, cmd: null };
    this.units.push(u); return u;
  }
  buy(type) { if (this.over || this.coins < T[type].cost || this.units.filter(u => !u.side && u.hp > 0).length > 22) return false; this.coins -= T[type].cost; const u = this.spawn(type); if (!this.auto) u.sel = 1; return true; }
  selectBox(x0, y0, x1, y1) { const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1); let n = 0; for (const u of this.units) if (!u.side) { const m = u.y - u.d.h * .4; u.sel = u.x > a && u.x < b && m > c && m < d ? 1 : 0; n += u.sel; } return n; }
  command(x, y) {
    let g = this.units.filter(u => !u.side && u.sel); if (!g.length) g = this.units.filter(u => !u.side);
    const n = Math.ceil(Math.sqrt(g.length)); g.forEach((u, i) => { u.cmd = { x: clamp(x + (i % n - (n - 1) / 2) * 44, 30, this.W - 30), y: clamp(y + ((i / n | 0) - (n - 1) / 2) * 40, 70, this.H - 20) }; });
    this.ping = { x, y, t: this.t }; return g.length;
  }
  /* special move: a volley on the thickest group of monsters */
  volley() {
    if (this.over || this.t - this.rainT < 12) return false; const foes = this.units.filter(u => u.side && u.hp > 0); let c = this.base[1], best = -1;
    for (const a of foes) { let n = a.type === 'boss' ? 2 : 0; for (const b of foes) if (Math.hypot(a.x - b.x, a.y - b.y) < 120) n++; if (n > best) { best = n; c = a; } }
    this.rainT = this.t; for (let i = 0; i < 34; i++) { const a = this.R() * 6.28, q = Math.sqrt(this.R()) * 122; this.rain.push({ x: clamp(c.x + Math.cos(a) * q, 20, this.W - 20), y: clamp(c.y + Math.sin(a) * q * .6, 60, this.H - 10), t: this.t + .15 + this.R() * 1.1 }); }
    this.rainAt = { x: c.x, y: c.y }; return true;
  }
  hurt(e, dmg, from) {
    if (e.hp <= 0) return; e.hp -= dmg; e.hit = this.t; this.nums.push({ x: e.x + (this.R() - .5) * 20, y: e.y - (e.bld ? e.h * .6 : e.d.h * .9), t: this.t, v: Math.round(dmg), side: e.side });
    for (let i = 0; i < 4; i++) this.bit(e.x, e.y - (e.bld ? e.h * .4 : e.d.h * .45), e.side ? '#8A4FC4' : '#FF8A2B', 90);
    if (e.bld) this.shake = Math.min(7, this.shake + 2.4);
    if (e.hp <= 0) {
      this.deaths.push({ x: e.x, y: e.y, s: e.side }); if (this.deaths.length > 90) this.deaths.shift();
      for (let i = 0; i < (e.bld ? 60 : 14); i++) this.bit(e.x, e.y - (e.bld ? this.R() * e.h : 30), e.side ? ['#8A4FC4', '#6A37A0', '#F6F0E4'][i % 3] : ['#FF8A2B', '#F6F0E4', '#2E77B5'][i % 3], e.bld ? 260 : 150);
      if (e.bld) { this.over = e.side ? 1 : -1; this.overT = this.t; this.shake = 14; this.onover && this.onover(this.over); }
      else { e.dead = this.t; if (e.side) { const g = e.type === 'boss' ? 80 : 9; this.coins += g; if (this.hero) this.nums.push({ x: e.x, y: e.y - e.d.h, t: this.t + .12, v: '+' + g, side: 1, gold: 1 }); } }
    }
  }
  bit(x, y, c, v) { if (this.fx.length > 260) return; const a = this.R() * 6.28; this.fx.push({ x, y, vx: Math.cos(a) * v * this.R(), vy: -Math.abs(Math.sin(a)) * v - 30, r: this.R() * 6, vr: (this.R() - .5) * 14, s: 4 + this.R() * 7, c, t: this.t, g: y + 34 + this.R() * 26 }); }
  step(dt) {
    this.t += dt; const { t, R } = this; this.shake = Math.max(0, this.shake - dt * 26);
    this.coins = Math.min(240, this.coins + dt * (this.hero && !this.auto ? 13 : 9));
    for (const a of this.rain) if (!a.hit && t >= a.t) { a.hit = 1; for (const u of this.units) if (u.side && u.hp > 0 && Math.hypot(u.x - a.x, (u.y - a.y) * 1.3) < 40) this.hurt(u, 15); const b = this.base[1]; if (b.hp > 0 && Math.hypot(b.x - a.x, b.y - a.y) < 60) this.hurt(b, 4); this.shake = Math.min(5, this.shake + .7); }
    if (this.rain.length) this.rain = this.rain.filter(a => t - a.t < .9);
    if (!this.over) {
      if (this.hero && !this.auto && !this.bossed && this.wave >= 3) { this.bossed = 1; this.spawn('boss', this.W - 150, this.H * .55); this.say = { s: 'บอสมาแล้ว!', t }; this.shake = 10; }
      if (t > this.nextWave) { this.wave++; const w = this.wave, small = this.W < 760, n = this.hero && !this.auto ? (w > 8 ? 2 : Math.min(small ? 4 : 3, 2 + (w * .28 | 0))) : Math.min(small ? 4 : 6, 2 + (w * .55 | 0)); if (this.units.filter(u => u.side).length < (small ? 9 : 15)) for (let i = 0; i < n; i++) this.spawn(w > 1 && i === 0 ? 'slime' : i % 3 === 1 ? 'tv' : 'runner'); this.nextWave = t + (this.auto ? 6.2 : 7.5); if (this.hero && !this.auto && w < 6 && !(w === 1 && this.say)) this.say = { s: 'ปีศาจบุกรอบ ' + w, t }; }
      if (this.auto && t > this.nextOwn) { const own = this.units.filter(u => !u.side).length; if (own < (this.W < 760 ? 8 : 13)) { const k = ['knight', 'archer', 'knight', 'heavy', 'archer', 'knight'][this.oi = ((this.oi ?? -1) + 1) % 6], ar = this.units.filter(u => u.type === 'archer').length; this.spawn(k === 'archer' && ar >= (this.W < 760 ? 2 : 4) ? 'knight' : k); }; this.nextOwn = t + 1.5; }
    }
    for (const u of this.units) {
      if (u.hp <= 0) continue; if (t - u.born < .5) continue;
      u.cd -= dt; let tg = null, bd = 1e9;
      for (const e of this.units) if (e.side !== u.side && e.hp > 0) { const d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.25); if (d < bd) { bd = d; tg = e; } }
      const b = this.base[1 - u.side], db = Math.hypot(b.x - u.x, b.y - u.y) - b.r; if (b.hp > 0 && db < bd) { if (db < u.rg + 30 || bd > 260) { tg = b; bd = db; } }
      let gx = null, gy = null; const aggro = u.cmd ? u.rg + 6 : u.side || this.auto ? 1e9 : 250;
      if (u.cmd && Math.hypot(u.cmd.x - u.x, u.cmd.y - u.y) < 14) u.cmd = null;
      if (tg && bd <= u.rg) {
        u.st = 'hit'; u.flip = tg.x < u.x ? -1 : 1;
        if (u.cd <= 0) { u.cd = u.d.cd * (.9 + R() * .2); u.atk = t; if (u.d.range > 100) this.shots.push({ x: u.x + u.flip * 22, y: u.y - u.d.h * .5, tg, dmg: u.d.dmg, side: u.side, t }); else this.hurt(tg, u.d.dmg, u); }
        if (u.cmd) { gx = u.cmd.x; gy = u.cmd.y; }
      } else if (u.cmd) { gx = u.cmd.x; gy = u.cmd.y; u.st = 'walk'; }
      else if (tg && bd < aggro && !this.over) { gx = tg.x; gy = tg.y; u.st = 'walk'; } else u.st = 'idle';
      u.tg = tg && bd < aggro ? tg : null;
      let vx = 0, vy = 0;
      if (gx !== null && (u.st === 'walk' || u.cmd)) { const dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy) || 1; vx = dx / l; vy = dy / l; if (Math.abs(vx) > .15 && u.st === 'walk') u.flip = vx < 0 ? -1 : 1; }
      for (const e of this.units) if (e !== u && e.hp > 0) { const dx = u.x - e.x, dy = (u.y - e.y) * 1.3, l = Math.hypot(dx, dy) || .1, m = (u.d.h + e.d.h) * (e.side === u.side ? .27 : .2); if (l < m) { const f = (1 - l / m) * (e.side === u.side ? 1.3 : .8); vx += dx / l * f; vy += dy / l * f; } }
      for (const o of this.deco) if (o.r) { const dx = u.x - o.x, dy = (u.y - o.y) * 1.4, l = Math.hypot(dx, dy) || .1, m = o.r + 20; if (l < m) { const f = (1 - l / m) * 2.6; vx += dx / l * f + dy / l * f * .5; vy += dy / l * f; } }
      const s = u.d.spd * this.k; u.x = clamp(u.x + vx * s * dt, 20, this.W - 20); u.y = clamp(u.y + vy * s * dt * .9, 66, this.H - 12); u.mv = Math.hypot(vx, vy) > .3;
      if (u.mv) u.ph += dt * (6 + u.d.spd / 14);
      if (R() < .012) { this.trail.push([u.x, u.y, u.side]); if (this.trail.length > 420) this.trail.shift(); }
    }
    this.units = this.units.filter(u => u.hp > 0 || t - u.dead < .55);
    for (const s of this.shots) { const g = s.tg, ty = g.y - (g.bld ? g.h * .4 : g.d.h * .45), dx = g.x - s.x, dy = ty - s.y, l = Math.hypot(dx, dy), v = s.side ? 230 : 380; s.a = Math.atan2(dy, dx); if (l < v * dt + 8 || g.hp <= 0) { s.done = 1; if (g.hp > 0) this.hurt(g, s.dmg); } else { s.x += dx / l * v * dt; s.y += dy / l * v * dt; } }
    this.shots = this.shots.filter(s => !s.done);
    for (const f of this.fx) { f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; if (f.y > f.g) { f.y = f.g; f.vx *= .8; f.vy = 0; f.vr = 0; } }
    this.fx = this.fx.filter(f => t - f.t < 1.5); this.nums = this.nums.filter(n => t - n.t < .8);
    if (this.over && this.auto && t - this.overT > 3.2) { const d = this.deaths, tr = this.trail; this.reset(); this.deaths = d; this.trail = tr; }
  }
  /* static ground per mode, drawn once per size */
  ground(mode, sc) {
    const m = mode === 0 ? 0 : mode === 1 ? 1 : mode === 5 ? 5 : 2, key = m + ':' + sc.toFixed(3) + ':' + this.W;
    if (this.bg[key]) return this.bg[key]; if (Object.keys(this.bg).length > 9) this.bg = {};
    const c = document.createElement('canvas'); c.width = Math.round(this.W * sc); c.height = Math.round(this.H * sc); const g = c.getContext('2d'); g.scale(sc, sc); const { W, H } = this;
    const lines = (st, cM, cm) => { g.lineWidth = 1; for (let x = 0; x <= W; x += st) { g.strokeStyle = x % (st * 5) ? cm : cM; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y <= H; y += st) { g.strokeStyle = y % (st * 5) ? cm : cM; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } };
    const mid = [[60, H * .5], [W * .28, H * .56], [W * .5, H * .47], [W * .74, H * .53], [W - 50, H * .5]], w = this.W < 760 ? 58 : 74;
    const road = [...mid.map(p => [p[0], p[1] - w]), ...mid.slice().reverse().map(p => [p[0], p[1] + w])];
    if (m === 0) {
      g.fillStyle = '#FBF8F0'; g.fillRect(0, 0, W, H); lines(28, '#d9e0ea', '#e9edf2');
      g.strokeStyle = '#34323a'; g.lineCap = 'round'; const R = rng(5);
      const sk = (pts, lw, dash) => { for (let k = 0; k < 2; k++) { g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); pts.forEach((p, i) => { const x = p[0] + (R() - .5) * 5, y = p[1] + (R() - .5) * 5; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); } g.setLineDash([]); };
      sk(mid.map(p => [p[0], p[1] - w]), 1.6); sk(mid.map(p => [p[0], p[1] + w]), 1.6);
    } else if (m === 1) {
      g.fillStyle = '#20252E'; g.fillRect(0, 0, W, H); lines(28, '#39424f', '#2a313c');
      g.strokeStyle = '#566377'; g.setLineDash([8, 7]); g.lineWidth = 2; for (const s of [-w, w]) { g.beginPath(); mid.forEach((p, i) => i ? g.lineTo(p[0], p[1] + s) : g.moveTo(p[0], p[1] + s)); g.stroke(); } g.setLineDash([]);
    } else {
      g.fillStyle = m === 5 ? '#23785F' : '#1F6B5D'; g.fillRect(0, 0, W, H); lines(28, '#ffffff30', '#ffffff14');
      g.strokeStyle = '#ffffff1c'; g.beginPath(); g.moveTo(0, H); g.lineTo(H * 1.2, 0); g.moveTo(W, H); g.lineTo(W - H * 1.2, 0); g.stroke();
      g.fillStyle = '#ffffff70'; g.font = `600 11px ${MONO}`; for (let x = 140, i = 5; x < W; x += 140, i += 5) g.fillText(i, x + 4, 13); for (let y = 140, i = 5; y < H; y += 140, i += 5) g.fillText(i, 5, y - 4);
      shape(g, road, '#E2C38A', 31, 8);
      const R = rng(12); g.fillStyle = '#C9A668'; for (let i = 0; i < W / 9; i++) { const x = 60 + R() * (W - 120), y = H * .5 + (R() - .5) * w * 1.6; g.fillRect(x, y, 3 + R() * 6, 2); }
      const px = W < 760 ? W * .52 : W * .585, py = W < 760 ? H * .17 : H * .17, pr = W < 760 ? 44 : 74;
      shape(g, Array.from({ length: 10 }, (_, i) => [px + Math.cos(i / 10 * 6.28) * pr * (i % 2 ? 1.15 : .95), py + Math.sin(i / 10 * 6.28) * pr * .56]), '#4FA9D8', 44, 5);
      g.strokeStyle = '#ffffff90'; g.lineWidth = 2.4; g.lineCap = 'round'; for (const o of [[-22, -8], [10, 6], [-6, 18]]) { g.beginPath(); g.moveTo(px + o[0], py + o[1]); g.quadraticCurveTo(px + o[0] + 10, py + o[1] - 6, px + o[0] + 22, py + o[1]); g.stroke(); }
      for (let i = 0; i < W / 34; i++) { const x = R() * W, y = R() < .5 ? R() * H * .28 : H - R() * H * .26; g.fillStyle = ['#3E9A6D', '#57B07E', '#2E8360'][i % 3]; g.save(); g.translate(x, y); g.rotate(R() * 3); g.fillRect(-5, -2, 10, 3); g.fillRect(-1, -6, 3, 9); g.restore(); }
      if (m === 5) {
        /* the monsters' side is rotting, our side is in bloom */
        const S = rng(91), blob = (x, y, w2, h2, c, s) => shape(g, Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.28, k = .86 + S() * .24; return [x + Math.cos(a) * w2 * k, y + Math.sin(a) * h2 * k]; }), c, s, 5);
        const s = W < 760 ? .62 : 1; blob(W - 92 * s, H * .53, 150 * s, 92 * s, '#4B2F73', 71); blob(W - 78 * s, H * .54, 104 * s, 60 * s, '#6A42A0', 72); for (let i = 0; i < 7; i++) blob(W - (190 + S() * 130) * s, H * (.3 + S() * .46), (7 + S() * 13) * s, (5 + S() * 8) * s, i % 2 ? '#6A42A0' : '#4B2F73', 80 + i);
        for (let i = 0; i < 17; i++) { const x = (24 + S() * 330) * s, y = S() < .5 ? H * (.06 + S() * .2) : H * (.76 + S() * .2), c = ['#FF8A2B', '#FFE27A', '#F8F4EA'][i % 3], z = 3.4 + S() * 2; g.fillStyle = '#04201a40'; g.beginPath(); g.ellipse(x + 2, y + z * 1.6, z * 2, z, 0, 0, 7); g.fill(); g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * z, y + Math.sin(k * 1.257) * z, z * .8, 0, 7); g.fill(); } g.fillStyle = '#A34400'; g.beginPath(); g.arc(x, y, z * .6, 0, 7); g.fill(); }
        const v = g.createRadialGradient(W * .5, H * .4, 80, W * .5, H * .5, W * .62); v.addColorStop(0, '#FFE9A83a'); v.addColorStop(.6, '#ffffff00'); v.addColorStop(1, '#06231d88'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    }
    this.bg[key] = c; return c;
  }
  sprite(ctx, im, x, y, h, o = {}) {
    if (!im || !im.naturalWidth) return; const w = im.naturalWidth / im.naturalHeight * h;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.r || 0); ctx.scale((o.f || 1) * (o.sx ?? 1), o.sy ?? 1); if (o.a !== undefined) ctx.globalAlpha *= o.a; ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
  }
  draw(ctx, mode, sc) {
    this.lab = []; const { W, H, t } = this, q = Math.floor(t * 12) / 12, S = mode === 0 ? INK : ART, pol = mode >= 3;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.ground(mode, sc), 0, 0); ctx.restore(); ctx.save(); ctx.scale(sc, sc);
    if (pol && this.shake > .4) ctx.translate((Math.sin(t * 91)) * this.shake * .6, Math.cos(t * 77) * this.shake * .5);
    if (mode === 4) this.heat(ctx);
    if (this.hero && t - this.rainT < 1.5) { const a = this.rainAt, p = clamp((t - this.rainT) / .25); ctx.fillStyle = `rgba(255,107,0,${.2 * (1 - clamp((t - this.rainT - 1.1) / .4))})`; ctx.strokeStyle = '#FFE27A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(a.x, a.y, 134 * p, 82 * p, 0, 0, 7); ctx.fill(); ctx.setLineDash([12, 9]); ctx.stroke(); ctx.setLineDash([]); }
    if (this.ping && t - this.ping.t < .7 && mode > 1) { const p = (t - this.ping.t) / .7; ctx.strokeStyle = `rgba(255,107,0,${1 - p})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(this.ping.x, this.ping.y, 12 + p * 34, 7 + p * 20, 0, 0, 7); ctx.stroke(); }
    const list = [...this.units, ...this.base, ...(mode === 1 || !this.props ? [] : this.deco)].sort((a, b) => a.y - b.y);
    if (mode === 1) { ctx.lineWidth = 1.4; for (const u of this.units) if (u.tg && u.hp > 0) { ctx.strokeStyle = u.side ? '#E06BFF66' : '#5BE0B066'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(u.x, u.y - 14); ctx.lineTo(u.tg.x, u.tg.y - 14); ctx.stroke(); } ctx.setLineDash([]); }
    for (const o of list) {
      if (mode === 1) { this.grey(ctx, o); continue; }
      const im = S[o.art || o.type];
      if (pol && !o.dead) { ctx.fillStyle = '#04201a55'; const rw = (o.bld ? o.h * .42 : (o.h || o.d.h) * .36); ctx.beginPath(); ctx.ellipse(o.x + 5, o.y - 1, rw, rw * .3, 0, 0, 7); ctx.fill(); }
      if (o.sel && mode > 1 && o.hp > 0) { ctx.strokeStyle = '#FFF'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(o.x, o.y, o.d.h * .42, o.d.h * .17, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = '#FF6B00'; ctx.lineWidth = 3; ctx.setLineDash([9, 5]); ctx.lineDashOffset = -q * 20; ctx.stroke(); ctx.setLineDash([]); }
      if (o.bld) { const hit = pol && t - o.hit < .12; if (o.hp <= 0) { const p = clamp((t - this.overT) / .8); this.sprite(ctx, im, o.x, o.y + 14, o.h, { r: (o.side ? .2 : -.2) * p * 6, sy: 1 - p * .75, a: 1 - p }); } else this.sprite(ctx, im, o.x + (hit ? 3 : 0), o.y + 14, o.h, { r: hit ? .015 : 0 }); continue; }
      if (!o.type) { const j = mode === 0 ? Math.sin(q * 40 + o.x) * .004 : pol ? Math.sin(q * 1.6 + o.x) * .014 : 0; this.sprite(ctx, im, o.x, o.y + 6, o.h, { r: j }); continue; }
      const h = o.d.h * this.k; let r = 0, y = 0, sy = 1, sx = 1, a = 1, f = o.flip; const ph = Math.floor(o.ph * 2) / 2;
      if (o.mv && o.st === 'walk') { r = Math.sin(ph) * .1; y = -Math.abs(Math.sin(ph)) * 6; } else if (mode === 0) r = Math.sin(q * 30 + o.ph) * .012; else r = Math.sin(q * 3 + o.x) * .02;
      const at = t - o.atk; if (at < .26) { const p = at / .26; r += (o.d.range > 100 ? -.1 : .5) * Math.sin(p * 3.14); }
      const b = t - o.born; if (b < .5) { const p = b / .5; sy = p < .7 ? p / .7 * 1.15 : 1.15 - (p - .7) / .3 * .15; }
      if (o.dead) { const p = clamp((t - o.dead) / .5); sx = Math.cos(p * 7); sy = 1 - p * .7; a = 1 - p * p; r = p * .8; }
      this.sprite(ctx, im, o.x, o.y + y, h, { r: r * f, f, sy, sx, a });
      if (pol && t - o.hit < .1 && !o.dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; this.sprite(ctx, im, o.x, o.y + y, h, { r: r * f, f, a: .7 }); ctx.restore(); }
      if (pol && !o.dead && o.hp < o.max) { const w = h * .55; ctx.fillStyle = '#1A1A1A'; ctx.fillRect(o.x - w / 2 - 2, o.y - h - 11, w + 4, 8); ctx.fillStyle = o.side ? '#C77BFF' : '#FFB13D'; ctx.fillRect(o.x - w / 2, o.y - h - 9, w * clamp(o.hp / o.max), 4); }
    }
    for (const s of this.shots) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a || 0);
      if (mode === 1) { ctx.fillStyle = s.side ? '#E06BFF' : '#5BE0B0'; ctx.fillRect(-5, -2, 10, 4); }
      else if (s.side) { ctx.fillStyle = mode === 0 ? '#fff' : '#8A4FC4'; ctx.strokeStyle = mode === 0 ? '#34323a' : '#F6F0E4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.stroke(); }
      else { ctx.strokeStyle = mode === 0 ? '#34323a' : '#FFF6E2'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(10, 0); ctx.stroke(); if (mode) { ctx.strokeStyle = '#7A4E25'; ctx.lineWidth = 2.6; ctx.stroke(); } ctx.fillStyle = mode ? '#2E77B5' : '#34323a'; ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(7, -5); ctx.lineTo(7, 5); ctx.fill(); }
      ctx.restore();
    }
    for (const a of this.rain) { const z = clamp((a.t - t) / .3), st = t >= a.t; if (a.t - t > .3) continue; ctx.save(); ctx.globalAlpha = st ? 1 - clamp((t - a.t - .5) / .4) : 1; ctx.translate(a.x + z * 90, a.y - z * 420); ctx.rotate(1.78); ctx.strokeStyle = '#FFF6E2'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.strokeStyle = '#7A4E25'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#2E77B5'; ctx.beginPath(); ctx.moveTo(-44, -7); ctx.lineTo(-28, 0); ctx.lineTo(-44, 7); ctx.fill(); ctx.restore(); }
    if (pol) {
      for (const f of this.fx) { ctx.save(); ctx.globalAlpha = clamp((1.5 - (t - f.t)) * 2.4); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.scale(1, Math.abs(Math.cos(f.r * 1.7)) * .8 + .2); ctx.fillStyle = f.c; ctx.fillRect(-f.s / 2, -f.s / 2, f.s, f.s * .8); ctx.restore(); }
      ctx.textAlign = 'center'; for (const n of this.nums) { if (n.t > t) continue; const p = (t - n.t) / .8, z = p < .15 ? 1.5 - p * 3 : 1; ctx.font = `800 ${18 * z}px ${FONT}`; ctx.globalAlpha = 1 - p * p; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1A1A1A'; ctx.strokeText(n.v, n.x, n.y - p * 26); ctx.fillStyle = n.gold ? '#FFC21A' : n.side ? '#FFF6E2' : '#FF9C8A'; ctx.fillText(n.v, n.x, n.y - p * 26); } ctx.globalAlpha = 1; ctx.textAlign = 'left';
      this.bar(ctx, this.base[0], '#FF8A2B'); this.bar(ctx, this.base[1], '#A566E0');
    }
    if (this.hero) {
      for (let i = 0; i < 2; i++) { const cx = ((t * 13 + i * W * .62) % (W + 520)) - 260, cy = H * (.28 + i * .46), c = ctx.createRadialGradient(cx, cy, 0, cx, cy, 230); c.addColorStop(0, '#04201a30'); c.addColorStop(.6, '#04201a1c'); c.addColorStop(1, '#04201a00'); ctx.fillStyle = c; ctx.fillRect(cx - 230, cy - 230, 460, 460); }
      if (this.say && t - this.say.t < 1.9) { const p = (t - this.say.t) / 1.9, k = p < .1 ? 1.7 - p * 7 : 1, small = W < 760, f = small ? 27 : 44; ctx.save(); ctx.globalAlpha = p > .85 ? (1 - p) / .15 : 1; ctx.translate(W / 2, H * (small ? .2 : .24)); ctx.scale(k, k); ctx.font = `800 ${f}px ${FONT}`; const w = ctx.measureText(this.say.s).width + f * 1.4; shape(ctx, [[-w / 2, -f * .85], [w / 2, -f * .95], [w / 2 + 6, f * .7], [-w / 2 - 4, f * .78]], this.say.s[0] === 'บ' ? '#5B3A8E' : '#1A1A1A', 5, 5); ctx.fillStyle = '#F8F4EA'; ctx.textAlign = 'center'; ctx.fillText(this.say.s, 0, f * .3); ctx.restore(); }
    }
    if (!this.mini && mode === 0) this.plan(ctx);
    if (!this.mini && mode === 4) this.notes(ctx);
    if (this.box) { const b = this.box; ctx.fillStyle = '#FF6B0026'; ctx.strokeStyle = '#FFF'; ctx.lineWidth = 4; ctx.beginPath(); ctx.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#FF6B00'; ctx.lineWidth = 2; ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }
  bar(ctx, b, c) { if (b.hp <= 0) return; const w = b.h * .55, y = b.y - b.h + 2; ctx.fillStyle = '#F6F0E4'; ctx.fillRect(b.x - w / 2 - 5, y - 5, w + 10, 18); ctx.fillStyle = '#1A1A1A'; ctx.fillRect(b.x - w / 2 - 2, y - 2, w + 4, 12); ctx.fillStyle = c; ctx.fillRect(b.x - w / 2, y, w * clamp(b.hp / b.max), 8); }
  grey(ctx, o) {
    const c = o.side ? '#E06BFF' : '#5BE0B0'; if (o.dead) return; ctx.strokeStyle = c; ctx.fillStyle = c + '2e'; ctx.lineWidth = 2;
    if (o.bld) { const w = o.r * 1.5; if (o.hp <= 0) return; ctx.beginPath(); ctx.rect(o.x - w / 2, o.y - w * .8, w, w * 1.2); ctx.fill(); ctx.stroke(); ctx.fillStyle = c; ctx.font = `600 13px ${MONO}`; ctx.textAlign = 'center'; ctx.fillText('HP ' + Math.ceil(o.hp), o.x, o.y - 6); ctx.textAlign = 'left'; return; }
    const r = o.d.h * .22 * this.k; ctx.beginPath(); ctx.arc(o.x, o.y - r, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(o.x, o.y - r); ctx.lineTo(o.x + o.flip * (r + 9), o.y - r); ctx.stroke();
    if (o.d.range > 100) { ctx.strokeStyle = c + '30'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(o.x, o.y - r, o.d.range * .55, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#E8EDF4'; ctx.font = `500 12px ${FONT}`; ctx.textAlign = 'center'; if (!this.lab.some(l => Math.abs(l[0] - o.x) < 70 && Math.abs(l[1] - o.y) < 20)) { this.lab.push([o.x, o.y]); ctx.fillText({ walk: 'เดินหาเป้า', hit: 'โจมตี', idle: 'รอ' }[o.st], o.x, o.y - r * 2 - 6); } ctx.textAlign = 'left';
  }
  plan(g) {
      const { W, H } = this; g.lineCap = 'round'; const note = (s, x, y) => { g.save(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#FBF8F0'; g.strokeText(s, x, y); g.restore(); g.fillText(s, x, y); };
      g.strokeStyle = '#2340D9'; g.fillStyle = '#2340D9'; g.font = `400 ${W < 760 ? 21 : 27}px ${HAND}`;
      const arr = (x0, y0, x1, y1, b) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + b; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); const a = Math.atan2(y1 - cy, x1 - cx); g.beginPath(); g.moveTo(x1 - 14 * Math.cos(a - .5), y1 - 14 * Math.sin(a - .5)); g.lineTo(x1, y1); g.lineTo(x1 - 14 * Math.cos(a + .5), y1 - 14 * Math.sin(a + .5)); g.stroke(); };
      if (W >= 760) { note('ฐานเรา ห้ามแตก!', 66, 96); arr(150, 108, 124, 168, 0); note('ตีให้พัง = ชนะ', W - 330, 60); arr(W - 176, 70, W - 122, 138, -10); note('ทางนี้โล่ง วิ่งเร็วกว่า?', W * .47, H - 44); arr(W * .46, H - 54, W * .35, H * .66, 20); g.fillStyle = '#E4572E'; g.strokeStyle = '#E4572E'; note('สนุกตรงไหน: ต้องเลือกว่าจะส่งใครก่อน', W * .5 - 210, H * .755); }
      else { note('ฐานเรา', 20, 130); note('ตีให้พัง!', W - 118, 116); g.fillStyle = '#E4572E'; note('จะส่งใครไปก่อนดี?', W * .3, 44); }
  }
  heat(ctx) {
    ctx.save(); for (const p of this.trail) { ctx.fillStyle = p[2] ? '#D9B3FF66' : '#FFF6E288'; ctx.fillRect(p[0] - 2, p[1] - 2, 4, 4); }
    for (const d of this.deaths) { const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, 62); g.addColorStop(0, d.s ? '#FFD23A3a' : '#FF3B1F55'); g.addColorStop(1, '#FF3B1F00'); ctx.fillStyle = g; ctx.fillRect(d.x - 62, d.y - 62, 124, 124); } ctx.restore();
  }
  notes(ctx) {
    const W = this.W, small = W < 760, L = small ? [[W * .3, 60, 'คนเล่นตายตรงนี้บ่อย', '#FFE27A', -.05]] : [[W * .3, 52, 'คนเล่นตายตรงนี้บ่อย ลดศัตรูลงหน่อย', '#FFE27A', -.04], [W * .6, this.H - 92, 'ไม่มีใครเดินมาทางนี้เลย', '#A9E3FF', .03]];
    ctx.font = `400 ${small ? 17 : 20}px ${HAND}`; for (const n of L) { const w = ctx.measureText(n[2]).width + 28; ctx.save(); ctx.translate(n[0], n[1]); ctx.rotate(n[4]); ctx.shadowColor = '#0006'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 4; ctx.fillStyle = n[3]; ctx.fillRect(0, 0, w, 42); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#1A1A1A'; ctx.fillText(n[2], 14, 28); ctx.restore(); }
  }
}

/* canvas host: sizes itself, runs only while visible */
class Stage {
  constructor(cv, o) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.o = o; this.on = false; this.last = 0; this.acc = 0; this.RM = matchMedia('(prefers-reduced-motion:reduce)');
    this.loop = this.loop.bind(this); this.size(); new ResizeObserver(() => this.size()).observe(cv);
    new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !this.on) { this.on = true; this.last = 0; requestAnimationFrame(this.loop); } else if (!v) this.on = false; }, { rootMargin: '60px' }).observe(cv);
  }
  size() {
    const r = this.cv.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 2 : 1.6), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (this.w === w && this.h === h) return;
    this.w = this.cv.width = w; this.h = this.cv.height = h; this.cw = r.width; this.ch = r.height; this.o.resize && this.o.resize(this, r.width / r.height); if (!this.on || this.RM.matches) this.paint();
  }
  paint() { this.o.draw && this.o.draw(this.ctx, this); }
  loop(now) {
    if (!this.on) return; requestAnimationFrame(this.loop); if (document.hidden) return; const dt = this.last ? Math.min(.05, (now - this.last) / 1000) : 1 / 60; this.last = now;
    if (!this.RM.matches || this.o.force) { this.acc += dt; let n = 0; while (this.acc >= 1 / 60 && n++ < 4) { this.o.step && this.o.step(1 / 60); this.acc -= 1 / 60; } if (n >= 4) this.acc = 0; }
    this.paint();
  }
}
window.RTS = { Sim, Stage, ART, INK, ready, readyInk, T, clamp, rng, torn, shape, FONT, HAND, MONO };
})();
