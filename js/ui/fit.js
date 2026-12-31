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
  function fit() {
    var r = root.getBoundingClientRect(), a = document.activeElement, k; if (!r.width || !r.height) return false;
    var f = UI.fitTo(r.width, r.height); if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && a.type !== 'range' && r.width === wide) { f.z = UI.z; f.h = r.height / f.z; f.w = parseFloat(root.style.getPropertyValue('--w')); } // 文字を打つあいだ、キーボードで縦が縮んでも大きさは変えない
    k = [f.z, f.w, f.h].map(function (v) { return Math.round(v * 1000) / 1000; }); wide = r.width; if (k.join() === last) return false;
    last = k.join(); UI.z = k[0]; root.style.setProperty('--z', k[0]); root.style.setProperty('--w', k[1] + 'px'); root.style.setProperty('--h', k[2] + 'px'); return true;
  }
  UI.rect = function (e) { var b = document.body.getBoundingClientRect(), r = e.getBoundingClientRect(), z = UI.z; return { left: (r.left - b.left) / z, top: (r.top - b.top) / z, right: (r.right - b.left) / z, bottom: (r.bottom - b.top) / z, width: r.width / z, height: r.height / z }; };
  UI.at = function (e) { var b = document.body.getBoundingClientRect(); return [(e.clientX - b.left) / UI.z, (e.clientY - b.top) / UI.z]; };
  UI.dpr = function () { return Math.min(2 * Math.min(1.35, Math.max(1, UI.z)), (window.devicePixelRatio || 1) * UI.z); }; // 絵(canvas)の細かさ。拡大してもぼやけないように
  fit(); window.addEventListener('resize', fit); // ほかの resize の処理より先に動くよう、このファイルは早く読む
  if (window.ResizeObserver) new ResizeObserver(function () { if (fit()) window.dispatchEvent(new Event('resize')); }).observe(root); // resize が来ない開き方のため
})();
