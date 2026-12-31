// 軍団。1〜4隊で組み、先頭が大将。1つの城に3つまで置ける。となりの城へ出陣させ、期の終わりにまとめて動く。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.guestKind = function (a) { return a.guest != null && S.o[a.guest].st === 1 ? SG.P[a.guest].kind : null; };
// 前衛(0)と後衛(1)の決まりは field.js の SG.rowsOk と SG.fixRows
// 組み替えにかかる銭。old: 前の並び。兵科を変えるとその隊は組み直し
SG.formCost = function (f, us, old, gk) { return Math.round(SG.sum(us.map(function (u) { var o = (old || []).find(function (x) { return x.o === u.o; }), base = o && o.t === u.t ? o.n : 0; return Math.max(0, u.n - base) * SG.tcost(f, u.t, gk) + (o && o.t !== u.t ? 15 : 0); })) + (old ? 0 : SG.COST.form)); };
SG.form = function (f, c, us, id, guest) {
  var a = id ? SG.army(id) : null, old = a ? a.u : null;
  if (!us.length) return { ok: false, msg: '隊がありません。' };
  if (!a && (S.c[c].own !== f || !SG.room(c, f))) return { ok: false, msg: 'この城にはこれ以上、軍団を置けません(3つまで)。' };
  if (!a && SG.armies(f).length >= SG.maxArmies(f)) return { ok: false, msg: SG.fullMsg(f) + '。' };
  us = us.map(function (u) { return { o: u.o, t: u.t, row: u.row, n: Math.max(0, Math.min(Math.round(u.n / 10) * 10, SG.maxT(u.o, u.t))) }; }).filter(function (u) { return u.n > 0; });
  if (!us.length) return { ok: false, msg: '兵がいません。' }; SG.fixRows(us);
  us = SG.formFit(us, a, c).filter(function (u) { return u.n > 0; }); if (!us.length) return { ok: false, msg: 'この期は、もう兵が集まりません。' };
  var got = a ? SG.sum(us.map(function (u) { return u.n; })) - SG.total(a) : 0, gk = guest != null ? SG.P[guest].kind : null, cost = a ? SG.formCost(f, us, old, gk) : SG.newCost(f, us, gk); if (S.f[f].gold < cost) return { ok: false, msg: '銭が足りません(' + cost + '貫)。' };
  S.f[f].gold -= cost; if (!a && SG.levy(f)) S.levy.n = Math.max(0, S.levy.n - SG.sum(us.map(function (u) { return u.n; })));
  if (!a) { a = { id: S.seq++, f: f, loc: c, order: null, used: true, guest: null, u: us, fresh: true }; S.armies.push(a); } else { a.u = us; if (got > 0) SG.rfUse(a, got); }
  a.guest = guest == null ? null : guest; if (SG.mine(f)) S.flag.form = 1;
  return { ok: true, a: a, cost: cost };
};
SG.disband = function (id) { S.armies = S.armies.filter(function (a) { return a.id !== id; }); };
// 自分から軍団を解く。出陣の費えは戻り、武将は手があく。兵は里へ帰る(銭は戻らない)
SG.dismiss = function (id) {
  var a = SG.army(id); if (!a) return { ok: false, msg: 'その軍団は、もうありません。' };
  var r = { ok: true, n: SG.total(a), men: a.u.length, o: a.u[0].o, c: a.loc }; SG.unorder(a); SG.disband(id);
  if (SG.mine(a.f)) SG.log(SG.C[r.c].n + 'の' + SG.name(r.o) + 'の軍団を解散した。'); return r;
};
// 落とした城の降った兵。3期のあいだ、新しい軍団に銭なしで加えられる(自分の家だけ)
SG.LEVY = { n: 3, home: 2400, br: 1500, k: .3 };
SG.levy = function (f) { return SG.mine(f) && S.levy && S.t <= S.levy.t ? S.levy.n : 0; };
SG.addLevy = function (home, left) { var n = Math.round(((home ? SG.LEVY.home : SG.LEVY.br) + left * SG.LEVY.k) / 10) * 10; S.levy = { n: Math.min(6000, SG.levy(S.p) + n), t: S.t + SG.LEVY.n }; return n; };
// 降った兵を入れたときの、新しい軍団の費え
SG.newCost = function (f, us, gk) { var n = SG.sum(us.map(function (u) { return u.n; })), c = SG.formCost(f, us, null, gk) - SG.COST.form; return Math.round(SG.COST.form + c * (n ? 1 - Math.min(1, SG.levy(f) / n) : 0)); };
// ---- 1期に集められる兵 ----
// 兵は一度には戻らない。野戦に敗れた軍団と、攻められたばかりの城では、とくに遅い。だから、続けて攻めれば相手は弱っていく
SG.RF = { free: .4, broke: .2, siege: .12, both: .06, make: .6, makeS: .25 };
SG.sieged = function (c) { return S.c[c].hit != null && S.t - S.c[c].hit <= 2 && S.c[c].took !== S.c[c].hit; };
SG.rfRate = function (a) { var b = a.broke != null && S.t - a.broke <= 2, s = SG.sieged(a.loc); return SG.RF[b && s ? 'both' : s ? 'siege' : b ? 'broke' : 'free']; };
SG.rfWhy = function (a) { return a.broke != null && S.t - a.broke <= 2 ? '野戦に敗れ、立て直し中' : SG.sieged(a.loc) ? '城が攻められ、兵が集まりにくい' : ''; };
SG.maxN = function (us) { return SG.sum(us.map(function (u) { return SG.maxT(u.o, u.t); })); };
SG.rfLeft = function (a) { return Math.max(0, Math.round(SG.maxN(a.u) * SG.rfRate(a) / 10) * 10 - (a.rf && a.rf[0] === S.t ? a.rf[1] : 0)); }; // この期に、あと何人足せるか
SG.rfUse = function (a, n) { a.rf = [S.t, (a.rf && a.rf[0] === S.t ? a.rf[1] : 0) + n]; };
// 編成の兵数を、この期に集められるところまでにおさえる。a: 組み替える軍団(新しく組むなら null)
SG.formFit = function (us, a, c) {
  var old = a ? a.u : [], add = us.map(function (u) { var o = old.find(function (x) { return x.o === u.o; }); return Math.max(0, u.n - (o ? o.n : 0)); }), sum = SG.sum(add), mx = SG.maxN(us), lim;
  if (a) lim = Math.min(SG.rfLeft(a) + SG.sum(old.map(function (o) { return us.some(function (u) { return u.o === o.o; }) ? 0 : o.n; })), mx); else lim = Math.min(mx, mx * (SG.sieged(c) ? SG.RF.makeS : SG.RF.make) + SG.levy(S.c[c].own)); // 外した隊の兵は、残る隊へ回せる
  if (sum <= lim) return us; return us.map(function (u, k) { return { o: u.o, t: u.t, row: u.row, n: u.n - add[k] + Math.floor(add[k] * lim / sum / 10) * 10 }; });
};
// 補充。足りない兵を、銭と「この期に集められる兵」の範囲で、どの隊にも同じ割合で入れる
SG.refillPlan = function (a, limit) {
  var g = Math.max(0, Math.min(S.f[a.f].gold, limit == null ? 1e9 : limit)), left = SG.rfLeft(a), need = a.u.map(function (u) { return Math.max(0, SG.maxT(u.o, u.t) - u.n); }), N = SG.sum(need), k = N ? Math.min(1, left / N) : 0;
  var c = a.u.map(function (u) { return SG.tcost(a.f, u.t, SG.guestKind(a)); }), full = SG.sum(need.map(function (n, i) { return n * k * c[i]; })); if (full > g) k *= g / full;
  var add = need.map(function (n) { return Math.floor(n * k / 10) * 10; }); return { add: add, n: SG.sum(add), cost: Math.round(SG.sum(add.map(function (n, i) { return n * c[i]; }))), need: N };
};
SG.refillWant = function (a) { var g = S.f[a.f].gold; S.f[a.f].gold = 1e9; var r = SG.refillPlan(a); S.f[a.f].gold = g; return r; }; // 銭がいくらでもあるとしたとき
SG.refillCost = function (a) { return SG.refillWant(a).cost; };
SG.refillEat = function (a, r) { return SG.eat(a.u.map(function (u, i) { return { t: u.t, n: r.add[i] }; })) / 40; }; // 補充で増える1期の支払い
SG.refill = function (a, limit) {
  var r = SG.refillPlan(a, limit); a.u.forEach(function (u, i) { u.n += r.add[i]; }); if (r.n) SG.rfUse(a, r.n);
  S.f[a.f].gold = Math.max(0, S.f[a.f].gold - r.cost); if (SG.mine(a.f) && r.n) S.flag.refill = 1; return { cost: r.cost, add: r.n };
};
// 自分の城を伝って、1期に3つ先まで動ける
SG.HOP = 3;
SG.reach = function (f, from) { var out = [], q = [[from, 0]], seen = {}; seen[from] = 1; while (q.length) { var x = q.shift(); if (x[1] >= SG.HOP) continue; SG.C[x[0]].nb.forEach(function (n) { if (seen[n] || S.c[n].own !== f) return; seen[n] = 1; out.push(n); q.push([n, x[1] + 1]); }); } return out; };
SG.dests = function (a) { return SG.reach(a.f, a.loc).concat(SG.C[a.loc].nb.filter(function (n) { return S.c[n].own !== a.f; })).filter(function (n) { return SG.canOrder(a, n); }); };
SG.canOrder = function (a, to) {
  var g = S.c[to].own; if (a.used || to === a.loc) return false;
  if (g === a.f ? SG.reach(a.f, a.loc).indexOf(to) < 0 : SG.C[a.loc].nb.indexOf(to) < 0 || SG.ally(a.f, g)) return false;
  var n = S.armies.filter(function (x) { return x !== a && x.f === a.f && x.order === to; }).length;
  return g === a.f ? SG.at(to, a.f).filter(function (x) { return x.order == null; }).length + n < SG.C[to].cap : n < 3;
};
SG.order = function (a, to) {
  if (!SG.canOrder(a, to)) return false; var atk = S.c[to].own !== a.f;
  if (atk && !a.fee) { if (S.f[a.f].gold < SG.COST.sortie) return false; S.f[a.f].gold -= SG.COST.sortie; a.fee = SG.COST.sortie; } else if (!atk && a.fee) { S.f[a.f].gold += a.fee; a.fee = 0; }
  a.order = to; return true;
};
// 何軍団かをまとめて to へ向けるとき、実際に行ける軍団(出陣は3軍団まで、入城は空きのぶんだけ)。命令は変えない
SG.goers = function (as, to) {
  var old = as.map(function (a) { return a.order; }), l = []; as.forEach(function (a) { a.order = null; }); as.forEach(function (a) { if (SG.canOrder(a, to)) { a.order = to; l.push(a); } });
  as.forEach(function (a, k) { a.order = old[k]; }); return l;
};
SG.unorder = function (a) { a.order = null; if (a.fee) { S.f[a.f].gold += a.fee; a.fee = 0; } };
SG.swapLead = function (a, k) { var x = a.u.splice(k, 1)[0]; a.u.unshift(x); };
// 崩れた隊を片づける。大将の隊が消えたら軍団はなくなる
SG.sweep = function (a) {
  if (!a || !SG.army(a.id)) return; var dead = a.u.filter(function (u) { return u.n <= 0; }); if (!dead.length) return;
  dead.forEach(function (u) { if (S.o[u.o].st === 1) S.o[u.o].inj = S.t + 2; });
  if (a.u[0].n <= 0 || a.u.every(function (u) { return u.n <= 0; })) { if (SG.mine(a.f)) SG.report({ title: '軍団くずれ', o: a.u[0].o, good: false, text: '大将の隊が崩れ、軍団はちりぢりになりました。\n傷を負った者は、来期まで休みます。' }); SG.disband(a.id); return; }
  a.u = SG.fixRows(a.u.filter(function (u) { return u.n > 0; }));
};
SG.leaveArmy = function (i) { S.armies.forEach(function (a) { if (a.guest === i) a.guest = null; a.u = a.u.filter(function (u) { return u.o !== i; }); }); S.armies = S.armies.filter(function (a) { return a.u.length; }); S.armies.forEach(function (a) { SG.fixRows(a.u); }); };
// おまかせの編成。大将向きの者を先頭に、攻め手と支え手をまぜる
SG.LEADB = { '大将': 26, '猛将': 10, '守将': 16, '騎将': 8, '軍師': -4, '奉行': -8, '忍び': -10, '弓取り': 0, '鉄砲頭': 0, '士卒': -14 };
SG.leadScore = function (i) { return SG.stat(i, 0) * .6 + SG.stat(i, 1) * .25 + SG.MAXT[S.o[i].r] / 120 + SG.LEADB[SG.P[i].role]; };
SG.autoForm = function (f, pool, budget, keep) {
  pool = pool.filter(function (i) { return SG.P[i].ty === '武' && !SG.hurt(i); }); if (!pool.length) return [];
  var pick = keep ? keep.slice() : [], SUP = { '奉行': 1, '軍師': 1, '大将': 1, '忍び': 1 };
  pool = pool.filter(function (i) { return pick.indexOf(i) < 0; });
  if (!pick.length) { pool.sort(function (a, b) { return SG.leadScore(b) - SG.leadScore(a); }); pick.push(pool.shift()); }
  while (pick.length < 4 && pool.length) {
    var sup = pick.filter(function (i) { return SUP[SG.P[i].role]; }).length;
    pool.sort(function (a, b) { function v(i) { return SG.power1(i) + S.o[i].r * 1.5 + (SUP[SG.P[i].role] ? (sup >= 2 ? -14 : 8) : 0); } return v(b) - v(a); }); pick.push(pool.shift());
  }
  var us = [], b = budget == null ? 1e9 : budget;
  pick.forEach(function (i, k) {
    var t = SG.bestType(i, b > 1500);
    if (k === pick.length - 1 && us.length && us.every(function (u) { return SG.TYPES[u.t].back; })) t = 0;
    var c = SG.tcost(f, t), n = Math.min(SG.maxT(i, t), Math.floor(b / c / 10) * 10); if (n < 200) return; b -= n * c; us.push({ o: i, t: t, n: n });
  });
  return SG.fixRows(us);
};
// 出陣先の見立て。'楽' '五分' '苦' と、おおよその兵
SG.outlook = function (as, to) {
  var my = SG.sum(as.map(SG.apower)), g = S.c[to].own, ds = SG.at(to, g), fs = ds.map(SG.apower);
  SG.C[to].nb.forEach(function (n) { if (S.c[n].own === g) SG.at(n, g).forEach(function (a) { if (a.order == null) fs.push(SG.apower(a) * .55); }); });
  var de = SG.sum(fs.sort(function (a, b) { return b - a; }).slice(0, SG.C[to].cap)) + SG.wallP(to), r = my * (1 + SG.tide(as.length ? as[0].f : -1) * .5) / Math.max(1, de);
  return { r: r, t: r > 1.6 ? '楽に勝てそう' : r > 1.15 ? '勝てそう' : r > .8 ? '五分五分' : r > .5 ? '苦しい' : '無謀', en: SG.sum(ds.map(SG.total)) };
};
