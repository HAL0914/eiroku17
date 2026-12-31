// 野戦。1〜4隊どうしが、前衛と後衛に分かれて最大10合。相手の気配と動く順を見て命令を出し、まとめて動く。
// 動く順: 入れ替え → 守る・構えの技 → 先手の技 → 残りは「統率と士気」の高い順(SG.fbOrd。画面にも出す)
// 隊列: 後衛に立てるのは、大将と、飛び道具(弓・鉄砲・大筒)の隊だけ。どちらも前衛に立ってもよく、全員が前衛でもよい
// 全員が後衛にはなれない。始めは1隊以上が前衛に立ち、途中で前衛が尽きたら、残りの隊が前へ出る
// 前衛が1隊でも残っているあいだ、その側の後衛には飛び道具しか届かない。足軽と騎馬の大将も、後衛にいるあいだは攻められない(SG.canHit)
var SG = typeof SG !== 'undefined' ? SG : {};
SG.MAXR = 10; SG.WX = { fine: '晴れ', rain: '雨', fog: '霧', wind: '風' };
SG.WXT = { fine: '', rain: '鉄砲・大筒は半減、火は燃えない。計略が少しかかりやすい', fog: '遠くからの攻めが外れやすい。計略がかかりやすい', wind: '弓は少し弱まり、火は強く燃える' };
SG.fbNew = function (A, D, o) {
  o = o || {}; var q = SG.term(), r = SG.rand(), wx = o.wx || (r < (q === 1 || q === 3 ? .3 : .14) ? 'rain' : r < .42 && (q === 4 || q === 0) ? 'fog' : r > .88 ? 'wind' : 'fine');
  var B = { A: A.id, D: D.id, f: [A.f, D.f], r: 0, wx: wx, u: [], over: null, g: [SG.guestKind(A), SG.guestKind(D)], gi: [A.guest, D.guest], land: o.land, cap: SG.F.map(function (f) { return f.id; }) };
  [A, D].forEach(function (a, s) {
    a.u.forEach(function (u, k) {
      var tr = SG.F[a.f].id, mor = 68 + (a.tired ? -8 : 0) + (SG.trait(a.f, 'uesugi azai') ? 8 : 0) + (B.g[s] === '姫' ? 12 : 0) + (s ? S.c[o.land == null ? a.loc : o.land].hei * .08 : 0) + SG.stat(a.u[0].o, 4) * .06;
      var tpm = Math.round(95 + SG.stat(u.o, 2) * .55 + SG.apt(u.o, 4) * 8 + S.o[u.o].r * 2.5);
      B.u.push({ i: B.u.length, s: s, k: k, row: 0, o: u.o, t: u.t, n: u.n, n0: u.n, m: Math.round(Math.min(100, mor)), tp: Math.round(a.tired && u.tp != null ? Math.min(tpm, u.tp + tpm * .15) : tpm * .68), tpm: tpm, lead: k === 0, out: 0, atk: [], def: [], z: {}, tr: tr, dealt: 0, kills: 0 });
    });
  });
  B.fix = !!o.wx; B.nx = SG.wxNext(B); B.cnt = [{}, {}];
  [A, D].forEach(function (a, s) { SG.fbRows(B, s, SG.mine(a.f) ? a.u.map(function (u) { return u.row; }) : null); }); // 自分の軍団は、組んだときの並びのまま
  return B;
};
SG.wxNext = function (B) { if (B.fix || SG.chance(.72)) return B.wx; return B.wx !== 'fine' ? 'fine' : SG.pick(['rain', 'rain', 'fog', 'wind']); }; // 次の合の空
// ---- 前衛と後衛 ----
SG.far = function (u) { return !!SG.TYPES[u.t].back; };
SG.canBack = function (u, k) { return !k || SG.far(u); }; // k: 軍団の中の順。0 が大将
SG.rowsAuto = function (us) { // おすすめの並び。us: [{o, t}]。飛び道具は後衛、ほかは大将も前衛。大将は傷つくと下がる(SG.fbAI)
  var r = us.map(function (u) { return SG.far(u) ? 1 : 0; });
  if (us.length && r.indexOf(0) < 0) { var b = us.map(function (u, i) { return { i: i, v: i ? SG.TYPES[u.t].d * 40 + SG.stat(u.o, 0) : -99 }; }).sort(function (a, b) { return b.v - a.v; })[0]; r[b.i] = 0; } // 前衛がいなければ、1隊を前へ
  return r;
};
SG.rowsOk = function (us) { return us.every(function (u, k) { return u.row === 0 || u.row === 1 && SG.canBack(u, k); }) && us.some(function (u) { return u.row === 0; }); };
SG.fixRows = function (us) { // 決まりに合わない所だけ直す
  if (!us.length || SG.rowsOk(us)) return us; var au = SG.rowsAuto(us); us.forEach(function (u, k) { if (u.row !== 0 && (u.row !== 1 || !SG.canBack(u, k))) u.row = au[k]; });
  if (!SG.rowsOk(us)) us.forEach(function (u, k) { u.row = au[k]; }); return us;
};
SG.fbRows = function (B, s, want) { SG.fixRows(B.u.filter(function (u) { return u.s === s; }).map(function (u, k) { u.row = want ? want[k] : null; return u; })); }; // 並びを入れる
SG.rowOf = function (B, s, r) { return SG.live(B, s).filter(function (u) { return u.row === r; }); };
SG.canMove = function (B, u) { return !u.out && (u.row || SG.canBack(u, u.k) && SG.rowOf(B, u.s, 0).length > 1); };
SG.safe = function (B, d) { return !!d.row && SG.frontOf(B, d.s).length > 0; }; // 前衛に守られているか
SG.canHit = function (B, u, d) { return SG.far(u) || !SG.safe(B, u) && !SG.safe(B, d); }; // u の刃や弾が d に届くか。計略は、だれからでも届く
SG.skHits = function (n) { return SG.SK[n].fx.some(function (f) { return /^(hit|first|flank|stun)$/.test(f[0]); }); }; // 敵1隊を討つ技か
SG.canAim = function (B, u, d, sk) { return !!d && !d.out && (sk && !SG.skHits(sk) || SG.canHit(B, u, d)); }; // sk: 技の名前。なければ、ふつうの攻め
// ---- 足並み ----
SG.JOIN = [1.2, 1.4]; // 同じ敵に続けて攻めかかったときの倍率。[一斉(同じ列どうし), 挟み撃ち(前と後ろから)]
// ---- 動く順 ----
SG.speed = function (B, u) { return (SG.stat(u.o, 0) * .6 + SG.stat(u.o, 1) * .15 + u.m * .55) * (.85 + SG.TYPES[u.t].sp * .15) - (B.r === 0 && B.g[1 - u.s] === '軍配' ? 40 : 0) - u.i * .01; };
SG.prio = function (c, s) { return c.k === 'mv' ? 4 : c.k === 'def' || (s && (s.pre || s.fx[0][0] === 'counter')) ? 3 : s && /first/.test(s.fx[0][0]) ? 2 : 1; };
SG.fbOrd = function (B, cmds) { return SG.live(B).map(function (u) { var c = cmds && cmds[u.i] || { k: 'atk' }; return { i: u.i, p: SG.prio(c, c.k === 'sk' ? SG.SK[c.sk] : null), v: SG.speed(B, u) }; }).sort(function (a, b) { return b.p - a.p || b.v - a.v; }).map(function (x) { return x.i; }); };
// ---- 気配を読む ----
SG.readP = function (B, s) { // s の側が相手を読む力
  function best(l) { return l.length ? Math.max.apply(null, l.map(function (u) { return SG.stat(u.o, 2); })) : 40; }
  var my = SG.live(B, s), f = SG.live(B, 1 - s).filter(function (u) { return u.lead; });
  return SG.clamp(.6 + (best(my) - best(f)) * .009 + (my.some(function (u) { return SG.P[u.o].role === '忍び'; }) ? .12 : 0) + (B.wx === 'fog' ? -.2 : 0) + (B.g[s] === '軍配' ? .15 : 0), .25, .95);
};
// 相手の命令を先に決め、どこまで読めるかも決める。2=技の名や狙いまで 1=動きだけ 0=どちらか2つ
SG.fbPlan = function (B, s) {
  B.foe = SG.fbAI(B, s); B.rd = {}; var p = SG.readP(B, 1 - s);
  SG.live(B, s).forEach(function (u) {
    var c = B.foe[u.i], k = c.k, lv = SG.chance(p * .7) ? 2 : SG.chance(p) || k === 'mv' ? 1 : 0, o = ['atk', 'def', 'sk'].filter(function (x) { return x !== k; }), w = SG.pick(o);
    B.rd[u.i] = { lv: lv, k: lv ? [k] : ['atk', 'def', 'sk'].filter(function (x) { return x === k || x === w; }) };
  });
  return B.foe;
};
SG.live = function (B, s) { return B.u.filter(function (u) { return !u.out && (s == null || u.s === s); }); };
SG.frontOf = function (B, s) { return SG.live(B, s).filter(function (u) { return !u.row; }); };
SG.snap = function (B) { return B.u.map(function (u) { return { n: Math.round(u.n), m: Math.round(u.m), tp: Math.round(u.tp), out: u.out, row: u.row, z: Object.keys(u.z).filter(function (k) { return u.z[k] > 0; }), a: SG.buff(u, 'atk'), d: SG.buff(u, 'def') }; }); };
SG.buff = function (u, k) { return SG.sum(u[k].map(function (x) { return x[0]; })); };
SG.addBuff = function (u, k, v, r) { u[k].push([v, r]); var same = u[k].filter(function (x) { return x[0] * v > 0; }); if (same.length > 3) u[k].splice(u[k].indexOf(same[0]), 1); };
SG.uAtk = function (u) { return SG.stat(u.o, 1) * .55 + SG.stat(u.o, 0) * .45 + SG.taptI(u.o, u.t) * 6; };
SG.uDef = function (u) { return SG.stat(u.o, 0) * .65 + SG.stat(u.o, 1) * .25 + SG.stat(u.o, 2) * .1 + SG.taptI(u.o, u.t) * 4; };
// 見こみの損害(乱数なし)。画面の予測にも使う
SG.DMG = .23; SG.BIG = 2.7; SG.LEADM = [1, 1.2, 1.6, 2.1]; // 大将の固さ。味方の隊が多く残っているほど固い
SG.dmg = function (B, u, d, m, far, pass) { // pass: 前衛の守りを抜く
  var T = SG.TYPES, x = SG.DMG * Math.pow(u.n, .86) * Math.pow(800, .14) * T[u.t].a / T[d.t].d * Math.pow((SG.uAtk(u) + 45) / (SG.uDef(d) + 45), 1.25) * m;
  x *= .62 + u.m / 170; x *= Math.max(.35, 1 + SG.buff(u, 'atk')); x /= Math.max(.4, 1 + SG.buff(d, 'def'));
  if (u.t === 4) x *= SG.BIG; // 大筒は少ない人数で大きく削る
  if (B.wx === 'rain' && u.t >= 3) x *= .5; if (B.wx === 'wind' && u.t === 2) x *= .85;
  if (u.tr === 'takeda' && u.t === 1) x *= 1.1; if (u.tr === 'saito' && u.t === 0) x *= 1.1; if (B.g[u.s] === '南蛮' && u.t >= 3) x *= 1.2;
  if (d.z.guard && !pass) x *= .5; if (d.z.iron) x *= .35;
  if (d.lead) { var n = SG.live(B, d.s).length - 1; x /= SG.LEADM[n] * (d.tr === 'tokugawa' ? 1.15 : 1); }
  if (SG.safe(B, d)) { if (!pass) x *= SG.shield(B, u, d); } else if (SG.far(d)) x *= 1.2; // 後衛は前衛に守られる。むき出しの弓や鉄砲はもろい
  var f = B.f[u.s], g = B.f[d.s]; if (SG.mine(g)) x *= SG.dk('dmg'); else if (SG.mine(f)) x /= Math.pow(SG.dk('dmg'), .6);
  return Math.min(d.n, SG.soft(d, x));
};
// 一撃で崩れないための頭打ち。1合に受ける損害は、はじめの兵の SG.SOFT[0] を超えたぶんが SG.SOFT[1] 倍になる。集中して攻めれば2〜3合で崩せる
SG.SOFT = [.26, .45];
SG.soft = function (d, x) { var room = Math.max(0, d.n0 * SG.SOFT[0] - (d.hr || 0)); return x <= room ? x : room + (x - room) * SG.SOFT[1]; };
SG.shield = function (B, u, d) { return SG.far(u) ? .6 : .45; }; // 前衛に守られた後衛への効き
SG.trick = function (B, u, d) { var c = .6 + (SG.stat(u.o, 2) - SG.stat(d.o, 2)) * .0085 + SG.apt(u.o, 4) * .035 + (B.wx === 'fog' ? .1 : B.wx === 'rain' ? .05 : 0) + (u.tr === 'momochi' ? .12 : 0) + (60 - d.m) * .002; return d.z.ward ? 0 : SG.clamp(c, .12, .95); };
// 狙いの付け替え: 囮 → 隠れ身 → 届かない相手なら、届く相手のうち兵の少ない隊へ。free: 計略で、だれにでも届く
SG.aim = function (B, u, tg, flank, free) {
  var l = SG.live(B, 1 - u.s).filter(function (d) { return free || SG.canHit(B, u, d); }); if (!l.length) return null; var t = B.u[tg];
  if (l.indexOf(t) < 0) t = l.slice().sort(function (a, b) { return a.n - b.n; })[0];
  if (flank) return t;
  var bait = l.find(function (x) { return x.z.taunt; }); if (bait) return bait;
  if (t.z.hide) { var v = l.filter(function (x) { return !x.z.hide; }); if (v.length) t = SG.pick(v); }
  return t;
};
SG.uskills = function (B, u) { return SG.skills(u.o).filter(function (n) { return SG.canUse(n, u.t); }); };
SG.skTarget = function (n) { var s = SG.SK[n]; if (s.ally) return 'ally'; var k = s.fx[0][0]; return /^all|^mp|^iron|^taunt|^counter/.test(k) ? null : 'foe'; };
SG.mor = function (B, u, v) { if (u.out) return; u.m = SG.clamp(u.m + v, 0, 100); };
SG.ALLM = [0, 1.35, 1.12, 1, .92]; // 全隊への攻め。届く隊が少ないほど、1隊への効きが強い
SG.fbRound = function (B, cmds) {
  if (B.over) return []; var ord = SG.fbOrd(B, cmds), ev = [], by = {}; B.r++; B.u.forEach(function (u) { u.hr = 0; }); function cnt(s, k) { B.cnt[s][k] = (B.cnt[s][k] || 0) + 1; }
  function E(o) { o.snap = SG.snap(B); ev.push(o); return o; }
  function check() {
    if (B.over) return true;
    [0, 1].forEach(function (s) { if (B.over) return; var L = B.u.find(function (u) { return u.s === s && u.lead; }); if (L.out) { B.over = { w: 1 - s, why: 'lead' }; } });
    return !!B.over;
  }
  function hit(u, d, m, o) {
    o = o || {}; var res = { d: d.i, n: 0 };
    if (d.out) return null;
    if ((u.z.fog && SG.chance(.45)) || (B.wx === 'fog' && SG.TYPES[u.t].back && SG.chance(.2))) { res.miss = 1; return res; }
    if (!o.ctr && u.s !== d.s) { // 同じ敵に続けて攻めかかる: 前と後ろからなら挟み撃ち、同じ列どうしなら一斉
      var w = SG.far(u) ? 'f' : 'n', h = by[d.i] = by[d.i] || {}, ot = w === 'f' ? 'n' : 'f'; if (h[ot]) { m *= SG.JOIN[1]; res.join = '挟み撃ち'; } else if (h[w]) { m *= SG.JOIN[0]; res.join = w === 'f' ? '一斉射撃' : '一斉突撃'; } if (res.join) cnt(u.s, 'join'); h[w] = 1;
    }
    var x = SG.dmg(B, u, d, m, o.sk, o.pass) * SG.rf(.93, 1.07); if (SG.chance(.05)) { x *= 1.4; res.crit = 1; }
    x = Math.min(d.n, Math.round(x)); d.n -= x; d.hr = (d.hr || 0) + x; u.dealt += x; res.n = x;
    SG.mor(B, d, -(x / d.n0) * 42 - (res.crit ? 4 : 0)); SG.mor(B, u, 1.5);
    fall(d, u, res); return res;
  }
  function fall(d, u, res) {
    if (d.out) return;
    if (d.n < d.n0 * .06 || d.n < 25) { d.n = 0; d.out = 1; } else if (d.m <= 0) d.out = 2; else return;
    if (res) res.out = d.out; if (u) u.kills++;
    SG.live(B, d.s).forEach(function (a) { SG.mor(B, a, d.lead ? -30 : -9); }); SG.live(B, 1 - d.s).forEach(function (a) { SG.mor(B, a, 8); });
  }
  // 客の働き
  [0, 1].forEach(function (s) {
    var g = B.g[s], l = SG.live(B, s); if (!g) return;
    if (g === '僧' && SG.chance(.38)) { l.forEach(function (u) { SG.mor(B, u, 9); delete u.z.conf; }); E({ k: 'guest', s: s, g: g, i: B.gi[s], tx: '念仏の声に、味方の士気が上がる' }); }
    if (g === '医' && SG.chance(.38)) { l.forEach(function (u) { u.n = Math.min(u.n0, Math.round(u.n + (u.n0 - u.n) * .18)); }); E({ k: 'guest', s: s, g: g, i: B.gi[s], tx: '手当てを受けた兵が、陣に戻る' }); }
  });
  var acts = SG.live(B).map(function (u) {
    var c = cmds[u.i] || { k: 'atk' }; if (c.k === 'sk' && (u.z.seal || u.tp < SG.SK[c.sk].c || SG.uskills(B, u).indexOf(c.sk) < 0)) c = { k: 'atk', tg: c.tg };
    var s = c.k === 'sk' ? SG.SK[c.sk] : null;
    return { u: u, c: c, s: s, pr: SG.prio(c, s), sp: -ord.indexOf(u.i) };
  }).sort(function (a, b) { return b.pr - a.pr || b.sp - a.sp; });
  acts.forEach(function (a) {
    var u = a.u, c = a.c, s = a.s; if (u.out || check()) return; a.done = 1;
    if (u.z.stun) { delete u.z.stun; E({ k: 'skip', u: u.i, tx: '動けない', lost: c.k === 'sk' ? c.sk : null }); return; }
    if (u.z.pup) { var mates = SG.live(B, u.s).filter(function (x) { return x !== u; }); if (mates.length) { var h = hit(u, SG.pick(mates), .8); E({ k: 'atk', u: u.i, tag: '同士討ち', hits: [h] }); return; } }
    if (u.z.conf && c.k !== 'def' && SG.chance(.6)) { E({ k: 'skip', u: u.i, tx: '混乱している' }); return; }
    if (c.k === 'mv') { if (!SG.canMove(B, u)) return; u.row = 1 - u.row; E({ k: 'mv', u: u.i, row: u.row }); return; }
    if (c.k === 'def') { u.z.guard = 1; u.tp = Math.min(u.tpm, u.tp + 20); SG.mor(B, u, 4); E({ k: 'def', u: u.i }); return; }
    if (c.k !== 'sk') { var d = SG.aim(B, u, c.tg); if (!d) return; var r = [hit(u, d, 1)], cn = null; u.tp = Math.min(u.tpm, u.tp + 8);
      if (d.z.ctr && !d.out && !SG.far(u)) { cn = hit(d, u, d.z.ctr, { ctr: 1 }); cnt(d.s, 'ctr'); } E({ k: 'atk', u: u.i, tg: c.tg, hits: r, ctr: cn }); return; }
    // 技
    u.tp -= s.c; var hits = [], foe = SG.live(B, 1 - u.s), fr = SG.live(B, u.s), tg = s.ally ? (B.u[c.tg] && B.u[c.tg].s === u.s && !B.u[c.tg].out ? B.u[c.tg] : u) : null, notes = [], main = s.ally ? tg : null, cn2 = null, free = !SG.skHits(c.sk), reach = foe.filter(function (d) { return SG.canHit(B, u, d); });
    function aimed(fl) { if (!main || main.out) main = SG.aim(B, u, c.tg, fl, free); return main; }
    function tr(d, key, r, word) { var ok = SG.chance(SG.trick(B, u, d) + (key === 'stun' ? .2 : 0)); if (ok && key === 'stun' && acts.some(function (a) { return a.u === d && !a.done && a.s; })) cnt(u.s, 'stop'); if (ok) { d.z[key] = Math.max(d.z[key] || 0, SG.clamp(r + (SG.stat(d.o, 2) < 50 ? 1 : 0), 1, 4)); } notes.push([d.i, ok ? word : '見破った', ok]); return ok; }
    function deb(d, key, v, word, r) { var ok = SG.chance(SG.trick(B, u, d) + .15); if (ok) SG.addBuff(d, key, -v, r || 3); notes.push([d.i, ok ? word : '効かない', ok]); }
    s.fx.forEach(function (f) {
      var k = f[0], v = f[1], d;
      if (k === 'hit' || k === 'first') { d = aimed(); if (d) { hits.push(hit(u, d, v, { sk: 1 })); if (d.z.ctr && !d.out && !SG.far(u)) { cn2 = hit(d, u, d.z.ctr, { ctr: 1 }); cnt(d.s, 'ctr'); } } }
      else if (k === 'flank') { d = aimed(true); if (d) { var g0 = d.z.guard, i0 = d.z.iron; delete d.z.guard; delete d.z.iron; hits.push(hit(u, d, v, { sk: 1, pass: 1 })); } }
      else if (k === 'stun') { d = aimed(); if (d) { hits.push(hit(u, d, v, { sk: 1 })); if (!d.out) tr(d, 'stun', 1, '足止め'); d.z.stun = d.z.stun ? 1 : 0; } }
      else if (k === 'stun1') { d = main; if (d && !d.out) { d.z.stun = 1; notes.push([d.i, '足止め', true]); } }
      else if (k === 'allhit' || k === 'allfirst') reach.forEach(function (d) { if (!d.out) hits.push(hit(u, d, v * SG.ALLM[reach.length], { sk: 1 })); });
      else if (k === 'strip') { d = main; if (d) { ['atk', 'def'].forEach(function (z) { d[z] = d[z].filter(function (x) { return x[0] < 0; }); }); ['guard', 'iron', 'taunt', 'ctr'].forEach(function (z) { delete d.z[z]; }); notes.push([d.i, '強化が消えた', true]); } }
      else if (k === 'burn') { d = aimed(); if (d && !d.out) { if (B.wx === 'rain') notes.push([d.i, '雨で燃えない', false]); else { d.z.burn = v; notes.push([d.i, '炎上', true]); } } }
      else if (k === 'allburn') foe.forEach(function (d) { if (!d.out && B.wx !== 'rain') { d.z.burn = v; notes.push([d.i, '炎上', true]); } });
      else if (k === 'counter') { u.z.ctr = v; u.z.guard = 1; notes.push([u.i, '反撃の構え', true]); }
      else if (k === 'iron') { u.z.iron = 1; notes.push([u.i, '鉄壁', true]); } else if (k === 'taunt') { u.z.taunt = 1; u.z.guard = 1; notes.push([u.i, '囮', true]); }
      else if (k === 'hide') { tg.z.hide = 2; notes.push([tg.i, '隠れた', true]); } else if (k === 'ward') { tg.z.ward = v; notes.push([tg.i, '計略よけ', true]); } else if (k === 'allward') fr.forEach(function (d) { d.z.ward = v; });
      else if (k === 'atk' || k === 'def') { SG.addBuff(tg, k, v, 5); notes.push([tg.i, k === 'atk' ? '攻め↑' : '守り↑', true]); }
      else if (k === 'allatk' || k === 'alldef') fr.forEach(function (d) { SG.addBuff(d, k.slice(3), v, 5); notes.push([d.i, k === 'allatk' ? '攻め↑' : '守り↑', true]); });
      else if (k === 'selfatk' || k === 'selfdef') { SG.addBuff(u, k.slice(4), v, 5); notes.push([u.i, k === 'selfatk' ? '攻め↑' : '守り↑', true]); }
      else if (k === 'up') { SG.mor(B, tg, v); notes.push([tg.i, '士気+' + v, true]); } else if (k === 'allup') fr.forEach(function (d) { SG.mor(B, d, v); notes.push([d.i, '士気+' + v, true]); });
      else if (k === 'cure') { if (tg.z.conf || tg.z.pup || tg.z.stun) cnt(u.s, 'cure'); ['conf', 'pup', 'stun', 'seal', 'fog', 'burn'].forEach(function (z) { delete tg.z[z]; }); ['atk', 'def'].forEach(function (z) { tg[z] = tg[z].filter(function (x) { return x[0] > 0; }); }); SG.mor(B, tg, 6); notes.push([tg.i, '立ち直った', true]); }
      else if (k === 'heal' || k === 'allheal') (k === 'heal' ? [tg] : fr).forEach(function (d) { var h = Math.round((d.n0 - d.n) * Math.min(.6, v * 1.7 + SG.stat(u.o, 3) * .0015)); d.n += h; notes.push([d.i, '兵+' + h, true]); });
      else if (k === 'mp') { u.tp = Math.min(u.tpm, u.tp + v); notes.push([u.i, '戦術値+' + v, true]); }
      else if (k === 'break' || k === 'weak') { d = aimed(); if (d && !d.out) deb(d, k === 'break' ? 'def' : 'atk', v, k === 'break' ? '守り↓' : '攻め↓'); }
      else if (k === 'allbreak' || k === 'allweak') foe.forEach(function (d) { if (!d.out) deb(d, k === 'allbreak' ? 'def' : 'atk', v, k === 'allbreak' ? '守り↓' : '攻め↓'); });
      else if (k === 'down' || k === 'alldown') (k === 'down' ? [aimed()] : foe).forEach(function (d) { if (d && !d.out) { SG.mor(B, d, -v); notes.push([d.i, '士気-' + v, true]); fall(d, u); } });
      else if (k === 'drain') { d = aimed(); if (d) { var q = Math.min(v, d.tp); d.tp -= q; notes.push([d.i, '戦術値-' + Math.round(q), true]); } }
      else if (k === 'fog' || k === 'seal' || k === 'conf' || k === 'pup') { d = aimed(true); if (d && !d.out) tr(d, k, v, { fog: '目くらまし', seal: '技封じ', conf: '混乱', pup: '寝返り' }[k]); }
      else if (/^all(conf|seal|fog)$/.test(k)) foe.forEach(function (d) { if (!d.out) tr(d, k.slice(3), v, { conf: '混乱', seal: '技封じ', fog: '目くらまし' }[k.slice(3)]); });
    });
    E({ k: 'sk', u: u.i, sk: c.sk, sig: s.u, q: s.q, hits: hits.filter(Boolean), notes: notes, ctr: cn2 });
  });
  check();
  if (!B.over) { // 合の終わり
    var bn = []; SG.live(B).forEach(function (u) { if (u.z.burn) { var x = Math.round(u.n * (B.wx === 'wind' ? .11 : .075)); u.n -= x; SG.mor(B, u, -3); var h = { d: u.i, n: x }; fall(u, null, h); bn.push(h); } });
    if (bn.length) E({ k: 'burn', hits: bn }); check();
  }
  B.u.forEach(function (u) {
    ['guard', 'iron', 'taunt', 'ctr'].forEach(function (k) { delete u.z[k]; });
    ['hide', 'ward', 'burn', 'fog', 'seal', 'conf', 'pup'].forEach(function (k) { if (u.z[k] && --u.z[k] <= 0) delete u.z[k]; });
    ['atk', 'def'].forEach(function (k) { u[k].forEach(function (x) { x[1]--; }); u[k] = u[k].filter(function (x) { return x[1] > 0; }); });
    if (!u.out) u.tp = Math.min(u.tpm, u.tp + 10 + SG.stat(u.o, 2) * .1);
  });
  if (!B.over) [0, 1].forEach(function (s) { if (SG.live(B, s).length && !SG.frontOf(B, s).length) { SG.live(B, s).forEach(function (u) { u.row = 0; }); E({ k: 'cave', s: s }); } }); // 全員が後衛にはなれない。前衛が尽きたら、残りの隊が前へ出る
  if (!B.over && B.r >= SG.MAXR) B.over = { w: 1, why: 'time' };
  B.u.forEach(function (u) { u.hr = 0; });
  B.foe = B.rd = null; if (!B.over && B.nx) { if (B.nx !== B.wx) { B.wx = B.nx; E({ k: 'wx', wx: B.wx }); } B.nx = SG.wxNext(B); }
  E({ k: 'end', over: B.over }); return ev;
};
SG.fbRetreat = function (B, s, all) { B.over = { w: 1 - s, why: 'retreat', all: !!all }; // all: うしろに控える味方の軍団も戦わない(SG.warBattleEnd)
  SG.live(B, s).forEach(function (u) { u.n = Math.round(u.n * .93); }); };
// 戦の頭脳。候補を採点して選ぶ。wis: 0(おおざっぱ)〜4(するどい)
SG.TASTE = { '猛将': [1.2, .8, 1], '騎将': [1.2, .7, 1], '守将': [.9, 1.7, 1], '大将': [1, 1.1, 1.1], '軍師': [.8, 1, 1.25], '奉行': [.8, 1.3, 1.15], '忍び': [.9, .9, 1.25], '弓取り': [1.1, .8, 1.05], '鉄砲頭': [1.1, .8, 1.05], '士卒': [1.1, 1.1, .9] }; // 役割ごとの癖 [攻める, 守る, 技]
SG.fbAI = function (B, s, wis, seen) { // seen: 読めている相手の命令 {隊: {lv, k, c}}
  var L = B.u.find(function (u) { return u.s === s && u.lead; }), cmds = {}, fr = SG.live(B, s), foe = SG.live(B, 1 - s), planned = {}, used = {}, mixed = {}, moved = 0, od = SG.fbOrd(B);
  if (wis == null) wis = SG.clamp(Math.floor((SG.stat(L.o, 2) - 35) / 13) + (SG.mine(B.f[s]) ? 1 : S.diff === 'easy' ? -1 : S.diff === 'hard' ? 1 : 0), 0, 4);
  var myT = SG.sum(fr.map(function (u) { return u.n; })), enT = SG.sum(foe.map(function (u) { return u.n; })), late = B.r >= SG.MAXR - 3;
  fr.forEach(function (u) {
    var c = [];
    var taste = SG.TASTE[SG.P[u.o].role] || [1, 1, 1], w = SG.far(u) ? 'f' : 'n';
    function dv(d, m, flank, far) {
      var x = SG.dmg(B, u, d, m, far, flank) * (d.z.hide && !flank ? .5 : 1), left = d.n - (planned[d.i] || 0), r = seen && seen[d.i]; if (mixed[d.i]) x *= SG.JOIN[mixed[d.i] !== w ? 1 : 0];
      if (r && r.lv && r.k[0] === 'def' && !flank) x *= .5;
      var v = Math.min(x, left) + (x >= left * .94 ? 160 + d.n * .25 : 0); if (d.lead) v *= SG.live(B, d.s).length <= 2 ? 1.6 : 1.12; if (!d.row && SG.frontOf(B, d.s).length === 1 && SG.rowOf(B, d.s, 1).length) v *= 1.2; if (left <= 0) v = 5; return v;
    }
    var inc = 0; foe.forEach(function (f) { if (!SG.canHit(B, f, u)) return; // この隊が受ける見こみ
      var r = seen && seen[f.i], pa = !r ? .6 : r.k.indexOf('def') < 0 && r.lv ? 1 : r.lv ? 0 : .5, tg = r && r.lv === 2 ? (r.c.k === 'atk' || r.c.k === 'sk' && SG.skTarget(r.c.sk) === 'foe' ? (r.c.tg === u.i ? 1 : 0) : 0) : 1 / fr.length; inc += SG.dmg(B, f, u, r && r.lv === 2 && r.c.sk ? 1.5 : 1.15) * pa * tg * .5;
    });
    foe.forEach(function (d) { if (SG.canHit(B, u, d)) c.push({ k: 'atk', tg: d.i, v: dv(d, 1) * taste[0], x: SG.dmg(B, u, d, 1) }); });
    c.push({ k: 'def', v: (inc * (u.z.conf ? 2 : 1.05) * (u.lead && u.n < u.n0 * .45 ? 1.6 : 1) + 14 + (1 - u.tp / u.tpm) * 45) * taste[1] + (s === 1 && late && myT > enT ? 100 : 0) });
    if (SG.canMove(B, u) && !moved) { var fN = SG.rowOf(B, s, 0).length;
      if (!u.row && u.n < u.n0 * (u.lead ? .55 : .38) && fN > 1) c.push({ k: 'mv', v: inc * 1.5 + u.n * .1 }); // 傷ついた前衛を下げる
    }
    if (!u.z.seal) SG.uskills(B, u).forEach(function (n) {
      var k = SG.SK[n]; if (k.c > u.tp) return; var tgs = k.ally ? fr : SG.skTarget(n) === 'foe' ? foe.filter(function (d) { return SG.canAim(B, u, d, n); }) : [null], rc = foe.filter(function (d) { return SG.canHit(B, u, d); });
      tgs.forEach(function (d) {
        var v = 0, dmg = 0;
        k.fx.forEach(function (f) {
          var e = f[0], x = f[1], avgE = enT / foe.length, avgM = myT / fr.length;
          if (e === 'hit' || e === 'first' || e === 'flank' || e === 'stun') { v += dv(d, x, e === 'flank', 1); dmg += SG.dmg(B, u, d, x, 1, e === 'flank'); if (e === 'first') v *= 1.05; if (e === 'stun') { var r = seen && seen[d.i], q = od.indexOf(u.i) < od.indexOf(d.i); v += d.z.stun || used['s' + d.i] ? 0 : (SG.trick(B, u, d) + .2) * d.n * (r && r.lv && q ? (r.k[0] === 'sk' ? (r.lv === 2 && SG.SK[r.c.sk].c > 80 ? .42 : .3) : r.k[0] === 'atk' ? .2 : .04) : .15); } }
          else if (/^all(hit|first)$/.test(e)) rc.forEach(function (t) { v += Math.min(t.n, SG.dmg(B, u, t, x * SG.ALLM[rc.length])); });
          else if (e === 'burn') v += B.wx === 'rain' || d.z.burn ? 0 : d.n * .17; else if (e === 'allburn') v += B.wx === 'rain' ? 0 : enT * .12;
          else if (e === 'break') v += d.lead || d.n > avgE ? enT && SG.buff(d, 'def') > -.4 ? d.n * .16 * SG.trick(B, u, d) : 0 : 20; else if (e === 'weak') v += SG.buff(d, 'atk') > -.4 ? d.n * .15 * SG.trick(B, u, d) : 0;
          else if (e === 'allbreak' || e === 'allweak') v += enT * .11; else if (e === 'down') v += d.m < x + 2 ? d.n * .6 : d.n * .07; else if (e === 'alldown') foe.forEach(function (t) { v += t.m <= x ? t.n * .6 : t.n * .07; });
          else if (e === 'conf') v += d.z.conf || used['c' + d.i] ? 0 : d.n * .19 * SG.trick(B, u, d); else if (e === 'pup') v += d.z.pup || foe.length < 2 ? 0 : d.n * .3 * x * SG.trick(B, u, d); else if (e === 'seal') v += d.z.seal ? 0 : d.n * .09 * SG.trick(B, u, d); else if (e === 'fog') v += d.z.fog ? 0 : d.n * .12 * SG.trick(B, u, d);
          else if (e === 'allconf') v += enT * .15; else if (e === 'allseal' || e === 'allfog') v += enT * .1; else if (e === 'drain') v += d.tp > 90 ? 45 : 5;
          else if (e === 'atk') v += SG.buff(d, 'atk') > .5 ? 0 : d.n * .26 * (B.r < 7 ? 1 : .4); else if (e === 'def') v += SG.buff(d, 'def') > .5 ? 0 : d.n * .13 * (d.lead ? 1.4 : 1); else if (e === 'allatk') v += SG.sum(fr.map(function (t) { return SG.buff(t, 'atk') > .5 ? 0 : t.n * .14; })); else if (e === 'alldef') v += SG.sum(fr.map(function (t) { return SG.buff(t, 'def') > .5 ? 0 : t.n * .12; }));
          else if (e === 'up') v += d.m < 40 ? d.n * .22 : d.m < 60 ? d.n * .08 : 0; else if (e === 'allup') v += SG.sum(fr.map(function (t) { return t.m < 45 ? t.n * .2 : t.m < 70 ? t.n * .07 : 0; })); else if (e === 'heal') v += (d.n0 - d.n) * Math.min(.6, x * 1.7 + .1) * (d.lead ? 1.2 : .9); else if (e === 'allheal') v += SG.sum(fr.map(function (t) { return (t.n0 - t.n) * Math.min(.6, x * 1.7 + .1); })) * .9;
          else if (e === 'cure') v += (d.z.conf || 0) || d.z.pup ? d.n * .22 : d.z.burn ? d.n * .06 : 0; else if (e === 'mp') v += u.tp < u.tpm * .3 ? 60 : 0; else if (e === 'counter') v += SG.frontOf(B, 1 - s).length * SG.dmg(B, u, foe[0], .8) * .35; else if (e === 'iron') v += u.lead && u.n < u.n0 * .45 ? 240 : 15; else if (e === 'taunt') v += !u.lead && u.n > u.n0 * .5 && L.n < L.n0 * .6 ? 190 : 20; else if (e === 'hide') v += d.n < d.n0 * .4 ? 130 : 5; else if (e === 'strip') v += SG.buff(d, 'atk') + SG.buff(d, 'def') > .3 ? 90 : 0; else if (e === 'allward' || e === 'ward') v += 25; else if (/^self/.test(e)) v += u.n * .1;
        });
        if (!dmg && !/hit|first/.test(k.fx[0][0]) && used[n]) v *= .4; // 同じ支えを重ねない
        c.push({ k: 'sk', sk: n, tg: d ? d.i : null, v: v * (k.c > 100 ? 1 : 1 - k.c / 900) * taste[2], x: dmg });
      });
    });
    c.forEach(function (x) { x.v *= 1 + SG.rf(-1, 1) * (.5 - wis * .11); }); c.sort(function (a, b) { return b.v - a.v; });
    var b = c[0]; cmds[u.i] = b; if (b.sk) { used[b.sk] = 1; if (/偽報/.test(b.sk)) used['c' + b.tg] = 1; if (/足止め/.test(b.sk)) used['s' + b.tg] = 1; } if (b.x && b.tg != null) { planned[b.tg] = (planned[b.tg] || 0) + b.x * .95; mixed[b.tg] = w; } if (b.k === 'mv') moved = 1;
  });
  return cmds;
};
SG.fbAuto = function (B, cb) { while (!B.over) { var c = Object.assign(SG.fbAI(B, 0), SG.fbAI(B, 1)), e = SG.fbRound(B, c); if (cb) cb(e); } return B; };
// 戦の後しまつ。負傷者の一部は戻る。功績を配る
SG.fbClose = function (B) {
  var r = { w: B.over.w, why: B.over.why, loss: [0, 0], xp: [] };
  [B.A, B.D].forEach(function (id, s) {
    var a = SG.army(id), win = B.over.w === s; if (!a) return;
    B.u.filter(function (u) { return u.s === s; }).forEach(function (u) {
      var raw = u.n0 - u.n, back = Math.round(raw * (win ? .42 : .2)), n = Math.round((u.n + back) / 10) * 10; if (u.out === 1 && !win) n = Math.round(n * .7);
      r.loss[s] += u.n0 - Math.min(u.n0, n); var au = a.u.find(function (x) { return x.o === u.o; }); if (au) { au.tp = Math.round(u.tp); } if (au) au.n = n < 30 ? 0 : Math.min(u.n0, n);
      var xp = Math.round((60 + u.dealt * .1 + u.kills * 45) * (win ? 1.35 : .8)); r.xp.push([u.o, xp, SG.gainXp(u.o, xp)]);
    });
    if (a.guest != null) SG.gainXp(a.guest, 60);
    a.tired = true; SG.sweep(a);
  });
  return r;
};
