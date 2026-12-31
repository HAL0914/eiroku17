// 土台。乱数、人物の一覧、ゲームの状態、よく使う問い合わせ。画面(DOM)には触れない。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.VER = 4; // セーブデータの形の番号
SG.EDITION = '2.2'; // 題名の画面に出す版。リンクを更新するたびに上げる(直しや追加は1.1、作りが大きく変わるときは2.0)
SG.TERMS = ['早春', '晩春', '盛夏', '初秋', '晩秋', '厳冬']; // 1年を6期に分ける
SG.START = 1560; SG.ENDT = 6 * 22 + 5; // 1582年の終わり。期限ではなく、評価の早さの目安
SG.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
SG.sum = function (a) { return a.reduce(function (s, x) { return s + x; }, 0); };
SG.hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
var S = null; // いまのゲーム。保存はこれを JSON にするだけ
SG.rand = function () { var t = (S.rng = (S.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
SG.rf = function (a, b) { return a + (b - a) * SG.rand(); };
SG.ri = function (a, b) { return Math.floor(SG.rf(a, b + 1)); };
SG.chance = function (p) { return SG.rand() < p; };
SG.pick = function (a) { return a[Math.floor(SG.rand() * a.length)]; };
SG.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(SG.rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

// ---- 人物 ----
SG.STATS = ['統率', '武勇', '智謀', '政治', '人徳'];
SG.APT = ['足軽', '騎馬', '弓', '鉄砲', '戦術', '攻城']; SG.GR = 'DCBAS';
SG.TYPES = [ // 攻めは 大筒>鉄砲>騎馬>弓>足軽、守りは 足軽>騎馬>弓>鉄砲>大筒。兵科どうしの相性はない
  // cost: 100人あたりの銭 / a,d: 攻めと守りの重み / sp: 素早さ / back: 後ろに控える
  { n: '足軽', s: '足', cost: 28, a: .9, d: 1.35, sp: 1 },
  { n: '騎馬', s: '騎', cost: 40, a: 1.1, d: 1.15, sp: 1.25 },
  { n: '弓', s: '弓', cost: 30, a: 1, d: .85, sp: 1, back: 1 },
  { n: '鉄砲', s: '鉄', cost: 66, a: 1.22, d: .76, sp: .95, back: 1 },
  { n: '大筒', s: '筒', cost: 170, a: 1.35, d: .68, sp: .5, back: 1 }
];
SG.MAXT = [0, 600, 700, 800, 900, 1050, 1200, 1350, 1500, 1700, 1900, 2100, 2300, 2550, 2800, 3050, 3300, 3600, 3900, 4300, 4800];
SG.XP = [0, 0, 150, 340, 580, 870, 1220, 1640, 2140, 2720, 3400, 4180, 5080, 6100, 7250, 8550, 10000, 11700, 13600, 15800, 18400];
SG.P = []; SG.byName = {};
(function () {
  function g(v) { return v >= 88 ? 4 : v >= 78 ? 3 : v >= 66 ? 2 : v >= 54 ? 1 : 0; }
  var FAV = { oda: [0, 0, 0, 1], takeda: [0, 1, 0, -1], uesugi: [0, 1, 0, 0], hojo: [1, 0, 1, 0], imagawa: [1, 0, 1, -1], tokugawa: [1, 0, 0, 0], honganji: [1, -1, 0, 1], miyoshi: [1, -1, 0, 1], saito: [1, 0, 0, 0], momochi: [0, -1, 1, 1], azai: [1, 0, 0, 0], ashikaga: [0, 0, 1, 1] };
  // 追加の人物は最後に足す。番号がずれると、前のセーブが読めなくなる
  Object.assign(SG.STAR, SG.STAR_ADD); Object.assign(SG.VIRTUE, SG.VIRTUE_ADD); Object.assign(SG.RONIN_AT, SG.RONIN_AT_ADD);
  SG.PEOPLE.concat([['弥助', '', 62, 94, 58, 44, 1550, 0, 96]]).forEach(warrior); SG.GUESTS.forEach(guest); (SG.PEOPLE_ADD || []).forEach(warrior); (SG.GUESTS_ADD || []).forEach(guest);
  function warrior(r) {
    var h = SG.hash(r[0]), m = [r[2], r[3], r[4], r[5], 0], st = SG.STAR[r[0]], f = SG.fid(r[1]);
    m[4] = SG.VIRTUE[r[0]] || Math.round(34 + (r[5] * .35) + (r[8] - 50) * .12 + (h % 23));
    var role = st ? st[0] : null, sub = st ? st[1] : null;
    if (!role) {
      var top = Math.max(m[0], m[1], m[2], m[3]);
      if (top < 61) role = '士卒';
      else if (m[1] === top || m[1] >= top - 3) role = m[1] >= 70 ? ['猛将', '騎将', '守将', '猛将', '弓取り', '鉄砲頭'][(h >>> 4) % 6] : ['弓取り', '鉄砲頭', '守将', '騎将'][(h >>> 4) % 4];
      else if (m[0] === top) role = '大将';
      else if (m[2] === top) role = (h >>> 3) % 4 ? '軍師' : '忍び';
      else role = '奉行';
      if (r[1] === 'momochi') role = '忍び';
      if (r[1] === 'honganji' && role === '騎将') role = '鉄砲頭';
      if (top >= 76) sub = ['猛将', '守将', '大将', '奉行', '軍師'][(h >>> 9) % 5];
      if (sub === role) sub = null;
    }
    var w = m[1] * .6 + m[0] * .4, fav = FAV[r[1]] || [0, 0, 0, 0], ap = [0, 1, 2, 3].map(function (k) { return g(w + [0, 0, 0, -2][k]) + fav[k] + [0, 0, -1, 1, 0][(h >>> (k * 3)) % 5]; });
    if (role === '騎将') ap[1] += 1; if (role === '弓取り') ap[2] += 1; if (role === '鉄砲頭') ap[3] += 2; if (role === '守将' || role === '猛将') ap[0] += 1;
    ap.push(g(m[2]), g(m[2] * .5 + m[0] * .5) + [0, 1, 0][(h >>> 7) % 3]);
    ap = ap.map(function (x) { return SG.clamp(x, 0, 4); });
    // 覚える技
    var fav2 = [0, 1, 2, 3].sort(function (a, b) { return ap[b] - ap[a]; })[0], base = ['槍衾', '車懸り', '矢継ぎ早', '早合'][fav2], sk = [];
    function add(n, rk) { if (n === '*') n = base; if (!sk.some(function (x) { return x[0] === n; }) && sk.length < 8) sk.push([n, rk]); }
    SG.ROLE[role].sk.forEach(function (x) { add(x[0], x[1]); });
    if (sub) { add(SG.ROLE[sub].sk[0][0], 5); add(SG.ROLE[sub].sk[3] ? SG.ROLE[sub].sk[3][0] : SG.ROLE[sub].sk[1][0], 12); }
    if (st && st[2]) { sk.length = Math.min(sk.length, 7); sk.push([st[2], st[3]]); }
    sk.sort(function (a, b) { return a[1] - b[1]; });
    var hat = null;
    SG.P.push({ n: r[0], fac: f, m: m, s: m.map(function (x) { return Math.round(x * .8 - 1); }), b: r[6], d: r[7] || (r[6] + 58 + h % 22), hist: r[7], loy: r[8], ty: '武', role: role, sub: sub, ap: ap, sk: sk, at: SG.RONIN_AT[r[0]] || 0, appear: r[6] + 15, fem: SG.FEMALE.indexOf(r[0]) >= 0, seat: r[9] || (SG.CASTLE_ADD || {})[r[0]] });
  }
  function guest(r) {
    var h = SG.hash(r[0]), m = [20, 18, r[2], r[3], r[4]];
    SG.P.push({ n: r[0], fac: r[7] ? SG.fid(r[7]) : -1, m: m, s: m.map(function (x) { return Math.round(x * .88); }), b: r[5], d: r[5] + 66 + h % 16, loy: 95, ty: '客', kind: r[1], role: r[1], ap: [0, 0, 0, 0, 0, 0], sk: [], at: r[6], appear: r[5] + 14, fem: r[1] === '姫' });
  }
  SG.P.forEach(function (p, i) { p.i = i; if (SG.byName[p.n] !== undefined) throw new Error('同じ名前: ' + p.n); SG.byName[p.n] = i; });
  SG.P[SG.byName['弥助']].appear = 9999;
})();
SG.GKIND = { '僧': '戦のあいだ、ときどき味方の士気を上げ、混乱を治す', '医': '戦のあいだ、ときどき味方の兵を立て直す', '茶': '国を落としたとき銭が多く入り、民も落ち着く', '商': '軍団の補充が2割安くなる', '姫': '軍団の士気が高い状態で戦が始まる', '南蛮': '軍団の鉄砲と大筒の威力が上がる', '軍配': '戦の天気を選べ、はじめの合に敵の動きが遅れる' };
SG.name = function (i) { var n = SG.P[i].n; if (S && S.o[i] && S.o[i].nm) return S.o[i].nm; if (n === '木下藤吉郎' && S && S.flag.hashiba) return '羽柴秀吉'; return n; };
SG.stat = function (i, k) { var p = SG.P[i], r = S.o[i].r; var v = p.s[k] + (p.m[k] - p.s[k]) * (r - 1) / 19; return Math.round(S.o[i].va ? SG.clamp(v + S.o[i].va[k], 5, 100) : v); };
SG.apt = function (i, k) { var r = S.o[i].r; return Math.max(0, SG.P[i].ap[k] - (r < 5 ? 1 : 0) - (r < 11 && SG.P[i].ap[k] > 2 ? 1 : 0)); };
SG.taptI = function (i, t) { return t === 4 ? Math.max(SG.apt(i, 3), SG.apt(i, 5) - 1) : SG.apt(i, t); };
SG.canCannon = function (i) { return SG.P[i].ap[3] >= 3 && S.o[i].r >= 8 && SG.year() >= 1566; };
SG.typesOf = function (i) { return SG.canCannon(i) ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]; };
SG.maxT = function (i, t) { return t === 4 ? Math.round(SG.MAXT[S.o[i].r] * .3 / 10) * 10 : SG.MAXT[S.o[i].r]; };
SG.skills = function (i) { var r = S.o[i].r; return SG.P[i].sk.filter(function (x) { return x[1] <= r; }).map(function (x) { return x[0]; }); };
SG.canUse = function (n, t) { return !!(SG.SK[n].t & (1 << t)); };
SG.age = function (i) { return SG.year() - SG.bornY(i); };
SG.bestType = function (i, rich) { var b = 0, bv = -9; [0, 1, 2, 3].forEach(function (t) { var v = SG.taptI(i, t) + [.35, .3, 0, rich === false ? -1 : .2][t]; if (SG.skills(i).some(function (n) { return SG.SK[n].t < 31 && SG.canUse(n, t) && !SG.canUse(n, (t + 1) % 4); })) v += .5; if (v > bv) { bv = v; b = t; } }); return b; };
SG.power1 = function (i) { return SG.stat(i, 0) * .45 + SG.stat(i, 1) * .4 + SG.stat(i, 2) * .15; };
SG.total5 = function (i) { return SG.sum([0, 1, 2, 3, 4].map(function (k) { return SG.stat(i, k); })); };

// ---- 時 ----
SG.year = function () { return SG.START + Math.floor(S.t / 6); };
SG.term = function () { return S.t % 6; };
SG.date = function () { return SG.year() + '年 ' + SG.TERMS[SG.term()]; };

// ---- 家と国 ----
SG.own = function (f) { return S.c.reduce(function (a, c, i) { if (c.own === f) a.push(i); return a; }, []); };
// 国の数は本城で数える。size は支城も実入りの割合で足した、家の大きさ
SG.kuni = function (f) { var n = 0; for (var i = 0; i < 17; i++) if (S.c[i].own === f) n++; return n; };
SG.size = function (f) { return SG.sum(SG.own(f).map(function (c) { return SG.C[c].w; })); };
SG.alive = function (f) { return S.c.some(function (c) { return c.own === f; }); };
SG.clans = function () { return SG.F.map(function (f) { return f.i; }).filter(SG.alive); };
SG.house = function (f) { return f < 0 ? '在野' : SG.F[f].n; };
SG.leader = function (f) { return S.f[f].L; };
SG.men = function (f) { return S.o.reduce(function (a, o, i) { if (o.st === 1 && o.f === f) a.push(i); return a; }, []); };
SG.armies = function (f) { return S.armies.filter(function (a) { return a.f === f; }); };
SG.army = function (id) { return S.armies.find(function (a) { return a.id === id; }); };
SG.at = function (c, f) { return S.armies.filter(function (a) { return a.loc === c && (f === undefined || a.f === f); }); };
SG.room = function (c, f) { return SG.at(c, f).length < SG.C[c].cap; };
SG.inArmy = function (i) { return S.armies.find(function (a) { return a.guest === i || a.u.some(function (u) { return u.o === i; }); }); };
SG.hurt = function (i) { return S.o[i].inj > S.t; };
SG.idle = function (f) { return SG.men(f).filter(function (i) { return !S.o[i].duty && !SG.hurt(i) && !SG.inArmy(i); }); };
SG.total = function (a) { return SG.sum(a.u.map(function (u) { return u.n; })); };
SG.apower = function (a) { return SG.sum(a.u.map(function (u) { return u.n * (.55 + SG.power1(u.o) / 90) * (u.t === 4 ? 2.4 : SG.TYPES[u.t].a * .5 + .5); })); };
SG.cpower = function (f) { return SG.sum(SG.armies(f).map(SG.total)); };
SG.key = function (a, b) { return a < b ? a + ':' + b : b + ':' + a; };
SG.rel = function (a, b) { return a === b ? 100 : S.rel[SG.key(a, b)]; };
SG.setRel = function (a, b, v) { if (a !== b && a >= 0 && b >= 0) S.rel[SG.key(a, b)] = SG.clamp(Math.round(v), 0, 100); };
SG.addRel = function (a, b, d) { if (a !== b && a >= 0 && b >= 0) SG.setRel(a, b, SG.rel(a, b) + d); };
SG.lord = function (f) { return S.f[f].lord == null ? -1 : S.f[f].lord; };
SG.vassals = function (f) { return SG.clans().filter(function (v) { return SG.lord(v) === f; }); };
SG.camp = function (f) { return SG.lord(f) >= 0 ? SG.lord(f) : f; }; // 従属先とひとまとめに見る
SG.ally = function (a, b) { return a !== b && (SG.camp(a) === SG.camp(b) || (S.ally[SG.key(a, b)] || 0) > S.t); };
SG.allyLeft = function (a, b) { return Math.max(0, (S.ally[SG.key(a, b)] || 0) - S.t); };
SG.foes = function (f, g) { return f !== g && !SG.ally(f, g); };
SG.front = function (f) { return SG.own(f).filter(function (c) { return SG.C[c].nb.some(function (n) { return SG.foes(f, S.c[n].own); }); }); };
SG.nbF = function (f) { var r = []; SG.own(f).forEach(function (c) { SG.C[c].nb.forEach(function (n) { var g = S.c[n].own; if (g !== f && r.indexOf(g) < 0) r.push(g); }); }); return r; };
SG.trait = function (f, id) { return id.split(' ').indexOf(SG.F[f].id) >= 0; };
SG.RANKS = [[1, '大名'], [2, '有力大名'], [4, '太守'], [7, '探題'], [10, '管領'], [13, '天下人目前']];
SG.rankI = function (f) { var n = SG.kuni(f), r = 0; SG.RANKS.forEach(function (x, i) { if (n >= x[0]) r = i; }); return r; };
SG.apmax = function (f) { return Math.min(7, 3 + Math.floor((SG.size(f) + .3) / 2.5)); };
SG.ARMYMAX = 20;
SG.maxArmies = function (f) { if (SG.mine(f)) return Math.min(SG.ARMYMAX, 1 + SG.own(f).length); /* 自分の家は、城を1つ取るごとに1つ増える */ var n = SG.own(f).length, d = SG.drive(f); return Math.min(Math.round(13 + d * (SG.GROW.cap - 13)), 2 + Math.ceil(n * (.47 + d * SG.GROW.army))); }; // 城の数ほどは増えない。守りは必ずどこかが薄くなる
SG.fullMsg = function (f) { return SG.maxArmies(f) >= SG.ARMYMAX ? '軍団は' + SG.ARMYMAX + 'が上限です。これより多くは持てません' : '軍団の数は上限です。城を1つ取るごとに、1つ増えます'; };

// ---- お金 ----
SG.income = function (f) {
  var com = 0, rice = 0;
  SG.own(f).forEach(function (i) { var c = S.c[i], w = SG.C[i].w; com += w * Math.pow(c.com, .6) * (11 + c.loyal * .138); rice += w * Math.pow(c.rice, .6) * (56 + c.loyal * .69); });
  if (SG.trait(f, 'imagawa asakura kitabatake')) com *= 1.18;
  return { com: Math.round(com), rice: Math.round(rice) };
};
SG.eat = function (us) { return SG.sum(us.map(function (u) { return u.n * (u.t === 4 ? 3 : u.t === 1 || u.t === 3 ? 1.3 : 1); })); }; // 40で1貫
SG.LANDX = 200; // 5か国をこえた分の、領地の費えの上のせ。大きな家ほど銭が余りすぎないように。小さいうちは変わらない
SG.upkeep = function (f) {
  var tr = SG.sum(SG.armies(f).map(function (a) { return SG.eat(a.u); }));
  var n = SG.size(f); return { army: Math.round(tr / 40), land: Math.round(70 * Math.pow(Math.max(0, n - 1), 1.72) + SG.LANDX * Math.pow(Math.max(0, n - 5), 1.2)), staff: Math.round(SG.sum(SG.men(f).map(function (i) { return .5 + S.o[i].r * .45; }))) };
};
SG.nextIncome = function (f) { // この期の終わりに入る銭
  var inc = SG.income(f), up = SG.upkeep(f), q = SG.term();
  return { com: inc.com, rice: q === 3 ? inc.rice : q === 0 ? Math.round(inc.rice * .5) : 0, out: up.army + up.staff + up.land };
};
// 期の終わりに実際に入る銭と、払う銭。q: 0〜5の期
SG.earn = function (f, q) {
  var i = SG.income(f), up = SG.upkeep(f), m = SG.mine(f), k = m ? SG.dk('inc') : S.diff === 'hard' ? 1 : S.diff === 'easy' ? .92 : 1, rice = q === 3 ? i.rice : q === 0 ? Math.round(i.rice * .5) : 0;
  var inc = Math.round((i.com + rice) * k * (m ? 1 : 1 + Math.min(.2, Math.max(0, SG.realm(S.p) - 4) * .05))), L = SG.lord(f), tri = L >= 0 ? Math.round(inc * .22) : 0; // tri: 従属先へ納めるぶん
  return { com: Math.round(i.com * k), rice: Math.round(rice * k), inc: inc - tri, tri: tri, lord: L, out: up.army + up.staff + up.land, up: up };
};
SG.gifts = function (f, q) { return SG.sum(SG.vassals(f).map(function (v) { return SG.earn(v, q).tri; })); }; // 従属の家からの貢ぎもの。支払いのあとに届く
// 軍団を保つのに、いま手もとに要る銭。now: この期の終わりに払う分 / min: 次に年貢が入るまで払い続ける分。up: 1期の支払いがこれだけ増えるとして
SG.keep = function (f, up) {
  var run = 0, r = { now: 0, min: 0, n: 0 }, q = SG.term();
  for (var n = 0; n < 6; n++, q = (q + 1) % 6) { var x = SG.earn(f, q), out = x.out + (up || 0), need = Math.max(0, Math.ceil(out - x.inc - run)); if (!n) r.now = need; r.min = Math.max(r.min, need); r.n = n + 1; if (x.rice && n) break; run += x.inc - out + SG.gifts(f, q); }
  return r;
};
// あと cost 貫使い、支払いが up 貫増えたら、期の終わりに散る軍団の数(periodEnd と同じ数え方)
SG.scatter = function (f, cost, up) { var x = SG.earn(f, SG.term()), g = S.f[f].gold - cost + x.inc, pay = x.out + (up || 0), n = 0; SG.armies(f).map(SG.total).sort(function (a, b) { return a - b; }).some(function (t) { if (g >= pay) return true; n++; pay -= Math.round(t / 40); }); return n; };
SG.tcost = function (f, t, guestKind) {
  var c = SG.TYPES[t].cost;
  if (SG.trait(f, 'oda miyoshi') && (t === 0 || t === 3)) c *= .85;
  if (SG.trait(f, 'honganji') && t === 0) c *= .75;
  if (SG.trait(f, 'takeda') && t === 1) c *= .9;
  return c * (guestKind === '商' ? .8 : 1) / 100;
};

// ---- 記録と知らせ ----
SG.log = function (m, k) { S.log.unshift({ t: S.t, m: m, k: k || '' }); if (S.log.length > 160) S.log.length = 160; };
SG.chron = function (m) { S.chron.push([SG.date(), m]); };
SG.report = function (r) { if (r.o != null) r.nm = SG.name(r.o); S.reports.push(r); }; // nm: 出すまでに代替わりしても、そのときの名で見せる // {title,o,text,good,big,opts:[{l,d,ev,k}]}
SG.mine = function (f) { return f === S.p; };

// ---- 新しいゲーム ----
SG.DIFF = { easy: { n: 'やさしい', d: '敵はのんびりしていて、受ける損害も少なめ。はじめての方に', dmg: .6, inc: 1.25, dip: 1.2, ai: .85, gold: 2600 }, normal: { n: 'ふつう', d: '敵は危ない城を助け、取られた城を取り返しに来ます', dmg: .78, inc: 1.2, dip: 1, ai: 1, gold: 1900 }, hard: { n: 'むずかしい', d: '敵は強気に攻め、空いた城を見のがしません。包囲網も組まれやすくなります', dmg: .9, inc: 1.12, dip: .9, ai: 1, gold: 1800 } };
SG.dk = function (k) { return SG.DIFF[S.diff][k]; };
SG.rank0 = function (p, y) { var a = y - p.b, top = Math.max(p.m[0], p.m[1], p.m[2]); return p.ty === '客' ? 5 : SG.clamp(Math.round((top - 56) / 7 + (a - 18) / 5.5), 1, 10); };
SG.newGame = function (p, diff, seed) {
  S = { v: SG.VER, rng: seed == null ? (Date.now() ^ (Math.random() * 1e9)) | 0 : seed | 0, p: p, diff: diff || 'normal', t: 0, ap: 0, seq: 1, over: null, auto: false,
    c: SG.C.map(function (c, i) { return SG.newCastle(i, SG.fid(c.own)); }),
    f: SG.F.map(function (f) { return { L: SG.byName[f.L], gold: 0, dead: false, lord: null }; }),
    o: SG.P.map(function (q) { return { f: -1, st: 0, r: SG.rank0(q, SG.START), x: 0, loc: 0, duty: false, inj: 0, ext: 0 }; }),
    armies: [], rel: {}, ally: {}, log: [], chron: [], reports: [], props: [], caps: [], flag: {}, ev: {}, seen: {}, dip: {}, net: null, stats: { win: 0, lose: 0, took: 0, hire: 0 }, goal: 0, opt: { auto: false } }; S.gid = S.rng; // gid: 同じ遊びの記録をまとめる印
  S.o.forEach(function (o, i) { o.x = SG.XP[o.r]; });
  for (var a = 0; a < 17; a++) for (var b = a + 1; b < 17; b++) S.rel[SG.key(a, b)] = 50;
  [['oda', 'imagawa', 15], ['oda', 'saito', 22], ['takeda', 'uesugi', 12], ['miyoshi', 'ashikaga', 25], ['miyoshi', 'tsutsui', 24], ['azai', 'asakura', 80], ['takeda', 'hojo', 68], ['takeda', 'imagawa', 70], ['hojo', 'imagawa', 72], ['honganji', 'asakura', 26], ['honganji', 'uesugi', 28], ['tokugawa', 'imagawa', 34], ['tokugawa', 'oda', 52], ['momochi', 'kitabatake', 36], ['azai', 'saito', 32], ['uesugi', 'hojo', 25], ['uesugi', 'hatakeyama', 64], ['ashikaga', 'azai', 62], ['anegakoji', 'takeda', 45]].forEach(function (x) { SG.setRel(SG.fid(x[0]), SG.fid(x[1]), x[2]); });
  [['azai', 'asakura', 30], ['takeda', 'hojo', 14], ['takeda', 'imagawa', 14], ['hojo', 'imagawa', 14]].forEach(function (x) { var a = SG.fid(x[0]), b = SG.fid(x[1]); S.ally[SG.key(a, b)] = a === p || b === p ? Math.min(6, x[2]) : x[2]; }); // 自分の家の同盟は1年で見直しになる。攻める相手がいないままにならないように
  SG.F.forEach(function (F, f) { var o = S.o[S.f[f].L]; o.st = 1; o.f = f; }); // 幼い当主も、はじめから家を率いる
  SG.appear(true);
  SG.F.forEach(function (F, f) {
    S.f[f].gold = f === p ? SG.dk('gold') : 1500;
    var men = SG.men(f).filter(function (i) { return SG.P[i].ty === '武'; }).sort(function (a, b) { return SG.power1(b) - SG.power1(a); });
    var L = SG.leader(f), n = men.length >= 11 ? 2 : 1, home = SG.own(f)[0];
    for (var k = 0; k < n; k++) {
      var at = k ? SG.outpost(f) : home, free = men.filter(function (i) { return i !== L && !SG.inArmy(i); }), lead = k === 0 ? L : free.find(function (i) { return SG.P[i].seat === SG.C[at].m; }), us = [lead == null ? lead = free[0] : lead]; // 支城は、城主がいればその者が率いる
      men.forEach(function (i) { if (us.length < (k ? 3 : 4) && i !== L && us.indexOf(i) < 0 && !SG.inArmy(i) && (!SG.P[i].seat || SG.P[i].seat === SG.C[at].m)) us.push(i); });
      S.armies.push({ id: S.seq++, f: f, loc: at, order: null, used: false, guest: null, u: SG.fixRows(us.map(function (i) { var t = SG.bestType(i, F.start > 1.1); return { o: i, t: t, n: Math.min(SG.maxT(i, t), Math.round(SG.maxT(i, t) * F.start * .8 / 10) * 10) }; })) });
    }
  });
  if (diff === 'hard') S.f.forEach(function (F, f) { if (f !== p) SG.men(f).forEach(function (i) { S.o[i].r = Math.min(20, S.o[i].r + 1); S.o[i].x = SG.XP[S.o[i].r]; }); });
  S.ap = SG.apmax(p);
  SG.chron(SG.name(SG.leader(p)) + '、乱世に立つ。');
  return S;
};
// 国境に立ち、まだ軍団のいない自分の城。なければ本城
SG.outpost = function (f) { var own = SG.own(f), fr = SG.front(f); function v(c) { return (fr.indexOf(c) >= 0 ? 2 : 0) - SG.at(c, f).length * 3 + SG.C[c].nb.filter(function (n) { return SG.foes(f, S.c[n].own); }).length * .5; } return own.filter(function (c) { return SG.room(c, f); }).sort(function (a, b) { return v(b) - v(a); })[0]; };
SG.newCastle = function (i, own, k) { var c = SG.C[i]; k = k || { rice: 0, com: 0, fort: 0 }; function v(n) { return Math.round(c[n][0] + (c[n][1] - c[n][0]) * k[n]); } return { own: own, rice: v('rice'), com: v('com'), fort: v('fort'), fortMax: c.fort[1], loyal: c.loyal, water: c.water, hei: c.hei, took: -9 }; };
// 国単位だったころ(第3版)の記録と、人物や城が少なかったころの記録を引き継ぐ
SG.upgrade = function (x) {
  if (!x || !Array.isArray(x.o) || !Array.isArray(x.c)) return x;
  if (x.v === 3) { SG.fill(x); x.goal = Math.min(x.goal, 3); x.v = 4; } else if (x.v === SG.VER) SG.fill(x); return x;
};
// 記録を残したあとの版で増えた城と人物を、記録のほうに足す。城も人物も、名簿のうしろに足していくのが決まり(番号は変えない)
SG.fill = function (x) {
  for (var i = x.c.length; i < SG.C.length; i++) { // 増えた城は、その国の本城の持ちぬしのもの。育ちぐあいも本城にならう
    var h = x.c[SG.C[i].p], H = SG.C[SG.C[i].p], k = {}; ['rice', 'com', 'fort'].forEach(function (n) { k[n] = SG.clamp((h[n] - H[n][0]) / (H[n][1] - H[n][0]), 0, 1); });
    x.c[i] = SG.newCastle(i, h.own, k); ['loyal', 'water', 'hei', 'took'].forEach(function (n) { if (h[n] != null) x.c[i][n] = h[n]; });
  }
  var y = SG.START + Math.floor(x.t / 6); // 増えた人物は、いまの家の持ちぬしに合わせて世に出す
  for (i = x.o.length; i < SG.P.length; i++) { var q = SG.P[i], o = { f: -1, st: 0, r: SG.rank0(q, y), x: 0, loc: q.at ? q.at - 1 : i % 17, duty: false, inj: 0, ext: 0 }; o.x = SG.XP[o.r]; if (y > q.d + 2) o.st = 3; else if (y >= q.appear) { if (q.fac >= 0 && x.f[q.fac] && !x.f[q.fac].dead) { o.st = 1; o.f = q.fac; } else o.st = 2; } x.o.push(o); }
  return x;
};
// その年に元服する者、世に出る者
SG.appear = function (first) {
  var y = SG.year(), come = [];
  SG.P.forEach(function (q, i) {
    var o = S.o[i]; if (o.st !== 0 || y < q.appear) return;
    if (y > q.d + 2) { o.st = 3; return; }
    if (q.fac >= 0 && SG.alive(q.fac) && !S.f[q.fac].dead) {
      o.st = 1; o.f = q.fac;
      if (!first && q.fac === S.p) come.push(i);
    } else { o.st = 2; o.f = -1; o.loc = q.at ? q.at - 1 : SG.ri(0, 16); }
  });
  var kids = SG.heirsUp(); if (kids.length) SG.report({ title: '代替わり', o: kids[0], good: true, text: SG.name(kids[0]) + 'にございます。\n父・' + S.o[kids[0]].pa + 'に代わり、\nこれよりは殿のお役に立ってみせまする。', note: kids.length > 1 ? 'この年は' + kids.slice(1).map(function (i) { return SG.name(i) + '(' + S.o[i].pa + 'の子)'; }).join('、') + 'も家中に加わりました。' : '' });
  if (come.length) SG.report({ title: '元服', o: come[0], good: true, text: SG.P[come[0]].ty === '客' ? SG.name(come[0]) + 'が家中に加わりました。' : SG.name(come[0]) + '、元服いたしました。\nこれよりは、殿のお役に立ってみせまする。', note: come.length > 1 ? 'この年は' + come.slice(1).map(SG.name).join('、') + 'も家中に加わりました。' : '' });
};
// 功を積む。階級が上がったら S.ups に控えておき、期の終わりに1枚の札で知らせる
SG.grade = function (i) { return { r: S.o[i].r, s: [0, 1, 2, 3, 4].map(function (k) { return SG.stat(i, k); }), a: SG.APT.map(function (_, k) { return SG.apt(i, k); }), sk: SG.skills(i) }; };
SG.gainXp = function (i, x) {
  var o = S.o[i]; if (!o || o.st !== 1) return 0;
  var r0 = o.r, was = o.f === S.p ? SG.grade(i) : null;
  o.x += Math.round(x);
  while (o.r < 20 && o.x >= SG.XP[o.r + 1]) o.r++;
  if (o.r > r0 && was) { S.ups = S.ups || {}; if (!S.ups[i]) S.ups[i] = was; } // 同じ期に何度上がっても、はじめの姿から数える
  return o.r - r0;
};
SG.tellUps = function () {
  var u = S.ups || {}, l = Object.keys(u).map(Number).filter(function (i) { return S.o[i].st === 1 && S.o[i].f === S.p && S.o[i].r > u[i].r; }).map(function (i) {
    var a = u[i], b = SG.grade(i); return { o: i, r0: a.r, r: b.r, s0: a.s, s1: b.s, m0: SG.MAXT[a.r], m1: SG.MAXT[b.r], apt: SG.APT.map(function (n, k) { return [n, a.a[k], b.a[k]]; }).filter(function (z) { return z[2] > z[1]; }), sk: b.sk.filter(function (n) { return a.sk.indexOf(n) < 0; }) };
  }).sort(function (a, b) { return b.r - a.r; });
  S.ups = {}; if (l.length) S.reports.push({ kind: 'rank', l: l });
};
