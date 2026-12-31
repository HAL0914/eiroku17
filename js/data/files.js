// 絵・音・動画の取り出し口。ふつうはそのままの場所を返す。1つのHTMLにまとめた版(tools/onefile.py)では、ページの中に埋めた中身を返す
var SG = typeof SG !== 'undefined' ? SG : {};
(function () {
  var KEEP = {}, MIME = { webp: 'image/webp', mp3: 'audio/mpeg', mp4: 'video/mp4' };
  function bytes(p) { // 埋めた中身。なければ null。取り出したら、元の文字は捨てる
    var e = typeof document !== 'undefined' && document.querySelector('script[data-f="' + p + '"]'); if (!e) return null;
    var s = atob(e.textContent.trim()), n = s.length, a = new Uint8Array(n); while (n--) a[n] = s.charCodeAt(n); e.remove(); return a;
  }
  SG.one = typeof document !== 'undefined' && !!document.querySelector('meta[name=onefile]');
  SG.url = function (p) { if (!SG.one) return p; if (!KEEP[p]) { var a = bytes(p); if (!a) return p; KEEP[p] = URL.createObjectURL(new Blob([a], { type: MIME[p.split('.').pop()] })); } return KEEP[p]; };
  SG.read = function (p) { // 中身を ArrayBuffer で読む(音)
    if (SG.one) { var a = bytes(p); return a ? Promise.resolve(a.buffer) : Promise.reject(new Error(p)); }
    return fetch(p).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  };
})();
