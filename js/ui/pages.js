// 長い画面は、大枠(見出し、もどる・閉じる、見出しのすぐ下の欄、決めるボタン)を動かさず、軍団や武将などの欄だけを縦に送る。UI.fold(箱, 高さ, 名前):
//   1. そのままで収まれば、何もしない  2. すき間をつめ、少し縮めれば収まるなら、そうする
//   3. それでも長いときは、一覧の所だけを .scr に入れて、その中を指で送る
// どこまで送ったかは名前ごとに覚え、描き直しても同じ所を出す。UI.foldNew() で忘れる。
var UI = typeof UI !== 'undefined' ? UI : {};
(function () {
  var at = {}, KEEP = 'header,h1,h2,.ey,.pgk,.ph,.tabs,.srt,.foot,.ops,.edbar', LIST = '.corps,.pers,.per,.clanrow,.slot,.capl,.skr,.add,.svb,table,ol,ul,section', ZS = [1, .95, .9, .86]; // KEEP: いつも出しておく所  LIST: ここから先は送る
  UI.foldNew = function () { at = {}; };
  function hOf(e) { return e.getBoundingClientRect().height / UI.z; }
  function shown(e) { return e.offsetHeight > 0 || e.getClientRects().length > 0; }
  function undo(box) { var u = box._un; box._un = null; if (u) u(); box.classList.remove('tight', 'scrd'); box.style.zoom = box.style.height = ''; }
  UI.fold = function (box, H, key) {
    if (!box || !H) return; undo(box); var h = hOf(box); if (h <= H + 1) return; box.classList.add('tight');
    if (h < H * 1.7) for (var i = 0; i < ZS.length; i++) { box.style.zoom = ZS[i]; if (hOf(box) <= H + 1) return; }
    box.style.zoom = ''; box.style.height = H + 'px'; var scr = document.createElement('div'), cue = document.createElement('i'); scr.className = 'scr'; cue.className = 'scm'; roll(box, box, scr, cue, H); scr.style.setProperty('--bw', scr.offsetWidth - scr.clientWidth + 'px'); // 送りの棒が場所を取る分だけ、右の余白をへらす
    function mark() { cue.className = 'scm' + (scr.scrollHeight - scr.clientHeight - scr.scrollTop > 6 ? ' on' : ''); } // 下に続きがあるしるし
    scr.scrollTop = at[key] || 0; mark(); scr.addEventListener('scroll', function () { at[key] = scr.scrollTop; mark(); }, { passive: true });
  };
  function roll(top, box, scr, cue, H) {
    var all = [].slice.call(box.children), see = all.filter(shown), mid = see.filter(function (e) { return !e.matches(KEEP); }), k = mid[0]; box.classList.add('scrd');
    if (mid.length === 1 && k.tagName === 'DIV' && k.children.length > 1 && !k.matches(LIST + ',.cb,.row')) return roll(top, k, scr, cue, H); // 一覧がもう1つ箱に入っているとき
    var i = all.findIndex(function (e) { return e.matches(LIST); }), first = all.findIndex(function (e) { return !e.matches(KEEP); }), hs = all.filter(function (e) { return e.tagName === 'H3'; }).length;
    if (i < 0) i = first; else if (hs > 1) i = Math.min(i, all.findIndex(function (e) { return e.tagName === 'H3'; })); // 見出しがいくつもあるときは、見出しも一覧といっしょに送る
    var lead = all.slice(0, i), rest = all.slice(i), foot = rest.filter(function (e) { return e.matches(KEEP); }); if (i < 0) return;
    box.insertBefore(scr, all[i]); rest.forEach(function (e) { if (foot.indexOf(e) < 0) scr.appendChild(e); }); box.insertBefore(cue, scr.nextSibling); foot.forEach(function (e) { box.appendChild(e); });
    // 一覧の欄がせまいときは、上の欄を後ろから順に、いっしょに送る。説明の文が先
    var min = Math.max(170, H * .42), low = lead.filter(function (e) { return !e.matches(KEEP); }), drop = low.filter(function (e) { return e.tagName !== 'P'; }).concat(low.filter(function (e) { return e.tagName === 'P'; }));
    while (hOf(scr) < min && drop.length) { var e = drop.pop(), n = all.indexOf(e); scr.insertBefore(e, [].find.call(scr.children, function (x) { return all.indexOf(x) > n; }) || null); }
    if (hOf(scr) < 100) foot.forEach(function (e) { scr.appendChild(e); }); // ボタンだけで場所がないとき
    top._un = function () { if (!top.contains(scr)) return; all.forEach(function (e) { box.appendChild(e); }); scr.remove(); cue.remove(); box.classList.remove('scrd'); };
  }
  // その物が見える所まで送る(ほかの軍団へ移るときや、検査のため)
  UI.reveal = function (e) { var b = e && e.closest && e.closest('.scr'); if (!b) return; var r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.top < q.top || r.bottom > q.bottom) b.scrollTop += (r.top - q.top) / UI.z - Math.min(44, Math.max(0, (q.height - r.height) / UI.z)); };
})();
