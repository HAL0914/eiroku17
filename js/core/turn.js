// 期の進み。命令 → いっせいに動く(戦) → 期の終わり(収入・禄・災い・寿命・使者)→ 次の期
var SG = typeof SG !== 'undefined' ? SG : {};
// 命令を締め切る。ほかの家が動き、味方の移動を済ませ、戦の一覧を返す
SG.endOrders = function () { S.reports = []; S.props = []; SG.shuffle(SG.clans()).forEach(function (f) { if (!SG.mine(f)) SG.aiTurn(f); }); SG.moveOwn(); return SG.warList(); };
SG.GOALS = [
  { t: '政務を1回おこなう', h: '下の「政務」から項目を1つ選び、家臣に任せる', ok: function () { return S.flag.gov > 0; }, g: 120 },
  { t: '軍団に兵を補充する', h: '「軍団」から補充。兵科ごとに銭がちがう', ok: function () { return S.flag.refill || S.flag.form; }, g: 150 },
  { t: '人を1人召し抱える', h: '「登用」で野に隠れた人を探す', ok: function () { return S.stats.hire > 0; }, g: 200 },
  { t: '敵の城を1つ落とす', h: '地図で敵の支城を押し、「出陣」を選ぶ。軍団のいない城がねらい目', ok: function () { return S.stats.took > 0; }, g: 300 },
  { t: '2つの国を治める', h: '本城を落とすと、その国の軍団のいない支城も門を開く', ok: function () { return SG.kuni(S.p) >= 2; }, g: 300 },
  { t: '3つの国を治める', h: '同盟で背中を守りながら広げる', ok: function () { return SG.kuni(S.p) >= 3; }, g: 400 },
  { t: '6つの国を治める', h: '大きくなると、諸家が手を組んで向かってくる', ok: function () { return SG.kuni(S.p) >= 6; }, g: 700 },
  { t: '山城(二条御所)をおさえる', h: '都を握れば、天下人への道が開く', ok: function () { return S.c[13].own === S.p; }, g: 700 },
  { t: '従属とあわせて12か国', h: '山城を持って12か国に届けば、天下人', ok: function () { return SG.realm(S.p) >= 12; }, g: 0 }
];
SG.realm = function (f) { var n = 0; for (var i = 0; i < 17; i++) if (SG.camp(S.c[i].own) === f) n++; return n; }; // 従属もあわせた国の数
SG.checkGoal = function () { var r = []; while (S.goal < SG.GOALS.length && SG.GOALS[S.goal].ok()) { var g = SG.GOALS[S.goal++]; S.f[S.p].gold += g.g; r.push(g); } return r; };
SG.checkOver = function () {
  if (S.over) return S.over; var p = S.p;
  if (!SG.alive(p)) S.over = { k: 'lose' }; else if (SG.realm(p) >= 17) S.over = { k: 'unify' };
  if (S.over) { S.over.t = S.t; S.over.n = SG.kuni(p); SG.chron({ lose: SG.house(p) + '、歴史から消える。', unify: SG.house(p) + '、天下を統べる。' }[S.over.k]); }
  return S.over;
};
// 帰る国を失った軍団を、近くの自国へ入れる。場所がなければ解散
SG.settle = function () { S.armies.slice().forEach(function (a) { if (S.c[a.loc].own === a.f) return; var own = SG.own(a.f).filter(function (c) { return SG.room(c, a.f); }), nb = own.filter(function (c) { return SG.C[a.loc].nb.indexOf(c) >= 0; }); if (own.length) a.loc = nb.length ? nb[0] : own[0]; else SG.disband(a.id); }); };
SG.periodEnd = function () {
  SG.settle();
  var q = SG.term(), sum = null; S.dip = {};
  var g0 = {}; SG.clans().forEach(function (f) { // 収入と支払い
    var x = SG.earn(f, q); if (x.lord >= 0) g0[x.lord] = (g0[x.lord] || 0) + x.tri;
    S.f[f].gold += x.inc; var pay = x.out, cut = 0;
    while (S.f[f].gold < pay) { var as = SG.armies(f).sort(function (a, b) { return SG.total(a) - SG.total(b); }); if (!as.length) { pay = Math.min(pay, S.f[f].gold); break; } cut++; if (cut === 1) SG.cheer(f, -8); pay -= Math.round(SG.total(as[0]) / 40); SG.disband(as[0].id); }
    S.f[f].gold = Math.max(0, S.f[f].gold - pay);
    if (SG.mine(f)) { sum = { com: x.com, rice: x.rice, out: pay, cut: cut, q: q, trib: 0 }; }
  });
  Object.keys(g0).forEach(function (f) { S.f[f].gold += g0[f]; if (SG.mine(+f)) sum.trib = g0[f]; });
  S.lastInc = sum; if (sum && sum.cut) SG.report({ title: '銭が尽きた', o: SG.adviser(), good: false, text: '兵に払う銭がございませぬ。\n' + sum.cut + 'つの軍団が、ちりぢりになりました。' });
  // 国のようす
  var fr = {}; SG.clans().forEach(function (f) { fr[f] = SG.realmV(f, 'fort') / SG.realmCap(f, 'fort'); });
  S.c.forEach(function (c, i) {
    if (c.loyal < 40 && S.t - c.took < 6) c.loyal += 2; if (c.hei < 40 && S.t - c.took < 6) c.hei += 2; if (c.shock) c.shock = Math.max(0, Math.round(c.shock * .85) - 1);
    if (!SG.sieged(i) && (c.fort < c.fortMax * .3 || c.fort / c.fortMax < fr[c.own] - .04)) c.fort = Math.min(c.fortMax, c.fort + 2); // 傷んだ城は、少しずつ直る
  });
  SG.unrest(q);
  SG.jailTurn(); if (q !== 2 && SG.chance(.26)) SG.calamity(q);
  if (q === 5) SG.yearEnd(); if (q === 3) SG.illness();
  // 関係は少しずつ落ち着く。同盟の期限
  Object.keys(S.rel).forEach(function (k) { if (S.t % 3 === 0) { var v = S.rel[k]; S.rel[k] = v < 45 ? v + 1 : v > 75 ? v - 1 : v; } });
  Object.keys(S.ally).forEach(function (k) { var ab = k.split(':').map(Number), left = S.ally[k] - S.t, o = SG.mine(ab[0]) ? ab[1] : SG.mine(ab[1]) ? ab[0] : -1; if (!SG.alive(ab[0]) || !SG.alive(ab[1])) { delete S.ally[k]; return; } if (o >= 0 && left === 2) SG.report({ title: '同盟の期限', o: SG.leader(o), good: true, text: SG.house(o) + 'との同盟は、来期で切れます。\n続けるなら、同盟の使者をもう一度。' }); if (left <= 0) delete S.ally[k]; });
  SG.coalition(); if (S.t >= 2) SG.envoys(); SG.submit(); SG.rumor();
  if (SG.checkOver()) return;
  SG.tellUps(); S.t++; S.o.forEach(function (o) { o.duty = false; }); S.armies.forEach(function (a) { a.used = false; a.order = null; a.fee = 0; delete a.fresh; });
  if (SG.term() === 0) SG.appear(); S.ap = SG.apmax(S.p); SG.makeProps(); if (SG.checkOver()) return;
  if (!S.flag.tenka && S.c[13].own === S.p && SG.realm(S.p) >= 12) { S.flag.tenka = 1; SG.report({ title: '天下人', o: SG.leader(S.p), big: true, good: true, text: '都をおさえ、12の国が従った。\nもはや、この国に並ぶ者はない。', opts: [{ l: '天下人として幕を下ろす', d: 'ここで物語を終える', act: ['tenka'] }, { l: 'まだ見ぬ国がある', d: '17か国すべてを目指して続ける', act: ['none'] }] }); }
  if (SG.history) SG.history();
  var st = SG.nextStory && SG.nextStory(); if (st) S.reports.push({ kind: 'story', id: st.id });
};
SG.adviser = function () { var m = SG.men(S.p).filter(function (i) { return i !== SG.leader(S.p) && SG.P[i].ty === '武'; }).sort(function (a, b) { return SG.stat(b, 3) + SG.stat(b, 2) - SG.stat(a, 3) - SG.stat(a, 2); }); return m.length ? m[0] : SG.leader(S.p); };
// 数値の低い城に起こる災い。治水→夏の洪水、民心→一揆、兵心→反乱
SG.UNREST = {
  flood: { k: 'water', t: '洪水', p: function (v) { return SG.clamp((62 - v) * .007 + .01, .01, .4); }, go: function (c) { c.rice = Math.round(c.rice * .85); }, tx: '長雨で川があふれ、Nの田が水に沈みました。\n農業が下がっております。治水を進めましょう。' },
  riot: { k: 'loyal', t: '一揆', p: function (v) { return SG.clamp((46 - v) * .014, 0, .45); }, go: function (c) { ['rice', 'com', 'water'].forEach(function (k) { c[k] = Math.round(c[k] * .88); }); c.loyal += 7; }, tx: 'Nで一揆が起きました。\n農業、商業、治水が下がっております。\n民をいたわらねば、また起きましょう。' },
  mutiny: { k: 'hei', t: '反乱', p: function (v) { return SG.clamp((46 - v) * .014, 0, .45); }, go: function (c, i) { c.fort = Math.max(5, Math.round(c.fort * .82)); SG.at(i, c.own).forEach(function (a) { SG.bleed(a, SG.total(a) * .12); }); c.hei += 7; }, tx: 'Nで兵が反乱を起こしました。\n城の守りが傷み、兵も減っております。\n兵心を上げねば、また起きましょう。' }
};
SG.unrest = function (q) {
  Object.keys(SG.UNREST).forEach(function (e) {
    var U = SG.UNREST[e], my = []; if (e === 'flood' && q !== 2) return;
    S.c.forEach(function (c, i) { if (!SG.chance(U.p(c[U.k]))) return; U.go(c, i); SG.log(SG.C[i].n + (e === 'flood' ? 'で洪水。田が水に沈んだ。' : 'で' + U.t + 'が起きた。'), 'bad'); if (SG.mine(c.own)) my.push(i); });
    if (my.length) SG.report({ title: U.t, pic: e, o: SG.adviser(), c: my[0], good: false, text: U.tx.replace('N', my.slice(0, 3).map(function (i) { return SG.C[i].n; }).join('、') + (my.length > 3 ? 'など' + my.length + 'か所' : '')) }); // 同じ期の分は、1枚にまとめる
  });
};
SG.calamity = function (q) {
  var i = SG.ri(0, SG.C.length - 1), c = S.c[i], n = SG.C[i].m, k = q === 3 ? (SG.chance(.5) ? 'rich' : 'poor') : SG.chance(.5) ? 'plague' : 'trade', tx;
  if (k === 'poor') { c.rice = Math.round(c.rice * .88); c.loyal = Math.max(5, c.loyal - 6); tx = n + 'は凶作。村に食べるものがありません。'; }
  else if (k === 'rich') { c.loyal = Math.min(100, c.loyal + 6); S.f[c.own].gold += 80; tx = n + 'は豊作! 民の顔が明るうございます。銭80貫も入りました。'; } else if (k === 'plague') { SG.at(i, c.own).forEach(function (a) { SG.bleed(a, SG.total(a) * .12); }); c.loyal = Math.max(5, c.loyal - 5); tx = n + 'に流行り病。兵と民が倒れております。'; } else { c.com = Math.min(SG.C[i].com[1], c.com + 4); tx = n + 'に諸国の商人が集まり、町がにぎわっております。'; }
  SG.log(tx.split('\n')[0], k === 'rich' || k === 'trade' ? 'good' : 'bad'); if (SG.mine(c.own)) SG.report({ title: { poor: '凶作', rich: '豊作', plague: '流行り病', trade: '市が立つ' }[k], pic: k, o: SG.adviser(), c: i, good: k === 'rich' || k === 'trade', text: tx });
};
SG.healP = function (i) { return [.7, .4, .2][S.o[i].hl || 0] || .1; }; // 持ち直すほど、次は効きにくい
SG.illness = function () { // 秋に病の知らせ。祈祷で延ばせる
  S.o.forEach(function (o, i) { if (o.st === 1 && o.f === S.p && SG.dieY(i) <= SG.year() && !o.sick) { o.sick = 1; SG.report({ title: '病', o: i, good: false, text: (i === SG.leader(S.p) ? 'わしの命も、長くはあるまい。' : '近ごろ、体が言うことを聞きませぬ。') + '\n……冬を越せるかどうか。', opts: [{ l: '名医と祈祷を手配する', d: '150貫。' + Math.round(SG.healP(i) * 10) + '割の見込みで3年ほど持ち直す', act: ['heal', i], cost: 150 }, { l: 'ゆっくり休ませる', d: '運に任せる', act: ['none'] }] }); } });
};
SG.yearEnd = function () { S.o.forEach(function (o, i) { if (o.st !== 1 && o.st !== 2 && o.st !== 4) return; var over = SG.year() - SG.dieY(i); if (over < 0) return; if (SG.chance(over === 0 ? .6 : .85)) { var f = o.f, mine = (o.st === 1 || o.st === 4) && SG.mine(f), nm = SG.name(i); if (mine) SG.report({ title: '訃報', o: i, good: false, text: (SG.say && SG.say(i, 'farewell') ? '「' + SG.say(i, 'farewell') + '」\n' : '') + nm + '、世を去る。享年' + (SG.age(i) + 1) + '。' }); if (o.st === 1 && (mine || S.f[f].L === i)) SG.log(nm + 'が没した。', 'life'); SG.die(i); } else o.sick = 0; }); };
// 出過ぎた家への包囲網
SG.coalition = function () {
  if (S.net) { if (S.net.until <= S.t || !SG.alive(S.net.tg) || SG.realm(S.net.tg) < 4) { if (SG.mine(S.net.tg)) SG.report({ title: '包囲網くずれる', o: SG.adviser(), good: true, text: 'われらを囲んでいた諸家の足並みが乱れました。\n包囲網は、もうございませぬ。' }); S.net = null; } else { S.net.mem = S.net.mem.filter(function (f) { return SG.alive(f) && SG.camp(f) !== S.net.tg; }); if (S.net.mem.length < 2) S.net = null; } return; }
  var top = SG.clans().filter(function (f) { return SG.lord(f) < 0; }).sort(function (a, b) { return SG.realm(b) - SG.realm(a); })[0], n = SG.realm(top);
  var nk = SG.mine(top) ? SG.wit('net') : 1; if (n < (SG.mine(top) ? nk > 1 ? 4 : 5 : 8) || (S.flag.netT || -99) > S.t - 13 || !SG.chance((.16 + (n - 5) * .07) * nk)) return;
  var mem = SG.clans().filter(function (f) { return SG.camp(f) !== top && !SG.mine(f) && SG.rel(f, top) < 78 && !(SG.ally(f, top) && SG.rel(f, top) > 60); }).sort(function (a, b) { return SG.rel(a, top) - SG.rel(b, top); }).slice(0, 5); if (mem.length < 3) return;
  S.flag.netT = S.t; S.net = { tg: top, mem: mem, until: S.t + 9 }; mem.forEach(function (a, i) { delete S.ally[SG.key(a, top)]; SG.setRel(a, top, Math.min(30, SG.rel(a, top))); mem.slice(i + 1).forEach(function (b) { S.ally[SG.key(a, b)] = Math.max(S.ally[SG.key(a, b)] || 0, S.t + 8); SG.addRel(a, b, 15); }); });
  var ns = mem.map(SG.house).join('・'); SG.log(ns + 'が、' + SG.house(top) + 'への包囲網を結んだ。', 'dip'); SG.chron(SG.house(top) + 'への包囲網。' + ns + 'が手を結ぶ。');
  if (SG.mine(top)) SG.report({ title: SG.house(top) + '包囲網', o: SG.leader(mem[0]), good: false, big: true, bgm: 'omen', text: '出過ぎた' + SG.house(top) + 'を、皆で討つ。\n' + ns + '、いま手を結んだ。', note: 'しばらく、この家々が攻めてきやすくなります。友好の使者で仲が戻った家は、次の網には入りません。' });
  else { var in_ = !SG.ally(S.p, top); SG.report({ title: SG.house(top) + '包囲網', o: SG.leader(mem[0]), good: true, big: true, text: SG.house(top) + 'の勢いを、このままにはしておけぬ。\n' + ns + '、いま手を結んだ。' + (in_ ? '\nそなたの家も、加わらぬか。' : ''), opts: in_ ? [{ l: '包囲網に加わる', d: ns + 'と8期の同盟。' + SG.house(top) + 'との友好 -25', act: ['join'] }, { l: '加わらない', d: '何も変わらない', act: ['none'] }] : null }); }
};
// ほかの家からの使者
SG.envoys = function () {
  var p = S.p, th = SG.threat(p), cs = SG.shuffle(SG.nbF(p).filter(function (g) { return SG.foes(p, g) && SG.lord(g) < 0; }));
  for (var k = 0; k < cs.length; k++) {
    var g = cs[k], r = SG.rel(p, g), key = 'env' + g; if ((S.flag[key] || -99) > S.t - 7) continue;
    if (r >= 58 && !(S.net && S.net.tg === p) && SG.chance(.16 - th * .1)) { S.flag[key] = S.t; SG.report({ title: '同盟の使者', o: SG.leader(g), good: true, text: SG.house(p) + 'とは争いたくない。\n12期のあいだ、互いに槍を収めぬか。', opts: [{ l: '同盟を結ぶ', d: '12期は攻め合わない(' + SG.C[SG.own(g)[0]].n + 'など' + SG.own(g).length + '城)', act: ['ally', g] }, { l: '断る', d: '友好 -8', act: ['rel', g, -8] }] }); return; }
    if (r < 40 && SG.cpower(g) > SG.cpower(p) * 1.5 && S.f[p].gold > 300 && SG.chance(.13)) { S.flag[key] = S.t; var pay = Math.round(S.f[p].gold * .22 / 10) * 10; SG.report({ title: 'おどしの使者', o: SG.leader(g), good: false, text: '国境の兵が見えぬか。\n' + pay + '貫よこせば、しばらくは見逃してやろう。', opts: [{ l: pay + '貫を渡す', d: '4期のあいだ攻めてこない。友好 +6', act: ['tribute', g, pay], cost: pay }, { l: '使者を追い返す', d: '友好 -12。民心が少し上がる', act: ['defy', g] }] }); return; }
  }
  SG.vassals(p).forEach(function (v) { if (SG.canAnnex(p, v) && (S.flag['anx' + v] || -99) < S.t - 5) { S.flag['anx' + v] = S.t; SG.report({ title: '家中に入る願い', o: SG.leader(v), good: true, text: SG.house(p) + 'の旗の下で働いて、もう長うございます。\nいっそ、家臣にお加えくださらぬか。', opts: [{ l: '家中に迎える', d: SG.own(v).map(function (c) { return SG.C[c].n; }).join('・') + 'と家臣' + SG.men(v).length + '人が加わる', act: ['annex', v] }, { l: 'いまのまま従ってもらう', d: '貢ぎものが続く', act: ['none'] }] }); } });
};
SG.ACT = {
  none: function () { return ''; }, tenka: function () { S.over = { k: 'tenka', t: S.t, n: SG.kuni(S.p) }; SG.chron(SG.name(SG.leader(S.p)) + '、天下人となる。'); return ''; },
  heal: function (i) { S.f[S.p].gold = Math.max(0, S.f[S.p].gold - 150); if (SG.chance(SG.healP(i))) { S.o[i].hl = (S.o[i].hl || 0) + 1; S.o[i].ext += SG.year() - SG.dieY(i) + 3; S.o[i].sick = 0; return SG.name(i) + 'の顔に血の色が戻った。'; } return '手は尽くしたが、病は重いままだ。'; },
  ally: function (g) { SG.makeAlly(S.p, g, 12); return SG.house(g) + 'と同盟を結んだ。'; }, rel: function (g, v) { SG.addRel(S.p, g, v); return ''; },
  tribute: function (g, n) { S.f[S.p].gold = Math.max(0, S.f[S.p].gold - n); S.f[g].gold += n; S.ally[SG.key(S.p, g)] = S.t + 4; SG.addRel(S.p, g, 6); return SG.house(g) + 'の兵は、国境から退いていった。'; },
  defy: function (g) { SG.addRel(S.p, g, -12); SG.own(S.p).forEach(function (c) { S.c[c].loyal = Math.min(100, S.c[c].loyal + 3); }); return 'よくぞ言うてくださった、と城下がわいた。'; },
  ransom: function (i) { var r = SG.payRansom(i); return r.ok ? SG.name(i) + 'が戻った。' : ''; }, sellback: function (i) { if (S.o[i].st !== 4) return ''; return SG.name(i) + 'を返し、' + SG.sellBack(i) + '貫を受け取った。'; },
  join: function () { if (!S.net) return ''; S.net.mem.forEach(function (g) { S.ally[SG.key(S.p, g)] = Math.max(S.ally[SG.key(S.p, g)] || 0, S.t + 8); SG.addRel(S.p, g, 10); }); SG.addRel(S.p, S.net.tg, -25); SG.log(SG.house(S.p) + 'も、' + SG.house(S.net.tg) + 'への包囲網に加わった。', 'dip'); return '包囲網に加わった。'; },
  submit: function (g) { if (SG.lord(g) >= 0 || !SG.alive(g)) return ''; SG.makeVassal(S.p, g); return SG.house(g) + 'が、属国になった。'; },
  annex: function (v) { var n = SG.house(v); SG.annex(S.p, v); return n + 'の人々が、家中に加わった。'; }
};
SG.act = function (a) { return SG.ACT[a[0]].apply(null, a.slice(1)); };
SG.score = function () { var o = S.over; return { lose: 0, live: 30, great: 60, tenka: 85, unify: 100 }[o.k] * 10 + o.n * 20 + Math.max(0, SG.ENDT - S.t) * (o.k === 'unify' || o.k === 'tenka' ? 6 : 0) + S.stats.win * 5; };
