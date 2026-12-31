// 城攻めの絵。空、山、城、石垣は1度だけ描いて取っておき(Castle.make)、旗と火と煙だけを毎コマ描く(Castle.live)。
// 座標は、大事なものが x 154〜446、y 11〜249 に入る(stage.js がそこを必ず画面に収める)。空と地面と左右は、その外まで描いておく。兵は stage.js が、裏(back)と塀(front)のあいだに描く
var Castle = {};
(function () {
  var INK = '#1f1814', g, seed = 1, old = null; // old: 前に描いた絵。同じ姿なら使い回す
  function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function mix(a, b, t) { a = hex(a); b = hex(b); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function lin(y0, y1, l) { var q = g.createLinearGradient(0, y0, 0, y1); l.forEach(function (c, i) { q.addColorStop(i / (l.length - 1), c); }); return q; }
  function shape(f, fill, w, st) { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = st || INK; g.stroke(); } }
  function poly(p) { return function () { g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }; }
  function box(x, y, w, h, fill, lw) { shape(function () { g.rect(x, y, w, h); }, fill, lw); }
  function ln(x0, y0, x1, y1, w, c) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }

  // ---- 屋根。x: 中心 / y: 軒の高さ / a: 棟の半分 / b: 軒の半分 / h: 高さ ----
  function roof(x, y, a, b, h, o) {
    function out() { g.moveTo(x - a, y - h); g.lineTo(x + a, y - h); g.quadraticCurveTo(x + a + (b - a) * .42, y - h * .28, x + b, y - 5); g.quadraticCurveTo(x + b * .7, y + 1, x, y + 1); g.quadraticCurveTo(x - b * .7, y + 1, x - b, y - 5); g.quadraticCurveTo(x - a - (b - a) * .42, y - h * .28, x - a, y - h); g.closePath(); }
    g.save(); g.translate(0, 3); shape(out, '#00000038'); g.restore(); // 軒の影
    shape(out, lin(y - h, y, [o.lt, o.md, o.dk])); g.save(); g.beginPath(); out(); g.clip(); var i, n = Math.round(b / 3.6), t;
    for (i = -n; i <= n; i++) { t = i / n; g.beginPath(); g.moveTo(x + a * t, y - h); g.quadraticCurveTo(x + (a + (b - a) * .42) * t, y - h * .28, x + b * t, y + 2); g.lineWidth = 1; g.strokeStyle = o.line; g.stroke(); g.save(); g.translate(1, 0); g.lineWidth = .5; g.strokeStyle = '#ffffff40'; g.stroke(); g.restore(); }
    if (o.snow) { g.fillStyle = '#f4f8fa'; g.beginPath(); g.moveTo(x - b, y - h - 2); g.lineTo(x + b, y - h - 2); for (i = 8; i >= -8; i--) g.lineTo(x + b * i / 8, y - h * (.32 + .2 * Math.abs(Math.sin(i * 2.3)))); g.closePath(); g.fill(); }
    g.restore(); shape(out, null, 1.5); g.beginPath(); g.moveTo(x - b + 1, y - 4); g.quadraticCurveTo(x - b * .7, y + 1.2, x, y + 1.2); g.quadraticCurveTo(x + b * .7, y + 1.2, x + b - 1, y - 4); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = '#e8dcc0'; g.stroke();
    box(x - a - 2, y - h - 2.6, a * 2 + 4, 4, o.snow ? '#f4f8fa' : o.dk, 1.2);
  }
  function gable(x, y, w, h, o) { // 三角の破風
    shape(poly([x - w, y, x, y - h, x + w, y]), '#f4ecd9', 1); shape(poly([x - w * .55, y - 1, x, y - h * .62, x + w * .55, y - 1]), '#4a3a30'); shape(function () { g.arc(x, y - h * .34, 1.5, 0, 7); }, '#f0c04a');
    g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - w - 2.5, y + .5); g.quadraticCurveTo(x - w * .4, y - h * .5, x, y - h - 1.5); g.quadraticCurveTo(x + w * .4, y - h * .5, x + w + 2.5, y + .5); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = o.snow ? '#f4f8fa' : o.lt; g.stroke();
  }
  function wall(x, y, w, h, n, dark) { // 白壁と黒い腰板、格子の窓。y は下の端
    box(x - w, y - h, w * 2, h, lin(y - h, y, ['#d9ccb2', '#fffaf0', '#f1e6cf']), 1.4); if (dark) { box(x - w, y - h * .36, w * 2, h * .36, '#4a4038', 1); for (var j = 1; j < w * 2 / 5; j++) ln(x - w + j * 5, y - h * .36, x - w + j * 5, y, .5, '#2a221d'); }
    g.fillStyle = '#2a1d1938'; g.fillRect(x - w, y - h, w * 2, h * .24); // 軒下の影
    for (var i = 0; i < n; i++) { var cx = x + (i - (n - 1) / 2) * (w * 2 / n), wh = h * .34, y0 = y - h * .8; box(cx - 4, y0, 8, wh, '#2c2320', 1); for (var k = -1; k < 2; k++) ln(cx + k * 2.1, y0, cx + k * 2.1, y0 + wh, .8, '#bca988'); }
  }
  function shachi(x, y, d) { g.save(); g.translate(x, y); g.scale(d, 1); shape(function () { g.moveTo(-3, 0); g.quadraticCurveTo(-4, -6, 1, -8); g.quadraticCurveTo(3, -11, 6, -12); g.quadraticCurveTo(4, -8, 4.5, -6); g.quadraticCurveTo(3, -2, 3, 0); g.closePath(); }, '#f0c04a', 1); g.restore(); }
  function tower(x, y, s, o) { g.save(); g.translate(x, y); g.scale(s, s); wall(0, 0, 21, 20, 2, 1); roof(0, -18, 15, 30, 13, o); wall(0, -29, 13, 13, 1); roof(0, -40, 8, 21, 12, o); g.restore(); } // 隅の櫓

  // ---- 石垣。形に切り抜いて、ふぞろいの石を積む ----
  function stones(pts, y0, y1, x0, x1, big, o) {
    g.save(); g.beginPath(); pts(); g.fillStyle = '#4b463e'; g.fill(); g.clip(); var y = y0, r = 0, h, x, w, c, q;
    while (y < y1) { h = (6.5 + (y - y0) / (y1 - y0) * 4.5) * big; x = x0 - R() * 12; while (x < x1) { w = h * (1.05 + R() * 1.1); c = mix(R() < .5 ? '#a39b88' : '#8f8a7e', R() < .5 ? '#c0b69c' : '#6f6c66', R() * .55); c = mix(c, '#4c5a58', Math.max(0, (y - y0) / (y1 - y0) - .35) * .4); q = [x + 1 + R() * 1.5, y + .8 + R() * 1.6, x + w - .8 - R() * 1.8, y + .6 + R() * 1.4, x + w - .6 - R(), y + h - .6 - R() * 1.6, x + .8 + R() * 1.4, y + h - .5 - R() * 1.2]; g.lineJoin = 'round'; shape(poly(q), c, 1.4, c); ln(q[0], q[1], q[2], q[3], .8, '#ffffff4a'); ln(q[6], q[7], q[4], q[5], .9, '#1f181440'); x += w; } y += h; r++; }
    g.fillStyle = lin(y0, y1, ['#ffffff14', '#1f181400', '#1f181455']); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore(); shape(pts, null, 1.8);
  }
  function tree(x, y, s, k) { // 松か、季節の木
    var c = k === 2 ? ['#4f6a62', '#7d958c', '#eef4f5'] : k === 1 ? R() < .5 ? ['#8e3420', '#bf5227', '#e08a3c'] : ['#a5661e', '#cf8f2c', '#efc256'] : ['#1f4a36', '#2f6a47', '#4f8f55'];
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-5, -12, 1, -26); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#6a4a30'; g.stroke();
    [[-9, -15, 11, 5], [9, -21, 11, 5], [-3, -29, 12, 6]].forEach(function (p) { shape(function () { for (var i = 0; i < 5; i++) { var a = p[0] + (i - 2) * p[2] * .45, b = p[1] - (i % 2 ? 2 : 0) - (i === 2 ? 2 : 0); g.moveTo(a + p[3], b); g.arc(a, b, p[3], 0, 7); } }, INK); [[0, 0, c[0], 1], [-.6, -1.4, c[1], .76], [-1.6, -2.8, c[2], .4]].forEach(function (q) { shape(function () { for (var i = 0; i < 5; i++) { var a = p[0] + (i - 2) * p[2] * .45 + q[0], b = p[1] - (i % 2 ? 2 : 0) - (i === 2 ? 2 : 0) + q[1], r = (p[3] - 1) * q[3]; g.moveTo(a + r, b); g.arc(a, b, r, 0, 7); } }, q[2]); }); }); g.restore();
  }
  function hills(l, y, h, c0, c1, f) { shape(function () { g.moveTo(-10, 460); for (var x = -10; x <= 610; x += 6) g.lineTo(x, y - h * (.5 + .35 * Math.sin(x / 71 + f) * Math.sin(x / 163 + 1 + f) + .15 * Math.sin(x / 19 + f))); g.lineTo(610, 460); g.closePath(); }, lin(y - h, y + 30, [c0, c1])); }

  // ---- ぜんぶ描く。o: {col 家の色, br 城の守りの割合, home 本城か, term 季, id, over} ----
  function level(o) { return o.over === 'break' ? 3 : o.br < .35 ? 2 : o.br < .65 ? 1 : 0; }
  function sheet(W, H, k, z, ox, oy, f) { var c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); g = c.getContext('2d'); g.setTransform(k * z, 0, 0, k * z, k * ox, k * oy); f(); return c; }
  Castle.make = function (W, H, k, z, ox, oy, o) {
    var lv = level(o), key = [W, H, k, o.col, lv, o.home, o.term, o.id].map(String).join(); if (old && old.key === key) return old;
    var au = o.term === 3 || o.term === 4, wi = o.term === 5, tk = wi ? 2 : au ? 1 : 0, ro = { lt: mix(mix(o.col, '#4a4f57', .25), '#ffffff', .22), md: mix(o.col, '#3a3f47', .28), dk: mix(o.col, '#1c1d22', .55), line: mix(o.col, '#15151a', .72), snow: wi }, S = { key: key, lv: lv, fire: [], smoke: [], flag: [], col: o.col };
    var gx = 300, top = 150, foot = 212; // 石垣の上と下
    function ishi() { g.moveTo(178, top); g.lineTo(422, top); g.quadraticCurveTo(434, 188, 462, foot); g.lineTo(138, foot); g.quadraticCurveTo(166, 188, 178, top); g.closePath(); }
    function low(d) { return function () { var x = gx + d * 118; g.moveTo(x, 172); g.lineTo(gx + d * 330, 172); g.lineTo(gx + d * 330, 214); g.lineTo(x, 214); g.closePath(); }; }
    S.back = sheet(W, H, k, z, ox, oy, function () {
      seed = 7 + (o.id || 0) * 31; var i, x, sky = lv > 1 ? ['#6b5a66', '#d98a5c', '#f3c98a'] : wi ? ['#8fa9bb', '#cfdbdf', '#eef0e8'] : au ? ['#6f93b5', '#e8c79a', '#f8dfae'] : ['#5fa5da', '#b5d9e4', '#f1efcf'];
      g.fillStyle = lin(-40, 150, sky); g.fillRect(-10, -300, 620, 600); x = g.createRadialGradient(405, 40, 4, 405, 40, 95); x.addColorStop(0, '#fff8dccc'); x.addColorStop(.18, '#fff2c266'); x.addColorStop(1, '#fff2c200'); g.fillStyle = x; g.fillRect(200, -80, 400, 260); shape(function () { g.arc(405, 40, 13, 0, 7); }, lv > 1 ? '#f08a4a' : '#fffbe6');
      [[205, 34, 1], [350, 16, .7], [90, 52, 1.1], [520, 66, .9]].forEach(function (c) { [['#7f94a63a', 3], [lv > 1 ? '#e8b59acc' : '#ffffffe6', 0]].forEach(function (q) { shape(function () { [[-20, 0, 9], [-8, -5, 12], [7, -4, 11], [19, 1, 8]].forEach(function (p) { g.moveTo(c[0] + (p[0] + p[2]) * c[2], c[1] + p[1] * c[2] + q[1]); g.ellipse(c[0] + p[0] * c[2], c[1] + p[1] * c[2] + q[1], p[2] * c[2], p[2] * c[2] * .6, 0, 0, 7); }); }, q[0]); }); });
      hills(0, 132, 52, wi ? '#a9bac5' : au ? '#9a7f86' : '#8fb6bf', wi ? '#cfdadf' : au ? '#d3ac8f' : '#b9d3c4', .4); hills(0, 158, 48, wi ? '#8499a4' : au ? '#a3623c' : '#5d957c', wi ? '#b9c8ce' : au ? '#c98f4e' : '#7fb07a', 2.3);
      for (i = 0; i < 26; i++) { x = i * 24 + R() * 14; if (Math.abs(x - gx) > 96) tree(x, 160 + R() * 10, .62 + R() * .35, tk); }
      shape(function () { g.moveTo(-10, 460); g.lineTo(-10, 182); g.quadraticCurveTo(150, 158, 300, 156); g.quadraticCurveTo(450, 158, 610, 182); g.lineTo(610, 460); g.closePath(); }, wi ? '#dfe7e8' : au ? '#b98a42' : '#7fab52');
      // 天守。本城は三重、支城は二重
      tower(200, top, 1, ro); tower(400, top, 1, ro);
      if (o.home) { wall(gx, top, 66, 30, 6, 1); roof(gx, 122, 52, 86, 23, ro); gable(gx - 38, 119, 15, 14, ro); gable(gx + 38, 119, 15, 14, ro); wall(gx, 101, 45, 22, 4); roof(gx, 81, 35, 62, 20, ro); gable(gx, 79, 19, 16, ro); wall(gx, 62, 28, 19, 3); box(gx - 33, 58, 66, 2.6, '#8a5a30', 1); for (i = -4; i < 5; i++) ln(gx + i * 7.6, 54, gx + i * 7.6, 58, 1.4, '#8a5a30'); ln(gx - 32, 54, gx + 32, 54, 1.8, '#8a5a30'); roof(gx, 45, 21, 46, 19, ro); gable(gx, 43.5, 13, 11, ro); shachi(gx - 20, 24, -1); shachi(gx + 20, 24, 1); }
      else { wall(gx, top, 56, 32, 5, 1); roof(gx, 120, 42, 76, 23, ro); gable(gx, 118, 22, 17, ro); wall(gx, 99, 34, 22, 3); roof(gx, 79, 25, 53, 21, ro); gable(gx, 77, 14, 12, ro); }
      if (lv) { [[gx + 26, 128], [gx - 50, 140]].concat(lv > 1 ? [[gx - 14, 92], [gx + 40, 104], [200, 134]] : []).forEach(function (p) { for (i = 0; i < 4; i++) soft(p[0] + (R() - .5) * 12, p[1] - i * 5, 13 - i * 2, '#1b1512', '60'); }); // すす
        [[gx + 58, 111, 9], [gx - 30, 113, 7]].concat(lv > 1 ? [[gx + 24, 73, 8], [408, 128, 6]] : []).forEach(function (p) { shape(poly([p[0] - p[2], p[1] + 2, p[0] - p[2] * .5, p[1] - 5, p[0] + 1, p[1] - 2, p[0] + p[2] * .7, p[1] - 6, p[0] + p[2], p[1] + 3, p[0] + 2, p[1] + 5]), '#241a16', 1); ln(p[0] - p[2] * .6, p[1] + 2, p[0] + p[2] * .5, p[1] - 3, 1.4, '#7a5230'); }); } // 屋根の穴
      // 石垣と、となりの低い石垣
      [-1, 1].forEach(function (d) { stones(low(d), 172, 214, d < 0 ? -30 : 418, d < 0 ? 182 : 630, .9); box(d < 0 ? -30 : 440, 161, 190, 11, lin(161, 172, ['#fffaf0', '#e2d5ba']), 1.3); roofline(d < 0 ? -30 : 440, 161, 190, ro); });
      stones(ishi, top, foot, 130, 470, 1); for (i = 0; i < 6; i++) { [-1, 1].forEach(function (d) { var y = top + i * 10.4, q = i * 10.4 / 62, xx = gx + d * (122 + 40 * (q * q * .75 + q * .25)); shape(poly([xx, y + .6, xx - d * (i % 2 ? 11 : 17), y + .6, xx - d * (i % 2 ? 10 : 16), y + 9.8, xx + d * 4, y + 9.8]), i % 2 ? '#b9af98' : '#c8bfa6', .9, '#3a332c'); }); } // 隅の算木積み
      if (lv) [[236, 178, 17]].concat(lv > 1 ? [[366, 172, 21], [262, 200, 11]] : []).forEach(function (p) { shape(function () { for (i = 0; i < 9; i++) g.lineTo(p[0] + Math.cos(i * .698) * p[2] * (.65 + R() * .5), p[1] + Math.sin(i * .698) * p[2] * .75 * (.65 + R() * .5)); g.closePath(); }, lin(p[1] - p[2], p[1] + p[2], ['#2d2620', '#5d4a38', '#7a624a']), 1.4); g.save(); g.clip(); for (i = 0; i < 13; i++) { var lo = i > 5, e = p[0] + (lo ? i - 9 : i - 2.5) * p[2] * .34, f = p[1] + p[2] * (lo ? .62 : .3), u = p[2] * (.17 + R() * .05); shape(poly([e - u, f + u, e - u * .8, f - u * .7, e + u * .6, f - u, e + u, f + u * .8]), i % 2 ? '#8f897b' : '#aaa28e', .9); } g.restore(); for (i = 0; i < 7; i++) { var a = p[0] + (R() - .5) * p[2] * 2.4, b = 208 + R() * 7, r = 2.5 + R() * 3.5; shape(poly([a - r, b + r * .6, a - r * .6, b - r * .6, a + r * .5, b - r * .7, a + r, b + r * .5]), '#9b937f', 1); } });
      // 門
      shape(poly([gx - 27, 214, gx - 25, 176, gx + 25, 176, gx + 27, 214]), '#3a2a20', 1.6); box(gx - 21, 181, 42, 33, lin(181, 214, ['#6f4526', '#8f5c33', '#5c381f']), 1.2); ln(gx, 181, gx, 214, 1.6, INK); [-1, 1].forEach(function (d) { for (i = 1; i < 4; i++) ln(gx + d * i * 5.2, 181, gx + d * i * 5.2, 214, .7, '#3a2415'); [187, 197, 207].forEach(function (y) { box(gx + d * 10.5 - 9.6, y, 19.2, 2.4, '#2e2a2a'); for (i = 0; i < 3; i++) shape(function () { g.arc(gx + d * (4 + i * 6.4), y + 1.2, .8, 0, 7); }, '#f0c04a'); }); }); roof(gx, 178, 24, 38, 12, ro);
      // 手前の地面と道
      shape(function () { g.moveTo(-10, 460); g.lineTo(-10, 212); g.quadraticCurveTo(150, 208, 300, 212); g.quadraticCurveTo(450, 208, 610, 212); g.lineTo(610, 460); g.closePath(); }, lin(208, 300, wi ? ['#eef2f1', '#c7d3d4'] : au ? ['#d6a350', '#9a6a2e'] : ['#9cc262', '#5d8a42'])); shape(poly([gx - 24, 213, gx + 24, 213, gx + 224, 412, gx - 224, 412]), wi ? '#d9d6c8' : '#d9bd86'); g.globalAlpha = .5; for (i = 0; i < 9; i++) { x = 214 + R() * 38; shape(function () { g.ellipse(gx + (R() - .5) * (x - 200) * 1.8, x, 5, 1.2, 0, 0, 7); }, '#b3935c'); } g.globalAlpha = 1;
      for (i = 0; i < 110; i++) { x = (i * 15) % 600 + R() * 10; var yy = 217 + (i / 40 | 0) * 38 + R() * 34; if (Math.abs(x - gx) < 34 + (yy - 213)) continue; [-3, 0, 3].forEach(function (d) { ln(x, yy, x + d, yy - 5, 1, wi ? '#93a69a' : au ? '#8a5f22' : '#3f7038'); }); }
      [-1, 1].forEach(function (d) { [[92, 214], [226, 216]].forEach(function (p, j) { tree(gx + d * p[0] * (j ? 1 : 1.62), p[1], .8, wi ? 2 : 0); }); });
    });
    function roofline(x, y, w, r) { shape(poly([x - 3, y + 1, x + 2, y - 4.5, x + w - 2, y - 4.5, x + w + 3, y + 1]), r.md, 1.2); for (var i = x; i < x + w; i += 4) ln(i, y - 4, i, y + .6, .8, r.line); if (r.snow) box(x + 2, y - 6, w - 4, 2.6, '#f4f8fa'); }
    S.front = sheet(W, H, k, z, ox, oy, function () { [-1, 1].forEach(function (d) { var x = d < 0 ? 180 : 312, w = 108, q = lv > 1 && d > 0 ? 62 : w; box(x, 139, q, 12, lin(139, 151, ['#e6dac0', '#fffaf0', '#dccfb4']), 1.4); roofline(x, 139, q, ro); for (var i = 9; i < q - 4; i += 13) { if ((i - 9) / 13 % 2) box(x + i, 142.5, 2.4, 5, '#2c2320'); else shape(poly([x + i - 1.4, 147, x + i + 1.2, 142.8, x + i + 3.8, 147]), '#2c2320'); } if (q < w) shape(poly([x + q, 151, x + q, 143, x + q + 6, 147, x + q + 12, 145.5, x + q + 17, 151]), '#d8cbb0', 1.2); }); box(288, 137, 24, 14, '#6f4526', 1.4); ln(300, 137, 300, 151, 1.2, INK); });
    if (lv < 3) S.flag = [[186, 139], [226, 139], [374, 139], [414, 139]]; if (lv) S.smoke = [[gx + 60, 108, 1]]; if (lv > 1) { S.fire = [[gx + 58, 112, 1.1], [gx + 24, 76, .8], [404, 128, .8]]; S.smoke = [[gx + 60, 100, 1.2], [gx + 24, 66, 1], [404, 118, .8]]; } if (lv > 2) { S.fire.push([gx - 32, 116, 1.3], [200, 130, 1], [gx - 14, 44, .9]); S.smoke.push([gx - 32, 100, 1.4], [gx - 14, 30, 1]); }
    old = S; return S;
  };
  // ---- 毎コマ描くもの ----
  function flame(x, y, s, T) {
    var w = Math.sin(T / 130 + x) * 2.4, h = 1 + .16 * Math.sin(T / 90 + x * 3), q = g.createRadialGradient(x, y - 8 * s, 2, x, y - 8 * s, 34 * s); q.addColorStop(0, '#ffb84a80'); q.addColorStop(1, '#ff7a2a00'); g.fillStyle = q; g.fillRect(x - 36 * s, y - 44 * s, 72 * s, 72 * s);
    [[1, '#c92f16'], [.76, '#f26a1f'], [.5, '#ffc23a'], [.26, '#fff3b8']].forEach(function (l) { [[-7, .68, 1.3], [6.5, .74, .4], [0, 1, 0]].forEach(function (p) { var r = 6.5 * l[0] * s * p[1] * 1.25, a = 29 * l[0] * s * p[1] * h, cx = x + p[0] * s * (l[0] * .5 + .5), v = w * Math.cos(p[2] + T / 210); shape(function () { g.moveTo(cx - r, y); g.bezierCurveTo(cx - r * 1.4, y - a * .45, cx - r * .1 + v * .4, y - a * .5, cx + v, y - a); g.bezierCurveTo(cx + r * .5 + v * .4, y - a * .6, cx + r * 1.4, y - a * .4, cx + r, y); g.quadraticCurveTo(cx, y + r * .7, cx - r, y); }, l[1]); }); });
    for (var i = 0; i < 4; i++) { var t = (T / 900 + i / 4 + x) % 1; g.globalAlpha = 1 - t; g.fillStyle = '#ffd36a'; g.fillRect(x + Math.sin(t * 7 + i * 2) * 9 * s, y - 14 * s - t * 38 * s, 1.6, 1.6); } g.globalAlpha = 1;
  }
  function soft(x, y, r, c, a) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + a); q.addColorStop(.55, c + a); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } // ふちのぼけた丸
  function smoke(p, T, dark) { for (var i = 0; i < 11; i++) { var t = (T / 4200 + i / 11) % 1; g.globalAlpha = Math.min(1, t * 5) * (1 - t); soft(p[0] + t * 30 + Math.sin(t * 7 + i * 2) * 4 * t, p[1] - t * 78 * p[2], (8 + t * 19) * p[2], dark ? '#352d2b' : '#8a827d', dark ? 'a8' : '80'); } g.globalAlpha = 1; }
  function flag(x, y, col, T) { // 家の色の旗
    ln(x, y, x, y - 36, 2.4, INK); ln(x, y, x, y - 36, 1.1, '#c79a5a'); var w = 10, h = 26, a = [], b = [], i; for (i = 0; i <= 6; i++) { var t = i / 6, v = Math.sin(T / 260 + x + t * 4) * 1.8 * t; a.push([x + v * .3, y - 35 + h * t]); b.push([x + w + v, y - 35 + h * t + Math.sin(T / 300 + x) * .6]); }
    shape(function () { g.moveTo(a[0][0], a[0][1]); b.forEach(function (p) { g.lineTo(p[0], p[1]); }); a.slice().reverse().forEach(function (p) { g.lineTo(p[0], p[1]); }); g.closePath(); }, col, 1.2); shape(function () { g.arc(x + 5.2 + (b[2][0] - x - w) * .6, y - 26, 2.9, 0, 7); }, '#fff8e8');
  }
  Castle.live = function (c, S, T, over) { g = c; if (!over) { S.flag.forEach(function (p) { flag(p[0], p[1], S.col, T); }); return; } S.smoke.forEach(function (p) { smoke(p, T, S.lv > 1); }); S.fire.forEach(function (p) { flame(p[0], p[1], p[2], T); }); };
  Castle.dust = function (c, q) { // 攻め寄せたときの土ぼこりと、石垣に当たる火花
    g = c; for (var i = 0; i < 12; i++) { var t = (q * 2.6 + i * .37) % 1, x = 190 + (i * 61) % 220, y = 166 + (i * 23) % 42; if (q < .35 || q > .95) return; g.globalAlpha = 1 - t; soft(x, y - t * 12, 6 + t * 13, '#e0cfa8', 'd0'); if (t < .28) { g.globalAlpha = 1; g.fillStyle = '#ffd23f'; g.beginPath(); for (var j = 0; j < 12; j++) { var r = j % 2 ? 2.2 : 7; g.lineTo(x + Math.cos(j * .5236) * r, y + Math.sin(j * .5236) * r); } g.fill(); } } g.globalAlpha = 1;
  };
})();
