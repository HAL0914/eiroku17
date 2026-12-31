// 合戦の兵。5つの兵科(足軽・騎馬・弓・鉄砲・大筒)を、骨組みの姿勢から描く。味方は青、敵は赤の兜と胸当て。
// Troop.draw(ctx, 兵科, 敵か, 動き, 0〜1の時) は、足もとを原点に、右向きで描く。背の高さはおよそ95
var Troop = {};
(function () {
  var INK = '#1b1512', SKIN = '#eab98b', SKD = '#c98d5f', STEEL = '#dfe6ea', STD = '#8c99a3', WOOD = '#8a5a30', GOLD = '#f0c04a', GOD = '#a87414', CLOTH = '#efe6d2', CLD = '#c6b797';
  var PAL = [{ m: '#2f6fe0', l: '#7fb4ff', d: '#173f93', k: '#0f2a63', c: '#ffffff', p: '#34415e' }, { m: '#d8342a', l: '#ff8b74', d: '#8d1712', k: '#5b0d0b', c: '#ffe08a', p: '#5b3a38' }];
  var c, C; // いまの紙と色
  function sh(col, w, f) { c.beginPath(); f(); if (col) { c.fillStyle = col; c.fill(); } if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); } }
  function poly(p) { c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
  function line(p, w, col) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  function limb(p, w, col) { line(p, w + 3.2, INK); line(p, w, col); }
  function grad(x0, y0, x1, y1, a, b, d) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, d); return g; }
  function joint(a, b, l1, l2, s) { // 2本の骨のあいだの関節。s: 曲がる向き
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - .01) || .01, k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); return [a[0] + dx / d * k - dy / d * h * s, a[1] + dy / d * k + dx / d * h * s];
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ez(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function key(t, l) { for (var i = 1; i < l.length; i++) if (t <= l[i][0]) { var k = ez((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0] || 1)); return l[i - 1].slice(1).map(function (v, j) { return mix(v, l[i][j + 1], k); }); } return l[l.length - 1].slice(1); } // [時, 値...] の列をなめらかにつなぐ
  // ---- 体の部品 ----
  function leg(h, f, far) {
    var k = joint(h, [f[0], f[1] - 4], 15, 15, -1); limb([h[0], h[1], k[0], k[1]], 9.5, far ? '#8f8671' : CLD); limb([k[0], k[1], f[0], f[1] - 4], 6.5, far ? C.k : C.p);
    if (!far) { line([mix(k[0], f[0], .25) + 1.6, mix(k[1], f[1] - 4, .25), mix(k[0], f[0], .85) + 1.6, mix(k[1], f[1] - 4, .85)], 1.6, C.l); }
    sh(far ? '#8d6b45' : '#b98d5a', 1.6, function () { c.moveTo(f[0] - 4.5, f[1]); c.quadraticCurveTo(f[0] - 4, f[1] - 6, f[0] + 1, f[1] - 5.5); c.quadraticCurveTo(f[0] + 8, f[1] - 4, f[0] + 8.5, f[1]); c.closePath(); });
  }
  function arm(s, h, far, b) {
    var e = joint(s, h, 13, 13, b || 1); limb([s[0], s[1], e[0], e[1]], 7.5, far ? CLD : CLOTH); limb([e[0], e[1], h[0], h[1]], 6, far ? C.d : C.m); if (!far) line([mix(e[0], h[0], .3), mix(e[1], h[1], .3) - 1.4, mix(e[0], h[0], .8), mix(e[1], h[1], .8) - 1.4], 1.5, C.l);
    sh(far ? SKD : SKIN, 1.6, function () { c.arc(h[0], h[1], 3.9, 0, 7); });
  }
  function sode(x, y, far, a) { // 肩の盾
    c.save(); c.translate(x, y); c.rotate(a || 0); sh(far ? C.d : grad(-7, 0, 8, 0, C.l, C.m, C.d), 1.9, function () { c.moveTo(-7, -4); c.quadraticCurveTo(0, -8, 7, -4); c.lineTo(8.5, 12); c.lineTo(-8.5, 12); c.closePath(); });
    [0, 4, 8].forEach(function (y) { line([-7.6, y, 7.6, y], 1.1, C.k); }); if (!far) [-4, 0, 4].forEach(function (x) { line([x, 1, x, 11], 1.2, C.c); }); line([-6.6, -4, 0, -6, 6.6, -4], 1.8, GOLD); c.restore();
  }
  function torso() { // 腰を原点に描く胴と草摺
    [[-12, -.24], [-4.6, -.08], [3, .08], [10, .24]].forEach(function (p, i) { c.save(); c.translate(p[0], 0); c.rotate(-p[1]); sh(i < 1 ? C.d : grad(0, 0, 0, 15, C.m, C.m, C.d), 1.8, function () { poly([-4.4, -2, 4.8, -2, 5.6, 14, -5.2, 14]); }); [3, 7.5].forEach(function (y) { line([-4.6, y, 5, y], 1.1, C.k); }); line([0, 0, 0, 12.5], 1.5, C.c); line([-4.6, 12.4, 5, 12.4], 1.6, GOLD); c.restore(); });
    sh(grad(-13, -30, 14, -4, C.l, C.m, C.d), 2.2, function () { c.moveTo(-10, -28); c.quadraticCurveTo(1, -33, 12, -28); c.quadraticCurveTo(16, -14, 12, 0); c.lineTo(-11.5, 0); c.quadraticCurveTo(-15, -14, -10, -28); });
    [-22, -16, -10, -5].forEach(function (y) { c.beginPath(); c.moveTo(-12.4, y); c.quadraticCurveTo(3, y + 3, 13.4, y); c.lineWidth = 1.2; c.strokeStyle = C.k; c.stroke(); });
    [-7, 0, 7].forEach(function (x) { [-19, -13, -7.5].forEach(function (y) { line([x - 1.8, y - 1, x, y + 1.6, x + 1.8, y - 1], 1.2, C.c); }); });
    sh('rgba(255,255,255,.32)', 0, function () { c.moveTo(-8, -26); c.quadraticCurveTo(-3, -29, 2, -28); c.quadraticCurveTo(-4, -18, -6, -8); c.quadraticCurveTo(-11, -16, -8, -26); });
    line([-11, -1.4, 12, -1.4], 4.2, INK); line([-11, -1.4, 12, -1.4], 2.4, CLOTH); line([-9.4, -27.4, 1, -30.6, 11.4, -27.4], 2, GOLD);
  }
  function head(t, mood) { // 首のつけ根を原点に。t: 兵科ごとに兜がちがう。mood 0=ふつう 1=気合い 2=痛い
    sh(C.d, 2, function () { c.moveTo(-9, -15); c.quadraticCurveTo(-19, -8, -17, 3); c.lineTo(-3, 3); c.lineTo(-2, -12); c.closePath(); }); [-7, -2].forEach(function (y) { line([-15.5 + (y + 7) * .1, y, -3, y + 1], 1.2, C.l); });
    sh(SKIN, 2, function () { c.moveTo(-9, -15); c.lineTo(12, -15); c.quadraticCurveTo(15, -6, 10.5, -.5); c.quadraticCurveTo(5, 3.6, -1, 2); c.quadraticCurveTo(-8, -1, -9, -15); });
    sh(SKD, 0, function () { c.moveTo(-8.4, -14); c.lineTo(-3, -14); c.quadraticCurveTo(-5, -4, 0, 1.6); c.quadraticCurveTo(-7.6, -2, -8.4, -14); });
    if (mood === 2) { line([1, -9.5, 4.4, -8, 1, -6.4], 1.6, INK); line([12, -9.5, 8.8, -8, 12, -6.4], 1.6, INK); } else { sh('#fff', 0, function () { c.ellipse(3.2, -7.8, 2.8, 2.9, 0, 0, 7); c.ellipse(10, -7.8, 2.1, 2.7, 0, 0, 7); }); sh(INK, 0, function () { c.ellipse(4.2, -7.6, 1.6, 2.1, 0, 0, 7); c.ellipse(10.6, -7.6, 1.3, 2, 0, 0, 7); }); }
    line([-.4, -12.4, 5.8, -10.8], 2.1, INK); line([13, -12.2, 8.4, -10.8], 2.1, INK); line([7.4, -6, 8.6, -4, 7, -3.6], 1.1, '#9c6038');
    if (mood === 1) sh('#7a1f16', 1.1, function () { c.ellipse(6.2, -.8, 3, 2, 0, 0, 7); }); else line([3.6, -.8, 8.6, -1], 1.4, '#7a3a22');
    line([-6, -10, -2, 1.8, 3, 3.6], 1.6, C.c);
    // 兜
    if (t === 2 || t === 3) { // 陣笠。弓はとがり、鉄砲は平たい
      var top = t === 2 ? -35 : -27; sh(grad(-14, -28, 16, -14, C.l, C.m, C.d), 2.2, function () { c.moveTo(-19, -12); c.quadraticCurveTo(-8, top + 9, 0, top); c.quadraticCurveTo(10, top + 9, 21, -12); c.quadraticCurveTo(1, -17, -19, -12); });
      line([-18.6, -12.6, -8, -15.2, 1, -15.8, 11, -15.2, 20.4, -12.6], 1.8, GOLD); sh('rgba(255,255,255,.35)', 0, function () { c.moveTo(-10, -17); c.quadraticCurveTo(-4, top + 10, 0, top + 4); c.quadraticCurveTo(-1, -20, -3, -17.6); }); sh(GOLD, 1.2, function () { c.arc(5, -20, 3, 0, 7); });
    } else {
      sh(grad(-12, -32, 13, -14, C.l, C.m, C.d), 2.2, function () { c.moveTo(-13, -13); c.quadraticCurveTo(-14, -32, 1, -32.5); c.quadraticCurveTo(15, -32, 14.5, -13); c.closePath(); });
      [[-7, -29, -8, -14], [0, -32, 1, -14], [7.4, -30, 9, -14]].forEach(function (p) { line(p, 1.2, C.d); }); sh('rgba(255,255,255,.4)', 0, function () { c.ellipse(-4.6, -25, 2.4, 4.6, .4, 0, 7); });
      sh(C.k, 1.8, function () { c.moveTo(-13.5, -15); c.lineTo(15, -15); c.quadraticCurveTo(20, -13.6, 20, -11); c.quadraticCurveTo(4, -13.6, -13.5, -11); c.closePath(); }); line([-12.6, -14.6, 15.6, -14.4], 1.6, GOLD);
      sh(C.m, 1.7, function () { c.moveTo(-13, -17); c.quadraticCurveTo(-20, -18, -20, -10); c.quadraticCurveTo(-15, -9, -11.5, -12); c.closePath(); });
      if (t === 0) sh(GOLD, 1.7, function () { c.moveTo(-3, -27); c.quadraticCurveTo(7, -15, 17, -27); c.quadraticCurveTo(15, -17.6, 7, -17); c.quadraticCurveTo(-1, -17.6, -3, -27); });
      if (t === 1) { sh(GOLD, 1.8, function () { c.moveTo(4, -17); c.quadraticCurveTo(-8, -26, -6, -45); c.quadraticCurveTo(-1, -31, 7, -23); c.quadraticCurveTo(16, -30, 21, -44); c.quadraticCurveTo(22, -26, 10, -17); c.closePath(); }); sh('#fff', 1.4, function () { c.arc(7, -20, 3.1, 0, 7); }); }
      if (t === 4) { sh(CLOTH, 1.7, function () { c.moveTo(-13.4, -20); c.lineTo(14.8, -20); c.lineTo(14.8, -15.4); c.lineTo(-13.4, -15.4); c.closePath(); }); sh(C.m, 0, function () { c.arc(6, -17.7, 1.9, 0, 7); }); line([-13, -18, -21, -14, -19, -9], 3.4, INK); line([-13, -18, -21, -14, -19, -9], 1.8, CLOTH); }
    }
  }
  function flag(x, y, a) { // 背の旗指物
    c.save(); c.translate(x, y); c.rotate(a); line([0, 0, 0, -66], 3.4, INK); line([0, 0, 0, -66], 1.6, WOOD); sh(grad(-14, 0, 0, 0, C.d, C.m, C.m), 1.8, function () { c.moveTo(0, -66); c.lineTo(-14, -65); c.quadraticCurveTo(-17, -50, -13, -34); c.lineTo(0, -35); c.closePath(); }); sh(C.c, 0, function () { c.arc(-7.4, -53, 3.8, 0, 7); }); line([-10.4, -42, -4, -42.4], 2, C.c); c.restore();
  }
  // ---- 武器 ----
  function spear(h, a, l) { c.save(); c.translate(h[0], h[1]); c.rotate(a); line([-l * .42, 0, l * .62, 0], 4.6, INK); line([-l * .42, 0, l * .62, 0], 2.6, WOOD); sh(C.c, 1.2, function () { c.rect(l * .55, -2.6, 5, 5.2); }); sh(grad(0, -4, 0, 4, '#fff', STEEL, STD), 1.7, function () { c.moveTo(l * .62, -2.6); c.quadraticCurveTo(l * .62 + 9, -5.2, l * .62 + 23, 0); c.quadraticCurveTo(l * .62 + 9, 5.2, l * .62, 2.6); c.closePath(); }); line([l * .62 + 2, 0, l * .62 + 18, 0], 1, STD); c.restore(); }
  function bow(h, a, pull) { // pull: 弦を引いた長さ
    c.save(); c.translate(h[0], h[1]); c.rotate(a); c.beginPath(); c.moveTo(-9, -38); c.quadraticCurveTo(7, -22, 1, 0); c.quadraticCurveTo(6, 14, -7, 25); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#b5522c'; c.stroke(); line([1.4, -7, 1.4, 6], 4.4, CLOTH);
    line([-9, -38, -6 - pull, 0, -7, 25], 1.3, '#fff8e0'); if (pull > 1) { line([-6 - pull, 0, 15, 0], 2.4, INK); line([-6 - pull, 0, 13, 0], 1.2, '#e9d9a8'); sh(STEEL, 1.2, function () { poly([13, -3, 21, 0, 13, 3]); }); sh('#fff', 1, function () { poly([-5 - pull, 0, -8 - pull, -3, 0 - pull, -3, 3 - pull, 0, 0 - pull, 3, -8 - pull, 3]); }); } c.restore();
  }
  function gun(h, a) { c.save(); c.translate(h[0], h[1]); c.rotate(a); line([-6, -1.6, 34, -1.6], 6.2, INK); line([-6, -1.6, 34, -1.6], 3.6, '#56616b'); line([-4, -2.6, 33, -2.6], 1.1, '#aab6c0'); sh(grad(0, -4, 0, 6, '#b0733c', WOOD, '#5a3617'), 1.8, function () { c.moveTo(22, 0); c.lineTo(-4, 0); c.quadraticCurveTo(-14, 0, -19, 7); c.lineTo(-24, 5); c.quadraticCurveTo(-18, -6, -6, -4.6); c.lineTo(-2, -1); c.lineTo(22, -1); c.closePath(); }); sh(GOLD, 1.2, function () { c.rect(-3, -5.6, 8, 3.4); }); line([10, -4, 10, 1], 2, GOLD); line([27, -4, 27, -.6], 2, GOLD); sh('#ff9b2f', 0, function () { c.arc(-2, -6.6, 1.7, 0, 7); }); c.restore(); }
  function tate(x, y) { // 木の盾
    c.save(); c.translate(x, y); c.rotate(-.1); sh(grad(-13, 0, 14, 0, '#d6a266', '#b9834a', '#7d5228'), 2.3, function () { c.rect(-13, -48, 27, 48); }); [-4, 5].forEach(function (x) { line([x, -47, x, -1], 1.2, '#6b4522'); }); line([-13, -38, 14, -38], 4, C.d); line([-13, -9, 14, -9], 4, C.d); sh(C.m, 1.9, function () { c.arc(.5, -24, 7.4, 0, 7); }); sh(C.c, 0, function () { c.arc(.5, -24, 3.2, 0, 7); }); c.restore();
  }
  // ---- ひとり ----
  function man(t, p) { // p: 姿勢
    var h = p.hip, ca = Math.cos(p.lean), sa = Math.sin(p.lean); function at(x, y) { return [h[0] + x * ca - y * sa, h[1] + x * sa + y * ca]; }
    var nk = at(1.5, -29), s1 = at(-8, -23), s2 = at(9, -24); if (p.flag != null) flag(at(-10, -8)[0], at(-10, -8)[1], p.lean * .6 + p.flag);
    if (!p.ride) leg([h[0] + 4, h[1]], p.f2, true); if (p.back) p.back(); if (p.h2) arm(s2, p.h2, true, p.b2); if (!p.ride) leg([h[0] - 4, h[1]], p.f1); else p.ride();
    c.save(); c.translate(h[0], h[1]); c.rotate(p.lean); torso(); c.restore(); sode(s2[0] + 2, s2[1] + 1, true, p.lean - .2);
    c.save(); c.translate(nk[0], nk[1]); c.rotate(p.lean * .4 + (p.nod || 0)); c.scale(1.12, 1.12); head(t, p.mood || 0); c.restore(); if (p.mid) p.mid(); if (p.h1) { arm(s1, p.h1, false, p.b1); } sode(s1[0], s1[1] + 1, false, p.lean + (p.so || .1)); if (p.over) p.over();
  }
  function gait(t, w, h) { var a = t * 6.283; return [[Math.cos(a) * w, -Math.max(0, -Math.sin(a)) * h], [-Math.cos(a) * w, -Math.max(0, Math.sin(a)) * h]]; }
  function base(k, t) { // 足と腰。どの兵科も同じ
    var a = t * 6.283, b = Math.sin(a), p = { hip: [0, -31 + b * .8], lean: .04, f1: [-8, 0], f2: [9, 0], flag: -.06 + b * .03 };
    if (k === 'run') { var g = gait(t, 17, 13); p.f1 = g[0]; p.f2 = g[1]; p.hip = [0, -32 - Math.abs(Math.sin(a)) * 4]; p.lean = .24; p.flag = -.3 + b * .07; p.mood = 1; }
    if (k === 'guard') { p.hip = [-3, -23 + b * .4]; p.lean = .1; p.f1 = [-15, 0]; p.f2 = [9, 0]; }
    if (k === 'cheer') { var j = Math.abs(b); p.hip = [0, -31 - j * 8]; p.f1 = [-9, -j * 6]; p.f2 = [10, -j * 6]; p.mood = 1; p.lean = -.05; }
    if (k === 'hit') { var q = key(t, [[0, 0], [.3, 1], [1, .3]])[0]; p.hip = [-5 * q, -30 + q * 2]; p.lean = -.38 * q; p.f1 = [-15, 0]; p.f2 = [8, -4 * q]; p.mood = 2; p.nod = -.2 * q; p.flag = -.2; }
    if (k === 'atk') p.mood = 1; return p;
  }
  function foot(t, k, x) {
    var p = base(k, x), q;
    if (t === 0) { // 槍足軽
      var h1 = [4, -39], a = -1.05, sl = 80;
      if (k === 'run') { h1 = [8, -38]; a = -.12; } if (k === 'guard') { h1 = [4, -34]; a = -.5; } if (k === 'cheer') { h1 = [7, -60 - Math.abs(Math.sin(x * 6.28)) * 8]; a = -1.35; } if (k === 'hit') { h1 = [-3, -40]; a = -1.3; }
      if (k === 'atk') { q = key(x, [[0, 0, -40, -.35, -.05, 0], [.28, -9, -43, -.12, -.2, -4], [.45, 25, -42, .02, .34, 9], [.62, 23, -42, .02, .3, 8], [1, 0, -40, -.35, 0, 0]]); h1 = [q[0], q[1]]; a = q[2]; p.lean = q[3]; p.hip[0] += q[4]; p.f2 = [9 + Math.max(0, q[4]) * 1.7, 0]; p.f1 = [-12, 0]; }
      p.h1 = h1; p.h2 = [h1[0] + Math.cos(a) * 15, h1[1] + Math.sin(a) * 15]; p.b2 = 1; p.mid = function () { spear(h1, a, sl); };
    } else if (t === 2) { // 弓
      var hd = [22, -48], an = .1, pl = 0; if (k === 'run') { hd = [15, -36]; an = .7; } if (k === 'guard') { hd = [16, -36]; an = .3; } if (k === 'idle') { hd = [18, -39]; an = .3; } if (k === 'cheer') { hd = [16, -66]; an = -.3; } if (k === 'hit') { hd = [13, -44]; an = .7; }
      p.h1 = k === 'cheer' ? [-14, -64] : [2, -37]; if (k === 'atk') { q = key(x, [[0, 22, -44, 0, 0], [.42, 24, -54, 21, -.3], [.55, 24, -54, 22, -.3], [.58, 25, -53, 0, -.24], [.8, 25, -52, 0, -.2], [1, 22, -44, 0, 0]]); hd = [q[0], q[1]]; pl = q[2]; an = q[3]; p.lean = q[3] * .4; p.f1 = [-13, 0]; p.f2 = [12, 0]; var r = -6 - pl; p.h1 = x > .56 ? [mix(-14, 2, ez((x - .58) * 2.4)), -50] : [hd[0] + Math.cos(an) * r, hd[1] + Math.sin(an) * r]; }
      p.h2 = hd; p.b1 = 1; p.back = function () { c.save(); c.translate(p.hip[0] - 13, p.hip[1] - 24); c.rotate(-.35); [-4, 0, 4].forEach(function (z) { line([z, 0, z, -17], 1.6, '#e9d9a8'); sh('#fff', 1, function () { poly([z - 2.4, -18, z + 2.4, -18, z + 2.4, -11, z, -9, z - 2.4, -11]); }); }); sh(C.d, 1.8, function () { c.rect(-7, -6, 14, 27); }); line([-7, 3, 7, 3], 2, GOLD); c.restore(); }; p.flag = null;
      p.mid = function () { bow(hd, an, pl); }; if (k !== 'atk') p.b1 = 1;
    } else if (t === 3) { // 鉄砲
      var g = [10, -38], ga = -.75; if (k === 'run') { g = [10, -37]; ga = -.55; } if (k === 'guard') { g = [9, -34]; ga = -.3; } if (k === 'cheer') { g = [8, -62]; ga = -1.1; } if (k === 'hit') { g = [4, -40]; ga = -1; }
      if (k === 'atk') { q = key(x, [[0, 10, -39, -.6, 0, 0], [.3, 14, -49, 0, .1, 0], [.52, 14, -49, 0, .1, 0], [.57, 6, -52, -.22, -.14, -4], [.75, 11, -48, -.05, .02, -1], [1, 10, -39, -.6, 0, 0]]); g = [q[0], q[1]]; ga = q[2]; p.lean = q[3]; p.hip[0] += q[4]; p.f1 = [-14, 0]; p.f2 = [11, 0]; }
      p.h1 = [g[0] - Math.cos(ga) * 5, g[1] - Math.sin(ga) * 5 + 3]; p.h2 = [g[0] + Math.cos(ga) * 14, g[1] + Math.sin(ga) * 14 + 2]; p.mid = function () { gun(g, ga); };
    } else { // 大筒の砲手。火縄の棒を持つ
      var th = [16, -40], ta = -.7; if (k === 'atk') { q = key(x, [[0, 14, -44, -1], [.4, 22, -44, .3], [.56, 22, -43, .35], [.6, 4, -52, -1.1], [1, 14, -44, -1]]); th = [q[0], q[1]]; ta = q[2]; if (x > .58 && x < .8) p.lean = -.25; } if (k === 'cheer') { th = [10, -64]; ta = -1.2; }
      p.h1 = th; p.h2 = k === 'atk' && x > .56 ? [15, -62] : [15, -34]; p.over = function () { c.save(); c.translate(th[0], th[1]); c.rotate(ta); line([-8, 0, 22, 0], 4, INK); line([-8, 0, 22, 0], 2.2, WOOD); sh('#ffb02e', 1.2, function () { c.arc(23, 0, 3.2, 0, 7); }); c.restore(); }; p.flag = null;
    }
    man(t, p); if (k === 'guard') tate(24, 1);
  }
  // ---- 馬 ----
  function horse(k, x) {
    var a = x * 6.283, up = 0, tilt = 0, run = k === 'run' || k === 'atk', hc = '#7b4a2a', hd = '#4e2d18', hl = '#a86d42'; if (k === 'run') { up = Math.sin(a) * 4; tilt = Math.cos(a) * .06; } if (k === 'atk') { var q = key(x, [[0, 0, 0], [.3, 5, -.2], [.5, 2, .06], [1, 0, 0]]); up = q[0]; tilt = q[1]; } if (k === 'hit') tilt = -.22 * key(x, [[0, 0], [.3, 1], [1, .2]])[0]; if (k === 'cheer') tilt = -.3 * Math.abs(Math.sin(a)); if (k === 'idle') up = Math.sin(a) * .6;
    var by = -39 - up, ct = Math.cos(tilt), st = Math.sin(tilt); function at(x, y) { return [-14 + (x + 14) * ct - y * st, by + (x + 14) * st + y * ct]; }
    function hl2(hx, fx, fy, far, front) { var h = at(hx, 8), f = [hx + fx, fy], kn = joint(h, [f[0], f[1] - 3], 17, 19, front ? -1 : 1); limb([h[0], h[1], kn[0], kn[1]], 9, far ? hd : hc); limb([kn[0], kn[1], f[0], f[1] - 3], 5, far ? hd : hc); sh('#241a14', 1.5, function () { poly([f[0] - 4, f[1], f[0] - 2.5, f[1] - 6, f[0] + 3.5, f[1] - 6, f[0] + 6, f[1]]); }); }
    function stp(ph, w, h) { var q = a + ph; return [Math.cos(q) * w, -Math.max(0, -Math.sin(q)) * h]; }
    var F = run && k === 'run' ? [stp(0, 21, 15), stp(.7, 21, 15), stp(2.6, 21, 15), stp(3.3, 21, 15)] : [[-3, 0], [4, 0], [3, 0], [-3, 0]]; if (k === 'atk' || k === 'cheer' || k === 'hit') { var z = Math.max(0, -tilt) * 5; F = [[-6, 0], [2, 0], [4 + z * 14, -z * 17], [z * 10, -z * 24]]; }
    hl2(-26, F[1][0], F[1][1], true); hl2(24, F[3][0], F[3][1], true, true);
    // 尾
    var ta = at(-37, -5), sw = run ? -12 : Math.sin(a) * 3; sh('#2a1a10', 1.8, function () { c.moveTo(ta[0] + 3, ta[1] - 5); c.quadraticCurveTo(ta[0] - 13, ta[1] - 7, ta[0] - 11 + sw, ta[1] + (run ? 11 : 26)); c.quadraticCurveTo(ta[0] - 4 + sw * .4, ta[1] + 12, ta[0] + 4, ta[1] + 5); });
    c.save(); c.translate(-14, by); c.rotate(tilt); c.translate(14, 0);
    // 首と頭
    sh('#2a1a10', 1.8, function () { c.moveTo(16, -10); c.quadraticCurveTo(20, -38, 40, -49); c.lineTo(46, -44); c.lineTo(28, -4); c.closePath(); });
    sh(grad(18, -40, 44, -4, hl, hc, hd), 2.2, function () { c.moveTo(18, -8); c.quadraticCurveTo(26, -30, 40, -46); c.lineTo(43, -53); c.lineTo(47, -46); c.quadraticCurveTo(56, -42, 65, -31); c.quadraticCurveTo(68, -26, 63, -23); c.quadraticCurveTo(54, -24, 48, -29); c.quadraticCurveTo(40, -18, 37, 6); c.closePath(); });
    sh(INK, 0, function () { c.ellipse(50, -39, 1.9, 2.4, 0, 0, 7); c.arc(62.6, -28, 1.2, 0, 7); });
    // 胴
    sh(grad(0, -16, 0, 17, hl, hc, hd), 2.3, function () { c.moveTo(-34, -10); c.quadraticCurveTo(-18, -17, 0, -12); c.quadraticCurveTo(20, -17, 32, -9); c.quadraticCurveTo(43, 4, 33, 13); c.quadraticCurveTo(8, 20, -14, 13); c.quadraticCurveTo(-32, 18, -38, 5); c.quadraticCurveTo(-40, -5, -34, -10); });
    // 面と胸がい
    sh(C.m, 1.7, function () { c.moveTo(45, -45); c.quadraticCurveTo(55, -41, 62, -32); c.lineTo(57, -29); c.quadraticCurveTo(51, -36, 43, -39); c.closePath(); }); line([47, -29, 44, -42], 1.8, C.c); line([58, -25, 60, -33], 1.8, C.c); line([57, -27, 34, -20, 10, -13], 1.8, C.k);
    line([35, -5, 38, 5, 30, 11], 5.6, INK); line([35, -5, 38, 5, 30, 11], 3.6, C.m); [[37, -1], [37.4, 5], [33, 10]].forEach(function (p) { sh(GOLD, 1, function () { c.arc(p[0], p[1] + 2.5, 2.2, 0, 7); }); }); line([-34, -8, -39, 3, -34, 9], 5, INK); line([-34, -8, -39, 3, -34, 9], 3, C.m);
    // 鞍と障泥
    sh(grad(0, -12, 0, 14, C.m, C.d, C.k), 2, function () { c.moveTo(-17, -14); c.lineTo(15, -14); c.lineTo(17, 7); c.quadraticCurveTo(0, 13, -19, 7); c.closePath(); }); line([-18, 5, 0, 9, 16, 5], 1.8, GOLD); sh('#2a1a10', 1.6, function () { c.moveTo(-15, -20); c.quadraticCurveTo(-13, -12, 0, -13); c.quadraticCurveTo(11, -13, 14, -21); c.lineTo(17, -13); c.lineTo(-18, -13); c.closePath(); }); c.restore();
    hl2(-23, F[0][0], F[0][1]); hl2(27, F[2][0], F[2][1], false, true); return at(-2, -21);
  }
  function rider(k, x) {
    var s = horse(k, x), p = { hip: [s[0], s[1] + 1], lean: k === 'run' ? .2 : k === 'atk' ? .12 : k === 'hit' ? -.35 : .03, flag: k === 'run' ? -.35 : -.1, mood: k === 'hit' ? 2 : k === 'idle' || k === 'guard' ? 0 : 1 }, h = [6, s[1] - 9], a = -.8, q;
    if (k === 'run') { h = [10, s[1] - 9]; a = -.06; } if (k === 'atk') { q = key(x, [[0, 5, -9, -.2], [.28, -7, -16, -.28], [.46, 22, -9, .1], [.62, 21, -9, .1], [1, 5, -9, -.2]]); h = [q[0], s[1] + q[1]]; a = q[2]; } if (k === 'cheer') { h = [7, s[1] - 32]; a = -1.3; }
    p.h1 = h; p.h2 = [h[0] + Math.cos(a) * 14, h[1] + Math.sin(a) * 14]; p.mid = function () { spear(h, a, 96); };
    p.ride = function () { var kn = [s[0] + 13, s[1] + 13], f = [s[0] + 8, s[1] + 28]; limb([s[0] + 1, s[1] + 2, kn[0], kn[1]], 10, CLD); limb([kn[0], kn[1], f[0], f[1]], 7, C.p); sh('#b98d5a', 1.6, function () { c.ellipse(f[0] + 3, f[1] + 2, 6.5, 3.2, 0, 0, 7); }); line([f[0] - 4, f[1] + 5, f[0] + 10, f[1] + 5], 2.6, GOD); };
    c.save(); man(1, p); c.restore();
  }
  // ---- 大筒 ----
  function cannon(k, x) {
    var r = k === 'atk' ? key(x, [[0, 0, 0], [.56, 0, 0], [.62, -13, -.13], [.8, -8, -.03], [1, 0, 0]]) : [0, 0]; c.save(); c.translate(34 + r[0], 0);
    sh('#5e3c1e', 2, function () { poly([-34, -7, 12, -22, 16, -15, -28, 0, -36, 0]); }); c.save(); c.translate(0, -27); c.rotate(-.14 + r[1]); sh(grad(0, -10, 0, 10, '#9aa5ad', '#4d575f', '#22282d'), 2.3, function () { c.moveTo(-27, -9); c.quadraticCurveTo(-33, 0, -27, 9); c.lineTo(37, 6.6); c.lineTo(37, -6.6); c.closePath(); }); [[-20, 10], [-4, 9.4], [12, 8.6], [34, 8.6]].forEach(function (b) { sh(b[0] === 34 ? GOLD : C.m, 1.7, function () { c.rect(b[0], -b[1], 5.4, b[1] * 2); }); }); sh('#15181a', 0, function () { c.ellipse(39, 0, 2, 5, 0, 0, 7); }); c.restore();
    c.translate(-4, -15); c.rotate(r[0] * .07); sh(null, 0, function () {}); c.beginPath(); c.arc(0, 0, 13, 0, 7); c.lineWidth = 7.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4.2; c.strokeStyle = '#a86d3a'; c.stroke(); for (var i = 0; i < 8; i++) { var q = i * .7854; line([Math.cos(q) * 3, Math.sin(q) * 3, Math.cos(q) * 11.4, Math.sin(q) * 11.4], 2.6, '#6b4320'); } sh(GOLD, 1.7, function () { c.arc(0, 0, 4, 0, 7); }); c.restore();
  }
  Troop.draw = function (ctx, t, foe, k, x) {
    c = ctx; C = PAL[foe ? 1 : 0]; c.save(); c.lineJoin = c.lineCap = 'round';
    if (k === 'fall') { // たおれる。大筒は、その場に残る
      var q = key(x, [[0, 0, 0, 0], [.35, -8, -.5, 10], [.8, -20, -1.45, 14], [1, -20, -1.45, 14]]); if (t === 4) { cannon('idle', 0); c.translate(-14, 0); }
      c.translate(q[0], -q[2]); c.rotate(t === 1 ? q[1] * .5 : q[1]); if (t === 1) rider('hit', .3); else foot(t, 'hit', .3); c.restore(); return;
    }
    if (t === 1) rider(k === 'guard' ? 'idle' : k, x); else if (t === 4) { c.save(); c.translate(-14, 0); foot(4, k === 'guard' ? 'idle' : k, x); c.restore(); cannon(k, x); if (k === 'guard') { tate(74, 1); } } else foot(t, k, x); c.restore();
  };
  // ---- 描いた絵の使いまわし ----
  var FR = { idle: 6, run: 8, atk: 12, guard: 4, hit: 5, fall: 8, cheer: 6 }, BOX = [138, 152, 256, 186], kept = {}, num = 0; // 左、上、横、縦(足もとから)
  Troop.put = function (ctx, t, foe, k, x, px, py, z, flip) { // 1コマを、紙に貼る。z: 大きさ
    var n = FR[k], f = k === 'fall' || k === 'atk' || k === 'hit' ? Math.min(n - 1, Math.floor(x * n)) : Math.floor(((x % 1) + 1) % 1 * n), r = UI.dpr(), q = Math.ceil(z * r * 10) / 10, id = [t, foe ? 1 : 0, k, f, q].join(), m = kept[id];
    if (!m) { if (++num > 260) { kept = {}; num = 1; } m = kept[id] = document.createElement('canvas'); m.width = Math.ceil(BOX[2] * q); m.height = Math.ceil(BOX[3] * q); var g = m.getContext('2d'); g.scale(q, q); g.translate(BOX[0], BOX[1]); Troop.draw(g, t, foe, k, k === 'fall' || k === 'atk' || k === 'hit' ? f / (n - 1) : f / n); }
    ctx.save(); ctx.translate(px, py); if (flip) ctx.scale(-1, 1); ctx.drawImage(m, -BOX[0] * z, -BOX[1] * z, BOX[2] * z, BOX[3] * z); ctx.restore();
  };
  // ---- 絵のファイル(js/data/troopart.js)があれば、そちらを使う。tools/troopart.py が書き出す ----
  var pics = {};
  function pic(f) { if (!f) return null; var m = pics[f]; if (!m) { m = pics[f] = new Image(); m.onload = function () { m.ok = 1; }; m.src = SG.url ? SG.url(f) : f; } return m.ok ? m : null; }
  Troop.art = function (t, foe) { var a = SG.TROOPART && SG.TROOPART.men[t + (foe ? 'r' : 'b')]; return a && pic(a[0]) && pic(a[1]) ? a : null; }; // [立つ絵, 攻める絵, 背の高さ]
  Troop.back = function (k) { return SG.TROOPART ? pic(SG.TROOPART.back[k]) : null; };
  Troop.man = function (g, t, foe, k, x, px, py, z, flip) {
    var a = Troop.art(t, foe), r = 0, dy = 0, sy = 1, d = foe ? 1 : -1; if (!a) return Troop.put(g, t, foe, k, x, px, py, z, flip); var m = pic(a[k === 'atk' && x > .3 && x < .9 ? 1 : 0]), h = a[2] * z, w = h * m.width / m.height, s = Math.sin(x * 6.283);
    if (k === 'idle' || k === 'guard') sy = 1 + .014 * s; else if (k === 'run') { dy = -Math.abs(s) * 9; r = s * .06; } else if (k === 'cheer') dy = -Math.abs(Math.sin(x * 9.42)) * 13; else if (k === 'atk') dy = x < .3 ? -d * x * 14 : x < .55 ? d * 9 : 0; else if (k === 'hit') { dy = -d * 6; r = Math.sin(x * 25) * .09 * (1 - x); } else if (k === 'fall') { r = -d * x * 1.35; dy = -Math.sin(x * 3.14) * 12; }
    g.save(); g.translate(px, py + dy * z); g.rotate(r); g.scale(1, sy); g.drawImage(m, -w / 2, -h, w, h); g.restore(); if (k === 'guard') { g.save(); g.globalAlpha *= .5; g.strokeStyle = '#bfe4ff'; g.lineWidth = 3; g.beginPath(); g.ellipse(px, py - h * .45, w * .55, h * .56, 0, 0, 7); g.stroke(); g.restore(); }
  };
  Troop.W = [1, 1.35, 1, 1, 1.5]; // 横はばの目安
  Troop.PAL = PAL;
})();
