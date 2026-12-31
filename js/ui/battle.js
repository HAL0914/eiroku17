// 野戦と城攻めの画面。野戦は、布陣(前衛と後衛を決める)→ 合ごとに命令 → まとめて動く、のくり返し。
// 上から、敵の札、戦場(絵は stage.js)、伝言、味方の札、命令。命令は大きなボタンだけにし、技の一覧などは下から出す(sheet)。
var UI = typeof UI !== 'undefined' ? UI : {};
(function () {
  var X = null; // いまの戦の画面 {B, me, cmds, sel, res, busy, set, view, note}
  UI.fast = 0;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, UI.test || UI.skip ? 0 : UI.fast ? ms * .42 : ms); }); }
  function el() { return UI.$('battle'); }
  function u$(i) { return document.querySelector('#battle .uk[data-u="' + i + '"]'); }
  function f$(i) { return document.querySelector('#bfu .fu[data-u="' + i + '"]'); }
  var ZN = { guard: '守', iron: '鉄壁', taunt: '囮', ctr: '反撃', stun: '足止', conf: '混乱', pup: '寝返', seal: '封', fog: '目隠', burn: '炎上', hide: '隠', ward: '護' }, GOOD = { guard: 1, iron: 1, taunt: 1, ctr: 1, hide: 1, ward: 1 }, KN = { atk: '攻める', def: '守る', sk: '技', mv: '前後を替える' };
  var HIT = /^(hit|first|flank|stun)$/, ALLHIT = /^all(hit|first)$/, ALLFOE = /^all(burn|break|weak|down|conf|seal|fog)$/;
  function cur(u) { return X.view[u.i]; }
  function has(c, re) { return c.k === 'sk' && SG.SK[c.sk].fx.some(function (f) { return re.test(f[0]); }); }
  // ---- 命令の入力。1隊ずつ順に入れ、全隊がそろうと、そのまま動きだす ----
  // X.sel: いま命令を入れる隊 / X.cmds: 決まった命令 / X.done: 決めた順 / X.ask: 相手を選ぶ途中の命令
  function wide(c) { return has(c, ALLHIT) || has(c, ALLFOE); } // 敵の何隊にも効く技
  function kind(c) { return c.k === 'atk' ? 'foe' : c.k === 'sk' ? SG.skTarget(c.sk) : null; } // だれを選ぶ命令か
  function can(d) { // 選ぶ途中の命令が、この隊に使えるか
    var B = X.B, c = X.ask; return !!c && !cur(d).out && (kind(c) === 'ally' ? d.s === X.me : d.s !== X.me && SG.canAim(B, B.u[X.sel], d, c.sk));
  }
  function reach(u, c) { // 相手のいる命令か。後衛の足軽と騎馬は、攻める命令を選べない
    var B = X.B, l = SG.live(B, 1 - X.me); return kind(c) === 'foe' ? l.some(function (d) { return SG.canAim(B, u, d, c.sk); }) : c.k !== 'sk' || !SG.SK[c.sk].fx.every(function (f) { return ALLHIT.test(f[0]); }) || l.some(function (d) { return SG.canHit(B, u, d); });
  }
  function off(d) { return !!X.ask && kind(X.ask) === 'foe' && d.s !== X.me && !can(d); }
  function word(u, c) { return c.k === 'sk' ? c.sk : c.k === 'mv' ? (u.row ? '前へ出る' : '下がる') : KN[c.k]; }
  function sign(d) { // 敵の気配を、読めた分だけ
    var r = X.B.rd && X.B.rd[d.i], c = X.B.foe && X.B.foe[d.i]; if (!r || !c) return ''; var t = c.tg != null && X.B.u[c.tg];
    return !r.lv ? r.k.map(function (x) { return KN[x]; }).join('か') : r.lv === 1 ? KN[c.k] : c.k === 'atk' && t ? SG.name(t.o) + 'を攻める' : word(d, c);
  }
  // ---- 札と戦場 ----
  function marks(v) { return v.z.map(function (k) { return ZN[k] ? '<s class="' + (GOOD[k] ? 'g' : '') + '">' + ZN[k] + '</s>' : ''; }).join('') + (v.a > .05 ? '<s class="g">攻↑</s>' : v.a < -.05 ? '<s>攻↓</s>' : '') + (v.d > .05 ? '<s class="g">守↑</s>' : v.d < -.05 ? '<s>守↓</s>' : ''); }
  function lane(u) { var l = X.B.u.filter(function (q) { return q.s === u.s; }); return { lane: l.indexOf(u), lanes: l.length }; } // 札と同じ列に立つ
  function unit(u) { var v = cur(u); return Object.assign(lane(u), { i: u.i, t: u.t, foe: u.s !== X.me, n: v.n, n0: u.n0, row: v.row, out: v.out, no: off(u), g: v.z.some(function (z) { return z === 'guard' || z === 'iron' || z === 'ctr'; }) }); }
  function state(u) { // 命令を入れている隊か、選べる相手か、届かない相手か
    if (X.busy || X.set || cur(u).out) return ''; return (X.sel === u.i ? ' sel' : '') + (can(u) ? ' tg' + (u.s === X.me ? ' al' : '') : '') + (off(u) ? ' no' : '');
  }
  function foot(u) { // 戦場に立つ隊。絵は canvas、押す所と札はここ
    var q = unit(u), p = Stage.spot(q); if (q.out) return '';
    return '<button type="button" class="fu' + (q.foe ? ' foe' : '') + state(u) + '" data-a="bu" data-f="1" data-u="' + u.i + '" style="left:' + p[0] * 100 + '%;top:min(' + p[1] * 100 + '%, 100% - 28px);width:' + 100 / q.lanes + '%" aria-label="' + SG.name(u.o) + '">' + (can(u) && guess(u) ? '<em class="est">−' + UI.num(guess(u)) + '</em>' : q.row ? '<em>後衛</em>' : '') + '<span class="pq"><i style="width:' + SG.clamp(q.n / u.n0 * 100, 0, 100) + '%"></i><b>' + UI.num(q.n) + '</b></span></button>'; // 色の帯は、はじめの兵に対する割合
  }
  function gauge(n, v, m, c) { return '<span class="gg"><small>' + n + '</small><span class="bar ' + c + '"><i style="width:' + SG.clamp(v / m * 100, 0, 100) + '%"></i></span><b>' + Math.round(v) + '</b></span>'; }
  function told(u) { var c = u.s === X.me && !X.busy && X.cmds[u.i]; return c ? { atk: '攻め', def: '守り', sk: '技', mv: u.row ? '前へ' : '後へ' }[c.k] : ''; } // 決まった命令。兵科の代わりに出す
  function gone(v) { return v.out ? (v.out === 2 ? '逃げた' : '崩れた') : ''; }
  function card(u) {
    var foe = u.s !== X.me, v = cur(u);
    return '<button type="button" class="uk' + (foe ? ' foe' : '') + (v.out ? ' out' : '') + state(u) + '" data-a="bu" data-u="' + u.i + '"><span class="ft">' + SG.face(u.o, { gray: v.out }) + '<span class="ty' + (told(u) ? ' set' : '') + '">' + (told(u) || SG.TYPES[u.t].n) + '</span>' + (u.lead ? '<em>大将</em>' : '') + '<span class="zz">' + marks(v) + '</span></span><b class="nm' + (SG.name(u.o).length > 4 ? ' lg' : '') + '">' + SG.name(u.o) + '</b>' + gauge('士気', v.m, 100, 'mor') + (foe ? '' : gauge('戦術', v.tp, u.tpm, 'tp')) + '<span class="n">' + gone(v) + '</span></button>';
  }
  function upd(i) { // 動いている最中は、数字と棒だけ差し替える
    var e = u$(i), u = X.B.u[i], v = cur(u), f = f$(i); if (!e) return; e.classList.toggle('out', !!v.out); e.querySelector('.n').textContent = gone(v); e.querySelector('.zz').innerHTML = marks(v);
    var b = e.querySelectorAll('.gg'); [[v.m, 100], [v.tp, u.tpm]].forEach(function (x, k) { if (!b[k]) return; b[k].querySelector('i').style.width = SG.clamp(x[0] / x[1] * 100, 0, 100) + '%'; b[k].querySelector('b').textContent = Math.round(x[0]); });
    if (f && v.out) f.remove(); else if (f) { f.querySelector('.pq i').style.width = v.n / u.n0 * 100 + '%'; f.querySelector('.pq b').textContent = UI.num(v.n); }
  }
  function stand() { Stage.set(X.B.u.map(unit)); }
  function board() {
    var B = X.B; ['bfoe', 'bme'].forEach(function (id, k) { UI.$(id).innerHTML = B.u.filter(function (u) { return (u.s === X.me) === !!k; }).map(card).join(''); }); UI.$('bfu').innerHTML = B.u.map(foot).join(''); stand(); mark();
  }
  function mark() { // 選べる相手に、輪を付ける
    var B = X.B; Stage.pick(X.busy || X.set ? null : X.sel); if (X.busy) return; if (X.set || !X.ask) return Stage.calm(); Stage.act(X.sel, SG.live(B).filter(can).map(function (d) { return d.i; }), kind(X.ask) === 'ally');
  }
  function away(a, over, on) { return '<button type="button" class="away' + (on ? ' on' : '') + '" data-a="' + a + '"' + (over ? ' disabled' : '') + '><span>退却</span></button>'; } // 退却。押し間違えないように、命令から離れた左上の角に置く
  function head() { var B = X.B, nx = B.nx && B.nx !== B.wx && !B.over; UI.$('bhead').innerHTML = away('bret', B.over, X.quit) + '<div class="ttl"><b>' + (B.title || SG.C[B.land].n + 'の戦い') + '</b><small title="' + SG.WXT[B.wx] + '"><i>' + Math.min(SG.MAXR, B.r + (B.over ? 0 : 1)) + '</i>/' + SG.MAXR + '合<u></u>' + SG.WX[B.wx] + (nx ? '、次は' + SG.WX[B.nx] : '') + '</small></div><button type="button" class="menu" data-a="bmore" aria-label="メニュー"' + (X.busy ? ' disabled' : '') + '><i></i><i></i><i></i></button>'; }
  // ---- 伝言 ----
  function msg(a, b) { UI.$('bmsg').innerHTML = '<p>' + a + '</p>' + (b ? '<small>' + b + '</small>' : ''); }
  function nm(i) { var u = X.B.u[i]; return '<b class="' + (u.s === X.me ? 'me' : 'foe') + '">' + SG.name(u.o) + '</b>'; }
  function names(l) { return l.map(nm).join('、'); }
  function mates(u, d) { return SG.live(X.B, X.me).filter(function (x) { var c = X.cmds[x.i]; return x !== u && c && c.tg === d.i && c.k !== 'mv'; }); } // 同じ敵を狙う味方
  function guess(d) { // いま選んでいる命令を d に向けたときの、1合の見こみ。守りの気配が読めていれば、半分で見る
    var B = X.B, u = B.u[X.sel], c = X.ask, k = c.k === 'sk' ? SG.SK[c.sk] : null, f = k && k.fx[0], l, r = B.rd && B.rd[d.i]; if (d.s === X.me || k && !HIT.test(f[0])) return 0;
    l = mates(u, d).filter(function (x) { return X.ord.indexOf(x.i) < X.ord.indexOf(u.i); });
    return Math.min(d.n, SG.dmg(B, u, d, (k ? f[1] : 1) * (!l.length ? 1 : SG.JOIN[l.some(function (x) { return SG.far(x) !== SG.far(u); }) ? 1 : 0]), !!k, !!k && f[0] === 'flank') * (r && r.lv && B.foe[d.i].k === 'def' && !(k && f[0] === 'flank') ? .5 : 1));
  }
  function threat(u) { // 読めている敵の狙い
    var B = X.B, l = SG.live(B, 1 - X.me).filter(function (x) { var c = B.foe && B.foe[x.i]; return B.rd && B.rd[x.i] && B.rd[x.i].lv === 2 && (c.k === 'atk' || c.k === 'sk') && c.tg === u.i; }); return l.length ? '<u>' + l.map(function (x) { return SG.name(x.o); }).join('と') + 'が、この隊を狙っている</u>' : '';
  }
  function tell() { // だれの番か、次に何を押すか
    if (X.busy) return; if (X.set) return msg('キャラクターを押すと、前衛と後衛が替わる', '替えられるのは、大将と弓・鉄砲・大筒'); var B = X.B, u = B.u[X.sel], c = X.ask;
    if (c) msg(nm(u.i) + ' <i>' + word(u, c) + '</i>', X.note || (kind(c) === 'ally' ? 'かける味方を押す' : '相手の敵を押す')); else msg(nm(u.i) + 'の命令は?', X.note || (reach(u, { k: 'atk' }) ? '' : '後衛なので、技か守るだけ') || threat(u) || (B.r === 0 && !X.done.length ? '敵を押すと、次の動きの気配が見える' : '')); X.note = '';
  }
  // ---- 命令 ----
  function big(t, a, d, o) { return UI.btn(t, a, d, Object.assign({}, o, { c: 'bg ' + (o && o.c || '') })); }
  function cmdUI() {
    var B = X.B, e = UI.$('bcmd'), u, c; if (B.over) { e.innerHTML = ''; return; }
    if (X.busy) { e.innerHTML = '<div class="c4 c2">' + big(UI.fast ? '速さ: 速い' : '速さ: ふつう', 'bfast') + big('飛ばす', 'bskip') + '</div>'; return; }
    if (X.set) { e.innerHTML = '<div class="c4 c2">' + big('おすすめの並び', 'brow') + big('この布陣で戦う', 'bset', {}, { c: 'end' }) + '</div>'; return; }
    u = B.u[X.sel]; c = X.ask || {}; e.innerHTML = '<div class="c4">' + big('攻める', 'bc', { k: 'atk' }, { c: c.k === 'atk' ? 'on' : 'go', off: !reach(u, { k: 'atk' }) }) + big('技', 'bsk', {}, { c: c.k === 'sk' ? 'on' : '', off: !!u.z.seal }) + big('守る', 'bc', { k: 'def' }, {}) + big('AI', 'bsug') + '</div>';
  }
  function sheet(t, body, end) { shut(); var e = document.createElement('div'); e.id = 'bsheet'; e.innerHTML = (end ? '' : '<button type="button" class="sh" data-a="bshut" aria-label="閉じる"></button>') + '<section role="dialog" aria-label="' + t + '">' + (end ? '' : '<header><b>' + t + '</b>' + UI.btn('閉じる', 'bshut', {}, { c: 'sm' }) + '</header>') + '<div>' + body + '</div></section>'; el().appendChild(e); UI.foldNew(); UI.fold(e.querySelector('section'), el().clientHeight - 34, 'sheet'); }
  function shut() { var e = UI.$('bsheet'); if (e) e.remove(); }
  UI.A.bshut = shut;
  UI.A.bsk = function () {
    if (!X || X.busy || X.set) return; var u = X.B.u[X.sel], c = X.ask || {}, l = SG.uskills(X.B, u).sort(function (a, b) { return (SG.SK[b].u || 0) - (SG.SK[a].u || 0) || SG.SK[a].c - SG.SK[b].c; });
    sheet(SG.name(u.o) + 'の技', '<p class="tpn">いまの戦術値 <b>' + Math.round(u.tp) + '</b></p>' + (l.length ? l.map(function (n) { var s = SG.SK[n]; return UI.btn('<b>' + n + '</b><span>' + s.d + '</span><i>' + s.c + '</i>', 'bc', { k: 'sk', s: n }, { c: 'skb' + (s.u ? ' sig' : '') + (c.k === 'sk' && c.sk === n ? ' on' : ''), off: s.c > u.tp || !reach(u, { k: 'sk', sk: n }) }); }).join('') : '<p>使える技がない。</p>'));
  };
  UI.A.bmore = function () {
    if (!X || X.busy) return; var row = function (t, d, a, k, off, c) { return UI.btn('<b>' + t + '</b><span>' + d + '</span>', a, k || {}, { c: 'skb' + (c || ''), off: off }); };
    sheet('メニュー', (X.set ? '' : row('すべて任せる', 'この戦が終わるまで、参謀が命令する', 'bauto')) + row('チュートリアル', '押しながら、はじめから覚える', 'btut') + row('戦の心得', '勝ち方と、気配の読み方', 'bhelp') + row('設定', '音と文字の大きさ', 'conf'));
  };
  function order() { X.ord = X.set || X.busy ? null : SG.fbOrd(X.B, Object.assign({}, known(), X.cmds)); }
  function known() { var o = {}, B = X.B; for (var i in B.rd || {}) if (B.rd[i].lv && B.foe[i].k !== 'sk' || B.rd[i].lv === 2) o[i] = B.foe[i]; return o; } // 読めている分だけ、順に反映
  function all() { order(); board(); cmdUI(); tell(); }
  // ---- 動き ----
  function jolt(i, big) { var e = u$(i); if (!e || UI.skip || UI.test) return; e.classList.remove('hit', 'hit2'); void e.offsetWidth; e.classList.add(big ? 'hit2' : 'hit'); }
  function cut(u, t, q, sm) { var c = UI.$('bcut'); c.innerHTML = '<div><small>' + SG.name(u.o) + '</small><b>' + t + '</b>' + (sm ? '' : '<p>' + UI.br(q) + '</p>') + '</div>' + SG.face(u.o); c.className = 'on ' + (u.s === X.me ? 'me' : 'foe') + (sm ? ' sm' : ''); } // 技の名のり
  function focus(a, l, ok) { // 動いている隊と、その相手を見せる
    Stage.act(a, l, ok); if (UI.skip || UI.test) return; if (u$(a)) u$(a).classList.add('who'); l.forEach(function (i) { [u$(i), f$(i)].forEach(function (e) { if (e && i !== a) e.classList.add(ok ? 'alv' : 'vic'); }); });
  }
  function blur() { Stage.calm(); document.querySelectorAll('#battle .uk, #battle .fu').forEach(function (e) { e.classList.remove('who', 'vic', 'alv'); }); }
  function uniq(l) { return l.filter(function (x, z, a) { return a.indexOf(x) === z; }); }
  async function play(evs) {
    var B = X.B;
    for (var k = 0; k < evs.length; k++) {
      var e = evs[k], u = e.u != null ? B.u[e.u] : null; if (UI.skip) break;
      var sync = function () { var mv = e.snap.some(function (z, i) { return z.row !== X.view[i].row; }); X.view = e.snap.map(function (z) { return Object.assign({}, z); }); if (mv) board(); else { B.u.forEach(function (q, i) { upd(i); }); stand(); } }, side = e.s === X.me ? '味方' : '敵';
      blur();
      if (e.k === 'atk' || e.k === 'sk') {
        if (e.k === 'sk') msg(nm(e.u) + ' <i>' + e.sk + '</i>', SG.SK[e.sk].d); if (e.sig) { cut(u, e.sk, e.q || SG.say(u.o, 'skill')); Snd.se('skill'); await wait(1500); UI.$('bcut').className = ''; } else if (e.k === 'sk') { cut(u, e.sk, '', 1); await wait(720); UI.$('bcut').className = ''; }
        var h = (e.hits || []).filter(Boolean), jn = h.find(function (x) { return x.join; }), ds = uniq(h.map(function (x) { return x.d; })), nt = uniq((e.notes || []).map(function (x) { return x[0]; })).filter(function (x) { return x !== e.u; }), tg = ds.length ? ds : nt, help = !ds.length && tg.length && tg.every(function (i) { return B.u[i].s === u.s; }), sum = SG.sum(h.map(function (x) { return x.n; }));
        focus(e.u, tg, help); msg(nm(e.u) + (tg.length ? ' → ' + (tg.length > 2 ? (B.u[tg[0]].s === X.me ? '味方の' : '敵の') + tg.length + '隊' : names(tg)) : '') + ' <i>' + (e.k === 'sk' ? e.sk : e.tag || '攻める') + '</i>', jn ? '<strong>' + jn.join + '</strong>' : '');
        await wait(tg.length ? 250 : 200); if (h.length) { Stage.ready(); await wait(250); }
        if (!h.length) jolt(e.u); Stage.go(); await wait(h.length ? 190 : 120); sync(); Stage.hit(h, e.notes); Snd.blow(e, u); if (sum) UI.$('bmsg').querySelector('p').insertAdjacentHTML('beforeend', '<span class="ax"><small>損害</small><b>−' + UI.num(sum) + '</b></span>');
        h.forEach(function (x) { if (!x.miss) jolt(x.d, x.crit || x.join || e.sig); });
        if (e.ctr) { await wait(260); jolt(e.u, 1); Stage.back(e.ctr); await wait(200); } await wait((e.k === 'sk' ? 760 : 620) + (h.some(function (x) { return x.out; }) ? 350 : 0));
      } else if (e.k === 'def') { focus(e.u, []); msg(nm(e.u) + ' <i>守る</i>'); Snd.se('guard'); await wait(230); sync(); jolt(e.u); Stage.guard(); await wait(330); }
      else if (e.k === 'mv') { msg(nm(e.u) + ' <i>' + (e.row ? '下がる' : '前へ出る') + '</i>'); Snd.se('march'); sync(); await wait(420); }
      else if (e.k === 'skip') { focus(e.u, []); Stage.say(e.lost ? e.lost + ' 不発' : e.tx); msg(nm(e.u) + ' ' + e.tx); if (e.lost) Snd.se('miss'); sync(); await wait(e.lost ? 700 : 380); }
      else if (e.k === 'cave') { msg(side + 'の前衛が崩れた', '後衛の隊が、前へ出る'); sync(); board(); Snd.se('alarm'); await wait(1000); }
      else if (e.k === 'wx') { Stage.sky(e.wx); msg('空が変わった。' + SG.WX[e.wx], SG.WXT[e.wx]); await wait(800); }
      else if (e.k === 'guest') { msg('<b>' + SG.name(e.i) + '</b> ' + e.tx); Snd.se(e.g === '医' ? 'heal' : 'buff'); sync(); await wait(800); } else if (e.k === 'burn') { msg('陣が燃えている'); Snd.se('fire'); Stage.fire(e.hits.map(function (x) { return x.d; })); sync(); Stage.hit(e.hits); e.hits.forEach(function (x) { jolt(x.d); }); await wait(560); } else sync();
    } blur();
  }
  function look() { X.view = SG.snap(X.B); }
  // 野戦をひとつ遊ぶ。終わったら resolve
  UI.field = function (B, me) { return new Promise(function (res) {
    X = { B: B, me: me, cmds: {}, sel: null, res: res, busy: false, set: B.r === 0 && SG.live(B, me).some(function (u) { return SG.canMove(B, u); }), note: '', done: [], ask: null }; UI.skip = false; look();
    el().className = 'on field2'; el().innerHTML = '<div id="bhead"></div><div id="bfoe" class="cds"></div><div id="bd"><canvas id="bsg" aria-hidden="true"></canvas><div id="bfu"></div><div id="bcut"></div></div><div id="bmsg" role="status"></div><div id="bme" class="cds"></div><div id="bcmd"></div>'; Stage.open(UI.$('bsg'), B.wx); Snd.sync(); Snd.ready('field_final'); head(); if (!X.set) return plan(); all(); if (!B.demo) Tutor.first('field');
  }); };
  function plan() {
    var B = X.B; UI.skip = false; X.busy = X.set = false; X.ask = null; X.cmds = {}; X.done = []; look(); SG.fbPlan(B, 1 - X.me);
    X.sel = SG.live(B, X.me)[0].i; Snd.sync(); head(); all(); if (B.r === 0 && !B.demo) Tutor.first('field');
  }
  async function round() {
    X.busy = true; shut(); look(); X.ord = null; head(); board(); blur(); cmdUI(); if (!X.B.foe) SG.fbPlan(X.B, 1 - X.me); var ev = SG.fbRound(X.B, Object.assign({}, X.B.foe, X.cmds)); await play(ev); X.cmds = {}; look(); Stage.sky(X.B.wx); board(); if (X.B.over) return end(); if (X.quit) { X.quit = X.auto = false; plan(); return UI.A.bret(); } if (X.auto) { X.cmds = SG.fbAI(X.B, X.me, 3); Snd.sync(); return round(); } plan();
  }
  async function end() {
    UI.skip = false; X.auto = false; X.busy = true; X.ask = null; look(); X.ord = null; var B = X.B, o = B.over, win = o.w === X.me, my = B.u.filter(function (u) { return u.s === X.me; }), top = my.slice().sort(function (a, b) { return b.dealt + b.kills * 300 - a.dealt - a.kills * 300; })[0], n = B.cnt[X.me], w = [['join', '足並みをそろえた攻め'], ['stop', '技を止めた'], ['ctr', '反撃'], ['cure', '混乱などを治した']].filter(function (x) { return n[x[0]]; }).map(function (x) { return x[1] + ' ' + n[x[0]] + '回'; }).join('、');
    Snd.se(win ? 'jgl_win' : 'jgl_lose'); board(); head(); blur(); cmdUI(); msg(''); sheet(win ? '勝ち戦' : '負け戦', '<div class="bend ' + (win ? 'win' : 'lose') + '"><b>' + (win ? '勝ち戦' : '負け戦') + '</b><p>' + { lead: (win ? '敵の' : '味方の') + '大将の隊が崩れた。', time: '日が暮れた。守り手が持ちこたえた。', retreat: (win ? '敵が' : '味方が') + '兵を引いた。' }[o.why] + '一番の手柄は' + SG.name(top.o) + '、討った兵 ' + UI.num(top.dealt) + '。</p>' + (w ? '<p><small>' + w + '</small></p>' : '') + '<p class="q">「' + SG.say(my.find(function (u) { return u.lead; }).o, win ? 'win' : 'lose') + '」</p>' + UI.btn('次へ', 'bend', {}, { c: 'end' }) + '</div>', 1);
  }
  UI.A.bend = function () { var r = X.res; X = null; r(); };
  UI.A.bu = function (d) {
    if (!X || X.busy || X.B.over) return; var B = X.B, u = B.u[+d.u], c = X.cmds[X.sel], kind;
    if (X.set) { if (u.s !== X.me) return; if (!SG.canMove(B, u)) return msg(SG.canBack(u, u.k) ? '前衛には、1隊以上が必要' : '足軽と騎馬は、前衛だけ', '後衛に立てるのは、大将と弓・鉄砲・大筒'); u.row = 1 - u.row; Snd.se('march'); look(); return all(); }
    if (u.out) return; if (can(u)) return fix(Object.assign({}, X.ask, { tg: u.i }));
    if (u.s === X.me) { if (X.cmds[u.i]) { delete X.cmds[u.i]; X.done.splice(X.done.indexOf(u.i), 1); } var on = X.sel === u.i && !X.ask; X.sel = u.i; X.ask = null; if (d.f) turn(u, on); return all(); } // 決めた隊を押すと、選び直し
    if (X.ask) X.note = '<u>前衛がいる間、後衛には飛び道具しか届かない</u>'; else { var k = SG.uskills(B, u), g = sign(u); X.note = SG.name(u.o) + 'の気配: ' + (g || 'わからない') + (k.length ? '(技は' + k.join('、') + ')' : ''); X.peek = (X.peek || 0) + 1; } tell();
  };
  // 戦場のキャラクターを押すと、その場で前衛と後衛が替わる(合を使わない)。替えずに隊を選ぶだけなら、下の札を押す
  function turn(u, on) {
    if (u.z.stun || u.z.conf) X.note = '<u>いまは動けず、前後を替えられない</u>'; else if (SG.canMove(X.B, u)) { u.row = 1 - u.row; Snd.se('march'); look(); X.note = u.row ? '後衛に下がった' : '前衛に出た'; } else if (on) X.note = SG.canBack(u, u.k) ? '前衛には、1隊以上が必要' : '足軽と騎馬は、前衛だけ';
  }
  function fix(c) { // いまの隊の命令を決めて、次の隊へ。最後の隊なら動きだす
    X.cmds[X.sel] = c; X.done.push(X.sel); X.ask = null; Snd.se('march'); var l = SG.live(X.B, X.me), n = l.filter(function (u) { return !X.cmds[u.i]; }); if (n.length) { X.sel = (n.find(function (u) { return u.i > X.sel; }) || n[0]).i; return all(); }
    start();
  }
  async function start() { var my = X; X.sel = null; board(); X.busy = true; Stage.pick(null); cmdUI(); msg('かかれ!'); Snd.se('kakare'); await wait(450); if (X === my) round(); }
  UI.A.bc = function (d) {
    if (!X || X.busy || X.set) return; var c = { k: d.k }, B = X.B, l; if (d.k === 'sk') c.sk = d.s; shut(); if (!kind(c)) return fix(c); X.ask = c; l = SG.live(B).filter(can); if (l.length === 1 && kind(c) === 'foe') return fix(Object.assign(c, { tg: l[0].i })); all(); // 相手が1隊しかいなければ、選ぶ手間を省く
  };
  UI.A.bset = function () { if (!X.set || X.busy) return; Snd.se('open'); plan(); };
  UI.A.brow = function () { SG.fbRows(X.B, X.me); Snd.se('march'); look(); all(); };
  // 1合だけ自動で戦う。もう決めた隊の命令は、そのまま使う
  UI.A.bsug = function () { if (!X || X.busy) return; shut(); var c = SG.fbAI(X.B, X.me, 3); SG.live(X.B, X.me).forEach(function (u) { if (!X.cmds[u.i]) X.cmds[u.i] = c[u.i]; }); X.ask = null; start(); };
  UI.A.bhelp = function () { shut(); G.card({ title: '戦の心得', o: X.B.u.find(function (u) { return u.s === X.me; }).o, text: '敵の大将を崩せば勝ち。\n前衛がいる間、後衛には\n飛び道具しか届かない。', note: '・味方のキャラクターを押すと、前衛と後衛が替わる。\n・後衛に立てるのは、大将と弓・鉄砲・大筒。\n・足軽と騎馬の大将は、後衛からは攻撃できない。\n・全部の隊に命令すると、戦いが動きだす。\n・敵を押すと、次の動きの気配が見える。\n・「AI」を押すと、この合だけ自動で戦う。\n・攻められそうな隊は「守る」。\n・槍と飛び道具で同じ敵を攻めると、挟み撃ち。\n・勝てそうにないときは「退却」。兵の多くは残る。\n・10合で決着がつかなければ、守り手の勝ち。', ok: '心得た' }); };
  UI.A.bauto = function () { if (X && !X.busy) { Snd.se('kakare'); X.auto = true; X.cmds = SG.fbAI(X.B, X.me, 3); round(); } }; UI.A.bskip = function () { UI.skip = true; };
  UI.A.bfast = function () { UI.fast = UI.fast ? 0 : 1; if (X) cmdUI(); };
  UI.A.bret = function () { // 退却。確認は1回だけ。動いているあいだに押したら、この合が終わってから聞く
    if (!X || X.B.over) return; if (X.busy) { X.quit = !X.quit; if (X.quit) UI.toast('この合が終わったら、退却を確かめます'); return head(); }
    shut(); var B = X.B, me = X.me, more = B.more && B.more[me], go = !B.more ? '残った兵の1割弱を失う' : me ? '城に入り、籠城する' : '城攻めをやめて、国へ帰る';
    function fn(all) { return function () { SG.fbRetreat(B, me, all); end(); }; }
    if (B.drill) return G.card({ title: '練習を終える', o: B.u.find(function (u) { return u.s === me && u.lead; }).o, text: '練習の戦を、ここで終えますか。', opts: [{ l: '終える', d: '', fn: function () { UI.A.bend(); } }, { l: '続ける', d: '', fn: function () {} }] });
    G.card({ title: '退却', o: B.u.find(function (u) { return u.s === me && u.lead; }).o, text: '兵を引きますか。\nこの野戦は負けになります。', opts: (more ? [{ l: '全軍で退却', d: go, fn: fn(true) }, { l: 'この軍団だけ退却', d: '控えの軍団が代わって戦う(残り' + more + ')', fn: fn(false) }] : [{ l: '退却する', d: go, fn: fn(true) }]).concat({ l: '戦い続ける', d: '', fn: function () {} }) });
  };

  // ---- 城攻め ----
  var Y = null;
  UI.siege = function (w, me) { return new Promise(function (res) { Y = { w: w, me: me, res: res, o: null, d: null, busy: false, last: null }; el().className = 'on siege'; el().style.gridTemplateRows = ''; SG.siegeNew(w); Snd.sync(); if (w.z.over) { var r = Y.res; Y = null; return r(); } sug(); draw(); Tutor.first('siege', me); }); };
  // 手の印。◎=残りの回の先まで見て、いちばん結果の良い手 ×=損な手(計算は siege.js の SG.siegeMark)
  function mk(k) { var v = Y.mk[k]; return '<span class="fits">' + (v > 0 ? '<span class="fit g">◎</span>' : v < 0 ? '<span class="fit ng">×</span>' : '<span class="fit">－</span>') + '</span>'; }
  function signs(l, n, t) { return '<b>' + l.map(function (x) { return n[x][0]; }).join(' か ') + '</b>' + (l.length === 1 ? '<small>「' + t[l[0]] + '」</small>' : '<small>どちらとも読めない</small>'); }
  function fore(e, o) { // 全軍の見こみ。いちばん大きい効き目と、損害
    return (o === 'ran' ? '銭 +' + e.gold + '貫' : e.mor > e.fort ? '士気 −' + Math.round(e.mor) : '守り −' + Math.round(e.fort)) + (o === 'hou' && e.loss < 10 ? '、損害なし' : '、損害 ' + UI.num(Math.round(e.loss / 10) * 10));
  }
  function sug() { SG.siegePlan(Y.w, Y.me); Y.mk = SG.siegeMark(Y.w, Y.me); Y.o = {}; Y.d = null; } // 寄せ手も城方も、1つ選ぶと、そのまま動きだす
  var DS = { ko: '士気を取り戻す', ho: '守りを直す(銭40)', gei: '打って出て兵を討つ', yaki: '城下を焼く。国は荒れる' };
  function lines(l) { return '<div class="zl"><p>' + l[0] + '</p><p>' + l[1] + '</p></div>'; } // 絵のすぐ下の2行。長さが変わらないので、絵の大きさも変わらない
  function past(e) { // 前の回に起きたこと。軍団ごとに並べず、合わせて2行にする
    var a = e.a, t = function (k) { return SG.sum(a.map(function (r) { return r[k] || 0; })); }, n = a.map(function (r) { return SG.ORD[r.k][0]; }).filter(function (x, i, l) { return l.indexOf(x) === i; }).join('と'), f = Math.round(t('fort')), m = Math.round(t('mor')), o = Math.round(t('gold')), l = t('loss');
    return ['<b' + (a.some(function (r) { return r.good; }) ? ' class="gd"' : '') + '>' + n + '</b> ' + [f ? '守り −' + f : '', m ? '士気 −' + m : '', o ? '銭 ' + o + '貫' : '', l ? (Y.me ? '寄せ手の' : '') + '損害 ' + UI.num(l) : ''].filter(Boolean).join('、'), e.d ? '<b>' + (Y.me ? '味方は' : '城方は') + SG.DORD[e.d.k][0] + '</b> ' + e.d.tx : ''];
  }
  function draw() {
    var w = Y.w, z = w.z, g = SG.guard(z), left = SG.SIEGE_R - z.r, over = z.over, s = '<div id="bhead">' + away('zq', over) + '<b>' + SG.C[z.to].castle + 'の城攻め</b><span>' + Math.min(3, z.r + 1) + '/3回</span>' + (over ? '' : '<button type="button" class="gear ask" data-a="ztut" aria-label="チュートリアル">?</button>') + Opt.btn() + '</div><div class="zc" id="bst"><canvas id="zsol" aria-hidden="true"></canvas><div id="bcap"></div></div><div class="zb"><div><small>城の守り</small><b>' + Math.ceil(z.fort) + '</b>' + UI.bar(z.fort, z.max, 'fort') + '</div><div><small>城兵の士気</small><b>' + Math.ceil(z.mor) + '</b>' + (g.n ? '<em>兵 ' + UI.num(g.n) + '</em>' : '') + UI.bar(z.mor, 100, 'loyal') + '</div></div><div class="zz2">';
    var say = Y.say || (Y.last ? past(Y.last) : null); Y.say = null; if (over && say) s += lines(say);
    if (over) { var took = over !== 'fail', win = Y.me === 0 ? took : !took; s += '<div class="bend ' + (win ? 'win' : 'lose') + '"><b>' + (took ? '落城' : Y.me === 0 ? '城は落ちず' : '守りきった') + '</b><p>' + { break: '石垣が破られ、兵がなだれ込んだ。', yield: '城方は門を開いた。', fail: '寄せ手は囲みを解いて引き上げていく。' }[over] + (over === 'fail' && Y.me === 0 ? '城の傷みは残る。間をおかず攻めれば、次は落とせる。' : '') + '</p></div></div><div class="cg">' + (Y.me === 0 && took ? UI.btn('乱取りを許す(銭が増え、国は荒れる)', 'zend', { s: 1 }) + UI.btn('乱取りを禁じる', 'zend', {}, { c: 'end' }) : UI.btn('次へ', 'zend', {}, { c: 'end' })) + '</div>'; }
    else if (Y.me === 0) {
      s += lines(say || ['守りか士気の、どちらかを0にすれば落ちる', '攻めは' + SG.SIEGE_R + '回まで' + (g.n ? '' : '。城内に軍団はいない')]) + '<div class="sgn"><span>気配</span>' + signs(z.rd.d, SG.DORD, SG.SIGN) + '</div>' + '<div class="ck wide two">' + ['go', 'ho', 'ran', 'hou'].map(function (o) { if (o === 'hou' && !z.a.some(function (i) { return SG.canBomb(SG.army(i)); })) return ''; return UI.btn('<b>' + SG.ORD[o][0] + mk(o) + '</b><small>' + fore(SG.siegeSum(z, o), o) + '</small>', 'zo', { o: o }, { c: Y.d === o ? 'on' : '' }); }).join('') + '</div>' + '</div><div class="cg">' + UI.btn('開城をすすめる<small>' + Math.round(SG.askChance(z, SG.army(z.a[0]).u[0].o) * 100) + '%・1度だけ</small>', 'zask', {}, { off: z.asked }) + '</div>';
    } else s += lines(say || [SG.SIEGE_R + '回しのげば、寄せ手は引き上げる', '寄せ手の兵 ' + UI.num(SG.sum(z.a.map(function (i) { return SG.total(SG.army(i)); }))) + (g.n ? '' : '。城内に軍団はいない')]) + (z.rd.a ? '<div class="sgn"><span>気配</span>' + signs(z.rd.a, SG.ORD, SG.ASIGN) + '</div>' : '') + '<div class="ck wide two">' + ['ko', 'ho', 'gei', 'yaki'].map(function (o) { return UI.btn('<b>' + SG.DORD[o][0] + (z.rd.a ? mk(o) : '') + '</b><small>' + DS[o] + '</small>', 'zd', { o: o }, { c: Y.d === o ? 'on' : '', off: o === 'gei' && !g.n || o === 'ho' && S.f[S.p].gold < 40 }); }).join('') + '</div></div>';
    var old = document.querySelector('#battle .zz2'), y = old ? old.scrollTop : 0, bs = UI.$('bst'); if (over && bs && bs.offsetHeight) el().style.gridTemplateRows = 'auto minmax(0, ' + bs.offsetHeight + 'px) auto minmax(min-content, 1fr) auto'; /* 終わりの画面でも、絵の大きさは変えない */ el().innerHTML = s; var nw = document.querySelector('#battle .zz2'); if (nw && !Y.fresh) nw.scrollTop = y; Y.fresh = false; var ty = []; z.a.map(SG.army).filter(Boolean).forEach(function (a) { a.u.forEach(function (u) { ty.push(u.t); }); }); Stage.castle(UI.$('zsol'), { t: ty.length ? ty : [0], me: Y.me, g: g.n > 0 && (!over || over === 'fail'), over: over, col: SG.F[w.g].col, br: z.fort / z.max, home: !!SG.C[z.to].home, term: SG.term(), id: z.to });
  }
  UI.A.zo = function (d) { if (!Y || Y.busy) return; Y.d = d.o; Y.o = SG.siegeAll(Y.w.z, d.o); draw(); zgo(); }; // 全軍に1つの命令。選ぶと、そのまま動きだす
  UI.A.zd = function (d) { if (!Y || Y.busy) return; var o = d.o; UI.spend(o === 'ho' ? 40 : 0, 0, function () { Y.d = o; draw(); zgo(); }); };
  UI.A.zq = function () { // 退却。確認は1回だけ
    if (!Y || Y.busy || Y.w.z.over) return; var w = Y.w, me = Y.me; function go() { SG.siegeQuit(w, me); Y.last = null; Y.fresh = true; Snd.se('jgl_lose'); draw(); }
    if (w.drill) return G.card({ title: '練習を終える', o: SG.leader(S.p), text: '練習の戦を、ここで終えますか。', opts: [{ l: '終える', d: '', fn: function () { var r = Y.res; Y = null; r(); } }, { l: '続ける', d: '', fn: function () {} }] });
    G.card({ title: '退却', o: me ? SG.leader(w.g) : SG.army(w.z.a[0]).u[0].o, text: me ? '城を捨てて退却しますか。\nこの城は敵のものになります。' : '囲みを解いて退却しますか。\n城攻めはここで終わります。', opts: [{ l: '退却する', d: me ? { '1': '兵の多くは、つながる城へ逃げる', '0': '逃げる城がなく、軍団は散り散りになる', '-1': '最後の城なので、家が滅びる' }[SG.siegeOut(w)] : '城の傷みは残る', fn: go }, { l: me ? '守り続ける' : '攻め続ける', d: '', fn: function () {} }] });
  };
  async function zgo() { if (Y.busy) return; Y.busy = true; Snd.se(Y.me === 0 ? 'kakare' : 'guard'); var w = Y.w, st = UI.$('bst'); if (st && !UI.test) { var ms = Stage.storm(.25); st.classList.add('shake'); await wait(420); if (ms) await new Promise(function (r) { setTimeout(r, ms - (UI.fast ? 176 : 420)); }); } Y.last = SG.siegeRound(w, Y.me === 0 ? Y.o : w.z.plan.oa, Y.me === 1 ? Y.d : w.z.plan.od); if (Y.me === 1 && !w.z.over && !w.z.asked && w.z.r > 0) { /* 相手からの開城の誘いは、士気が低いときだけ */ } Snd.siege(Y.last, w.z.over); if (w.z.over === 'fail') Snd.se(Y.me === 0 ? 'jgl_lose' : 'jgl_win', 1.2); Y.busy = false; Y.fresh = true; if (!w.z.over) sug(); draw(); }
  UI.A.zask = function () { var w = Y.w, i = SG.army(w.z.a[0]).u[0].o, ok = SG.siegeAsk(w, i); if (!ok) Y.mk = SG.siegeMark(w, Y.me), Snd.se('ng'), Y.say = ['「戯言を。城を枕に討ち死にするまで」', '開城は断られた']; Y.fresh = true; draw(); };
  UI.A.zend = function (d) { var r = Y.res; Y = null; r(!!d.s); };
  UI.closeBattle = function () { el().className = ''; el().style.gridTemplateRows = ''; el().innerHTML = ''; X = Y = null; Snd.sync(); };
  // いま鳴らす曲。戦が終わっても、画面を閉じるまでは同じ曲を続ける
  UI.wxNow = function () { return X && X.B.wx; };
  UI.A.ztut = function () { if (Y && !Y.busy) Tutor.start('siege', Y.me); };
  UI.A.btut = function () { shut(); Tutor.start('field'); };
  UI.bnow = function () { return X ? { kind: 'field', B: X.B, me: X.me, set: X.set, busy: X.busy, ask: !!X.ask, n: Object.keys(X.cmds).length, peek: X.peek, over: !!X.B.over } : Y ? { kind: 'siege', me: Y.me, busy: Y.busy, over: !!Y.w.z.over } : null; }; // チュートリアルが見る、いまの戦のようす
  UI.battleNow = function () { var c = el().className; return /siege/.test(c) ? 'siege' : /field/.test(c) ? (X ? UI.lastBgm = X.B.title || X.B.r >= 6 ? 'field_final' : 'field' : UI.lastBgm) : null; };
})();
