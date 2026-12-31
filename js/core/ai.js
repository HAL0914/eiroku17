// ほかの家の考え方。家ごとの気性で、攻める見込みの基準・攻め気・内政の重みが変わる。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.PERS = { // gate: 攻める見込みの下限 / agg: 攻め気 / save: 残す銭 / w: 政務の重み
  haken: { n: '覇権', gate: 1.12, agg: .5, save: 120, w: { rice: 1, com: 1.1, loyal: .8, fort: .7 } }, balance: { n: '均衡', gate: 1.25, agg: .34, save: 200, w: { rice: 1, com: 1, loyal: 1, fort: 1 } },
  shincho: { n: '慎重', gate: 1.42, agg: .26, save: 260, w: { rice: 1.1, com: 1, loyal: 1.1, fort: 1.4 } }, gi: { n: '義', gate: 1.2, agg: .32, save: 160, w: { rice: 1, com: .9, loyal: 1.2, fort: 1 } },
  hiyori: { n: '日和見', gate: 1.5, agg: .16, save: 260, w: { rice: 1.1, com: 1.2, loyal: 1, fort: 1.5 } }, hametsu: { n: '破滅', gate: 1.0, agg: .45, save: 60, w: { rice: .9, com: 1, loyal: .6, fort: .8 } }
};
SG.AGG = .9; // 城が多いぶん、戦の回数も多くなる
// 難しさごとの、敵の判断の鋭さ。兵の数ではなく、ここで差をつける
// wait: はじめに手を出さない期 / skip: 続けて攻めるのを見送る割合 / gate: あなたの城を攻めるときの慎重さ / back: 取り返しと空き城への食いつき / help: 危ない城へ軍団を回す割合 / two: 同時に2か所を攻める城の数 / net: 包囲網の結ばれやすさ
// rise: 強い家が時とともに伸びる勢い
SG.WIT = {
  easy: { wait: 9, skip: .7, gate: 1.6, back: .95, help: .3, two: 99, net: .7, agg: .7, rise: .6, push: .3 },
  normal: { wait: 6, skip: .6, gate: 1.24, back: .9, help: .72, two: 8, net: 1.2, agg: .9, rise: .8, push: .7 },
  hard: { wait: 6, skip: .5, gate: 1.1, back: .85, help: 1, two: 7, net: 1.3, agg: .94, rise: .85, push: .7 }
};
// 強国の勢い(0〜1ほど)。はじめは横ならびで、時がたつほど、上位の家が周りをのみこんでいく。順位は毎期の強さで入れかわる
// top: 強さの順位ごとの勢い / army,cap: 持てる軍団の増え方 / agg,gate: 攻め気と見きわめ / me: あなたを攻めるときの攻め気 / edge: ほかの家どうしの城攻めの効き / push: 兵力の差で押しつぶす度合い
SG.GROW = { from: 3, full: 34, top: [1.1, 1, .8, .5, .3, .2], rest: .1, army: .4, cap: 18, agg: 2.2, me: .6, gate: 1.04, edge: 1.3, push: .07 };
SG.WILL = { takeda: 1.4, uesugi: 1.35, oda: 1.15, hojo: 1, honganji: 1.05, imagawa: .85, ashikaga: .7, tsutsui: .7, momochi: .6, anegakoji: .6, hatakeyama: .6 }; // 家ごとの野心。武田、上杉、織田は強国になりやすい
SG.might = function (f) { return SG.cpower(f) * (1 + SG.kuni(f) * .25) * SG.will(f); };
SG.will = function (f) { return SG.WILL[SG.F[f].id] || 1; };
SG.drive = function (f) {
  if (SG.mine(f) || SG.lord(f) >= 0) return 0; var G = SG.GROW, t = SG.clamp((S.t - G.from) / (G.full - G.from), 0, 1); if (!t) return 0;
  var m = SG.might(f), k = SG.clans().filter(function (g) { return g !== f && !SG.mine(g) && SG.lord(g) < 0 && SG.might(g) > m; }).length; return t * (G.top[k] || G.rest) * Math.min(1.2, SG.will(f)) * SG.wit('rise');
};
// 兵力がずっと上なら、多少の損は承知で攻める。攻める見込みの下限に掛ける(1で変わらず)
SG.crush = function (f, g) { var q = SG.campN0(f) / Math.max(2500, SG.campN0(g)); return 1 - SG.clamp((q - 2) * SG.GROW.push, 0, .4) * (SG.mine(g) ? SG.wit('push') : 1); };
SG.campN0 = function (f) { return SG.cpower(f) + SG.sum(SG.vassals(f).map(SG.cpower)); };
SG.prey = function (f, g) { return SG.mine(g) ? 1 : SG.clamp(Math.pow(SG.might(f) / Math.max(1, SG.might(g)), .35), .7, 1.4); }; // 強い家どうしはにらみ合い、先に弱い家をのみこむ
// あなたが追いこまれているか(9期を過ぎて、2か国まで)
SG.weakP = function () { return S.t >= 9 && SG.kuni(S.p) <= 2; };
SG.wit = function (k) { return SG.WIT[S.diff][k]; };
// 城 t の、いちばん怖い相手に攻められたときの危なさ(1で五分)。as を渡すと、その軍団がいるものとして数える
SG.danger = function (f, t, as) {
  var by = {}, ds = (as || SG.at(t, f).filter(function (a) { return a.order == null; })).map(SG.apower); SG.C[t].nb.forEach(function (n) { var g = S.c[n].own; if (SG.foes(f, g)) (by[g] = by[g] || []).push.apply(by[g], SG.at(n, g).map(SG.apower)); });
  var T = Math.max.apply(null, [0].concat(Object.keys(by).map(function (g) { return SG.sum(by[g].sort(function (a, b) { return b - a; }).slice(0, 3)) * (+g === S.p ? 1 : .8); })));
  return T / Math.max(1, SG.sum(ds) + SG.wallP(t)) * (SG.C[t].home ? 1.3 : 1) * (SG.sieged(t) ? 1.25 : 1);
};
// 危ない城へ、余裕のある城から軍団を回す
SG.relieve = function (f, hold) {
  if (!SG.chance(SG.wit('help'))) return; var fr = SG.front(f), left = 3;
  while (left--) {
    var ts = fr.filter(function (c) { return SG.at(c, f).length < SG.C[c].cap; }).map(function (c) { return [c, SG.danger(f, c, SG.at(c, f).filter(function (a) { return a.order == null; }).concat(SG.armies(f).filter(function (a) { return a.order === c; })))]; }).filter(function (x) { return x[1] > .8; }).sort(function (a, b) { return b[1] - a[1]; });
    var done = ts.some(function (x) {
      var a = SG.armies(f).filter(function (a) { return a.order == null && !a.used && a.loc !== x[0] && hold.indexOf(a.loc) < 0 && SG.total(a) > 700 && SG.canOrder(a, x[0]) && SG.danger(f, a.loc, SG.at(a.loc, f).filter(function (b) { return b !== a && b.order == null; })) < x[1] * .85; }).sort(function (a, b) { return SG.apower(b) - SG.apower(a); })[0];
      if (a) SG.order(a, x[0]); return !!a;
    }); if (!done) return;
  }
};
SG.aiTurn = function (f) {
  var P = SG.PERS[SG.F[f].pers], F = S.f[f], own = SG.own(f); if (!own.length) return; var lord = SG.lord(f), dr = SG.drive(f);
  // 1. 人さがし・外交・政務
  var n = Math.max(1, Math.round(SG.apmax(f) * SG.dk('ai') * SG.rf(.6, 1)));
  while (n-- > 0) {
    var men = SG.idle(f); if (!men.length) break; var by = function (k) { return men.slice().sort(function (a, b) { return SG.stat(b, k) - SG.stat(a, k); })[0]; };
    var r = SG.rand();
    if (r < .2 && SG.roninPool(f).length && F.gold > 160) { var s = SG.search(f, by(4)); if (s.found != null && s.found !== undefined) SG.tryHire(f, s.found, s.i); continue; }
    if (r < .32 && F.gold > 450) { var nb = SG.nbF(f).filter(function (g) { return SG.foes(f, g) && !SG.mine(g) && SG.rel(f, g) > 38; }).sort(function (a, b) { return SG.rel(f, b) - SG.rel(f, a); }); if (nb.length) { var g = nb[0]; if (F.gold > 900 && SG.dipChance(f, by(3), g, 'ally') > .4 && SG.clans().filter(function (h) { return SG.ally(f, h); }).length < 2) SG.diplo(f, by(3), g, 'ally'); else SG.diplo(f, by(3), g, 'friend'); } continue; }
    if (r < .36 && F.gold > 900) { var v = SG.nbF(f).filter(function (g) { return !SG.mine(g) && SG.vassalOk(f, g); })[0]; if (v != null) { SG.diplo(f, by(3), v, 'vassal'); continue; } }
    if (F.gold < SG.COST.gov + P.save * .4) { if (men.length > 3) SG.train(f, SG.pick(men)); continue; }
    var b = SG.govPlan(f, P.w); if (b) SG.gov(f, b.i, b.k); else SG.train(f, SG.pick(men));
  }
  SG.vassals(f).forEach(function (v) { if (SG.canAnnex(f, v) && SG.chance(.25)) SG.annex(f, v); });
  // 2. 補充と編成
  var fr = SG.front(f), arm = SG.armies(f).sort(function (a, b) { return (fr.indexOf(b.loc) >= 0) - (fr.indexOf(a.loc) >= 0) || SG.apower(b) - SG.apower(a); });
  arm.forEach(function (a) { // 層が厚い家は隊を4つにそろえる
    if (a.u.length < 4 && F.gold > P.save + 250 && !a.used) { var us = SG.autoForm(f, SG.idle(f), (F.gold - P.save) * .6, a.u.map(function (u) { return u.o; })); if (us.length > a.u.length) SG.form(f, a.loc, us.map(function (u) { var o = a.u.find(function (x) { return x.o === u.o; }); return o || u; }), a.id, a.guest); }
    if (F.gold > P.save) SG.refill(a, F.gold - P.save);
  });
  if (SG.armies(f).length < SG.maxArmies(f) && F.gold > P.save + 420) { var cs = (fr.length ? fr : own).filter(function (c) { return SG.room(c, f); }).sort(function (a, b) { return SG.at(a, f).length - SG.at(b, f).length; }), pool = SG.idle(f); if (cs.length && pool.length >= 3) { var u2 = SG.autoForm(f, pool, (F.gold - P.save) * .85); if (u2.length >= 2 || (u2.length && own.length === 1)) { var gs = SG.men(f).filter(function (i) { return SG.P[i].ty === '客' && !SG.inArmy(i); })[0]; SG.form(f, cs[0], u2, null, gs); } } }
  // 3. 出陣
  var tg = [], net = S.net && S.net.mem.indexOf(f) >= 0 ? S.net.tg : -1, bold = SG.rf(.9, 1.12);
  fr.forEach(function (c) { SG.C[c].nb.forEach(function (t) { var g = S.c[t].own; if (g !== f && SG.foes(f, g) && !tg.some(function (x) { return x.t === t; })) {
    if (SG.mine(g) && S.t < SG.wit('wait') * (SG.kuni(g) <= 1 ? 1.5 : 1)) return; // はじめは手を出してこない
    if (SG.mine(g) && SG.weakP() && SG.chance(.35)) return; // 小さな家は、立て直す間がある
    if (SG.mine(g) && SG.camp(g) !== net && SG.busyP() && SG.chance(SG.wit('skip'))) return; // 毎期、四方から攻められつづけないように
    var as = SG.armies(f).filter(function (a) { return !a.used && a.order == null && SG.C[a.loc].nb.indexOf(t) >= 0 && SG.total(a) > 700 && !SG.needed(a) && SG.sum(a.u.map(function (u) { return SG.maxT(u.o, u.t); })) * .62 < SG.total(a); }).sort(function (a, b) { return SG.apower(b) - SG.apower(a); }).slice(0, 3);
    if (!as.length) return; var o = SG.outlook(as, t), v = o.r * (SG.camp(g) === net ? 1.35 : 1) * (1.25 - SG.rel(f, g) / 200) * (SG.C[t].com[1] > 80 ? 1.08 : 1) * SG.prey(f, g); tg.push({ t: t, as: as, r: o.r, v: v, g: g }); } }); });
  tg.sort(function (a, b) { return b.v - a.v; });
  var agg = P.agg * SG.wit('agg') * (1 + dr * SG.GROW.agg) * (net >= 0 ? 1.4 : 1) * (S.t < 6 ? .45 : 1) * SG.AGG / (1 + Math.max(0, SG.size(f) - 1) * .12), n2 = (SG.own(f).length >= SG.wit('two') ? 2 : 1) + (dr > .5 && own.length >= 9 ? 1 : 0), went = 0; if ((F.rest || 0) > S.t) agg = 0; // 戦のあとは息を整える
  // 攻める見込みの下限。取られたばかりの城と、守りのいない城には食いつく
  function gate(x) { var c = S.c[x.t], ripe = c.took >= 0 && S.t - c.took <= 3 && c.from === f || !SG.at(x.t, x.g).length; return (SG.mine(x.g) ? P.gate : P.gate + Math.min(0, SG.GROW.gate - P.gate) * Math.min(1, dr)) * (SG.mine(x.g) ? SG.wit('gate') * (SG.weakP() ? 1.12 : 1) : 1) * (SG.camp(x.g) === net ? .85 : 1) * (ripe ? SG.wit('back') : 1) * SG.crush(f, x.g); }
  tg.forEach(function (x) {
    if (went >= n2) return; x.as = x.as.filter(function (a) { return a.order == null; }); if (!x.as.length) return; if (went) x.r = SG.outlook(x.as, x.t).r;
    var gt = gate(x); if (!(x.r * bold > gt && SG.chance(x.back = (gt < P.gate ? Math.min(.9, agg * 1.5) : agg) * (SG.mine(x.g) ? (1 + dr * SG.GROW.me) / (1 + dr * SG.GROW.agg) : 1)) && F.gold > SG.COST.sortie && (SG.rel(f, x.g) < 72 || SG.chance(.15)))) { if (!went) went = n2 + 1; return; }
    var use = x.as.slice(), others = function (c) { return SG.C[c].nb.some(function (n) { return S.c[n].own !== x.g && SG.foes(f, S.c[n].own) && SG.sum(SG.at(n, S.c[n].own).map(SG.apower)) > 2500; }); };
    while (use.length > 1 && SG.outlook(use.slice(0, -1), x.t).r > P.gate * 1.25) use.pop(); // 余るなら留守を残す
    if (use.length === SG.armies(f).length && use.length > 1 && others(use[use.length - 1].loc) && SG.outlook(use.slice(0, -1), x.t).r > P.gate * .95) use.pop();
    use.forEach(function (a) { SG.order(a, x.t); }); went++;
  });
  if (went && went <= n2) { F.rest = S.t + (SG.chance(dr) ? 1 : SG.ri(1, n2 > 1 ? 2 : 3)); F.tg = null; } // 勢いのある家は、休まず攻めつづける
  else if (agg && lord < 0 && !(F.tg && F.tg.until > S.t) && SG.chance(agg * 1.3)) { // 攻めたい城のとなりへ軍団を集める
    var g1 = SG.gather(f, function (t) { var g = S.c[t].own; return SG.mine(g) && S.t < SG.wit('wait') + 2 ? 0 : (SG.camp(g) === net ? 1.35 : 1) * (1.25 - SG.rel(f, g) / 200) * (SG.rel(f, g) < 72 ? 1 : .3) * SG.prey(f, g); });
    if (g1 && g1.r > P.gate * (SG.mine(g1.g) ? SG.wit('gate') : 1)) { F.tg = { t: g1.t, until: S.t + 3 }; g1.mv.forEach(function (m) { SG.order(m[0], m[1]); }); }
  }
  var hold = F.tg && F.tg.until > S.t ? SG.C[F.tg.t].nb : [];
  SG.relieve(f, hold);
  // 4. 国境の空いた城へ散らす。後ろの軍団は前へ
  var bare = fr.filter(function (c) { return !SG.at(c, f).length && !SG.armies(f).some(function (a) { return a.order === c; }); }).sort(function (a, b) { return SG.C[b].home - SG.C[a].home; });
  bare.forEach(function (c) { var a = SG.armies(f).filter(function (a) { return a.order == null && !a.used && hold.indexOf(a.loc) < 0 && SG.at(a.loc, f).filter(function (x) { return x.order == null; }).length > 1 && SG.canOrder(a, c); }).sort(function (x, y) { return SG.apower(x) - SG.apower(y); })[0]; if (a) SG.order(a, c); });
  if (fr.length) SG.armies(f).forEach(function (a) { if (a.order != null || a.used || fr.indexOf(a.loc) >= 0) return; var n = SG.stepTo(f, a.loc, fr); if (n != null) SG.order(a, n); });
};
SG.busyP = function () { return S.hit != null && S.t - S.hit < 2 || S.armies.some(function (a) { return a.order != null && a.f !== S.p && S.c[a.order].own === S.p; }); };
// 本城のまわり(本城と、同じ国の支城)に1つだけ残った軍団で、敵の軍団が2つ先までいるなら、留守にしない
SG.needed = function (a) {
  var h = SG.C[a.loc].p, f = a.f; if (S.c[h].own !== f || SG.armies(f).length < 2 || S.armies.some(function (x) { return x !== a && x.f === f && SG.C[x.loc].p === h && (x.order == null || SG.C[x.order].p === h); })) return false;
  return SG.C[h].nb.some(function (n) { return SG.foes(f, S.c[n].own) || S.c[n].own === f && SG.C[n].nb.some(function (m) { return SG.foes(f, S.c[m].own); }); });
};
// 1期の移動で届く軍団を集めたら、どの城を取れそうか。want(城) は攻めたさ(0なら攻めない)
SG.gather = function (f, want) {
  var best = null, free = SG.armies(f).filter(function (a) { return !a.used && a.order == null && SG.total(a) > 700 && !SG.needed(a); }).sort(function (a, b) { return SG.apower(b) - SG.apower(a); }), rc = {}; free.forEach(function (a) { rc[a.id] = SG.reach(f, a.loc); });
  var ts = []; SG.own(f).forEach(function (c) { SG.C[c].nb.forEach(function (t) { if (SG.foes(f, S.c[t].own) && ts.indexOf(t) < 0) ts.push(t); }); });
  ts.forEach(function (t) {
    var w = want ? want(t) : 1; if (!w) return; var bs = SG.C[t].nb.filter(function (n) { return S.c[n].own === f; }), room = {}, as = [], mv = []; bs.forEach(function (b) { room[b] = SG.C[b].cap - SG.at(b, f).length; });
    free.forEach(function (a) { if (as.length >= 3) return; if (bs.indexOf(a.loc) >= 0) return void as.push(a); var b = bs.filter(function (b) { return room[b] > 0 && rc[a.id].indexOf(b) >= 0; })[0]; if (b != null) { room[b]--; as.push(a); mv.push([a, b]); } });
    if (!as.length) return; var o = SG.outlook(as, t), v = o.r * w; if (!best || v > best.v) best = { t: t, g: S.c[t].own, as: as, mv: mv, r: o.r, v: v };
  });
  return best;
};
// 自分の城を伝って、いちばん近い目あての城へ。1期で届かなければ、行けるところまで
SG.stepTo = function (f, from, goals) { var q = [[from]], seen = {}; seen[from] = 1; while (q.length) { var x = q.shift(), e = x[x.length - 1]; if (x.length > 1 && goals.indexOf(e) >= 0 && SG.room(e, f)) { for (var k = Math.min(SG.HOP, x.length - 1); k > 0; k--) if (SG.room(x[k], f)) return x[k]; return null; } SG.C[e].nb.forEach(function (n) { if (!seen[n] && S.c[n].own === f) { seen[n] = 1; q.push(x.concat(n)); } }); } return null; };
