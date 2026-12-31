// 城攻め。寄せ手は全軍で攻め方をひとつ、城方は守り方をひとつ選ぶ(軍団ごとには命じない)。3回のうちに城の守りか士気を0にすれば落ちる。
// 相手の気配(次に何をするか)がある程度見えるので、それに合う手を選ぶと効きが変わる(SG.SIEGE_X)。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.SIEGE_R = 3;
// 城の固さ。WALL は攻め手の効き目すべてに掛かる(小さいほど固い)。攻め手が城兵の THREE 倍いて、はじめて十分に効く
SG.WALL = .44; SG.THREE = 3;
SG.siegeEdge = function (z) { var q = SG.sum(z.a.map(SG.army).filter(Boolean).map(SG.apower)) / Math.max(600, SG.guard(z).p); return SG.clamp(Math.pow(q / SG.THREE, .5), .3, 1.15); };
SG.ORD = { ho: ['包囲', '兵糧を断ち、城兵の士気を下げる。損害は少ない'], go: ['強攻', '城壁に取りつき、城の守りを大きく削る。損害も大きい'], ran: ['乱取り', '城下を荒らして銭を奪う。民の心は離れる'], hou: ['砲撃', '大筒・鉄砲で、損害なく城の守りを削る'], hiki: ['撤退', '城攻めをやめて国へ帰る'] };
// 城方の手 → 寄せ手の手 → [城の守りへの効き, 士気への効き, 味方の損害, ひとこと]
SG.SIEGE_X = {
  gei: { go: [.65, .8, 1.6, '打って出た城兵と正面からぶつかった'], ho: [1.1, 2, .8, '打って出た城兵を囲んで討った', 1], ran: [1, .5, 3, '散らばったところを襲われた'], hou: [.7, .8, 0, '砲の列に斬りこまれた', 0, .04] },
  ko: { go: [.75, .8, 1.15, '鬨の声に押し返された'], ho: [1, .55, 1, '励まされた城兵は、囲まれても動じない'], ran: [1, 4, 1, '城下の煙を見て、城兵が浮き足立った', 1], hou: [1, 2.2, 1, '集まった城兵の頭上に撃ちこんだ', 1] },
  ho: { go: [1.6, 1, .85, '直しかけの石垣に取りついた', 1], ho: [1, 1.15, 1, ''], ran: [1, 1, 1, ''], hou: [1.45, 1, 1, '普請の足場ごと撃ちくずした', 1] },
  yaki: { go: [1.25, 1, 1, '煙にまぎれて石垣に取りついた', 1], ho: [1, .45, 1.3, '焼けた野で、寄せ手のほうが飢えた'], ran: [1, .3, 1, '奪うものが残っていない'], hou: [1, 1, 1, ''] }
};
SG.SIGN = { gei: '門の内で馬がいなないている', ko: '太鼓と鬨の声が聞こえる', ho: '石と材木を運ぶ音がする', yaki: '城下から人の姿が消えた' };
SG.ASIGN = { go: 'はしごと竹束を前へ運んでいる', ho: '柵を結い、陣を広げている', ran: '兵が城下へ散っていく', hou: '砲の口をこちらへ向けている', hiki: '荷をまとめている' };
SG.DORD = { gei: ['迎え撃ち', '強攻と乱取りに強い。包囲には囲まれて討たれる'], ko: ['励ます', '士気を取り戻す。包囲に強く、乱取りと砲撃に弱い'], ho: ['補修', '城の守りを直す(銭40)。強攻や砲撃を受けると半分しか直らない'], yaki: ['焦土', '城下を焼く。包囲と乱取りは効かなくなるが、国は荒れる'], ko2: ['開城', '国を明け渡し、兵を逃がす'] };
// 城そのものの強さを、兵の強さに直した目安。見立てと、敵の判断に使う
SG.wallP = function (t) { var c = S.c[t]; return c.fort * 75 + (c.loyal * .3 + c.hei * .7) * 12 - (c.shock || 0) * 35; };
// 大勢。あなたの家が従属もあわせて7か国をこえると、敵の城は浮き足立ち、落としやすくなる(終盤が長引かないように)
SG.tide = function (f) { return SG.mine(f) ? SG.clamp((SG.realm(f) - 7) * .1, 0, .5) : 0; };
SG.siegeNew = function (w) {
  var c = S.c[w.to], in_ = SG.at(w.to, w.g).filter(function (a) { return a.order == null; }), gar = SG.sum(in_.map(SG.total));
  var h = SG.trait(w.g, 'hojo hatakeyama tsutsui') ? 1 : 0;
  var z = { r: 0, to: w.to, fort: c.fort, fort0: c.fort, max: c.fortMax, mor: Math.round(SG.clamp(40 + c.loyal * .1 + c.hei * .25 + Math.min(18, gar / 400) + h * 10 - Math.min(32, w.fields.filter(function (x) { return x.w === 0; }).length * 14) - (c.shock || 0), 12, 100)), gar: in_.map(function (a) { return a.id; }), hard: (h ? 1.22 : 1) * (SG.trait(w.g, 'anegakoji momochi') ? 1.25 : 1), a: w.a.filter(function (i) { return SG.army(i) && !SG.army(i).beat; }), asked: false, over: null, log: [] };
  w.z = z; z.g = w.g; z.mor0 = z.mor; var k = Math.min(3, w.fields.filter(function (x) { return x.w === 0; }).length); z.push = 1 + (SG.mine(w.g) ? .05 : .1) * k + SG.tide(w.f); // 野戦に勝った勢いは、どの攻め方にも同じだけ乗る
  z.beat = in_.filter(function (a) { return a.beat; }).map(function (a) { return a.id; }); w.phase = 'siege'; if (!z.a.length) { z.over = 'fail'; } return z;
};
SG.guard = function (z) { var in_ = z.gar.map(SG.army).filter(Boolean), p = SG.sum(in_.map(function (a) { return SG.apower(a) * (z.beat && z.beat.indexOf(a.id) >= 0 ? .6 : 1); })), best = in_.length ? Math.max.apply(null, in_.map(function (a) { return SG.stat(a.u[0].o, 0); })) : 35; return { p: p, lead: best, n: SG.sum(in_.map(SG.total)) }; };
// 見こみ: 城の守りと士気をどれだけ削るか、味方の損害
SG.siegeCalc = function (z, a, ord) {
  var T = SG.total(a), g = SG.guard(z), apt = Math.max.apply(null, a.u.map(function (u) { return SG.apt(u.o, 5); })), L = a.u[0].o, gun = SG.sum(a.u.map(function (u) { return u.t === 4 ? u.n * 5 : u.t === 3 ? u.n * .45 : 0; })) * (SG.guestKind(a) === '南蛮' ? 1.25 : 1);
  var hold = 1 + g.p / 9000, edge = SG.WALL * SG.siegeEdge(z), base = Math.sqrt(T / 1000), sk = (.75 + SG.stat(L, 0) / 260 + apt * .07) / z.hard, r = { fort: 0, mor: 0, loss: 0, gold: 0 };
  if (ord === 'go') { r.fort = 8.8 * base * sk * (.85 + SG.stat(L, 1) / 450) / Math.sqrt(hold); r.mor = 3 + base * 1.6; r.loss = T * (.035 + z.fort / 1100) * Math.sqrt(hold) * z.hard * .95; }
  if (ord === 'ho') { r.fort = 1.2 * base; r.mor = 7.2 * base * (.7 + SG.stat(L, 2) / 190) / z.hard / Math.pow(hold, .3); r.loss = T * .014 * Math.sqrt(hold); if (z.wild) r.mor *= 1.25; }
  if (ord === 'ran') { r.gold = Math.round(S.c[z.to].com * 1.7 * Math.min(1.6, base * .7)); r.mor = 2.8 * base; r.loss = T * .012; }
  if (ord === 'hou') { r.fort = Math.sqrt(gun / 1000) * 8.5 * (.75 + SG.apt(L, 5) * .06) / Math.sqrt(z.hard); r.mor = 2 + Math.sqrt(gun / 1000) * 2; }
  r.fort *= (z.push || 1) * edge; r.mor *= (z.push || 1) * edge; return r;
};
SG.canBomb = function (a) { return SG.sum(a.u.map(function (u) { return u.t === 4 ? u.n * 5 : u.t === 3 ? u.n * .45 : 0; })) >= 250; };
SG.askChance = function (z, i) { return SG.clamp((58 - z.mor) * .014 + (1 - z.fort / Math.max(30, z.max)) * .3 + (SG.stat(i, 4) - 55) * .004 - SG.guard(z).p / 30000, .02, .9); };
// ---- 1回の攻防の決まり。実際の城攻め(siegeRound)と、◎の見立て(siegeMark)の両方がここを使う ----
// 攻め手の効き目に掛かる倍率。ほかの家どうしの戦では、勢いのある家が城を落としやすく、野心の大きな家は落とされにくい
SG.siegeDk = function (w) { return SG.mine(w.g) ? SG.dk('dmg') : SG.mine(w.f) ? 1 / Math.pow(SG.dk('dmg'), .5) : (1 + SG.drive(w.f) * SG.GROW.edge) / Math.pow(Math.max(1, SG.will(w.g)), 2.2); };
SG.mendV = function (z, g, half) { return (5 + z.max * .05 + g.lead * .04) * (half ? .5 : 1); }; // 補修で直る守り。強攻か砲撃を受けると半分
SG.cheerV = function (g) { return 9 + g.lead * .1; }; // 励まして戻る士気
SG.sallyV = function (g) { return SG.clamp(.045 * Math.sqrt(g.p / 3000), .01, .12); }; // 迎え撃ちで討たれる寄せ手の割合
// 1軍団の効き目。e: siegeCalc の見こみ / T: 兵 / od: 城方の手 / k: 寄せ手の手 / share: 取りつける場所の広さ / hous: 砲撃の援護があるか。裏をかくと(good)、もう片方も崩れる
SG.siegeHit = function (e, T, od, k, share, hous) {
  var xx = (SG.SIEGE_X[od] || {})[k] || [1, 1, 1, ''], r = { fort: e.fort * share * xx[0] * (k === 'go' && hous ? 1.15 : 1), mor: e.mor * share * xx[1], loss: e.loss * xx[2] + T * (xx[5] || 0), tx: xx[3], good: !!xx[4] };
  if (r.good) { if (k === 'go' || k === 'hou') r.mor += r.fort * .45; else r.fort += r.mor * .4; } return r;
};
SG.siegeRound = function (w, oa, od) { // oa: {軍団id: 命令}, od: 守りの命令
  var z = w.z, out = { r: ++z.r, a: [], d: null, f0: z.fort, m0: z.mor }, g = SG.guard(z), c = S.c[z.to];
  var dk = SG.siegeDk(w);
  z.a = z.a.filter(function (i) { return SG.army(i); });
  // 守り手
  var D = { k: od, tx: '' };
  var goes = z.a.some(function (i) { return oa[i] === 'go'; }), hous = z.a.some(function (i) { return oa[i] === 'hou'; });
  if (od === 'gei' && g.n > 0) { z.a.forEach(function (id) { var a = SG.army(id), x = SG.total(a) * SG.sallyV(g) * SG.rf(.8, 1.2); SG.bleed(a, x); w.loss[0] += x; D.hit = (D.hit || 0) + x; }); z.gar.map(SG.army).filter(Boolean).forEach(function (a) { var x = SG.total(a) * .035; SG.bleed(a, x); w.loss[1] += x; }); z.mor = Math.min(100, z.mor + 3); D.tx = '寄せ手に' + Math.round(D.hit) + 'の損害'; }
  else if (od === 'ho' && S.f[w.g].gold >= 40) { S.f[w.g].gold -= 40; var h = SG.mendV(z, g, goes || hous); z.fort = Math.min(z.max, z.fort + h); D.tx = '城の守り +' + Math.round(h); }
  else if (od === 'yaki') { z.burnt = (z.burnt || 0) + 1; c.rice = Math.round(c.rice * .85); c.com = Math.round(c.com * .88); c.loyal = Math.max(5, c.loyal - 6); z.a.forEach(function (id) { var a = SG.army(id), x = SG.total(a) * .05; SG.bleed(a, x); w.loss[0] += x; }); D.tx = '寄せ手は飢え、包囲の力が落ちた'; }
  else if (od === 'ko2') { z.over = 'yield'; out.d = D; out.f1 = z.fort; out.m1 = z.mor; return out; }
  else { var m = SG.cheerV(g); z.mor = Math.min(100, z.mor + m); D.k = 'ko'; D.tx = '城兵の士気 +' + Math.round(m); }
  out.d = D;
  var n = 0;
  z.a.forEach(function (id) {
    var a = SG.army(id), k = oa[id] || 'ho', e = SG.siegeCalc(z, a, k), rr = SG.rf(.88, 1.12), row = { id: id, o: a.u[0].o, k: k, fort: 0, mor: 0, loss: 0, gold: 0 };
    if (k === 'hiki') { out.a.push(row); return; }
    var share = [1, .82, .7][n++]; // 同じ城に取りつく場所には限りがある
var h = SG.siegeHit(e, SG.total(a), D.k, k, share, hous);
    row.fort = h.fort * rr * dk; row.mor = h.mor * rr * dk; row.loss = Math.round(h.loss * SG.rf(.85, 1.15)); row.gold = D.k === 'yaki' ? 0 : D.k === 'gei' ? Math.round(e.gold * .5) : e.gold; row.tx = h.tx; row.good = h.good;
    if (k === 'ran') z.wild = 1; if (k === 'ho' && D.k === 'gei') z.gar.map(SG.army).filter(Boolean).forEach(function (q) { var x = SG.total(q) * .07; SG.bleed(q, x); w.loss[1] += x; });
    z.fort = Math.max(0, z.fort - row.fort); z.mor = Math.max(0, z.mor - row.mor);
    if (row.gold) { S.f[w.f].gold += row.gold; w.gold += row.gold; c.loyal = Math.max(5, c.loyal - 5); c.com = Math.round(c.com * .95); }
    SG.bleed(a, row.loss); w.loss[0] += row.loss; SG.gainXp(a.u[0].o, 35 + row.fort * 2.5 + row.mor); a.u.slice(1).forEach(function (u) { SG.gainXp(u.o, 30); });
    out.a.push(row);
  });
  if (g.n && z.a.some(function (i) { return oa[i] === 'go'; })) z.gar.map(SG.army).filter(Boolean).forEach(function (a) { var x = SG.total(a) * .03; SG.bleed(a, x); w.loss[1] += x; });
  z.a = z.a.filter(function (i) { return SG.army(i) && oa[i] !== 'hiki'; }); z.a.forEach(function (i) { SG.sweep(SG.army(i)); }); z.a = z.a.filter(SG.army);
  if (z.fort <= 0) z.over = 'break'; else if (z.mor <= 0) z.over = 'yield'; else if (!z.a.length) z.over = 'fail'; else if (z.r >= SG.SIEGE_R) z.over = 'fail';
  out.f1 = z.fort; out.m1 = z.mor; return out;
};
SG.siegeQuit = function (w, me) { w.z.over = me ? 'yield' : 'fail'; }; // 退却。寄せ手は囲みを解いて帰り、城方は城を明け渡して兵を逃がす
SG.siegeAsk = function (w, i) { var z = w.z, p = SG.askChance(z, i); z.asked = true; var ok = SG.chance(p); if (ok) z.over = 'yield'; else z.mor = Math.min(100, z.mor + 3); return ok; };
SG.bleed = function (a, x) { var T = SG.total(a); if (!T) return; a.u.forEach(function (u) { u.n = Math.max(0, Math.round((u.n - x * u.n / T) / 10) * 10); }); };
SG.siegeAll = function (z, k) { var o = {}; z.a.map(SG.army).filter(Boolean).forEach(function (a) { o[a.id] = k === 'hou' && !SG.canBomb(a) ? 'ho' : k; }); return o; }; // 全軍に1つの命令。砲撃のとき、大筒も鉄砲も足りない軍団は城を囲む
SG.siegeSum = function (z, k) { // 全軍の見こみの合計
  var o = SG.siegeAll(z, k), r = { fort: 0, mor: 0, loss: 0, gold: 0 }; z.a.map(SG.army).filter(Boolean).forEach(function (a, i) { var e = SG.siegeCalc(z, a, o[a.id]), sh = [1, .82, .7][i]; r.fort += e.fort * sh; r.mor += e.mor * sh; r.loss += e.loss; r.gold += e.gold; }); return r;
};
SG.aiSiegeA = function (w) {
  var z = w.z, left = SG.SIEGE_R - z.r, go = SG.siegeSum(z, 'go').fort, ho = SG.siegeSum(z, 'ho').mor - 6;
  var useHo = z.mor / Math.max(1, ho) < z.fort / Math.max(1, go), can = Math.min(z.mor / Math.max(1, ho), z.fort / Math.max(1, go)) <= left + .4;
  return SG.siegeAll(z, !useHo && z.a.some(function (i) { return SG.canBomb(SG.army(i)); }) && SG.siegeSum(z, 'hou').fort > go * .9 ? 'hou' : useHo ? 'ho' : can || left === 3 ? 'go' : SG.F[w.f].pers === 'hametsu' ? 'ran' : 'ho');
};
SG.aiSiegeD = function (w, list) { // list: 選ばずに、手ごとの選びやすさだけを返す。 弱い所を直すのが基本。ただし読まれないように、ときどき外す
  var z = w.z, g = SG.guard(z), gold = S.f[w.g].gold, c = [['ko', 1 + (z.mor < 45 ? 2.2 : z.mor < 70 ? .8 : 0)]];
  if (gold > 80 && z.fort < z.max) c.push(['ho', .8 + (z.fort < z.max * .5 ? 1.8 : z.fort < z.max * .8 ? .7 : 0)]);
  if (g.n > 300) c.push(['gei', .7 + Math.min(1.8, g.p / 2600)]); if (z.r > 0 && !z.burnt && (S.c[z.to].own === w.g) && SG.F[w.g].pers === 'hametsu') c.push(['yaki', .8]);
  if (list) return c; var t = SG.sum(c.map(function (x) { return x[1]; })) * SG.rand(); for (var i = 0; i < c.length; i++) if ((t -= c[i][1]) <= 0) return c[i][0]; return 'ko';
};
// ◎と×。読めている気配をもとに残りの回の先まで見て、いちばん結果の良い手に◎を付ける。補修や励ましで取りもどされる分、兵の損害、次の期に残る傷みも数える
// 返すもの: {手: 1=◎ / -1=× / 0}。攻めるとき、直される分を引いて守りも士気も1割近く減らない手には、◎を付けない
SG.siegeMark = function (w, me) {
  var z = w.z, g = SG.guard(z), dk = SG.siegeDk(w), as = z.a.map(SG.army).filter(Boolean), T = as.map(SG.total), all = Math.max(1, SG.sum(T)), gold = S.f[w.g].gold, KN = .6; // KN: 次の回も気配を読みきれる見こみ
  var KS = ['go', 'ho', 'ran', 'hou'].filter(function (k) { return k !== 'hou' || as.some(SG.canBomb); }), E = {}, wild0 = z.wild; z.wild = 0;
  KS.forEach(function (k) { var o = SG.siegeAll(z, k); E[k] = as.map(function (a) { return { k: o[a.id], e: SG.siegeCalc(z, a, o[a.id]) }; }); }); z.wild = wild0;
  var H = {}; function hit(k, od) { // 全軍の1回分の効き目(兵が減っていないとき)
    var key = k + od; if (H[key]) return H[key]; var r = { f: 0, m: 0, mh: 0, l: 0 };
    E[k].forEach(function (x, i) { var h = SG.siegeHit(x.e, T[i], od, x.k, [1, .82, .7][i] || .7, k === 'hou'); r.f += h.fort * dk; r.m += h.mor * dk; if (x.k === 'ho') r.mh += h.mor * dk; r.l += h.loss / all; }); return H[key] = r;
  }
  function sure(h, left) { return h <= 0 ? 0 : SG.clamp((h * 1.1 - left) / (h * .2) , 0, 1); } // 効き目のばらつきの中で、0まで届く見こみ
  function step(s, k, od) { // 1回進めたあとの形。p: この回で落ちる見こみ
    if (od === 'ho' && gold < 40 * (s.r - z.r + 1)) od = 'ko'; var n = { r: s.r + 1, f: s.f, m: s.m, w: s.w, q: s.q, l: s.l, d: s.d }, h = hit(k, od);
    if (od === 'gei') { n.q *= 1 - SG.sallyV(g); n.l += SG.sallyV(g); n.m = Math.min(100, n.m + 3); n.d += .035 + (k === 'ho' ? .07 : 0); }
    else if (od === 'ho') n.f = Math.min(z.max, n.f + SG.mendV(z, g, k === 'go' || k === 'hou')); else if (od === 'yaki') { n.q *= .95; n.l += .05; n.d += .3; } else n.m = Math.min(100, n.m + SG.cheerV(g));
    var f = h.f * n.q, m = (h.m + (s.w ? h.mh * .25 : 0)) * n.q; n.p = 1 - (1 - sure(f, n.f)) * (1 - sure(m, n.m)); n.f = Math.max(1, n.f - f); n.m = Math.max(1, n.m - m); n.l += h.l * n.q; if (k === 'ran') n.w = 1; if (k === 'go') n.d += .03; return n;
  }
  // 寄せ手から見た良さ。落ちれば1。落ちなくても、守りの傷みと士気の弱りは次の期に残る
  function end(s) { return .3 * (z.fort - s.f) / Math.max(25, z.fort) + .15 * (z.mor - s.m) / 60 - .35 * s.l + (me ? .3 : .05) * s.d; }
  function odds(s) { var f = z.fort, m = z.mor, r = z.r, l; z.fort = s.f; z.mor = s.m; z.r = s.r; l = SG.aiSiegeD(w, true); z.fort = f; z.mor = m; z.r = r; var t = SG.sum(l.map(function (x) { return x[1]; })); return l.map(function (x) { return [x[0], x[1] / t]; }); }
  var DS = ['ko', 'ho', 'gei', 'yaki'].filter(function (d) { return (d !== 'gei' || g.n > 0) && (d !== 'ho' || gold >= 40); });
  function theirs(s) { var f = z.fort, m = z.mor, r = z.r, o; z.fort = s.f; z.mor = s.m; z.r = s.r; o = SG.aiSiegeA(w); z.fort = f; z.mor = m; z.r = r; var l = as.map(function (a) { return o[a.id]; }); return l.indexOf('hou') >= 0 ? 'hou' : l[0]; }
  function val(n) { return n.p + (1 - n.p) * go(n) - (n.p > 0 ? .35 * n.l * n.p : 0); }
  function go(s) { // これからの良さ
    if (s.r >= SG.SIEGE_R) return end(s);
    if (me) { var k = theirs(s); return Math.min.apply(null, DS.map(function (d) { return val(step(s, k, d)); })); }
    var o = odds(s), t = KS.map(function (k) { return o.map(function (x) { return val(step(s, k, x[0])); }); });
    return KN * SG.sum(o.map(function (x, i) { return x[1] * Math.max.apply(null, t.map(function (v) { return v[i]; })); })) + (1 - KN) * Math.max.apply(null, t.map(function (v) { return SG.sum(v.map(function (y, i) { return y * o[i][1]; })); }));
  }
  var s0 = { r: z.r, f: z.fort, m: z.mor, w: z.wild, q: 1, l: 0, d: 0 }, rd = (me ? z.rd.a : z.rd.d) || KS, od = me ? null : odds(s0), W = rd.map(function (x) { var y = od && od.find(function (o) { return o[0] === x; }); return y ? y[1] : 1; }), sw = SG.sum(W), out = {}, V = {}, net = {};
  (me ? DS : KS).forEach(function (x) { V[x] = 0; net[x] = 0; rd.forEach(function (y, i) { if (me && !E[y]) return; var n = me ? step(s0, y, x) : step(s0, x, y); V[x] += val(n) * W[i] / sw * (me ? -1 : 1); net[x] += Math.max(n.p, (z.fort - n.f) / Math.max(1, z.fort), (z.mor - n.m) / Math.max(1, z.mor)) * W[i] / sw; }); });
  var l = Object.keys(V).sort(function (a, b) { return V[b] - V[a]; }), top = V[l[0]];
  l.forEach(function (k, i) { out[k] = i < 2 && V[k] >= top - .015 && (me || net[k] >= .08) ? 1 : V[k] < top - .12 || !me && net[k] <= 0 ? -1 : 0; }); out.v = V; return out;
};
// 気配。me=0(攻める側)なら城方の次の手を、me=1なら寄せ手の次の手を先に決めておく。lv 1=わかる 0=どちらか2つ
SG.siegePlan = function (w, me) {
  var z = w.z, as = z.a.map(SG.army).filter(Boolean), men = me === 0 ? as : z.gar.map(SG.army).filter(Boolean), wit = Math.max.apply(null, [45].concat(men.map(function (a) { return Math.max.apply(null, a.u.map(function (u) { return SG.stat(u.o, 2) + (SG.P[u.o].role === '忍び' ? 12 : 0); })); }))), p = SG.clamp(.4 + (wit - 45) * .01, .3, .9);
  z.plan = me === 0 ? { od: SG.aiSiegeD(w) } : { oa: SG.aiSiegeA(w) }; z.rd = {};
  function read(k, all) { return SG.chance(p) ? [k] : all.filter(function (x, i, a) { return x === k || x === z.q; }); }
  if (me === 0) { var l = ['gei', 'ko', 'ho'].filter(function (x) { return x !== z.plan.od && (x !== 'gei' || SG.guard(z).n > 300); }); z.q = SG.pick(l); z.rd.d = read(z.plan.od, ['gei', 'ko', 'ho', 'yaki']); }
  else if (as.length) { var ks = as.map(function (a) { return z.plan.oa[a.id]; }), k = ks.indexOf('hou') >= 0 ? 'hou' : ks[0]; z.q = SG.pick(['go', 'ho', 'ran'].filter(function (x) { return x !== k; })); var rd = read(k, ['go', 'ho', 'ran', 'hou', 'hiki']); z.rd.a = rd; as.forEach(function (a) { z.rd[a.id] = rd; }); }
  return z.plan;
};
SG.siegeRun = function (w) { while (!w.z.over) { if (!w.z.asked && w.z.r > 0 && SG.askChance(w.z, SG.army(w.z.a[0]).u[0].o) > .5) { if (SG.siegeAsk(w, SG.army(w.z.a[0]).u[0].o)) break; } SG.siegeRound(w, SG.aiSiegeA(w), SG.aiSiegeD(w)); } };
