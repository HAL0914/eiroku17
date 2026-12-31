// 戦闘のチュートリアル。画面の1か所を明るく残し、実際に押してもらいながら進める。
// はじめての野戦と城攻めで1度ずつ出る(S.flag.tutf / tuts)。メニューからは、練習の戦でいつでも受けられる。
var Tutor = {};
(function () {
  var T = null, PAD = 5; // いまの案内 {l: 段の並び, k: いまの段, base: 段に入ったときの戦のようす}
  function el() { return UI.$('tut'); }
  function vis(e) { return e && e.getClientRects().length; }
  function all(q) { return [].slice.call(document.querySelectorAll('#battle ' + q)).filter(vis); }
  // ---- 段。at: 明るく残す所 / t: 文 / act: 押してもらう段で、済んだかどうか / free: 押しても押さなくてもよい / skip: 出さない場合 ----
  function mover(b) { // 前後を替えてみてもらう隊。いま前衛にいる大将か飛び道具を先に
    var l = SG.live(b.B, b.me).filter(function (u) { return SG.canMove(b.B, u); }); return l.find(function (u) { return SG.far(u); }) || l[0];
  }
  function man(i) { return all('#bfu .fu[data-u="' + i + '"]'); }
  function rows(b) { return b.B.u.map(function (u) { return u.row; }).join(''); }
  var FIELD = [
    { at: function (b) { var u = b.B.u.find(function (u) { return u.s !== b.me && u.lead; }); return all('#bfoe .uk[data-u="' + u.i + '"]').concat(man(u.i)); }, t: '敵の大将の隊を崩せば勝ちです。<br>味方の大将が崩れると負けになります。' },
    { at: function (b) { T.u = T.u || mover(b); return man(T.u.i); }, t: function () { return '<b>' + SG.name(T.u.o) + '</b>を押してみてください。<br>前衛と後衛が替わります。'; }, act: function (b, z) { return rows(b) !== z.rows; }, skip: function (b) { return !mover(b); } },
    { at: function () { return man(T.u.i); }, t: 'もう一度押すと、もとにもどります。<br>後衛に立てるのは、大将と弓・鉄砲・大筒だけです。', free: 1, skip: function () { return !T.u; } },
    { at: function () { return all('#bfu .fu.foe'); }, t: '前衛がいる間、後衛には弓・鉄砲・大筒しか届きません。<br>足軽と騎馬の大将は、後衛からは攻撃できません。' },
    { at: function () { return all('[data-a=bset]'); }, t: '並びが決まったら、ここを押して始めます。', act: function (b) { return !b.set; }, skip: function (b) { return !b.set; } },
    { at: function () { return all('#bfu .fu.foe'); }, t: '敵を1隊、押してみてください。<br>次の動きの気配が見えます。', act: function (b, z) { return b.peek !== z.peek; } },
    { at: function () { return all('#bmsg'); }, t: 'これが敵の気配です。<br>攻めてきそうなら守る、守っていそうなら技で崩すと有利です。' },
    { at: function () { return all('[data-a=bc][data-k=atk]'); }, t: 'では、攻めてみましょう。', act: function (b, z) { return b.ask || b.n !== z.n; }, skip: noatk },
    { at: function () { return all('#bfu .fu.tg'); }, t: '攻める相手を押します。<br>白い札の数字は、討てる兵の見こみです。', act: function (b, z) { return !b.ask; }, skip: function (b) { return !b.ask; } },
    { at: function () { return all('[data-a=bsk], [data-a=bc][data-k=def]'); }, t: '「技」は、青い棒の戦術を使う強い手です。<br>「守る」は、受ける損害を減らします。' },
    { at: function () { return all('[data-a=bsug]'); }, t: '「AI」は、残りの隊の命令をまとめて決めます。<br>迷ったときに使ってください。' },
    { at: function () { return all('#bme .uk'); }, t: '全部の隊に命令すると、戦いが動きだします。<br>命令を選び直すときは、この札を押します。' },
    { at: function () { return all('#bhead .away'); }, t: '負けそうなときは「退却」。<br>兵の多くが残ります。' },
    { at: function () { return all('#bhead .menu'); }, t: 'この説明は、ここからいつでも見られます。<br>では、続きをどうぞ。' }
  ];
  function noatk() { var e = all('[data-a=bc][data-k=atk]')[0]; return !e || e.disabled; }
  function sg(q) { return function () { return all(q); }; }
  var SIEGE = [
    [{ at: sg('.zb'), t: '城の守りか、城兵の士気。<br>3回のうちに、どちらかを0にすれば落城です。' }, { at: sg('.sgn'), t: '城方が次に何をするか、気配が読めます。' }, { at: sg('.ck'), t: '攻め方を1つ選ぶと、全軍が動きます。<br>◎は、城がいちばん落ちやすくなる手。補修で直される分も入れた見立てです。×は損な手です。' }, { at: sg('[data-a=zask]'), t: '一度だけ、開城をすすめられます。<br>城の守りや士気が低いほど、応じやすくなります。' }, { at: sg('#bhead .away'), t: '兵の損害が大きいときは「退却」。<br>城の傷みは残るので、次は落としやすくなります。' }],
    [{ at: sg('.zb'), t: '城の守りと、城兵の士気。<br>どちらも0にせず、3回しのげば守りきれます。' }, { at: sg('.sgn'), t: '寄せ手が次に何をするか、気配が読めます。' }, { at: sg('.ck'), t: '守り方を1つ選ぶと、城兵が動きます。<br>◎は、いちばん守りきりやすい手。×は損な手です。' }, { at: sg('#bhead .away'), t: '守りきれないときは「退却」。<br>城は敵のものになりますが、兵を逃がせます。' }]
  ];
  // ---- 画面 ----
  function state() { var b = UI.bnow(); return b && Object.assign(b, { rows: b.B ? rows(b) : '' }); }
  function step() { return T.l[T.k]; }
  function enter() { // 出さない段をとばして、いまの段を描く
    var b = state(); while (step() && step().skip && step().skip(b)) T.k++; if (!step()) return Tutor.stop();
    var s = step(), e = el(), a; T.base = b; T.hole = ''; a = s.at(b)[0]; if (a && a.closest('.zz2')) a.scrollIntoView({ block: 'nearest' });
    e.innerHTML = '<i></i><i></i><i></i><i></i><u></u>' + (s.act || s.free ? '' : '<s></s>') + '<section role="dialog" aria-label="戦闘のチュートリアル"><p>' + (typeof s.t === 'function' ? s.t(b) : s.t) + '</p><footer>' + (T.k < T.l.length - 1 ? '<button type="button" class="tq" data-a="tutq">説明を終える</button>' : '<span></span>') + (s.act ? '<em>光っている所を押す</em>' : UI.btn(T.k < T.l.length - 1 ? '次へ' : '始める', 'tutn', {}, { c: 'end' })) + '</footer></section>'; place();
  }
  function place() { // 明るく残す所に、窓を合わせる
    var e = el(), F = UI.rect(e), l = step().at(state()).map(UI.rect); if (!l.length) return;
    var x0 = Math.max(0, Math.min.apply(null, l.map(function (r) { return r.left; })) - F.left - PAD), y0 = Math.max(0, Math.min.apply(null, l.map(function (r) { return r.top; })) - F.top - PAD), x1 = Math.min(F.width, Math.max.apply(null, l.map(function (r) { return r.right; })) - F.left + PAD), y1 = Math.min(F.height, Math.max.apply(null, l.map(function (r) { return r.bottom; })) - F.top + PAD), k = [x0, y0, x1, y1].map(Math.round).join();
    if (k === T.hole) return; T.hole = k; var i = e.children, sec = e.querySelector('section'), h = sec.offsetHeight;
    [[0, 0, F.width, y0], [0, y1, F.width, F.height - y1], [0, y0, x0, y1 - y0], [x1, y0, F.width - x1, y1 - y0], [x0, y0, x1 - x0, y1 - y0]].concat(e.querySelector('s') ? [[x0, y0, x1 - x0, y1 - y0]] : []).forEach(function (r, n) { i[n].style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + Math.max(0, r[3]) + 'px'; });
    sec.style.top = (y1 + h + 14 <= F.height && (y0 + y1) / 2 < F.height * .5 || y0 < h + 14 ? Math.min(y1 + 12, F.height - h - 8) : y0 - h - 12) + 'px';
  }
  function tick() {
    if (!T) return; var b = state(); if (!b || b.over || b.kind !== T.kind) return Tutor.stop(); var hush = b.busy || !!(G.now && G.now()) || !!UI.$('bsheet'); el().hidden = hush; if (hush) { T.hole = ''; return; }
    if (step().act && step().act(b, T.base)) { T.k++; return enter(); } if (step().skip && step().skip(b)) return enter(); place();
  }
  Tutor.start = function (kind, me) {
    Tutor.stop(); var e = document.createElement('div'); e.id = 'tut'; document.body.appendChild(e); T = { kind: kind, l: kind === 'field' ? FIELD : SIEGE[me], k: 0 }; T.timer = setInterval(tick, 100); enter();
  };
  Tutor.stop = function () { if (!T) return; clearInterval(T.timer); T = null; var e = el(); if (e) e.remove(); };
  // はじめての戦なら出す
  Tutor.first = function (kind, me) { var k = kind === 'field' ? 'tutf' : 'tuts' + me; if (UI.test || S.flag[k]) return; S.flag[k] = 1; Tutor.start(kind, me); };
  UI.A.tutn = function () { if (T) { T.k++; enter(); } }; UI.A.tutq = Tutor.stop;
  // ---- 練習の戦。遊んでいる国のことは、いっさい変えない ----
  function army(f, loc, l) { var a = { id: S.seq++, f: SG.fid(f), loc: loc, order: null, used: false, guest: null, u: l.map(function (n) { var i = SG.byName[n], t = SG.bestType(i, true); S.o[i].st = 1; S.o[i].f = SG.fid(f); S.o[i].r = Math.max(9, S.o[i].r); return { o: i, t: t, n: SG.maxT(i, t) }; }) }; S.armies.push(a); return a; }
  function thin(l, q) { l.forEach(function (a) { a.u.forEach(function (u) { u.n = Math.round(u.n * q / 10) * 10; }); }); }
  async function drill(kind, me) {
    var keep = S, busy = G.busy, t = UI.$('title'), was = t.className, w; G.busy = true; Snd.war = true; t.className = '';
    try {
      SG.newGame(SG.fid('oda'), 'easy'); S.armies = []; S.ally = {}; S.f.forEach(function (x) { x.lord = null; });
      var A = ['織田信長', '柴田勝家', '木下藤吉郎', '滝川一益'], E = ['今川義元', '岡部元信', '朝比奈泰朝', '松井宗信'], oda = SG.own(SG.fid('oda'))[0], ima = SG.own(SG.fid('imagawa'))[0];
      if (kind === 'field') { var x = army('oda', oda, A), y = army('imagawa', ima, E); thin([y], .8); var B = SG.fbNew(x, y, { land: ima, wx: 'fine' }); B.title = '練習の戦'; B.drill = 1; await UI.field(B, 0); }
      else {
        var f = me ? 'imagawa' : 'oda', g = me ? 'oda' : 'imagawa', at = me ? oda : ima, from = me ? ima : oda, go = me ? E : A, in_ = me ? A : E, l = [army(f, from, go.slice(0, 2)), army(f, from, go.slice(2))]; thin([army(g, at, in_.slice(0, 3))], me ? 1 : .5); thin(l, me ? .8 : 1);
        l.forEach(function (a) { a.order = at; }); S.c[at].fort = me ? 80 : 60; S.c[at].loyal = 60; w = SG.warStart({ f: SG.fid(f), to: at, a: l.map(function (a) { return a.id; }) }); w.drill = 1; SG.warSiege(w); await UI.siege(w, me);
      }
    } finally { Tutor.stop(); UI.closeBattle(); S = keep; G.busy = busy; Snd.war = false; t.className = was; Snd.sync(); }
  }
  UI.A.tut = async function () {
    if (UI.bnow() || G.now()) return;
    var k = await G.card({ html: '<h2>戦闘のチュートリアル</h2><p class="none">練習の戦で、押しながら覚えます。いま遊んでいる国には影響しません。</p>', opts: [{ l: '野戦', d: '前衛と後衛、命令のしかた' }, { l: '城攻め', d: '城を落とす' }, { l: '籠城', d: '城を守る' }, { l: '閉じる', d: '' }] });
    if (k >= 0 && k < 3) await drill(k ? 'siege' : 'field', k === 2 ? 1 : 0);
  };
})();
