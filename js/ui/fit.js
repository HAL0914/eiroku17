// 画面の大きさに合わせて、ゲーム全体(body の枠)をまるごと大きくしたり小さくしたりする。文字も札も絵も同じ割合で変わる。
// 中の寸法は、いつもスマホ1台ぶん(横360〜600、縦780ほど)のまま。拡大は css の transform で行うので、
// 画面の上の位置を測るときは getBoundingClientRect や clientX をそのまま使わず、UI.rect と UI.at(枠の左上からの、中の寸法)を通す。
var UI = typeof UI !== 'undefined' ? UI : {};
(function () {
  var root = document.documentElement, last = '', wide = 0; UI.z = 1;
  UI.old = !(window.CSS && CSS.supports && CSS.supports('container-type', 'size')); // 2022年より前のブラウザ。形がくずれるので、題名の画面で知らせる
  // 画面の横と縦から、倍率 z と、枠の中の寸法 w, h を決める
  UI.fitTo = function (vw, vh) {
    var z = Math.min(vw / 390, vh / 780, 4); if (z < 1.03) z = Math.min(1, Math.max(.5, Math.min(vw / 360, vh / 600))); // 小さな画面では、中身が収まるところまで縮める
    var h = vh / z, w = Math.min(vw / z, vw <= vh ? 600 : Math.min(520, Math.max(360, h * .62))); return { z: z, w: w, h: h }; // 縦長の画面(スマホ、タブレット)は横いっぱい。横長の画面(パソコン)は、まん中に縦長の枠
  };
  // スマホの設定で文字を大きくしていると、アプリの中の表示では、こちらの決めた大きさより字が大きくなり、はみ出す。その割合を測り、--ft で打ち消す(文字の大きさは、ゲームの設定で変えられる)
  var probe = document.createElement('span'); probe.textContent = '国'; probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:absolute;visibility:hidden;font:100px/1 sans-serif;white-space:nowrap;contain:layout';
  function text() { if (!document.body) return; root.appendChild(probe); var h = probe.offsetHeight; probe.remove(); var t = h > 20 ? Math.round(1e4 / h) / 100 : 1; if (Math.abs(t - ft) > .02) { ft = t; root.style.setProperty('--ft', t); last = ''; } }
  // 切り欠きや時計の帯にかかる所(上と左右)は使わない。下は、下のボタンの帯をその分だけ厚くする(css の --sb)
  var edge = document.createElement('span'); edge.setAttribute('aria-hidden', 'true'); edge.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0;box-sizing:content-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)';
  function safe() { root.appendChild(edge); var c = getComputedStyle(edge), r = [c.paddingTop, c.paddingRight, c.paddingLeft].map(function (v) { return parseFloat(v) || 0; }); edge.remove(); return r; }
  // 枠の中で開かれ、その枠が画面からはみ出しているとき(スマホの住所の帯や、アプリの上下の帯に隠れるとき)は、見えている所だけを使う
  var crop = null, ft = 1, slow = null;
  function watch() {
    if (window.self === window.top || !window.IntersectionObserver || !window.matchMedia || !matchMedia('(pointer: coarse)').matches) return; var th = []; for (var i = 0; i <= 200; i++) th.push(i / 200);
    new IntersectionObserver(function (l) { var e = l[l.length - 1], v = e.intersectionRect, f = e.boundingClientRect, cut = f.height > 0 && e.intersectionRatio < .995 && v.height > f.height * .5 && v.width > f.width * .5; clearTimeout(slow); slow = setTimeout(function () { crop = cut ? { x: v.left - f.left, y: v.top - f.top, w: v.width, h: v.height } : null; if (fit()) window.dispatchEvent(new Event('resize')); }, 250); }, { threshold: th }).observe(root);
  }
  function fit() {
    text(); var q = root.getBoundingClientRect(), s = safe(), r = crop || { x: s[2], y: s[0], w: q.width - s[1] - s[2], h: q.height - s[0] }, a = document.activeElement, k; if (!r.w || !r.h) return false;
    var f = UI.fitTo(r.w, r.h); if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && a.type !== 'range' && r.w === wide) { f.z = UI.z; f.h = r.h / f.z; f.w = parseFloat(root.style.getPropertyValue('--w')); } // 文字を打つあいだ、キーボードで縦が縮んでも大きさは変えない
    k = [f.z, f.w, f.h, r.x + (r.w - f.w * f.z) / 2, r.y, r.x, r.w, r.h].map(function (v) { return Math.round(v * 1000) / 1000; }); wide = r.w; if (k.join() === last) return false;
    last = k.join(); UI.z = k[0]; ['z', 'w', 'h', 'x', 'y', 'cx', 'cw', 'ch'].forEach(function (n, i) { root.style.setProperty('--' + n, i ? k[i] + 'px' : k[0]); }); return true;
  }
  UI.rect = function (e) { var b = document.body.getBoundingClientRect(), r = e.getBoundingClientRect(), z = UI.z; return { left: (r.left - b.left) / z, top: (r.top - b.top) / z, right: (r.right - b.left) / z, bottom: (r.bottom - b.top) / z, width: r.width / z, height: r.height / z }; };
  UI.at = function (e) { var b = document.body.getBoundingClientRect(); return [(e.clientX - b.left) / UI.z, (e.clientY - b.top) / UI.z]; };
  UI.dpr = function () { return Math.min(2 * Math.min(1.35, Math.max(1, UI.z)), (window.devicePixelRatio || 1) * UI.z); }; // 絵(canvas)の細かさ。拡大してもぼやけないように
  fit(); watch(); window.addEventListener('resize', fit); // ほかの resize の処理より先に動くよう、このファイルは早く読む
  if (window.ResizeObserver) new ResizeObserver(function () { if (fit()) window.dispatchEvent(new Event('resize')); }).observe(root); // resize が来ない開き方のため
})();
