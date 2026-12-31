// 画面の部品と、政務・軍団・人材・外交の各画面。押せるものは data-a="名前" で UI.A の処理につながる。
var UI = typeof UI !== 'undefined' ? UI : {};
UI.$ = function (id) { return document.getElementById(id); };
UI.A = UI.A || {}; // 押したときの処理
UI.num = function (n) { return Math.round(n).toLocaleString('ja-JP'); };
UI.br = function (s) { return String(s).replace(/\n/g, '<br>'); };
UI.btn = function (l, a, d, o) { o = o || {}; var s = ''; for (var k in d || {}) s += ' data-' + k + '="' + d[k] + '"'; return '<button type="button" class="b ' + (o.c || '') + '" data-a="' + a + '"' + s + (o.off ? ' disabled' : '') + '>' + l + '</button>'; };
UI.bar = function (v, m, c, up) { return '<span class="bar ' + (c || '') + '"><i style="width:' + SG.clamp(v / m * 100, 0, 100) + '%"></i>' + (up ? '<u style="left:' + SG.clamp(v / m * 100, 0, 100) + '%;width:' + SG.clamp(up / m * 100, 0, 100 - v / m * 100) + '%"></u>' : '') + '</span>'; };
UI.mon = function (f, c) { return '<b class="mon ' + (c || '') + '" style="background:' + SG.F[f].col + '">' + SG.F[f].n.slice(0, 1) + '</b>'; };
UI.pname = function (i) { return SG.name(i); };
UI.toast = function (t, bad) { var e = UI.$('toast'); e.innerHTML = UI.br(t); e.className = 'on' + (bad ? ' bad' : ''); if (bad) Snd.se('ng'); clearTimeout(UI._tt); UI._tt = setTimeout(function () { e.className = ''; }, 2600); };
UI.cur = null; // いま開いている画面 [関数名, 引数…]
// 編成や人物の画面からもどる先。城から開いたなら、その城へもどる(ほかの城の軍団は出さない)
UI.base = null;
UI.back = function (c) { var b = UI.base || ['castle', c]; UI.cur = b; UI.map.sel = b[0] === 'castle' ? b[1] : null; };
UI.open = function (name) { if (['castle', 'corps', 'sortie'].indexOf(name) >= 0) UI.base = [].slice.call(arguments); else if (name !== 'edit' && name !== 'one') UI.base = null; if (UI.map.mode) { UI.map.mode = null; UI.top(); UI.drawMap(); } if (!UI.cur || ['one', 'edit'].indexOf(name) < 0 && ['one', 'edit'].indexOf(UI.cur[0]) < 0) UI.foldNew(); /* 人物や編成からもどったら、前に見ていた所のまま */ UI.cur = [].slice.call(arguments); UI.paint(); UI.$('panel').scrollTop = 0; };
UI.paint = function () { var c = UI.cur, el = UI.$('panel'), y = el.scrollTop; if (!c) document.body.classList.remove('sheet'); else { el.innerHTML = '<div class="pgw">' + UI.P[c[0]].apply(null, c.slice(1)) + '</div>'; document.body.classList.add('sheet'); UI.fold(el.firstChild, UI.room(), c[0] + (c[0] === 'people' || c[0] === 'one' ? c[1] : c[0] === 'edit' ? [UI.E.pick, UI.E.gp] : '')); el.scrollTop = y; } document.querySelectorAll('#dock [data-p]').forEach(function (b) { b.classList.toggle('on', !!c && b.dataset.p === c[0]); }); };
UI.room = function () { var h = UI.rect(UI.$('dock')).top - UI.rect(UI.$('top')).bottom - 4; UI.$('panel').style.maxHeight = h + 'px'; return h - 37; }; // 帯と下のボタンの間を、いっぱいに使う。37は #panel の余白と縁
if (window.ResizeObserver) window.addEventListener('load', function () { var o = new ResizeObserver(function () { if (UI.cur && parseFloat(UI.$('panel').style.maxHeight).toFixed(1) !== (UI.rect(UI.$('dock')).top - UI.rect(UI.$('top')).bottom - 4).toFixed(1)) UI.paint(); }); o.observe(UI.$('top')); o.observe(UI.$('dock')); }); // 帯の高さが変わったら、開いている画面も合わせ直す
UI.close = function () { UI.cur = UI.base = null; UI.map.sel = null; UI.map.mode = null; UI.all(); };
UI.all = function () { Snd.sync(); UI.top(); UI.drawMap(); UI.paint(); };
UI.head = function (t, sub, bk) { /* bk: 「もどる」で動く名前と値 [名前, 値] */ return '<header class="ph' + (bk ? ' two' : '') + '"><div><h2>' + t + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (bk ? UI.btn('もどる', bk[0], bk[1] || {}, { c: 'x bk' }) : '') + '<button type="button" class="x" data-a="close" aria-label="閉じる">閉じる</button></header>'; };
UI.top = function () {
  var p = S.p, f = S.f[p], nx = SG.earn(p, SG.term()), net = nx.inc + SG.gifts(p, SG.term()) - nx.out, g = SG.GOALS[S.goal];
  UI.$('top').innerHTML = '<button type="button" class="who" data-a="home">' + UI.mon(p) + '<span><b>' + SG.house(p) + '家</b><small>' + SG.RANKS[SG.rankI(p)][1] + '・' + UI.lands(p) + '</small></span></button><div class="when"><b>' + SG.year() + '年</b><small>' + SG.TERMS[SG.term()] + '</small></div><button type="button" class="gold" data-a="money"><b>' + UI.num(f.gold) + '<em>貫</em></b><small class="' + (net < 0 ? 'neg' : '') + '">期末 ' + (net >= 0 ? '+' : '−') + UI.num(Math.abs(net)) + '</small></button><button type="button" class="b menu" data-a="menu">記録</button>' + Opt.btn(); UI.purse();
  var M = UI.map.mode; UI.$('goal').className = M ? 'pickb' : ''; UI.$('goal').innerHTML = M ? '<p><b>' + M.title + '</b><small>光っている城を、地図で押してください</small></p>' + UI.btn('もどる', 'pickoff') : (g ? '<button type="button" data-a="goal"><small>目標</small><b>' + g.t + '</b></button>' : '') + (S.net && S.net.tg === p ? '<button type="button" class="net" data-a="net">包囲網 あと' + (S.net.until - S.t) + '期</button>' : '');
  var pips = ''; for (var i = 0; i < SG.apmax(p); i++) pips += '<i class="' + (i < S.ap ? 'on' : '') + '"></i>'; var od = SG.armies(p).filter(function (a) { return a.order != null; }).length;
  UI.$('ap').innerHTML = '<span>行動</span>' + pips; UI.$('end').querySelector('small').textContent = od ? od + '軍団が動く' : S.ap ? '行動 残り' + S.ap : '命令は済んだ';
};
// 「3国・8城」。本城を持たない家は城だけ
UI.lands = function (f) { var k = SG.kuni(f); return (k ? k + '国・' : '') + SG.own(f).length + '城'; };
UI.stats5 = function (i) { return '<div class="st5">' + SG.STATS.map(function (n, k) { var v = SG.stat(i, k); return '<span><small>' + n + '</small><b class="' + (v >= 85 ? 'hi' : '') + '">' + v + '</b></span>'; }).join('') + '</div>'; };
UI.rank = function (i) { return '<span class="rk">' + S.o[i].r + '<small>級</small></span>'; };
UI.person = function (i, a, d, right, o) { // 人物の札。絵の下に名前と5つの能力。o.hi は目立たせる能力の番号
  o = o || {}; var p = SG.P[i], st = ''; for (var k in d || {}) st += ' data-' + k + '="' + d[k] + '"';
  return '<button type="button" class="per' + (o.on ? ' on' : '') + '"' + (o.off ? ' disabled' : '') + ' data-a="' + a + '" data-i="' + i + '"' + st + '><span class="pf">' + SG.face(i) + '<i>' + S.o[i].r + '級</i>' + (o.tag ? '<em>' + o.tag + '</em>' : '') + '</span><b>' + SG.name(i) + '</b>' + UI.spec(i, o.hi) + '<small class="pn">' + (o.note || p.role) + '</small>' + (right ? '<span class="pr">' + right + '</span>' : '') + '</button>';
};
UI.sorts = function (l, a, on) { return '<div class="chips srt">' + l.concat(SG.STATS.map(function (n, k) { return [k, n]; })).map(function (x) { return UI.btn(x[1], a, { k: x[0] }, { c: x[0] === on ? 'on' : '' }); }).join('') + '</div>'; };
// まとめて解雇する者を選ぶ画面。弱い順に並べる
UI.fires = {};
UI.fireFoot = function () { var l = Object.keys(UI.fires); return '<div><small>選んだ者</small><b>' + l.length + '人</b><small>' + (l.length ? '1期の禄 −' + UI.num(Math.round(SG.sum(l.map(SG.pay)))) + '貫' : '押して選ぶ') + '</small></div>' + UI.btn('解雇する', 'fire', {}, { c: 'red', off: !l.length }); };
UI.fireP = function (p, by) {
  var L = SG.men(p).filter(function (i) { return SG.canFire(p, i) && !SG.inArmy(i); }).sort(function (a, b) { return by >= 0 ? SG.stat(a, by) - SG.stat(b, by) || S.o[a].r - S.o[b].r : S.o[a].r - S.o[b].r || SG.total5(a) - SG.total5(b); }); Object.keys(UI.fires).forEach(function (i) { if (L.indexOf(+i) < 0) delete UI.fires[i]; }); var n = SG.spare(p).length;
  return UI.head('解雇する者を選ぶ', '低い順。軍団にいる者は出ません', ['ptab', { t: 'all' }]) + UI.sorts([[-1, '級']], 'psort', by) + '<div class="row">' + UI.btn('要らなそうな者を選ぶ' + (n ? ' ' + n + '人' : ''), 'fireauto', {}, { off: !n }) + UI.btn('選びなおす', 'firenone') + '</div>' + UI.people(L.map(function (i) { return UI.person(i, 'firesel', {}, '禄 <b>' + UI.up1(SG.pay(i)) + '</b>', { on: UI.fires[i], hi: by }); })) + (L.length ? '' : '<p class="none">解雇できる者がいません。</p>') + '<div class="foot" id="firef">' + UI.fireFoot() + '</div>';
};
UI.people = function (l) { return l.length ? '<div class="pers">' + l.join('') + '</div>' : ''; };
// 能力の数字。n は出す数(5つか、合戦に効く3つ)
UI.spec = function (i, hi, n) { return '<span class="spc">' + SG.STATS.slice(0, n || 5).map(function (x, k) { return '<i' + (k === hi ? ' class="hi"' : '') + '><small>' + x.charAt(0) + '</small>' + SG.stat(i, k) + '</i>'; }).join('') + '</span>'; };
// 全滅した隊の武将のゆくえ
UI.FATE = { die: '討ち死に', cap: '捕虜', hurt: '負傷' };
UI.fates = function (l, f) {
  l = (l || []).filter(function (x) { return UI.FATE[x.k]; }); if (!l.length) return ''; function side(m) { return l.filter(function (x) { return (x.f === f) === m; }); }
  return [['味方の将', side(true)], ['敵の将', side(false)]].map(function (g) { return g[1].length ? '<h3>' + g[0] + '</h3><div class="xps fate">' + g[1].map(function (x) { return '<span class="' + x.k + '">' + SG.face(x.i) + '<small>' + (x.nm || SG.name(x.i)) + '</small><b>' + UI.FATE[x.k] + '</b></span>'; }).join('') + '</div>' : ''; }).join('');
};
UI.fateLine = function (l) { return ['die', 'cap'].map(function (k) { var a = (l || []).filter(function (x) { return x.k === k; }); return a.length ? '\n' + UI.FATE[k] + ': ' + a.map(function (x) { return (x.nm || SG.name(x.i)) + '(' + SG.house(x.f) + ')'; }).join('・') : ''; }).join(''); };
UI.st4 = function (i) { return '統' + SG.stat(i, 0) + ' 武' + SG.stat(i, 1) + ' 智' + SG.stat(i, 2) + ' 政' + SG.stat(i, 3); };
UI.jail = function (p) {
  var L = SG.lostMen(p), J = SG.jailed(p), s = '', lv = SG.askLv === 3 ? 3 : 2, bad = J.filter(function (i) { return !SG.useful(i, lv); });
  function box(i, sub, b) { return '<section class="jl"><button type="button" class="jh" data-a="person" data-i="' + i + '">' + SG.face(i) + '<span><b>' + SG.name(i) + '</b><small>' + S.o[i].r + '級 ' + UI.st4(i) + '</small><small>' + sub + '</small></span></button><div class="row">' + b + '</div></section>'; }
  s += '<h3>捕らわれている家臣</h3>' + (L.length ? L.map(function (i) { var c = SG.ransom(i), j = SG.swapFor(i); return box(i, SG.house(S.o[i].cap) + 'の牢・' + (S.t > S.o[i].capT ? '捕まって' + (S.t - S.o[i].capT) + '期' : '捕まったばかり') + (S.f[p].reg === i ? '・もとの当主' : ''), UI.btn('身代金 ' + c + '貫', 'ransom', { i: i }, { c: 'main', off: S.f[p].gold < c }) + (j != null ? UI.btn(SG.name(j) + 'と交換', 'swap', { i: i }) : '')); }).join('') + '<p class="none">捕らえている家の本城を落とせば、銭を払わずに助け出せます。放っておくと、寝返りや処断のおそれがあります。</p>' : '<p class="none">いません。</p>');
  s += '<h3>牢にいる敵の将' + (J.length ? ' <small>' + J.length + '人</small>' : '') + '</h3>' + (J.length > 1 || bad.length ? '<div class="row">' + (bad.length && bad.length < J.length ? UI.btn('使えそうな者だけ残す<small>ほかの' + bad.length + '人を手放す</small>', 'jtidy', { k: lv }, { c: 'main' }) : '') + UI.btn('全員を手放す<small>' + J.length + '人</small>', 'jtidy', { k: 4 }) + '</div><p class="none">身代金が取れる者は返し、取れない者は解き放ちます。</p>' : '') + (J.length ? J.map(function (i) { var o = S.o[i], g = o.f, c = SG.sellPrice(i); return box(i, S.f[g].dead ? '滅んだ' + SG.house(g) + 'の旧臣' : SG.house(g) + 'の家臣' + (S.f[g].reg === i ? '・もとの当主' : ''), UI.btn('誘う ' + Math.round(SG.joinChance(p, i) * 100) + '%', 'persuade', { i: i }, { c: 'main', off: !S.ap || o.tryT === S.t }) + (S.f[g].dead ? '' : UI.btn('返す +' + UI.num(c), 'sellback', { i: i }, { off: c < 50 })) + UI.btn('放つ', 'setfree', { i: i }) + UI.btn('斬る', 'behead', { i: i }, { c: 'red' })); }).join('') + '<p class="none">誘うには行動を1つ使います。1人につき1期に1度。長く牢にいるほど、心は動きやすくなります。</p>' : '<p class="none">いません。</p>') + Opt.capUI();
  return s;
};
UI.status = function (i) { var a = SG.inArmy(i); if (S.o[i].st === 4) return SG.house(S.o[i].cap) + 'の捕虜'; return SG.hurt(i) ? '手当て中' : a ? '軍団' : S.o[i].duty ? '務め済み' : ''; };
// 自分の城の並び。本城が先、次に敵と接する城
UI.up1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
// 災いが起きそうな項目に出すひとこと。国の平均ではなく、いちばん危ない城で見る
UI.risk = function (f, k) { var n = SG.own(f).filter(function (c) { return S.c[c][k] < 40; }).length; return !n || ['water', 'loyal', 'hei'].indexOf(k) < 0 ? '' : { water: '洪水', loyal: '一揆', hei: '反乱' }[k] + 'の恐れ ' + n + '城'; };
UI.castles = function (f) { var fr = SG.front(f); function v(c) { return (SG.C[c].home ? 4 : 0) + (fr.indexOf(c) >= 0 ? 2 : 0) + (SG.at(c, f).length ? 1 : 0); } return SG.own(f).sort(function (a, b) { return v(b) - v(a) || a - b; }); };
UI.P = {
  castle: function (i) {
    var c = S.c[i], C = SG.C[i], p = S.p, mine = c.own === p, f = c.own, as = SG.at(i, f), foe = SG.foes(p, f), near = C.nb.some(function (n) { return S.c[n].own === p; });
    var s = UI.head(C.n, C.pn + 'の' + (C.home ? '本城' : '支城') + '・' + (mine ? '自分の城' : SG.house(f) + '家' + (SG.ally(p, f) ? '(同盟)' : '')), mine && SG.armies(p).length ? ['corpsall', { c: i }] : null);
    s += '<div class="vals">' + SG.GOVK.map(function (k) { var m = SG.capOf(i, k); return '<div><small>' + SG.GOV[k][1] + '</small><b>' + Math.round(c[k]) + '<em>/' + m + '</em></b>' + UI.bar(c[k], m, k) + '</div>'; }).join('') + '</div>';
    if (mine) [['loyal', '民心が低く、一揆'], ['hei', '兵心が低く、反乱']].forEach(function (x) { if (c[x[0]] < 40) s += '<p class="warn">' + x[1] + 'が起きそうです。「政務」で上げましょう。</p>'; });
    if (SG.sieged(i)) s += '<p class="' + (mine ? 'warn' : 'tip') + '">' + (mine ? '攻められたばかりで、兵も城の修理も進みにくくなっています。' : '攻められた傷が残っています' + (c.shock ? '(城兵の士気 −' + c.shock + ')' : '') + '。兵も城もまだ立ち直れません。続けて攻めれば落としやすい時です。') + '</p>';
    s += '<h3>この城の軍団 <small>' + as.length + '/' + C.cap + '</small></h3>' + (mine && as.length ? UI.allGo(i, as) : '') + (as.length ? as.map(function (a) { return UI.corps(a, mine); }).join('') : '<p class="none">軍団がいません。城の守りだけで持ちこたえます。</p>') + (!mine && C.home ? '<p class="tip">本城です。落とせば、' + C.pn + 'の支城のうち軍団のいない城は、戦わずに門を開きます。</p>' : '');
    if (mine) s += '<div class="row">' + UI.btn('政務', 'go', { p: 'gov' }, { c: 'main' }) + UI.btn('軍団を組む', 'newcorps', { c: i }, { off: !SG.room(i, p) || SG.armies(p).length >= SG.maxArmies(p) }) + '</div>';
    else s += '<div class="row">' + (foe ? UI.btn('出陣する', 'go', { p: 'sortie', x: i }, { c: 'main', off: !near }) : '') + UI.btn(SG.house(f) + 'と外交', 'clan', { f: f }) + '</div>' + (foe && !near ? '<p class="none">自分の城と道でつながっていないので、攻められません。</p>' : !foe ? '<p class="none">同盟・従属の相手は攻められません。</p>' : '');
    return s;
  },
  gov: function (k) {
    var p = S.p, own = SG.own(p); if (!SG.GOV[k]) { k = (SG.govPlan(p) || { k: 'rice' }).k; UI.cur = ['gov', k]; }
    var cost = SG.COST.gov, name = SG.GOV[k][1], full = SG.govFull(p, k), men = SG.idle(p).sort(function (a, b) { return SG.stat(b, SG.GOV[k][2]) - SG.stat(a, SG.GOV[k][2]); }), no = full || !S.ap || S.f[p].gold < cost;
    var s = UI.head('政務', '国ぜんぶへの投資。1回' + cost + '貫');
    s += '<div class="pol">' + SG.GOVK.map(function (x) { var m = SG.realmCap(p, x), v = SG.realmV(p, x), low = UI.risk(p, x); return '<button type="button" class="' + (x === k ? 'on' : '') + '" data-a="govk" data-k="' + x + '" aria-pressed="' + (x === k) + '"><b>' + SG.GOV[x][1] + '</b><span>' + Math.round(v) + '<em>/' + Math.round(m) + '</em></span>' + UI.bar(v, m, x, x === k && men.length ? SG.govGain(p, men[0], x) : 0) + '<small' + (low ? ' class="neg">' + low : '>' + { rice: '秋と早春の収入', com: '毎期の収入', water: '低いと夏に洪水', fort: '城の守りの固さ', loyal: '収入。低いと一揆', hei: '城兵の士気。低いと反乱' }[x]) + '</small></button>'; }).join('') + '</div>';
    s += '<h3>' + name + 'をだれに任せるか</h3>'; if (full) s += '<p class="none">' + name + 'はもう上限です。</p>'; else if (!S.ap) s += '<p class="none">この期の行動は使い切りました。「進む」で次の期へ。</p>';
    s += '<div class="row">' + UI.btn('残りの行動を' + name + 'に使う', 'autogov', { k: k }, { c: 'main', off: no || !men.length }) + '</div>';
    return s + UI.people(men.map(function (i) { return UI.person(i, 'dogov', { k: k }, name + ' <em class="up">+' + UI.up1(SG.govGain(p, i, k)) + '</em>', { off: no, hi: SG.GOV[k][2] }); })) + (men.length ? '' : '<p class="none">手のあいた家臣がいません。軍団にいる者、務めを終えた者は選べません。</p>');
  },
  corps: function () {
    var p = S.p, as = SG.armies(p), need = SG.sum(as.map(SG.refillCost)); var s = UI.head('軍団', as.length + '/' + SG.maxArmies(p) + '。1つの城に3つまで。1軍団は4隊まで');
    s += '<div class="row">' + UI.btn('全軍に補充 ' + UI.num(need) + '貫', 'refillall', {}, { c: 'main', off: !need || S.f[p].gold < 30 }) + '</div>';
    if (SG.levy(p)) s += '<p class="tip">降った兵が' + UI.num(SG.levy(p)) + '人います。あと' + (S.levy.t - S.t + 1) + '期のあいだ、新しい軍団に銭なしで加わります。</p>';
    var L = UI.castles(p), fr = SG.front(p), more = as.length < SG.maxArmies(p), bare = L.filter(function (c) { return !SG.at(c, p).length; });
    var rm = L.filter(function (c) { return SG.room(c, p); }); if (more && rm.length) s += '<h3>新しい軍団を置く城 <small>あと' + (SG.maxArmies(p) - as.length) + 'つ組める</small></h3><div class="chips">' + rm.map(function (c) { return UI.btn(SG.C[c].m + (fr.indexOf(c) >= 0 ? '<small>国境</small>' : ''), 'newcorps', { c: c }); }).join('') + '</div>'; else if (!more) s += '<p class="none">' + SG.fullMsg(p) + '。</p>';
    L.forEach(function (c) { if (SG.at(c, p).length) s += '<h3>' + SG.C[c].n + ' <small>' + SG.at(c, p).length + '/' + SG.C[c].cap + '</small></h3>' + SG.at(c, p).map(function (a) { return UI.corps(a, true); }).join(''); });
    var risk = bare.filter(function (c) { return fr.indexOf(c) >= 0; }); if (risk.length) s += '<p class="warn">敵と接していて軍団のいない城: ' + risk.map(function (c) { return SG.C[c].m; }).join('・') + '</p>';
    return s;
  },
  sortie: function (t) {
    t = +t; var p = S.p, g = S.c[t].own, as = SG.armies(p).filter(function (a) { return SG.C[a.loc].nb.indexOf(t) >= 0; }), on = as.filter(function (a) { return a.order === t; }), o = on.length ? SG.outlook(on, t) : null;
    var s = UI.head(SG.C[t].n + 'へ出陣', SG.house(g) + '家・' + SG.C[t].pn + 'の' + (SG.C[t].home ? '本城' : '支城') + '。3軍団まで。費え 各' + SG.COST.sortie + '貫', ['node', { c: t }]);
    s += '<div class="vs"><div><small>味方</small><b>' + UI.num(SG.sum(on.map(SG.total))) + '</b></div><div class="ol ' + (o ? (o.r > 1.15 ? 'good' : o.r > .8 ? 'mid' : 'bad') : '') + '">' + (o ? o.t : '軍団を選ぶ') + '</div><div><small>敵の兵</small><b>' + UI.num(SG.sum(SG.at(t, g).map(SG.total))) + '</b></div></div><p class="none">城防 ' + Math.round(S.c[t].fort) + '・民心 ' + Math.round(S.c[t].loyal) + '・兵心 ' + Math.round(S.c[t].hei) + '。' + (SG.C[t].nb.some(function (n) { return S.c[n].own === g && SG.at(n, g).length; }) ? 'となりの城から加勢が来るかもしれません。' : '') + '</p>';
    if (SG.sieged(t)) s += '<p class="tip">前の戦の傷が残っています' + (S.c[t].shock ? '(城兵の士気 −' + S.c[t].shock + ')' : '') + '。敵の兵も城もまだ立ち直れません。続けて攻めるなら今です。</p>';
    var by = {}; as.forEach(function (a) { (by[a.loc] = by[a.loc] || []).push(a); });
    Object.keys(by).forEach(function (c) { var l = by[c], go = SG.goers(l.filter(function (a) { return !a.used; }), t); s += '<h3>' + SG.C[c].n + 'から <small>' + l.length + '軍団</small></h3>' + (l.length > 1 ? '<div class="row">' + UI.btn('この城の全軍団で攻める', 'sendall', { c: c, t: t }, { c: 'main', off: !go.length || go.every(function (a) { return a.order === t; }) }) + '</div>' : ''); l.forEach(function (a) { var x = a.order === t; s += UI.corps(a, false, UI.btn(x ? '取り消す' : a.used ? 'この期は動けない' : '出陣させる', x ? 'unorder' : 'moveto', { id: a.id, c: t }, { c: x ? 'on' : 'main', off: a.used || (!x && !SG.canOrder(a, t)) })); }); });
    if (!as.length) s += '<p class="none">となりの城に軍団がいません。「軍団」から近くへ動かしましょう。</p>';
    var home = {}; on.forEach(function (a) { home[a.loc] = 1; }); Object.keys(home).forEach(function (c) { if (!SG.at(+c, p).some(function (a) { return a.order == null; }) && SG.C[c].nb.some(function (n) { return S.c[n].own !== g && SG.foes(p, S.c[n].own); })) s += '<p class="warn">' + SG.C[c].n + 'が空になります。ほかの家に攻められると危険です。</p>'; });
    return s + (on.length ? '<p class="tip">「進む」を押すと戦が始まります。</p>' : '');
  },
  edit: function () {
    var E = UI.E, p = S.p, a = E.id ? SG.army(E.id) : null, gk = E.guest != null ? SG.P[E.guest].kind : null, fit = SG.formFit(E.u, a, E.c), fitN = SG.sum(fit.map(function (u) { return u.n; })), over = SG.sum(E.u.map(function (u) { return u.n; })) - fitN, cost = E.u.length ? (a ? SG.formCost(p, fit, a.u, gk) : SG.newCost(p, fit, gk)) : 0, s = UI.head(a ? '軍団を組み替える' : SG.C[E.c].n + 'に軍団を組む', E.pick != null ? (E.pick ? E.pick + 1 + '番目の隊' : '大将') + 'を選ぶ' : E.gp ? '連れて行く客を選ぶ' : '1番目が大将。大将の隊が崩れると負け', E.pick != null ? ['epick', { k: '' }] : E.gp ? ['eguest', { i: 'x' }] : ['back']); SG.fixRows(E.u);
    if (E.pick != null) { var used = E.u.map(function (u) { return u.o; }), l = SG.idle(p).filter(function (i) { return SG.P[i].ty === '武'; }).concat(a ? a.u.map(function (u) { return u.o; }) : []).filter(function (i) { return used.indexOf(i) < 0 || (E.u[E.pick] && E.u[E.pick].o === i); }).sort(function (x, y) { return E.pick ? SG.power1(y) - SG.power1(x) : SG.leadScore(y) - SG.leadScore(x); });
      return s + (E.u[E.pick] && E.u.length > 1 ? '<div class="row">' + UI.btn('この隊を外す', 'edel', { k: E.pick }) + '</div>' : '') + UI.people(l.map(function (i) { return UI.person(i, 'eset', {}, '兵 <b>' + UI.num(SG.MAXT[S.o[i].r]) + '</b><small>' + [0, 1, 2, 3].map(function (t) { return SG.TYPES[t].s + SG.GR[SG.taptI(i, t)]; }).join(' ') + '</small>', { on: E.u[E.pick] && E.u[E.pick].o === i }); })) + (l.length ? '' : '<p class="none">手のあいた武将がいません。</p>'); }
    if (E.gp) { var gs = SG.idle(p).concat(E.guest != null ? [E.guest] : []).filter(function (i, k, z) { return SG.P[i].ty === '客' && z.indexOf(i) === k; }); return s + '<div class="row">' + UI.btn('連れて行かない', 'eguest', { i: '' }) + '</div>' + UI.people(gs.map(function (i) { return UI.person(i, 'eguest', {}, '', { note: SG.P[i].kind + '。' + SG.GKIND[SG.P[i].kind] }); })) + (gs.length ? '' : '<p class="none">客がいません。「人材」で探すと、僧や医者、茶人などが見つかることがあります。</p>'); }
    s += '<div class="row">' + UI.btn('おまかせで組む', 'eauto', {}, {}) + '</div><p id="efit" class="slow"' + (over > 0 ? '' : ' hidden') + '>この期に集まる兵は、合わせて' + UI.num(fitN) + 'まで。残りは次の期から補充で足せます。</p>';
    E.u.forEach(function (u, k) { var mx = SG.maxT(u.o, u.t); s += '<section class="slot"><button type="button" class="sf" data-a="epick" data-k="' + k + '">' + SG.face(u.o) + '<small>' + (k ? k + 1 + '番' : '大将') + '</small>' + UI.spec(u.o, null, 3) + '</button><div class="sb"><div class="sn"><b>' + SG.name(u.o) + '</b><small>' + SG.P[u.o].role + '・' + S.o[u.o].r + '級</small>' + (k ? UI.btn('大将に', 'elead', { k: k }, { c: 'sm' }) : '') + '</div><div class="ty">' + SG.typesOf(u.o).map(function (t) { return UI.btn(SG.TYPES[t].n + '<small>' + SG.GR[SG.taptI(u.o, t)] + '</small>', 'etype', { k: k, t: t }, { c: t === u.t ? 'on' : '' }); }).join('') + UI.btn(u.row ? '後衛' : '前衛', 'erow', { k: k }, { c: 'rw' + (u.row ? ' bk' : ''), off: !SG.canBack(u, k) }) + '</div><label class="num"><input type="range" min="0" max="' + mx + '" step="50" value="' + u.n + '" data-in="en" data-k="' + k + '" aria-label="' + SG.name(u.o) + 'の兵数"><output>' + UI.num(u.n) + '<small>/' + UI.num(mx) + '</small></output></label><p class="sk">' + SG.skills(u.o).map(function (n) { return '<span class="' + (SG.canUse(n, u.t) ? '' : 'no') + (SG.SK[n].u ? ' sig' : '') + '">' + n + '</span>'; }).join('') + '</p></div></section>'; });
    if (E.u.length < 4) s += UI.btn('+ 隊を加える(' + E.u.length + '/4)', 'epick', { k: E.u.length }, { c: 'add' });
    s += '<h3>陣中の客</h3>' + UI.btn(E.guest != null ? SG.name(E.guest) + '(' + SG.P[E.guest].kind + ') ' + SG.GKIND[SG.P[E.guest].kind] : 'なし。僧や医者などを1人連れて行ける', 'eguest', { i: 'o' }, { c: 'add' });
    s += '<div class="foot"><div><small>費え</small><b id="ecost" class="' + (cost > S.f[p].gold ? 'neg' : '') + '">' + UI.num(cost) + '貫</b><small>手もと ' + UI.num(S.f[p].gold) + '貫</small></div>' + UI.btn(a ? 'この形にする' : '軍団を組む', 'eok', {}, { c: 'main', off: !E.u.length || cost > S.f[p].gold }) + '</div>' + (a ? '<div class="row">' + UI.btn('この軍団を解散する', 'dis', { id: E.id }, { c: 'red' }) + '</div>' : '<p class="none">組んだばかりの軍団は、この期は動けません。</p>'); return s;
  },
  people: function (tab, by) {
    tab = tab || 'find'; by = by == null ? -1 : +by; var p = S.p, s = UI.head('人材', '家臣 ' + SG.men(p).length + '人') + '<div class="tabs">' + [['find', '登用'], ['train', '修行'], ['all', '家臣の一覧'], ['jail', '捕虜' + (SG.jailed(p).length + SG.lostMen(p).length || '')]].map(function (t) { return UI.btn(t[1], 'ptab', { t: t[0] }, { c: t[0] === tab ? 'on' : '' }); }).join('') + '</div>';
    var men = SG.idle(p); if (tab === 'fire') return UI.fireP(p, by);
    if (tab === 'find') { var h = SG.own(p).filter(function (c) { return SG.roninPool(p).some(function (i) { return S.o[i].loc === c; }); }); s += '<p class="none">' + (h.length ? h.map(function (c) { return SG.C[c].pn; }).join('・') + 'に、名のある者が隠れているという噂です。' : 'いまは領内に噂がありません。旅の者に会えることもあります。') + '人徳の高い者ほど見つけやすくなります。行動1と' + SG.COST.search + '貫。</p>' + UI.people(men.sort(function (a, b) { return SG.stat(b, 4) - SG.stat(a, 4); }).map(function (i) { return UI.person(i, 'dosearch', {}, '', { off: !S.ap || S.f[p].gold < SG.COST.search, hi: 4 }); })) + (S.ap ? '' : '<p class="none">この期の行動は使い切りました。</p>'); }
    else if (tab === 'jail') s += UI.jail(p);
    else if (tab === 'train') { // 軍団にいる者も受けられる。「前回」は、前に修行した者を新しい順に上へ出す(o.tr = 修行した期 + 1)
      by = UI.trBy; var ms = SG.trainees(p).sort(function (a, b) { return by === -2 ? (S.o[b].tr || 0) - (S.o[a].tr || 0) || SG.total5(b) - SG.total5(a) : by === -1 ? S.o[b].r - S.o[a].r || S.o[b].x - S.o[a].x : SG.stat(b, by) - SG.stat(a, by) || SG.total5(b) - SG.total5(a); });
      s += '<p class="none">功績を積み、級が上がると強くなります。軍団にいる者も受けられます。行動1。</p>' + UI.sorts([[-2, '前回'], [-1, '級']], 'trsort', by) + UI.people(ms.map(function (i) { var o = S.o[i], ago = o.tr ? S.t + 1 - o.tr : 0; return UI.person(i, 'dotrain', {}, o.r < 20 ? '次の級 <b>' + UI.num(SG.XP[o.r + 1] - o.x) + '</b>' : '最高位', { off: !S.ap, hi: by, tag: SG.inArmy(i) ? '軍団' : '', note: ago ? (ago === 1 ? '前の期' : ago + '期前') + 'に修行' : '' }); })) + (ms.length ? '' : '<p class="none">いま修行に出せる者がいません。</p>');
    }
    else s += UI.sorts([[-1, '級']], 'psort', by) + '<div class="row">' + UI.btn('要らない者を解雇する', 'ptab', { t: 'fire' }, { c: 'red' }) + '</div>' + UI.people(SG.men(p).sort(function (a, b) { return by >= 0 ? SG.stat(b, by) - SG.stat(a, by) : S.o[b].r - S.o[a].r || SG.total5(b) - SG.total5(a); }).map(function (i) { return UI.person(i, 'person', {}, '', { hi: by, tag: UI.status(i), note: i === SG.leader(p) ? '当主' : '' }); }));
    return s;
  },
  one: function (i, back) {
    i = +i; var p = SG.P[i], o = S.o[i], a = SG.inArmy(i), r = o.r; var s = UI.head(SG.name(i), (SG.epithet(i) ? SG.epithet(i) + '・' : '') + (o.f >= 0 ? SG.house(o.f) + '家' : '在野') + '・' + SG.age(i) + '歳', UI.base ? ['back'] : ['ptab', { t: 'all' }]);
    s += '<div class="one">' + SG.face(i) + '<div><p class="big">' + p.role + ' ' + UI.rank(i) + '</p>' + (r < 20 ? '<small>次の級まで ' + UI.num(SG.XP[r + 1] - o.x) + '</small>' + UI.bar(o.x - SG.XP[r], SG.XP[r + 1] - SG.XP[r], 'xp') : '') + (p.ty === '武' ? '<p>率いる兵 <b>' + UI.num(SG.MAXT[r]) + '</b></p>' : '') + '<p class="none">' + (p.ty === '武' ? SG.ROLE[p.role].d : SG.GKIND[p.kind]) + '</p></div></div>' + (SG.bio(i) && p.ty === '武' ? '<p class="bio">' + SG.bio(i) + (SG.say(i, 'propose') ? '<br>「' + SG.say(i, 'propose').replace('\n', '') + '」' : '') + '</p>' : '') + '<div class="caps">' + SG.STATS.map(function (n, k) { var v = SG.stat(i, k); return '<div><small>' + n + '</small><b>' + v + '</b>' + UI.bar(v, 100, 'st', SG.capS(i, k) - v) + '<small>上限 ' + SG.capS(i, k) + '</small></div>'; }).join('') + '</div>';
    if (p.ty === '武') s += '<h3>適性</h3><div class="apt">' + SG.APT.map(function (n, k) { return '<span><small>' + n + '</small><b class="g' + SG.apt(i, k) + '">' + SG.GR[SG.apt(i, k)] + '</b></span>'; }).join('') + '</div><h3>技</h3>' + p.sk.map(function (x) { var k = SG.SK[x[0]], on = x[1] <= r; return '<div class="skr ' + (on ? '' : 'no') + (k.u ? ' sig' : '') + '"><b>' + x[0] + '</b><small>' + (on ? '戦術値 ' + k.c : x[1] + '級で覚える') + (k.t === 31 ? '' : '・' + SG.TYPES.filter(function (_, t) { return k.t & (1 << t); }).map(function (t) { return t.n; }).join('/')) + '</small><p>' + k.d + '</p></div>'; }).join('');
    var B = (o.nm ? [] : SG.BONDS || []).filter(function (b) { return b[0] === p.n || b[1] === p.n; }); if (B.length) s += '<h3>縁</h3><ul class="log">' + B.map(function (b) { return '<li><b>' + (b[0] === p.n ? b[1] : b[0]) + '</b> ' + b[2] + (b[3] ? '。' + b[3] : '') + '</li>'; }).join('') + '</ul>';
    if (o.st === 4) s += '<p class="warn">' + SG.house(o.cap) + 'に捕らわれています。</p><div class="row">' + UI.btn('捕虜の一覧へ', 'ptab', { t: 'jail' }) + '</div>';
    var own = o.st === 1 && o.f === S.p; if (own) s += '<div class="row">' + (a ? UI.btn('軍団を見る', 'edit', { id: a.id }) : '') + (SG.canFire(S.p, i) ? UI.btn('解雇する', 'fire', { i: i }, { c: 'red' }) : '') + '</div>'; return s;
  },
  dip: function () {
    var p = S.p, nb = SG.nbF(p), fs = SG.clans().filter(function (f) { return f !== p; }).sort(function (a, b) { return (nb.indexOf(b) >= 0) - (nb.indexOf(a) >= 0) || SG.realm(b) - SG.realm(a); }), s = UI.head('外交', '使者は行動1。政治と人徳の高い者を送る');
    return s + fs.map(function (f) { var r = SG.rel(p, f), al = SG.allyLeft(p, f); return '<button type="button" class="clanrow big" data-a="clan" data-f="' + f + '">' + UI.mon(f) + '<b>' + SG.house(f) + '<small>' + (nb.indexOf(f) >= 0 ? '隣国・' : '') + UI.lands(f) + (SG.vassals(f).length ? '・属国' + SG.vassals(f).length : '') + '・兵' + UI.num(SG.cpower(f)) + '</small></b><span class="rel"><small>' + (SG.lord(f) === p ? '従属' : SG.lord(f) >= 0 ? SG.house(SG.lord(f)) + 'に従属' : al ? '同盟 あと' + al + '期' : S.net && S.net.tg === p && S.net.mem.indexOf(f) >= 0 ? '包囲網' : '友好 ' + r) + '</small>' + UI.bar(r, 100, r < 35 ? 'bad' : r >= 60 ? 'loyal' : '') + '</span></button>'; }).join('');
  },
  clan: function (f, k) {
    f = +f; var p = S.p, L = SG.leader(f), r = SG.rel(p, f), al = SG.allyLeft(p, f), men = SG.idle(p).sort(function (a, b) { return SG.stat(b, 3) - SG.stat(a, 3); }), i0 = men[0], s = UI.head(SG.house(f) + '家', SG.own(f).map(function (c) { return SG.C[c].m; }).join('・'), k ? ['clan', { f: f }] : ['go', { p: 'dip' }]);
    s += '<div class="one">' + SG.face(L) + '<div><p class="big">' + SG.name(L) + '</p><p>友好 <b>' + r + '</b></p>' + UI.bar(r, 100, r < 35 ? 'bad' : r >= 60 ? 'loyal' : '') + '<p class="none">' + SG.PERS[SG.F[f].pers].n + 'の家。' + SG.F[f].trait + '。兵 ' + UI.num(SG.cpower(f)) + '、武将 ' + SG.men(f).length + '人</p></div></div>';
    if (SG.lord(f) === p) s += '<p class="tip">' + SG.house(p) + 'に従属しています。毎期、収入の2割ほどを納めます。友好65以上で6期たつと、家中に迎える話が出ます。</p>'; if (al) s += '<p class="tip">同盟中。あと' + al + '期</p>';
    if (k) { s += '<h3>' + { friend: '友好', ally: '同盟', vassal: '従属をせまる' }[k] + 'の使者をえらぶ</h3>' + UI.people(men.map(function (i) { return UI.person(i, 'dodip', { f: f, k: k }, '成功 <em class="up">' + Math.round(SG.dipChance(p, i, f, k) * 100) + '%</em>', { hi: 3 }); })); return s; }
    function b(k, l, d, off) { return '<button type="button" class="dipb" data-a="dipk" data-f="' + f + '" data-k="' + k + '"' + (off || !S.ap || S.f[p].gold < SG.COST[k] || i0 == null ? ' disabled' : '') + '><b>' + l + '</b><small>' + SG.COST[k] + '貫・成功 ' + (i0 != null ? Math.round(SG.dipChance(p, i0, f, k) * 100) : 0) + '%</small><p>' + d + '</p></button>'; }
    s += '<h3>使者を送る</h3>' + b('friend', '友好', '贈りものをして仲を深める', S.dip['friend' + f] === S.t) + b('ally', '同盟', r < 55 ? '友好55から話を聞いてもらえる' : '12期のあいだ攻め合わない。戦では援軍も来る', r < 55 || S.dip['ally' + f] === S.t) + b('vassal', '従属をせまる', SG.vassalOk(p, f) ? '毎期の貢ぎものを納めさせ、いずれ家中に迎える' : '4か国以上を持ち、兵が3倍以上ある相手で、1国だけの隣の家にせまれる', !SG.vassalOk(p, f) || S.dip['vassal' + f] === S.t);
    if (al) s += '<div class="row">' + UI.btn('同盟を破る', 'break', { f: f }, { c: 'red' }) + '</div><p class="none">どの家からも信用を失います(友好 -8)。</p>'; return s;
  },
  menu: function () { return UI.head('記録', SG.date()) + '<div class="row">' + UI.btn('記録する・読み込む', 'saves', {}, { c: 'main' }) + '</div><div class="row">' + UI.btn('遊び方', 'help') + UI.btn('戦闘のチュートリアル', 'tut') + UI.btn('この期のはじめに戻す', 'undo') + UI.btn('設定', 'conf') + UI.btn('メニューへもどる', 'title') + '</div>' + '<h3>年表</h3><ol class="chron">' + S.chron.slice().reverse().slice(0, 60).map(function (c) { return '<li><small>' + c[0] + '</small>' + c[1] + '</li>'; }).join('') + '</ol><h3>出来事</h3><ul class="log">' + S.log.slice(0, 60).map(function (l) { return '<li class="' + l.k + '"><small>' + (SG.START + Math.floor(l.t / 6)) + '年' + SG.TERMS[l.t % 6] + '</small> ' + l.m + '</li>'; }).join('') + '</ul>'; },
};
// 城の全軍団への命令。攻める先と移る先は、地図で選ぶ
UI.allGo = function (c, as) {
  var p = S.p, can = as.filter(function (a) { return !a.used; }), foe = can.length && SG.C[c].nb.some(function (t) { return S.c[t].own !== p && SG.goers(can, t).length; }), own = can.length && SG.reach(p, c).some(function (t) { return SG.goers(can, t).length; }), od = as.filter(function (a) { return a.order != null; }), n = as.length > 1 ? '全軍団で' : '', s;
  s = '<div class="row allgo">' + UI.btn(n + '攻める', 'pick', { c: c, k: 'atk' }, { c: 'end', off: !foe }) + UI.btn(n + '移動する', 'pick', { c: c, k: 'mv' }, { c: 'main', off: !own }) + '</div>';
  if (!foe && can.length) s += '<p class="none">この城のとなりに、敵の城はありません。攻めるには、先に敵と接する城へ移動します。</p>';
  if (od.length > 1) s += '<div class="row">' + UI.btn('全軍団の命令を取り消す', 'unorderall', { c: c }) + '</div>';
  var to = {}; od.forEach(function (a) { if (S.c[a.order].own !== p) to[a.order] = 1; });
  Object.keys(to).forEach(function (t) { var on = SG.armies(p).filter(function (a) { return a.order === +t; }); s += '<p class="tip">' + SG.C[t].n + 'へ' + on.length + '軍団。見込みは「' + SG.outlook(on, +t).t + '」。「進む」を押すと戦が始まります。</p>'; });
  if (od.length && od.length === as.length && Object.keys(to).length && SG.C[c].nb.some(function (x) { return !to[x] && SG.foes(p, S.c[x].own); })) s += '<p class="warn">' + SG.C[c].n + 'が空になります。ほかの家に攻められると危険です。</p>';
  return s;
};
UI.corps = function (a, act, extra) {
  var f = a.f, mine = f === S.p, tot = SG.total(a), mx = SG.sum(a.u.map(function (u) { return SG.maxT(u.o, u.t); })), need = mine ? SG.refillCost(a) : 0, why = SG.rfWhy(a), wait = mine && tot < mx && !SG.rfLeft(a);
  return '<section class="corps' + (a.order != null ? ' go' : '') + '" data-c="' + a.loc + '"><div class="ch"><b>' + SG.name(a.u[0].o) + '</b><span>兵 ' + UI.num(tot) + '<small>/' + UI.num(mx) + '</small></span>' + (a.order != null ? '<em>→ ' + SG.C[a.order].m + '</em>' : a.used && mine ? '<em class="u">この期は動けない</em>' : '') + '</div><div class="cu">' + a.u.map(function (u) { return '<button type="button" data-a="person" data-i="' + u.o + '" class="cx">' + SG.face(u.o) + '<i class="t' + u.t + '">' + SG.TYPES[u.t].s + '</i><small>' + SG.name(u.o) + '</small>' + UI.spec(u.o, null, 3) + UI.bar(u.n, SG.maxT(u.o, u.t), 'men') + '<small>' + (u.row ? '後' : '前') + ' ' + UI.num(u.n) + '</small></button>'; }).join('') + '</div>' + (why && tot < mx ? '<p class="slow">' + why + '。1期に戻る兵は' + UI.num(SG.maxN(a.u) * SG.rfRate(a)) + 'まで</p>' : '') + (a.guest != null ? '<p class="none">客: ' + SG.name(a.guest) + '(' + SG.P[a.guest].kind + ')</p>' : '') + (extra ? '<div class="row">' + extra + '</div>' : '') + (act && mine ? '<div class="row">' + UI.btn(wait ? '補充は次の期に' : '補充 ' + UI.num(need), 'refill', { id: a.id }, { off: !need || S.f[f].gold < 20 }) + UI.btn('組み替え', 'edit', { id: a.id }) + (a.order != null ? UI.btn('取り消す', 'unorder', { id: a.id }, { c: 'on' }) : UI.btn('動かす', 'move', { id: a.id }, { off: a.used })) + UI.btn('解散', 'dis', { id: a.id }, { c: 'red' }) + '</div>' : '') + '</section>';
};
// ---- 押したとき ----
(function (A) {
  var GOVSE = UI.GOVSE = { rice: 'farm', com: 'town', water: 'build', fort: 'build', loyal: 'people', hei: 'train' };
  function P() { return S.p; } function done(r) { if (!r.ok) UI.toast(r.msg, true); return r.ok; } function after() { G.save(); UI.all(); G.goals(); }
  A.close = UI.close; A.home = function () { UI.open('money'); }; A.money = function () { UI.open('money'); }; A.menu = function () { UI.open('menu'); }; A.node = function (d) { UI.tapNode(+d.c); };
  A.go = function (d) { UI.open(d.p, d.x != null ? +d.x : undefined); }; A.dock = function (d) { if (UI.cur && UI.cur[0] === d.p) return UI.close(); UI.map.mode = UI.map.sel = null; UI.open(d.p); UI.drawMap(); if (d.p === 'gov') UI.govFirst(); };
  A.goal = function () { var g = SG.GOALS[S.goal]; G.card({ title: '目標', o: SG.adviser(), text: g.t + '。\n' + g.h + '。' + (g.g ? '\n果たせば' + g.g + '貫をお渡しします。' : '') }); };
  A.net = function () { G.card({ title: '包囲網', o: SG.adviser(), text: S.net.mem.map(SG.house).join('・') + 'が、手を組んで向かってきます。\nひとつずつ仲を戻すか、耐えて期限を待ちましょう。' }); };
  A.govk = function (d) { UI.cur[1] = d.k; UI.paint(); };
  function rose(r) { return SG.GOV[r.k][1] + ' ' + UI.up1(r.old) + '→' + UI.up1(r.now); }
  A.dogov = function (d) { var i = +d.i, k = d.k; UI.spend(SG.COST.gov, 0, function () { var r = SG.gov(P(), i, k); if (!done(r)) return; UI.toast(SG.name(r.i) + 'が務めを果たした。' + rose(r)); Snd.se(GOVSE[r.k]); after(); }); };
  A.autogov = function (d) { var k = d.k, c = SG.COST.gov, m = Math.max(0, Math.min(S.ap, SG.idle(P()).length, Math.floor((S.f[P()].gold - 40) / c))); UI.spend(m * c, 0, function () { var r = SG.autoGov(null, k); if (r.length) Snd.se(GOVSE[k]); UI.toast(r.length ? r.length + '人が務めを果たした。' + rose({ k: k, old: r[0].old, now: r[r.length - 1].now }) : 'いま任せられる政務がありません。', !r.length); after(); }); };
  // 補充。最低限いる銭を割りこむときは、残せるぶんだけ補充する道も出す
  function refills(as) {
    var gold = S.f[P()].gold, w = as.map(SG.refillWant), all = SG.sum(w.map(function (r) { return r.cost; })), cost = Math.min(gold, all), up = SG.sum(as.map(function (a, i) { return SG.refillEat(a, w[i]); })) * (all ? cost / all : 0), safe = Math.floor(gold - SG.keep(P(), up).min);
    function go(lim) { var c = 0, n = 0; as.forEach(function (a) { var r = SG.refill(a, lim - c); c += r.cost; n += r.add; }); UI.toast('兵 ' + UI.num(n) + ' を補充(' + UI.num(c) + '貫)'); Snd.se('corps'); after(); }
    UI.spend(cost, up, function () { go(1e9); }, safe >= 30 ? [{ l: '最低限の銭を残して補充する', d: UI.num(safe) + '貫まで使う', fn: function () { go(safe); } }] : []);
  }
  A.refillall = function () { var fr = SG.front(P()); refills(SG.armies(P()).sort(function (a, b) { return fr.indexOf(b.loc) - fr.indexOf(a.loc); })); };
  A.refill = function (d) { refills([SG.army(+d.id)]); };
  // 行き先を地図で選ぶ。id: 1つの軍団 / c: その城の全軍団。k: atk 攻める先だけ、mv 自分の城だけ、なければ両方
  A.pick = function (d) {
    var as = (d.id != null ? [SG.army(+d.id)] : SG.at(+d.c, P())).filter(function (a) { return a && !a.used; }).sort(function (x, y) { return SG.apower(y) - SG.apower(x); }); if (!as.length) return UI.toast('この期に動ける軍団がいません。', true);
    var from = as[0].loc, ok = [], tag = {}, all = d.id == null && as.length > 1;
    (d.k === 'mv' ? [] : SG.C[from].nb.filter(function (t) { return S.c[t].own !== P(); })).concat(d.k === 'atk' ? [] : SG.reach(P(), from)).forEach(function (t) {
      var l = SG.goers(as, t); if (!l.length) return; ok.push(t); if (S.c[t].own === P()) { tag[t] = ['空き' + (l.length < as.length ? l.length : SG.C[t].cap - SG.at(t, P()).filter(function (a) { return a.order == null; }).length), 'own']; return; }
      var o = SG.outlook(l.concat(SG.armies(P()).filter(function (a) { return a.order === t && l.indexOf(a) < 0; })), t); tag[t] = [o.t, o.r > 1.15 ? 'good' : o.r > .8 ? 'mid' : 'bad'];
    });
    if (!ok.length) return UI.toast(d.k === 'atk' ? 'この城のとなりに、攻められる城がありません。' : '動かせる先がありません。', true);
    UI.map.sel = from; UI.map.mode = { ids: as.map(function (a) { return a.id; }), ok: ok, tag: tag, from: from, title: (all ? SG.C[from].n + (as.length < SG.at(from, P()).length ? 'の動ける' : 'の全') + as.length + '軍団' : SG.name(as[0].u[0].o) + 'の軍団') + (d.k === 'atk' ? 'で攻める' : d.k === 'mv' ? 'を移動する' : 'を動かす') };
    UI.top(); UI.drawMap(); UI.viewFit(ok.concat(from));
  };
  A.move = A.pick; A.pickoff = function () { var M = UI.map.mode; if (!M) return; UI.map.mode = null; UI.back(M.from); UI.all(); };
  function send(as, t) { // まとめて命令する。銭が足りなければ、行けるところまで
    var l = SG.goers(as, t), n = 0, foe = S.c[t].own !== P(); l.forEach(function (a) { if (a.order != null) SG.unorder(a); }); l.forEach(function (a) { if (SG.order(a, t)) n++; });
    if (!n) { UI.toast(foe && S.f[P()].gold < SG.COST.sortie ? '出陣の費え(1軍団40貫)が足りません。' : 'そこへは動かせません。', true); return 0; } Snd.se(foe ? 'march' : 'stamp');
    UI.toast(n < as.length ? SG.C[t].n + 'へ' + n + '軍団。残りの' + (as.length - n) + '軍団は' + (n < l.length ? '銭が足りず' : foe ? '3軍団までのため' : '城の空きがなく') + '、動きません。' : foe ? '「' + SG.say(l[0].u[0].o, 'sortie') + '」' : SG.C[t].n + 'へ' + (n > 1 ? n + '軍団が' : '') + '移ります。'); return n;
  }
  function fee(as, t) { return S.c[t].own === P() ? 0 : Math.min(S.f[P()].gold, SG.COST.sortie * SG.goers(as, t).filter(function (a) { return !a.fee; }).length); }
  A.pickto = function (t) { var M = UI.map.mode; if (!M) return; var as = M.ids.map(SG.army).filter(Boolean); UI.spend(fee(as, t), 0, function () { var n = send(as, t); UI.map.mode = null; UI.back(M.from); n ? after() : UI.all(); }); };
  A.sendall = function (d) { var t = +d.t, as = SG.at(+d.c, P()).filter(function (a) { return !a.used; }).sort(function (x, y) { return SG.apower(y) - SG.apower(x); }); UI.spend(fee(as, t), 0, function () { if (send(as, t)) after(); }); };
  A.unorderall = function (d) { SG.at(+d.c, P()).forEach(function (a) { if (a.order != null) SG.unorder(a); }); after(); };
  A.moveto = function (d) { var t = +d.c, as = [SG.army(+d.id)]; UI.spend(fee(as, t), 0, function () { if (send(as, t)) after(); }); };
  A.unorder = function (d) { SG.unorder(SG.army(+d.id)); after(); };
  function auto(pool, b) { var us = SG.autoForm(P(), pool.slice(), Math.max(0, b - SG.keep(P(), 60).min)); return us.length ? us : SG.autoForm(P(), pool, Math.max(0, b)); } // おまかせの編成は、できるだけ最低限いる銭を残す
  A.newcorps = function (d) { if (SG.idle(P()).filter(function (i) { return SG.P[i].ty === '武'; }).length < 1) return UI.toast('手のあいた武将がいません。', true); UI.E = { id: null, c: +d.c, u: [], guest: null, pick: null }; UI.E.u = auto(SG.idle(P()), S.f[P()].gold - 80 + SG.levy(P())); UI.open('edit'); };
  A.edit = function (d) { var a = SG.army(+d.id); UI.E = { id: a.id, c: a.loc, u: a.u.map(function (u) { return { o: u.o, t: u.t, n: u.n, row: u.row }; }), guest: a.guest, pick: null }; UI.open('edit'); };
  A.epick = function (d) { UI.E.pick = d.k === '' ? null : +d.k; UI.E.gp = false; UI.open('edit'); }; A.edel = function (d) { UI.E.u.splice(+d.k, 1); UI.E.pick = null; UI.paint(); }; A.elead = function (d) { var x = UI.E.u.splice(+d.k, 1)[0]; UI.E.u.unshift(x); UI.paint(); };
  A.eset = function (d) { var i = +d.i, E = UI.E, a = E.id && SG.army(E.id), old = a && a.u.find(function (u) { return u.o === i; }), t = old ? old.t : SG.bestType(i); E.u[E.pick] = old ? { o: i, t: t, n: old.n } : { o: i, t: t, n: SG.maxT(i, t) }; E.u[E.pick].row = SG.TYPES[t].back ? 1 : 0; E.pick = null; UI.open('edit'); };
  A.erow = function (d) { var E = UI.E, u = E.u[+d.k]; u.row = u.row ? 0 : 1; if (!SG.rowsOk(E.u)) { u.row = u.row ? 0 : 1; return UI.toast('前衛には1隊以上、残してください。', true); } UI.paint(); };
  A.etype = function (d) { var u = UI.E.u[+d.k]; u.t = +d.t; if (+d.k || SG.TYPES[u.t].back) u.row = SG.TYPES[u.t].back ? 1 : 0; u.n = Math.min(u.n || 9999, SG.maxT(u.o, u.t)); if (!u.n) u.n = SG.maxT(u.o, u.t); UI.paint(); };
  A.eauto = function () { var E = UI.E, a = E.id && SG.army(E.id), pool = SG.idle(P()).concat(a ? a.u.map(function (u) { return u.o; }) : []); E.u = auto(pool, S.f[P()].gold - 60 + (a ? SG.sum(a.u.map(function (u) { return u.n * SG.tcost(P(), u.t); })) : 0)).map(function (u) { var o = a && a.u.find(function (x) { return x.o === u.o; }); return o ? { o: o.o, t: o.t, n: Math.max(o.n, u.t === o.t ? u.n : 0) } : u; }); while (E.u.length > 1 && (a ? SG.formCost(P(), E.u, a.u) : SG.newCost(P(), E.u)) > S.f[P()].gold) { var l = E.u.filter(function (u) { return u.n > 300; }); if (!l.length) break; l.forEach(function (u) { u.n -= 100; }); } UI.paint(); };
  A.eguest = function (d) { var E = UI.E; if (d.i === 'o') { E.gp = true; return UI.open('edit'); } E.gp = false; if (d.i !== 'x') E.guest = d.i === '' ? null : +d.i; UI.open('edit'); };
  A.eok = function () {
    var E = UI.E, a = E.id ? SG.army(E.id) : null, fit = SG.formFit(E.u, a, E.c), gk = E.guest != null ? SG.P[E.guest].kind : null, cost = !E.u.length ? 0 : a ? SG.formCost(P(), fit, a.u, gk) : SG.newCost(P(), fit, gk);
    UI.spend(cost > S.f[P()].gold ? 0 : cost, (SG.eat(fit) - (a ? SG.eat(a.u) : 0)) / 40, function () { var r = SG.form(P(), E.c, E.u, E.id, E.guest); if (!done(r)) return; Snd.se('corps'); UI.toast(E.id ? '軍団を組み替えた。' : SG.name(r.a.u[0].o) + 'の軍団ができた。'); UI.back(E.c); after(); UI.$('panel').scrollTop = 0; });
  };
  function moved() { var E = UI.E, a = UI.cur && UI.cur[0] === 'edit' && E.id && SG.army(E.id); function t(u) { return u.map(function (x) { return [x.o, x.t, x.n, x.row ? 1 : 0].join(); }).join('/'); } return a && (t(a.u) !== t(E.u) || (a.guest == null ? null : a.guest) !== (E.guest == null ? null : E.guest)); }
  A.back = function () { if (moved()) UI.toast('変えたところは使わずに、もどりました。'); UI.back(UI.map.sel); UI.all(); UI.$('panel').scrollTop = 0; };
  A.dis = function (d) {
    var a = SG.army(+d.id); if (!a) return; var c = a.loc, n = SG.name(a.u[0].o), last = SG.at(a.loc, P()).length < 2, nb = SG.C[a.loc].nb.some(function (c) { return SG.foes(P(), S.c[c].own); });
    G.card({ title: '軍団の解散', o: a.u[0].o, text: n + 'の軍団を解散しますか。', note: '武将' + a.u.length + '人は手があき、ほかの軍団に入れます。\n兵' + UI.num(SG.total(a)) + '人は里へ帰り、かかった銭は戻りません。' + (last ? '\n' + SG.C[a.loc].n + 'は、守る軍団がいなくなります。' + (nb ? '敵の城がとなりにあります。' : '') : ''), opts: [{ l: '解散する', d: '', fn: function () {
      var r = SG.dismiss(a.id); if (!done(r)) return; Snd.se('stamp'); UI.toast(n + 'の軍団を解散した。'); if (UI.cur && UI.cur[0] === 'edit') UI.back(c); after(); } }, { l: 'やめる', d: '', fn: function () {} }] });
  };
  UI.trBy = -2; A.trsort = function (d) { UI.trBy = +d.k; UI.foldNew(); UI.paint(); };
  A.corpsall = function (d) { UI.map.sel = null; UI.open('corps'); UI.drawMap(); UI.reveal(UI.$('panel').querySelector('.corps[data-c="' + d.c + '"]')); }; // 城の画面から、ほかの軍団の操作へ
  A.firesel = function (d, b) { var i = +d.i; if (UI.fires[i]) delete UI.fires[i]; else UI.fires[i] = 1; b.classList.toggle('on', !!UI.fires[i]); b.setAttribute('aria-pressed', !!UI.fires[i]); UI.$('firef').innerHTML = UI.fireFoot(); };
  A.fireauto = function () { UI.fires = {}; SG.spare(P()).forEach(function (i) { UI.fires[i] = 1; }); UI.paint(); }; A.firenone = function () { UI.fires = {}; UI.paint(); };
  A.fire = function (d) { // i があればその1人、なければ選んだ者
    var one = d.i != null, l = one ? [+d.i] : Object.keys(UI.fires).map(Number).sort(function (x, y) { return SG.total5(y) - SG.total5(x); }), a = one && SG.inArmy(l[0]), u = a && a.u.find(function (x) { return x.o === l[0]; }), nm = l.slice(0, 6).map(SG.name).join('、') + (l.length > 6 ? ' ほか' + (l.length - 6) + '人' : ''); if (!l.length) return;
    G.card({ title: '解雇', o: one ? l[0] : SG.adviser(), good: false, text: one ? SG.name(l[0]) + 'を解雇しますか。' : l.length + '人に暇を出しますか。', note: (one ? '' : nm + '\n') + '浪人となって去り、当家へはもう戻りません。\nほかの家に仕えることがあります。\n1期の禄が' + UI.num(Math.round(SG.sum(l.map(SG.pay)))) + '貫へります。' + (u ? '\n率いる兵' + UI.num(u.n) + '人は里へ帰ります。' + (a.u.length < 2 ? '軍団はなくなります。' : '') : ''), opts: [{ l: '解雇する', d: '', fn: function () {
      var r = SG.fire(P(), l); if (!done(r)) return; Snd.se('stamp'); UI.fires = {}; UI.toast(one ? SG.name(l[0]) + 'を解雇した。' : r.n + '人を解雇した。'); if (UI.cur && UI.cur[0] === 'one') { if (UI.base && !(UI.base[0] === 'castle' && S.c[UI.base[1]].own !== P())) UI.back(); else UI.cur = ['people', 'all']; } after(); } }, { l: 'やめる', d: '', fn: function () {} }] });
  };
  A.psort = function (d) { UI.foldNew(); UI.cur = ['people', UI.cur[1] === 'fire' ? 'fire' : 'all', +d.k]; UI.paint(); }; A.ptab = function (d) { if (d.t === 'fire') UI.fires = {}; UI.open('people', d.t); }; A.person = function (d) { UI.open('one', +d.i); };
  A.dotrain = function (d) { var r = SG.train(P(), +d.i); if (done(r)) { Snd.se('train'); S.o[+d.i].tr = S.t + 1; UI.toast(SG.name(+d.i) + ' 功績 +' + r.x + (r.up ? '。' + S.o[+d.i].r + '級に上がった。' : '')); after(); G.reports(); } };
  A.ransom = function (d) { var i = +d.i; UI.spend(SG.ransom(i), 0, function () { var r = SG.payRansom(i); if (!done(r)) return; Snd.se('coin'); UI.toast(SG.name(i) + 'が戻った。'); after(); }); };
  A.swap = function (d) { var j = SG.swapFor(+d.i); if (j == null) return; SG.swap(+d.i, j); UI.toast(SG.name(j) + 'と引きかえに、' + SG.name(+d.i) + 'が戻った。'); after(); };
  A.persuade = function (d) { var i = +d.i, r = SG.persuade(i); if (!done(r)) return; after(); G.card({ title: r.win ? '登用' : '断られた', o: i, good: r.win, text: r.win ? SG.say(i, 'join') : '二君に仕える気はない。' }); };
  A.sellback = function (d) { var i = +d.i, c = SG.sellBack(i); Snd.se('coin'); UI.toast(SG.name(i) + 'を返し、' + c + '貫を受け取った。'); after(); };
  A.jtidy = function (d) { var r = SG.tidy(SG.jailed(P()).filter(function (i) { return !SG.useful(i, +d.k); })); if (r.gold) Snd.se('coin'); UI.toast(r.m); after(); };
  A.setfree = function (d) { var i = +d.i; SG.capFree(P(), i); UI.toast(SG.name(i) + 'を解き放った。'); after(); };
  A.behead = function (d) { var i = +d.i; G.card({ title: '処断', o: i, good: false, text: SG.name(i) + 'を斬りますか。', opts: [{ l: 'やめる', d: '', fn: function () {} }, { l: '斬る', d: '民心と友好が下がる', fn: function () { SG.capKill(P(), i); Snd.se('blade'); after(); } }] }); };
  A.dosearch = function (d) { var i = +d.i; UI.spend(SG.COST.search, 0, function () { var r = SG.search(P(), i); if (!done(r)) return; if (r.found == null) { UI.toast(r.gold ? '人には会えなかったが、' + r.gold + '貫を得て戻った。' : '名のある者には会えなかった。'); return after(); } after(); G.meet(r.found, r.i); }); };
  A.clan = function (d) { UI.map.sel = SG.own(+d.f)[0]; UI.open('clan', +d.f); UI.drawMap(); }; A.dipk = function (d) { UI.open('clan', +d.f, d.k); };
  A.dodip = function (e) { var d = { i: e.i, f: e.f, k: e.k }; UI.spend(SG.COST[d.k], 0, function () { var r = SG.diplo(P(), +d.i, +d.f, d.k); if (!done(r)) return; UI.cur = SG.alive(+d.f) ? ['clan', +d.f] : null; after(); G.card({ title: { friend: '友好の使者', ally: '同盟の使者', vassal: '従属の使者' }[d.k], o: r.win ? SG.leader(r.g) : r.i, good: r.win, se: r.win ? 'envoy' : 'card', text: r.win ? { friend: 'ありがたく受け取ろう。\nこれからも、よしなに。', ally: '背中は預けた。\n12期のあいだ、共に歩もう。', vassal: '……やむをえぬ。\n家を残すためじゃ。旗を巻こう。' }[d.k] : { friend: '門前で帰されました。\n面目しだいもございませぬ。', ally: 'まだ早い、とのことでございます。', vassal: '首を洗って待っていろ、と……。' }[d.k], note: '友好 ' + r.r0 + ' → ' + r.r }); }); };
  A.break = function (d) { G.card({ title: '同盟を破る', o: SG.adviser(), text: SG.house(+d.f) + 'との約束を破るのですか。\n諸国は、このことを忘れませぬぞ。', opts: [{ l: '破る', d: SG.house(+d.f) + 'を攻められるようになる', fn: function () { SG.breakAlly(P(), +d.f); after(); } }, { l: 'やめる', d: '', fn: function () {} }] }); };
})(UI.A);
UI.tapNode = function (i) { var M = UI.map; if (M.mode) { if (M.mode.ok.indexOf(i) >= 0) return UI.A.pickto(i); return UI.toast(i === M.mode.from ? 'いまいる城です。光っている城を選んでください。' : SG.C[i].n + 'へは行けません。光っている城を選んでください。', true); } M.sel = i; UI.open('castle', i); UI.drawMap(); };
document.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var f = UI.A[b.dataset.a]; if (f) Snd.press(b.dataset.a, function () { f(b.dataset, b, e); }); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && UI.map.mode && !(G.now && G.now())) UI.A.pickoff(); });
document.addEventListener('input', function (e) { var d = e.target.dataset; if (d.in === 'en') { var u = UI.E.u[+d.k]; u.n = +e.target.value; e.target.nextElementSibling.innerHTML = UI.num(u.n) + '<small>/' + UI.num(SG.maxT(u.o, u.t)) + '</small>'; var a = UI.E.id && SG.army(UI.E.id), fit = SG.formFit(UI.E.u, a, UI.E.c), gk = UI.E.guest != null ? SG.P[UI.E.guest].kind : null, c = (a ? SG.formCost(S.p, fit, a.u, gk) : SG.newCost(S.p, fit, gk)), x = UI.$('ecost'); x.textContent = UI.num(c) + '貫'; x.className = c > S.f[S.p].gold ? 'neg' : ''; var ef = UI.$('efit'), fn = SG.sum(fit.map(function (z) { return z.n; })); ef.hidden = fn >= SG.sum(UI.E.u.map(function (z) { return z.n; })); ef.textContent = 'この期に集まる兵は、合わせて' + UI.num(fn) + 'まで。残りは次の期から補充で足せます。'; var ok = document.querySelector('[data-a=eok]'); ok.disabled = c > S.f[S.p].gold || !UI.E.u.some(function (z) { return z.n > 0; }); } });
