// 合戦の戦場。上に敵(赤)、下に味方(青)が、隊ごとに向かい合う。兵の絵は troops.js。
// battle.js が Stage.set で両軍のいまの姿を渡し、動きは act(狙う)→ ready(駆ける)→ go(打ちかかる)→ hit(当たる)の順に呼ぶ
var Stage = {};
(function () {
  var Z = null, R = Math.random; // いまの戦場 {cv, g, W, H, k, sq, fx, bg, ...}
  function now() { return performance.now(); }
  function sp() { return UI.fast ? .45 : 1; } // 速いときは、動きも縮める
  function off() { return !Z || UI.skip || UI.test || !Z.cv.isConnected; }
  // 隊の立つ場所(足もと)。画面に対する割合。前衛も後衛も横1列にそろえ、「後衛」の札で見分ける
  Stage.spot = function (v) { return [(v.lane + .5) / v.lanes, v.foe ? v.row ? .38 : .43 : v.row ? .92 : .84]; }; // 前衛は敵に近く、後衛はうしろに立つ
  Stage.size = function (w, h) { return Math.min(1.3, h / 350, w / 430); }; // 兵の大きさ
  // ---- 背景。1度だけ描いておく ----
  function back() {
    var W = Z.W, H = Z.H, q = SG.term(), wx = Z.wx, au = q === 3 || q === 4, wi = q === 5, m = document.createElement('canvas'), g, hz = H * .235, i, j, x, y, s, art = Troop.back(wi ? 'winter' : au ? 'autumn' : 'summer');
    m.width = W * Z.k; m.height = H * Z.k; g = m.getContext('2d'); g.scale(Z.k, Z.k); Z.bg = m; Z.hz = hz; function rnd(n) { var v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); }
    if (art) { s = Math.max(W / art.width, H / art.height); g.drawImage(art, (W - art.width * s) / 2, (H - art.height * s) * .3, art.width * s, art.height * s); }
    else {
      var sky = { fine: au ? ['#5f86ad', '#f6c98a'] : ['#5fa5da', '#e9eecb'], rain: ['#3d4a58', '#8d99a0'], fog: ['#aab4b3', '#dedccb'], wind: ['#8f9fae', '#ead7a6'] }[wx], far = wi ? ['#9fb2bf', '#7f97a5'] : au ? ['#8a5a4a', '#6d3f2e'] : ['#6d9a96', '#3f7159'], gd = wi ? ['#e9eeec', '#bccbcf'] : au ? ['#d59b45', '#94602a'] : ['#93b955', '#55803a'];
      s = g.createLinearGradient(0, 0, 0, hz); s.addColorStop(0, sky[0]); s.addColorStop(1, sky[1]); g.fillStyle = s; g.fillRect(0, 0, W, hz + 4); if (wx === 'fine') { g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(W * .82, hz * .36, Math.min(W, H) * .045, 0, 7); g.fill(); }
      for (i = 0; i < 2; i++) { x = W * (i + rnd(i + 3)) / 2; y = hz * (.12 + rnd(i + 8) * .45); var cw = Math.min(150, W * .2) * (.6 + rnd(i) * .7); [['#1b151218', 4], [wx === 'rain' ? '#5b6875' : '#ffffffd9', 0]].forEach(function (c) { g.fillStyle = c[0]; g.beginPath(); for (j = 0; j < 5; j++) { g.moveTo(x, y); g.ellipse(x + (j - 2) * cw * .2, y + c[1] - (j % 2) * cw * .06, cw * .17, cw * (.09 - Math.abs(j - 2) * .02), 0, 0, 7); } g.fill(); }); }
      far.forEach(function (c, j) { g.fillStyle = c; g.beginPath(); g.moveTo(0, hz + 4); for (x = 0; x <= W + 8; x += 8) g.lineTo(x, hz - H * (j ? .055 : .12) * (.42 + .4 * Math.sin(x / 90 + j * 2.2) * Math.sin(x / 210 + 1 + j) + .13 * Math.sin(x / 23 + j) * Math.sin(x / 57))); g.lineTo(W + 20, hz + 4); g.fill(); });
      s = g.createLinearGradient(0, hz, 0, H); s.addColorStop(0, gd[0]); s.addColorStop(1, gd[1]); g.fillStyle = s; g.fillRect(0, hz, W, H - hz);
      for (i = 0; i < 5; i++) { y = hz + (H - hz) * Math.pow(rnd(i + 20), 1.3); x = rnd(i + 70) * W; var w = (60 + rnd(i + 5) * 150) * (.4 + (y - hz) / (H - hz)); g.fillStyle = '#2a1d1914'; g.beginPath(); g.ellipse(x, y, w, w * .1, 0, 0, 7); g.fill(); } // 地の起伏
      for (i = 0; i < W / 26; i++) { x = i * 26 + rnd(i) * 20; y = hz + 3; var h = H * (.03 + rnd(i + 30) * .035); g.fillStyle = wi ? '#5f7d80' : au ? i % 3 ? '#a5432a' : '#c77a2b' : i % 3 ? '#2f5a40' : '#40714a'; g.beginPath(); g.ellipse(x, y - h * .45, h * .8, h * .62, 0, 0, 7); g.ellipse(x + h * .7, y - h * .3, h * .6, h * .42, 0, 0, 7); g.fill(); }
    }
    if (!art) { g.lineCap = 'round'; for (i = 0; i < 12; i++) { var d = Math.pow(rnd(i + 200), .8), z = .5 + d * 1.5; x = rnd(i + 60) * W; y = hz + 12 + d * (H - hz - 8); g.strokeStyle = wi ? i % 2 ? '#8b9a80' : '#fff' : au ? i % 3 ? '#7c4a1c' : '#f2cf7c' : i % 3 ? '#3d6630' : '#c3dc84'; g.globalAlpha = .55; g.lineWidth = 1.1 * z; g.beginPath(); for (j = -2; j < 3; j++) { g.moveTo(x + j * 1.6 * z, y); g.quadraticCurveTo(x + j * 2 * z, y - 5 * z, x + j * 4.2 * z, y - (10 - Math.abs(j) * 1.6) * z); } g.stroke(); } g.globalAlpha = 1;
      if (au) for (i = 0; i < 9; i++) { x = i % 2 ? W - rnd(i) * W * .14 : rnd(i) * W * .14; y = H * (.6 + rnd(i + 4) * .42); g.strokeStyle = '#8a5a28'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 30, x + 13, y - 46); g.stroke(); g.strokeStyle = '#fbf0d6'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x + 9, y - 38); g.quadraticCurveTo(x + 15, y - 52, x + 27, y - 52); g.stroke(); } } // すすき
    if (wx === 'rain') { g.fillStyle = '#1a2a4452'; g.fillRect(0, 0, W, H); } if (wx === 'fog') { g.fillStyle = '#e6e6da55'; g.fillRect(0, 0, W, H); }
  }
  // ---- 隊。先頭に大きな兵、うしろに小さな兵 ----
  var MAX = [3, 3, 3, 3, 2], BIG = [1.06, .84, 1.06, 1.06, .84], OFF = [[0, 0], [-27, -34], [27, -34]], OFFH = [[0, 0], [-27, -38], [27, -38]], OFFC = [[0, 0], [26, -32]];
  function many(v) { return v.out || v.n <= 0 ? 0 : Math.max(1, Math.min(MAX[v.t], Math.ceil(v.n / v.n0 * MAX[v.t]))); }
  function squad(v) {
    var p = Stage.spot(v), s = { i: v.i, t: v.t, foe: v.foe, d: v.foe ? -1 : 1, hx: p[0] * Z.W, hy: p[1] * Z.H, k: 'idle', t0: now(), dur: 0, men: [] }, o = v.t === 1 ? OFFH : v.t === 4 ? OFFC : OFF; s.x = s.hx; s.y = s.hy;
    for (var j = 0; j < many(v); j++) s.men.push({ x: o[j][0], y: o[j][1], big: !j, p: R() }); return s;
  }
  function pose(s, k, ms, then) { s.k = k; s.t0 = now(); s.dur = ms * sp(); s.then = then; }
  function rest(s) { s.k = s.g ? 'guard' : 'idle'; s.t0 = now(); s.dur = 0; s.then = null; }
  function move(s, x, y, ms, run) { s.x0 = s.x; s.y0 = s.y; s.x1 = x; s.y1 = y; s.m0 = now(); s.md = ms * sp(); if (run) { s.k = 'run'; s.t0 = now(); s.dur = 0; } }
  function find(i) { return Z.sq.filter(function (s) { return s.i === i; })[0]; }
  function up(s) { return s.men.filter(function (m) { return !m.f; }); }
  // ---- 飛ぶもの、煙、数字 ----
  function fx(o) { o.t0 = now() + (o.wait || 0) * sp(); o.ms = o.ms * sp(); Z.fx.push(o); }
  function puff(x, y, n, col, r) { for (var i = 0; i < n; i++) fx({ k: 'puff', x: x + (R() - .5) * 30, y: y - R() * 8, vx: (R() - .5) * 40, vy: -10 - R() * 22, r: (r || 7) * (.6 + R() * .7), col: col, ms: 380 + R() * 260, wait: R() * 60 }); }
  function spark(x, y, big) { fx({ k: 'spark', x: x, y: y, r: (big ? 46 : 30) * Z.sc, ms: 230, a: R() * 3 }); }
  function txt(s, t, col, big, dy, z) { fx({ k: 'txt', x: s.hx, y: s.hy - 58 * Z.sc + (dy || 0), t: t, col: col, z: z || (big ? 30 : 23), ms: 1050 }); }
  function ring(g, s, col, T) { var q = 1 + .06 * Math.sin(T / 110); g.lineWidth = 4; g.strokeStyle = '#1b1512b0'; g.beginPath(); g.ellipse(s.x, s.y - 2, 46 * Z.sc * q, 15 * Z.sc * q, 0, 0, 7); g.lineWidth = 7; g.stroke(); g.lineWidth = 4; g.strokeStyle = col; g.stroke(); g.globalAlpha = .28; g.fillStyle = col; g.fill(); g.globalAlpha = 1; }
  function draw() {
    if (!Z) return; if (!Z.cv.isConnected) { Z = null; return; } var g = Z.g, T = now(), sk = T < Z.shake ? (R() - .5) * 9 : 0; requestAnimationFrame(draw);
    g.setTransform(Z.k, 0, 0, Z.k, 0, 0); g.drawImage(Z.bg, 0, 0, Z.W, Z.H); weather(g, T); g.translate(sk, sk * .6); var l = [], pick = Z.pick != null && find(Z.pick); // 雨や霧は、兵のうしろに描く
    Z.sq.forEach(function (s) {
      if (s.m0 != null) { var q = Math.min(1, (T - s.m0) / (s.md || 1)); s.x = s.x0 + (s.x1 - s.x0) * q; s.y = s.y0 + (s.y1 - s.y0) * q; if (q >= 1) { s.m0 = null; if (s.k === 'run' && !s.keep) rest(s); } }
      if (s.dur && T - s.t0 > s.dur) { var th = s.then; rest(s); if (th) th(); } if (pick && s === pick) return; if (pick && s.no) alone(g, s, T); else s.men.forEach(function (m) { l.push([s, m, s.y + m.y * Z.sc]); });
      if (Z.a === s.i && !s.foe && !pick) ring(g, s, '#ffd02e', T); else if (Z.to.indexOf(s.i) >= 0) ring(g, s, Z.help ? '#7fe09a' : '#ff4a2e', T);
    });
    l.sort(function (a, b) { return a[2] - b[2]; }).forEach(function (e) {
      var s = e[0], m = e[1], x = s.x + m.x * Z.sc, y = e[2], k = s.k, t, z = Z.sc * BIG[s.t] * (m.big ? 1 : .5), a = 1; t = s.dur ? Math.min(.999, Math.max(0, (T - s.t0) / s.dur - m.p * .07)) : ((pick && k !== 'run' ? Z.still : T) - s.t0) / (k === 'run' ? 420 * Math.max(.6, sp()) : 1500) + m.p;
      if (m.f) { if (T < m.f) t = 0; k = 'fall'; t = Math.min(1, Math.max(0, T - m.f) / (520 * sp())); a = 1 - Math.max(0, (T - m.f) / sp() - 750) / 500; if (a <= 0) { m.dead = 1; return; } }
      if (s.gone) a = Math.max(0, 1 - (T - s.gone) / (900 * sp())); g.globalAlpha = .28 * a; g.fillStyle = '#1b1512'; g.beginPath(); g.ellipse(x + (s.t === 4 ? 12 * z * s.d : 0), y, (s.t === 1 ? 44 : s.t === 4 ? 48 : 21) * z, 6 * z, 0, 0, 7); g.fill(); g.globalAlpha = a; Troop.man(g, s.t, s.foe, k, t, x, y, z, s.gone ? !s.foe : s.foe); g.globalAlpha = 1;
      if (k === 'run' && m.big && R() < .12) puff(x - 16 * s.d * z, y, 1, '#e9dcb4', 6);
    }); if (pick) alone(g, pick, T, true); Z.sq.forEach(function (s) { s.men = s.men.filter(function (m) { return !m.dead; }); }); Z.sq = Z.sq.filter(function (s) { return !s.gone || T - s.gone < 900 * sp(); });
    Z.fx = Z.fx.filter(function (f) { return T < f.t0 + f.ms; }); Z.fx.forEach(function (f) { if (T >= f.t0) eff(g, f, (T - f.t0) / f.ms); });
  }
  // 命令を選んでいるあいだの、選んだ隊と、攻めの届かない隊。別の紙に描いてから、ふちや影の色を付ける
  var P1 = document.createElement('canvas'), P2 = document.createElement('canvas');
  function alone(g, s, T, on) {
    var z = Z.sc, k = Z.k, w = Math.ceil(260 * z), h = Math.ceil(225 * z), ox = w / 2, oy = h - 26 * z, q = (T - Z.pt) / 620, hop = on ? Math.abs(Math.sin(q * Math.PI)) * 9 * z : 0, a = P1.getContext('2d'), b = P2.getContext('2d'), i, W2 = w * k, H2 = h * k;
    [P1, P2].forEach(function (c) { if (c.width !== Math.round(W2) || c.height !== Math.round(H2)) { c.width = W2; c.height = H2; } }); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, W2, H2); a.setTransform(k, 0, 0, k, 0, 0);
    s.men.slice().sort(function (m, n) { return m.y - n.y; }).forEach(function (m) {
      var y = m.y * z, v = z * BIG[s.t] * (m.big ? 1 : .5); g.globalAlpha = .28; g.fillStyle = '#1b1512'; g.beginPath(); g.ellipse(s.x + m.x * z, s.y + y, (s.t === 1 ? 44 : s.t === 4 ? 48 : 21) * v, 6 * v, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      Troop.man(a, s.t, s.foe, on ? s.t === 1 ? 'run' : 'cheer' : 'idle', on ? (q / 2 + m.p * .2) % 1 : m.p, ox + m.x * z, oy + y - (m.big ? hop : hop * .6), v, s.foe);
    });
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop'; if (!on) { a.fillStyle = '#28303a99'; a.fillRect(0, 0, W2, H2); } a.globalCompositeOperation = 'source-over';
    if (on) { b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, W2, H2); b.drawImage(P1, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#ffe033'; b.fillRect(0, 0, W2, H2); for (i = 0; i < 16; i++) g.drawImage(P2, s.x - ox + Math.cos(i * .3927) * 4.5, s.y - oy + Math.sin(i * .3927) * 4.5, w, h); }
    g.drawImage(P1, s.x - ox, s.y - oy, w, h);
  }
  function eff(g, f, q) {
    var x, y; g.save();
    if (f.k === 'puff') { g.globalAlpha = (1 - q) * .75; g.fillStyle = f.col; g.beginPath(); g.arc(f.x + f.vx * q, f.y + f.vy * q, f.r * (1 + q * 1.5), 0, 7); g.fill(); }
    else if (f.k === 'arrow' || f.k === 'ball') { var h = f.k === 'arrow' ? f.h : f.h; x = f.x + (f.x1 - f.x) * q; y = f.y + (f.y1 - f.y) * q - Math.sin(q * 3.14) * h; g.translate(x, y); if (f.k === 'ball') { g.fillStyle = '#1b1512'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.fillStyle = '#8c99a3'; g.beginPath(); g.arc(-2, -2.4, 2.2, 0, 7); g.fill(); } else { g.rotate(Math.atan2(f.y1 - f.y - Math.cos(q * 3.14) * 3.14 * h, f.x1 - f.x)); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = '#1b1512'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(6, 0); g.stroke(); g.lineWidth = 1.8; g.strokeStyle = '#fff3cf'; g.stroke(); g.fillStyle = '#fff'; g.fillRect(-24, -3, 7, 6); } }
    else if (f.k === 'shot') { g.globalAlpha = 1 - q; g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = '#fff4b0'; x = f.x + (f.x1 - f.x) * q; g.beginPath(); y = f.y + (f.y1 - f.y) * q; g.moveTo(x, y); g.lineTo(x + (f.x1 - f.x) * .2, y + (f.y1 - f.y) * .2); g.stroke(); }
    else if (f.k === 'flash') { g.translate(f.x, f.y); g.scale(f.z, f.z); g.globalAlpha = 1 - q * q; g.fillStyle = '#ffb02e'; star(g, 25 * (1 - q * .4), 8, 9); g.fillStyle = '#fff8d8'; star(g, 14 * (1 - q * .4), 5, 8); }
    else if (f.k === 'spark') { g.translate(f.x, f.y); g.rotate(f.a); g.globalAlpha = 1 - q * q; g.fillStyle = '#1b1512'; star(g, f.r * (.6 + q * .55) + 4, f.r * .32 + 3, 8); g.fillStyle = '#ffd23f'; star(g, f.r * (.6 + q * .55), f.r * .32, 8); g.fillStyle = '#fff'; star(g, f.r * .5, f.r * .2, 8); }
    else if (f.k === 'glow') { g.globalAlpha = (1 - q) * .9; g.fillStyle = f.col; x = f.x + Math.sin(q * 7 + f.a) * 5; y = f.y - q * 80 * Z.sc; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 5.5, y + 1); g.lineTo(x + 2, y + 1); g.lineTo(x + 2, y + 8); g.lineTo(x - 2, y + 8); g.lineTo(x - 2, y + 1); g.lineTo(x - 5.5, y + 1); g.fill(); }
    else if (f.k === 'fire') { x = f.x + Math.sin(q * 9 + f.a) * 4; y = f.y - q * 34; g.globalAlpha = 1 - q; g.fillStyle = q < .4 ? '#ffd23f' : '#ff6a2a'; g.beginPath(); g.ellipse(x, y, 7 * (1 - q * .6), 13 * (1 - q * .5), 0, 0, 7); g.fill(); }
    else if (f.k === 'txt') { var u = q < .14 ? 1.7 - q * 5 : 1; g.globalAlpha = q > .75 ? (1 - q) * 4 : 1; g.translate(Math.max(56, Math.min(Z.W - 56, f.x)), f.y - q * 13); g.scale(u, u); g.font = '800 ' + f.z + 'px "Zen Kaku Gothic New","Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#1b1512'; g.strokeText(f.t, 0, 0); g.fillStyle = f.col; g.fillText(f.t, 0, 0); } g.restore();
  }
  function star(g, r, r2, n) { g.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n, d = i % 2 ? r2 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); }
  function weather(g, T) {
    var W = Z.W, H = Z.H, i, x, y; if (Z.wx === 'rain') { g.strokeStyle = '#e6eef270'; g.lineWidth = 1.4; g.beginPath(); for (i = 0; i < 26; i++) { x = (i * 137 + T * .16) % (W + 40); y = (i * 71 + T * .75) % (H + 30); g.moveTo(W + 20 - x, y - 20); g.lineTo(W + 14 - x, y); } g.stroke(); }
    if (Z.wx === 'fog') { for (i = 0; i < 4; i++) { x = ((i * 190 + T * .012) % (W + 360)) - 180; g.fillStyle = '#f7f3e6'; g.globalAlpha = .3; g.beginPath(); g.ellipse(x, H * (.52 + i * .13), 170, 17, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (Z.wx === 'wind') { g.fillStyle = '#6f8f3e'; for (i = 0; i < 12; i++) { x = (i * 97 + T * .22) % (W + 20); y = H * .2 + (i * 53) % (H * .7) + Math.sin(T / 300 + i) * 9; g.save(); g.translate(x, y); g.rotate(T / 200 + i); g.fillRect(-4, -1.6, 8, 3.2); g.restore(); } }
  }
  // ---- battle.js から呼ぶ ----
  function fit() { var r = UI.rect(Z.cv), k = UI.dpr(); if (r.width < 40 || r.height < 40 || k === Z.k && Math.abs(r.width - Z.W) < 1 && Math.abs(r.height - Z.H) < 1) return; Z.cv.width = r.width * k; Z.cv.height = r.height * k; Z.k = k; Z.W = r.width; Z.H = r.height; Z.sc = Stage.size(r.width, r.height); back(); if (Z.l) { Z.sq = Z.l.filter(function (v) { return !v.out; }).map(squad); Z.sq.forEach(function (s) { s.g = Z.l.some(function (v) { return v.i === s.i && v.g; }); rest(s); }); } }
  Stage.open = function (cv, wx) {
    Z = null; if (UI.test || !cv) return; Z = { cv: cv, g: cv.getContext('2d'), W: 0, H: 0, sq: [], fx: [], to: [], a: null, wx: wx, shake: 0 }; fit(); if (!Z.W) { Z = null; return; } if (window.ResizeObserver) new ResizeObserver(function () { if (Z && Z.cv === cv) fit(); }).observe(cv); requestAnimationFrame(draw);
  };
  window.addEventListener('resize', function () { if (Z && Z.cv.isConnected) fit(); });
  Stage.sky = function (wx) { if (!Z || Z.wx === wx) return; Z.wx = wx; back(); };
  Stage.set = function (l) { // 両軍のいまの姿。v: {i, t, foe, n, n0, row, out, lane, lanes, g(守り), no(いま選んでいる隊の攻めが届かない。薄く描く)}
    if (!Z) return; Z.l = l; l.forEach(function (v) {
      var s = find(v.i), p = Stage.spot(v), n = many(v); if (!s || s.gone) { if (!v.out && !s) Z.sq.push(squad(v)); return; } if (UI.skip) { Z.sq[Z.sq.indexOf(s)] = v.out ? Object.assign(squad(v), { gone: 1 }) : squad(v); return; }
      s.g = v.g; s.no = v.no; if (s.k === 'idle' || s.k === 'guard') s.k = s.g ? 'guard' : 'idle'; if (v.out === 2) { s.gone = now(); move(s, s.x, s.y + (s.foe ? -60 : 60) * Z.sc, 900, true); return; }
      var u = up(s), d = u.length - n; u.slice().reverse().slice(0, Math.max(0, d)).forEach(function (m, i) { m.f = now() + i * 45 * sp(); }); if (v.out && !s.end) s.end = 1; for (; d < 0; d++) { var o = squad(v).men[n + d]; if (o) s.men.push(o); }
      var x = p[0] * Z.W, y = p[1] * Z.H; if (Math.abs(x - s.hx) + Math.abs(y - s.hy) > 2) { s.hx = x; s.hy = y; move(s, x, y, 380, true); }
    });
  };
  Stage.act = function (a, to, help) { if (off()) return; Z.a = a; Z.to = to; Z.help = help; };
  Stage.pick = function (i) { if (!Z || Z.pick === i) return; if (Z.pick == null) Z.still = now(); Z.pick = i; Z.pt = now(); }; // 命令を選んでいる隊。黄色で囲み、この隊だけが動く。null なら、みな動く
  Stage.calm = function () { if (Z) { Z.a = null; Z.to = []; } };
  Stage.ready = function () { // 前へ駆ける。弓と鉄砲は、ねらいをつける
    if (off()) return; var s = find(Z.a), t = find(Z.to[0]); if (!s || !t || Z.help) return; if (s.t < 2) { s.keep = 1; var b = Troop.art(s.t, s.foe); move(s, t.hx - s.d * (b ? 18 : s.t ? 78 : 64) * Z.sc, t.hy + s.d * (b ? 46 : 7) * Z.sc, 250, true); } else pose(s, 'atk', 620);
  };
  Stage.go = function () { // 打ちかかる。190ミリ秒あとに hit が来る
    if (off()) return; var s = find(Z.a); if (!s) return; if (Z.help || !Z.to.length) { pose(s, 'cheer', 900); return; } s.keep = 0; if (s.t < 2) { s.m0 = null; pose(s, 'atk', 440); return; }
    s.t0 = now() - .5 * 620 * sp(); s.k = 'atk'; s.dur = 620 * sp(); up(s).forEach(function (m, i) {
      var z = Z.sc * (m.big ? 1 : .56), b = Troop.art(s.t, s.foe), x = s.x + m.x * Z.sc + (b ? 0 : (s.t === 4 ? 66 : 38) * z * s.d), y = s.y + m.y * Z.sc - (b ? s.d > 0 ? 70 : 30 : s.t === 4 ? 30 : 50) * z, q = find(Z.to[i % Z.to.length]); if (!q) return; var e = q.men[i % (q.men.length || 1)] || { x: 0, y: 0 }, x1 = q.x + e.x * Z.sc, y1 = q.y + (e.y - 38) * Z.sc, w = 15 + (i % 3) * 14;
      if (s.t === 2) [0, 1].forEach(function (j) { fx({ k: 'arrow', x: x, y: y, x1: x1 + j * 14, y1: y1 + j * 8, h: Z.H * .13, ms: 175, wait: w + j * 40 }); }); else { fx({ k: 'flash', x: x, y: y, z: z * (s.t === 4 ? 1.9 : 1.1), ms: 170, wait: w }); for (var j = 0; j < (s.t === 4 ? 7 : 3); j++) fx({ k: 'puff', x: x + j * 4 * s.d, y: y, vx: 30 * (R() - .3) * s.d, vy: -s.d * 14 - R() * 20, r: (s.t === 4 ? 15 : 10) * z, col: '#f3efe6', ms: 620 + R() * 380, wait: w + 20 }); fx(s.t === 4 ? { k: 'ball', x: x, y: y, x1: x1, y1: y1 + 20, h: Z.H * .1, ms: 170, wait: w } : { k: 'shot', x: x, y: y, x1: x1, y1: y1, ms: 120, wait: w }); }
    }); if (s.t === 4) Z.shake = now() + 180 * sp();
  };
  function hurt(s, h, crit) { up(s).forEach(function (m, i) { if (i < 3) spark(s.x + (m.x + (R() - .5) * 14) * Z.sc, s.y + (m.y - 42) * Z.sc, crit); }); puff(s.x, s.y, 5, '#e9dcb4', 8); if (!s.gone && s.k !== 'atk') { pose(s, 'hit', 420); s.m0 = null; s.y = s.hy - s.d * -8 * Z.sc; s.x = s.hx; move(s, s.hx, s.hy, 300); } }
  Stage.hit = function (hs, notes) { // 兵が減る分は、先に Stage.set で伝わっている
    if (off()) return; var a = find(Z.a), big = false; (hs || []).forEach(function (h) { var s = find(h.d); if (!s) return; if (h.miss) return txt(s, '外れ', '#d9d2c4'); big = big || h.crit || h.join; hurt(s, h, h.crit || h.join); txt(s, '−' + UI.num(h.n), h.crit || h.join ? '#ffd23f' : '#fff', h.crit || h.join); if (h.out) txt(s, h.out === 2 ? '逃走' : '壊滅', '#ff9b7d', 1, 32); });
    if (big || a && a.t === 4) Z.shake = now() + 200 * sp(); var cnt = {}; (notes || []).forEach(function (n) { var s = find(n[0]); if (!s) return; cnt[n[0]] = (cnt[n[0]] || 0) + 1; txt(s, n[1], n[2] ? '#c9f59a' : '#d9d2c4', 0, (hs && hs.some(function (h) { return h.d === n[0]; }) ? 28 : 0) + (cnt[n[0]] - 1) * 23, 19); if (n[1] === '炎上') Stage.fire([n[0]]); if (n[2] && a && s.foe === a.foe) { pose(s, 'cheer', 760); for (var i = 0; i < 12; i++) fx({ k: 'glow', x: s.x + (R() - .5) * 90 * Z.sc, y: s.y - R() * 20 * Z.sc, a: R() * 6, col: s.foe ? '#ffd0a0' : '#bfe4ff', ms: 620, wait: R() * 220 }); } });
    if (a && a.t < 2 && hs && hs.length) setTimeout(function () { if (Z && !a.gone) move(a, a.hx, a.hy, 260, a.k !== 'atk'); }, 330 * sp());
  };
  Stage.back = function (h) { if (off()) return; var a = find(Z.a), s = find(Z.to[0]); if (!a || !s) return; if (up(s).length) pose(s, 'atk', 420); setTimeout(function () { if (!Z) return; up(a).forEach(function (m, i) { if (i < 3) spark(a.x + m.x * Z.sc, a.y + (m.y - 42) * Z.sc, 1); }); txt(a, '反撃 −' + UI.num(h.n), '#ffd23f'); }, 120 * sp()); };
  Stage.guard = function () { if (off()) return; var s = find(Z.a); if (!s) return; s.g = 1; rest(s); puff(s.x, s.y, 4, '#e9dcb4', 7); txt(s, '守り', '#bfe4ff'); };
  Stage.say = function (t) { if (off()) return; var s = find(Z.a); if (s) { pose(s, 'hit', 700); txt(s, t, '#ffd0a0'); } };
  Stage.fire = function (l) { if (off()) return; l.forEach(function (i) { var s = find(i); if (s) for (var k = 0; k < 26; k++) fx({ k: 'fire', x: s.x + (R() - .5) * 96 * Z.sc, y: s.y - R() * 24 * Z.sc, a: R() * 6, ms: 420 + R() * 300, wait: R() * 420 }); }); };
  Stage.close = function () { Z = null; };

  // ---- 城攻め。城の絵の上に、寄せ手と城兵を重ねる ----
  var V = null;
  var run = false; // 描く輪は、いつも1つだけ
  Stage.castle = function (cv, o) { // o: {t: [寄せ手の兵科], me: 攻め手なら0, g: 城に兵がいるか, あとは castle.js の Castle.make へ}
    if (UI.test || !cv) return; var r = UI.rect(cv), k = UI.dpr(); if (!r.width) return; cv.width = r.width * k; cv.height = r.height * k; var z = Math.min(r.width / 292, r.height / 238), rest = r.height / z - 238; V = { // 城の両わきのやぐらから、手前の兵まで、いつも全部入れる
      cv: cv, g: cv.getContext('2d'), k: k, z: z, ox: (r.width - 600 * z) / 2, oy: (rest * .66 - 11) * z, W: r.width, H: r.height, me: o.me, m: [], d: [], go: 0 }; V.s = Castle.make(V.W, V.H, k, z, V.ox, V.oy, o);
    var lo = -V.ox / z + 16, hi = 600 + V.ox / z - 16, i, n = 12; for (i = 0; i < n; i++) { var l = i % 2 === 0, q = Math.floor(i / 2) / (n / 2 - 1), w = (hi - lo) / 2 - 62; V.m.push({ x: l ? lo + q * w * .94 : hi - q * w * .94, y: 226 + (i % 3) * 8, t: o.t[i % o.t.length], l: !l, p: R(), h: R() }); } if (o.g) [-66, -36, 36, 66].forEach(function (x, j) { V.d.push({ x: 300 + x, y: 147 + (j % 2) * 3, t: j % 2 ? 2 : 3, l: x < 0, p: R() }); }); V.m.sort(function (a, b) { return a.y - b.y; }); if (!run) { run = true; requestAnimationFrame(cdraw); }
  };
  function cdraw() {
    if (!V || !V.cv.isConnected) { V = null; run = false; return; } requestAnimationFrame(cdraw); var g = V.g, T = now(), q = V.go ? (T - V.go) / V.ms : -1; sk = q > .4 && q < .95 ? Math.sin(T / 22) * 2.2 : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.s.back, sk * V.k, 0); g.setTransform(V.k, 0, 0, V.k, 0, 0); g.translate(V.ox, V.oy); g.scale(V.z, V.z); Castle.live(g, V.s, T);
    V.d.forEach(function (m) { Troop.put(g, m.t, V.me === 0, q >= 0 ? 'atk' : 'idle', q >= 0 ? (q * 2 + m.p) % 1 : T / 1500 + m.p, m.x, m.y, .33, m.l); }); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.s.front, sk * V.k, 0); g.restore(); Castle.live(g, V.s, T, true); if (q > 0 && q < 1) Castle.dust(g, q);
    V.m.forEach(function (m) { var x = m.x, y = m.y, k = 'idle', t = T / 1500 + m.p, near = m.t < 2; if (q >= 0) { var r = Math.min(1, q / .45), tx = 300 + (m.x - 300) * .42, ty = 208 + (m.y - 226) * .6; if (near) { x += (tx - x) * r; y += (ty - y) * r; k = r < 1 ? 'run' : 'atk'; t = r < 1 ? T / 420 + m.p : (q * 3 + m.p) % 1; } else { k = 'atk'; t = (q * 2 + m.p * .3) % 1; } if (q > .6 && m.h < V.loss) { k = 'fall'; t = Math.min(1, (q - .6) * 3); } } g.globalAlpha = .25; g.fillStyle = '#1b1512'; g.beginPath(); g.ellipse(x, y, m.t === 1 ? 18 : 9, 2.6, 0, 0, 7); g.fill(); g.globalAlpha = 1; Troop.put(g, m.t, V.me === 1, k, t, x, y, .42, m.l); });
    if (q >= 0 && q < 1) for (var i = 0; i < 16; i++) { var p = (q * 2.4 + i / 16) % 1, up = i % 2, a = up ? [90 + i * 28, 205] : [230 + i * 10, 118], b = up ? [230 + (i * 37) % 140, 110] : [110 + (i * 61) % 380, 222], x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p - Math.sin(p * 3.14) * 34, dx = b[0] - a[0], dy = b[1] - a[1] - Math.cos(p * 3.14) * 106, d = Math.hypot(dx, dy); if (!up && !V.d.length) continue; g.strokeStyle = '#1b1512'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx / d * 13, y - dy / d * 13); g.stroke(); g.strokeStyle = '#fff3cf'; g.lineWidth = 1.2; g.stroke(); }
  }
  Stage.storm = function (loss) { if (!V || UI.test) return false; V.go = now(); V.ms = 1150 * sp(); V.loss = loss; return V.ms; };
})();
