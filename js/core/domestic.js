// 政務・捜索・修行・外交・進言。1回ごとに行動回数を1つ使い、務めた人物はその期ほかの仕事ができない。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.COST = { gov: 60, search: 30, train: 0, friend: 200, ally: 450, vassal: 700, ransom: 0, sortie: 40, form: 40 };
// 政務は城ごとではなく、国ぜんぶへの投資。[仕事, 項目の名, 効く能力]。並びは画面の並びと同じ
SG.GOV = { rice: ['田畑を広げる', '農業', 3], com: ['町をにぎわす', '商業', 3], water: ['堤と用水を直す', '治水', 3], fort: ['城を固める', '城防', 3], loyal: ['民をいたわる', '民心', 4], hei: ['兵をいたわる', '兵心', 0] };
SG.GOVK = Object.keys(SG.GOV);
SG.capOf = function (c, k) { return k === 'fort' ? S.c[c].fortMax : SG.C[c][k] instanceof Array ? SG.C[c][k][1] : 100; };
// 国ぜんぶの値と上限(持っている城の平均)
SG.realmV = function (f, k) { var own = SG.own(f); return SG.sum(own.map(function (c) { return S.c[c][k]; })) / Math.max(1, own.length); };
SG.realmCap = function (f, k) { var own = SG.own(f); return SG.sum(own.map(function (c) { return SG.capOf(c, k); })) / Math.max(1, own.length); };
SG.govFull = function (f, k) { return SG.realmV(f, k) >= SG.realmCap(f, k) - .5; };
SG.canAct = function (f, cost, free) { return S.f[f].gold >= cost && (free || !SG.mine(f) || S.ap > 0); };
SG.useAct = function (f, cost, i, free) { S.f[f].gold -= cost; if (SG.mine(f) && !free) S.ap--; if (i != null) S.o[i].duty = true; };
SG.GOVUP = .33; // 上がる速さ
// 城ごとの上がり幅。上限の割に遅れている城ほど早く追いつく。広い国ほど、上限に近いほど、上がりにくい
SG.govRise = function (f, i, k, mult) {
  var own = SG.own(f), cap = SG.realmCap(f, k), r = SG.realmV(f, k) / cap, g = (3 + SG.stat(i, SG.GOV[k][2]) / 8.5) * 1.35 * SG.GOVUP * (mult || 1) * (1.25 - .6 * r) / (1 + .05 * Math.max(0, own.length - 3)), up = {};
  own.forEach(function (c) { var m = SG.capOf(c, k), v = S.c[c][k]; up[c] = Math.max(0, Math.min(m - v, Math.max(1, Math.round(g * m / cap * SG.clamp(1 + (r - v / m) * 2, .5, 2) * (k === 'fort' && SG.sieged(c) ? .3 : 1))))); });
  return up;
};
SG.govGain = function (f, i, k, mult) { var up = SG.govRise(f, i, k, mult), l = Object.keys(up); return SG.sum(l.map(function (c) { return up[c]; })) / Math.max(1, l.length); };
SG.gov = function (f, i, k, o) {
  o = o || {}; var cost = SG.COST.gov;
  if (!SG.canAct(f, cost, o.free)) return { ok: false, msg: S.ap <= 0 && !o.free ? '行動回数が残っていません。' : '銭が足りません。' };
  if (S.o[i].duty || SG.inArmy(i)) return { ok: false, msg: 'この者はいま動けません。' };
  SG.useAct(f, cost, i, o.free);
  var old = SG.realmV(f, k), up = SG.govRise(f, i, k, o.mult); Object.keys(up).forEach(function (c) { S.c[c][k] += up[c]; }); var now = SG.realmV(f, k);
  SG.gainXp(i, 60 + (now - old) * 10); S.flag.gov = (S.flag.gov || 0) + (SG.mine(f) ? 1 : 0);
  return { ok: true, i: i, k: k, old: old, now: now, full: SG.govFull(f, k) };
};
// 修行に出せる者。軍団にいる者も入る(軍団はその期も動ける)
SG.trainees = function (f) { return SG.men(f).filter(function (i) { return SG.P[i].ty === '武' && !S.o[i].duty && !SG.hurt(i); }); };
SG.train = function (f, i, o) {
  o = o || {};
  if (!SG.canAct(f, 0, o.free) || S.o[i].duty) return { ok: false, msg: 'いまは修行に出せません。' };
  SG.useAct(f, 0, i, o.free); var x = Math.round((120 + SG.stat(i, 1) + SG.stat(i, 2)) * (o.mult || 1)), up = SG.gainXp(i, x); return { ok: true, i: i, x: x, up: up };
};
SG.roninPool = function (f) { return S.o.reduce(function (a, o, i) { if (o.st === 2 && S.c[o.loc].own === f && !(o.no && o.no[f] > S.t)) a.push(i); return a; }, []); };
SG.search = function (f, i, o) {
  o = o || {};
  if (!SG.canAct(f, SG.COST.search, o.free) || S.o[i].duty) return { ok: false, msg: 'いまは人を探しに出せません。' };
  SG.useAct(f, SG.COST.search, i, o.free); SG.gainXp(i, 70);
  var pool = SG.roninPool(f), v = SG.stat(i, 4);
  // となりの国を流れている者の噂を聞くこともある
  if (SG.chance(.45)) S.o.forEach(function (x, k) { if (x.st === 2 && pool.indexOf(k) < 0 && !SG.P[k].at && !(x.no && x.no[f] > S.t) && SG.own(f).some(function (c) { return SG.C[c].p === x.loc || SG.C[c].nb.some(function (n) { return SG.C[n].p === x.loc; }); })) pool.push(k); });
  if (!pool.length || !SG.chance(SG.clamp((.3 + v * .0065) * (o.mult || 1), .1, .95))) { var g = SG.ri(20, 60) + Math.round(v * .6); if (SG.chance(.35)) { S.f[f].gold += g; return { ok: true, i: i, found: null, gold: g }; } return { ok: true, i: i, found: null }; }
  pool.sort(function (a, b) { return SG.total5(b) - SG.total5(a); });
  var t = SG.chance(.55) ? pool[0] : SG.pick(pool); S.o[t].loc = SG.own(f).indexOf(S.o[t].loc) >= 0 ? S.o[t].loc : SG.own(f)[0];
  return { ok: true, i: i, found: t, chance: SG.hireChance(f, t, i) };
};
// 召し抱える見込み。人徳と、家の大きさで決まる
SG.hireChance = function (f, t, by) { var q = SG.P[t], L = SG.leader(f); return SG.clamp(.42 + (SG.stat(by, 4) - 50) * .004 + (SG.stat(L, 4) - 50) * .004 + SG.size(f) * .03 - (SG.total5(t) - 300) * .0011 + (q.fac === f ? .4 : 0) + (S.o[t].lost != null && S.t - S.o[t].lost < 9 ? .15 : 0), .15, .97); };
SG.hirePrice = function (t) { return SG.P[t].ty === '客' ? 80 : Math.round(60 + Math.max(0, SG.total5(t) - 220) * .9); };
SG.hire = function (f, t) { var o = S.o[t]; o.st = 1; o.f = f; o.duty = false; if (SG.mine(f)) S.stats.hire++; };
SG.tryHire = function (f, t, by) { var c = SG.hirePrice(t); if (S.f[f].gold < c) return { ok: false, msg: '支度金が足りません(' + c + '貫)。' }; S.f[f].gold -= c; var win = SG.chance(SG.hireChance(f, t, by)); if (win) SG.hire(f, t); else { S.f[f].gold += Math.round(c * .8); (S.o[t].no = S.o[t].no || {})[f] = S.t + 3; } return { ok: true, win: win }; };
// ---- 解雇 ----
SG.pay = function (i) { return .5 + S.o[i].r * .45; }; // 1期の禄
SG.canFire = function (f, i) { return S.o[i].st === 1 && S.o[i].f === f && i !== SG.leader(f); };
// 解雇した者は浪人になり、よその国へ去る。もとの家には、もう仕えない。軍団にいれば抜け、率いる兵は里へ帰る
SG.fire = function (f, l) {
  l = l.filter(function (i) { return SG.canFire(f, i); }); if (!l.length) return { ok: false, msg: 'この者は解雇できません。' };
  var pay = SG.sum(l.map(SG.pay)), nm = l.map(SG.name);
  l.forEach(function (i) { var a = SG.inArmy(i), o = S.o[i]; if (a && a.u.length === 1 && a.u[0].o === i) SG.unorder(a); SG.leaveArmy(i); o.st = 2; o.f = -1; o.duty = false; o.inj = 0; o.loc = SG.ri(0, 16); (o.no = o.no || {})[f] = 99999; });
  if (S.props) S.props = S.props.filter(function (x) { return l.indexOf(x.i) < 0; });
  if (SG.mine(f)) SG.log(nm.length > 3 ? nm.slice(0, 3).join('・') + 'ら' + nm.length + '人を解雇した。' : nm.join('・') + 'を解雇した。', 'life'); return { ok: true, n: l.length, pay: pay };
};
// 要らなそうな者。軍団に入れる人数ぶんの強い者(これから伸びる分も見る)、政治と人徳の上位、固有の技を持つ者、客、軍団にいる者は残す
SG.spare = function (f) {
  var men = SG.men(f), keep = {}; function top(k, n) { men.slice().sort(function (a, b) { return k(b) - k(a); }).slice(0, n).forEach(function (i) { keep[i] = 1; }); }
  top(function (i) { if (SG.P[i].ty !== '武') return -1; var v = [0, 1, 2].map(function (k) { return SG.stat(i, k) + SG.capS(i, k); }).sort(function (a, b) { return b - a; }); return v[0] * 2 + v[1]; }, SG.maxArmies(f) * 4 + 4); top(function (i) { return SG.stat(i, 3); }, 10); top(function (i) { return SG.stat(i, 4); }, 4);
  return men.filter(function (i) { return !keep[i] && SG.canFire(f, i) && SG.P[i].ty === '武' && !SG.inArmy(i) && !SG.skills(i).some(function (n) { return SG.SK[n].u; }); });
};

// ---- 外交 ----
// 大きくなった家への警戒(0〜1)。強くなるほど同盟が結びにくく、包囲網が生まれやすい
SG.threat = function (f) { var n = SG.size(f), mx = 0; SG.clans().forEach(function (g) { if (g !== f) mx = Math.max(mx, SG.size(g)); }); return n < 4 ? 0 : SG.clamp((n - 3) / 9 + (n > mx * 1.5 ? .12 : 0), 0, 1); };
SG.dipChance = function (f, i, g, k) {
  var r = SG.rel(f, g), a = SG.stat(i, 3), v = SG.stat(i, 4), th = SG.threat(f), m = (SG.mine(f) ? SG.dk('dip') : 1) * (SG.trait(f, 'ashikaga') ? 1.2 : 1);
  if (k === 'friend') return SG.clamp((.46 + a * .003 + v * .002 + (r - 50) * .003 - th * .2) * m, .08, .95);
  if (k === 'ally') { if (r < 55 || (S.net && S.net.tg === SG.camp(f))) return 0; return SG.clamp((.2 + (r - 55) * .016 + a * .0035 - th * .35 + (SG.ally(f, g) ? .25 : 0)) * m, .04, .95); }
  // 従属: 1国以下の弱い家を、力の差で従わせる
  if (!SG.vassalOk(f, g)) return 0;
  var ratio = SG.cpower(f) / Math.max(300, SG.cpower(g)); return SG.clamp((.04 + (ratio - 3) * .05 + (r - 40) * .005 + a * .002 + SG.size(f) * .012) * m, .02, .8);
};
SG.vassalOk = function (f, g) { return SG.size(g) < 1.1 && SG.kuni(f) >= 4 && SG.lord(g) < 0 && SG.lord(f) < 0 && !SG.vassals(g).length && SG.cpower(f) > SG.cpower(g) * 3 && SG.nbF(f).concat.apply(SG.nbF(f), SG.vassals(f).map(SG.nbF)).indexOf(g) >= 0; };
SG.diplo = function (f, i, g, k, o) {
  o = o || {}; var cost = SG.COST[k];
  if (!SG.canAct(f, cost, o.free) || S.o[i].duty) return { ok: false, msg: '銭か行動回数が足りません。' };
  if (SG.mine(f) && !o.free) { if (S.dip[k + g] === S.t) return { ok: false, msg: '同じ相手への同じ使者は、1期に1回までです。' }; S.dip[k + g] = S.t; }
  SG.useAct(f, cost, i, o.free); var r0 = SG.rel(f, g), win = SG.chance(Math.min(.97, SG.dipChance(f, i, g, k) * (o.mult || 1)));
  if (k === 'friend') SG.addRel(f, g, win ? Math.round((9 + SG.stat(i, 3) / 10) * (o.mult || 1)) : -3);
  else if (k === 'ally') { if (win) SG.makeAlly(f, g, 12); else SG.addRel(f, g, -5); }
  else if (win) SG.makeVassal(f, g); else SG.addRel(f, g, -12);
  if (win && k !== 'vassal') SG.clans().forEach(function (h) { if (h !== f && h !== g && SG.rel(h, g) < 30 && !SG.ally(f, h)) SG.addRel(f, h, k === 'ally' ? -7 : -3); }); // 仲の悪い家と親しくすると、その相手には離れられる
  SG.gainXp(i, win ? 130 : 60); return { ok: true, i: i, g: g, k: k, win: win, r0: r0, r: SG.rel(f, g) };
};
SG.makeAlly = function (f, g, n) { var k = SG.key(f, g); S.ally[k] = Math.max(S.t, S.ally[k] || 0) + n; SG.addRel(f, g, 6); SG.log(SG.house(f) + 'と' + SG.house(g) + 'が同盟を結んだ。', 'dip'); };
SG.breakAlly = function (f, g) { delete S.ally[SG.key(f, g)]; SG.setRel(f, g, Math.min(20, SG.rel(f, g) - 40)); SG.clans().forEach(function (h) { if (h !== f && h !== g) SG.addRel(f, h, -8); }); SG.own(f).forEach(function (c) { S.c[c].loyal = Math.max(5, S.c[c].loyal - 4); }); SG.log(SG.house(f) + 'が' + SG.house(g) + 'との同盟を破った。', 'dip'); };
SG.makeVassal = function (f, g) { S.f[g].lord = f; S.f[g].lordT = S.t; SG.setRel(f, g, Math.max(60, SG.rel(f, g))); SG.log(SG.house(g) + 'が' + SG.house(f) + 'に従属した。', 'dip'); SG.chron(SG.house(g) + '、' + SG.house(f) + 'に従属する。'); SG.armies(g).concat(SG.armies(f)).forEach(function (a) { if (a.order != null && SG.ally(a.f, S.c[a.order].own)) a.order = null; }); };
// ---- 弱い家が、みずから強い家の属国になる ----
// 条件: 1国だけで、だれにも従っていない / となりに3か国以上を従える家があり、兵が3倍以上 / 近ごろ攻められたか、相手が5か国以上。大勢が決まると(9か国以上)、2国の家も下る
// 気性で応じやすさが変わる。日和見の家は早く、覇権や破滅の家はなかなか下らない。攻めてきた相手より、仲のよい強い家を頼る
SG.SUBMIT = { kuni: 3, ratio: 3, big: 9, base: .13, me: .5, mind: { haken: .4, balance: 1, shincho: .9, gi: .6, hiyori: 1.6, hametsu: .3 } };
SG.campPower = function (f) { return SG.cpower(f) + SG.sum(SG.vassals(f).map(SG.cpower)) * .5; };
SG.lordFor = function (g) { // 頼れる強い家と、その見込み。なければ null
  var U = SG.SUBMIT, n = SG.kuni(g), best = null, pw = Math.max(400, SG.cpower(g)), hit = S.t - (S.f[g].hitT == null ? -99 : S.f[g].hitT) <= 6; if (SG.lord(g) >= 0 || SG.vassals(g).length || n > 2) return null;
  SG.clans().forEach(function (f) {
    if (f === g || SG.lord(f) >= 0) return; var r = SG.realm(f), x = SG.campPower(f) / pw; if (r < U.kuni + (SG.mine(f) ? 1 : 0) || x < U.ratio || !(n <= 1 && SG.size(g) < 1.2 || r >= U.big && x >= U.ratio * 1.3) || !hit && r < 5) return;
    if (SG.nbF(f).concat.apply(SG.nbF(f), SG.vassals(f).map(SG.nbF)).indexOf(g) < 0) return;
    var rel = SG.rel(f, g), p = U.base * U.mind[SG.F[g].pers] * SG.clamp(.7 + (x - U.ratio) * .15, .7, 2) * SG.clamp(.35 + rel / 70, .35, 1.6) * (hit ? 1.4 : 1) * (r >= U.big ? 1.7 : 1) * (S.f[g].hitF === f ? .8 : 1) * (SG.mine(f) ? U.me : 1), v = rel + Math.min(30, x * 4) + r * 2 - (S.f[g].hitF === f ? 15 : 0);
    if (!best || v > best.v) best = { f: f, p: p, v: v };
  }); return best;
};
SG.submit = function () {
  S.f.forEach(function (F) { if (F.worn) F.worn = Math.max(0, F.worn - .3); }); // worn: 近ごろ失った城の数。属国が主を見限る目安
  var one = false; SG.shuffle(SG.clans()).forEach(function (g) {
    if (SG.mine(g) || !SG.alive(g)) return; var L = SG.lord(g);
    if (L >= 0) { // 主の家が衰えると、属国は離れる
      if (S.t - S.f[g].lordT < 5 || !(SG.cpower(L) < SG.cpower(g) * 1.3 || SG.kuni(L) < 2) && !((S.f[L].worn || 0) >= 2.5 && SG.chance(.3)) || !SG.chance(.35)) return;
      S.f[g].lord = null; SG.addRel(g, L, -15); SG.log(SG.house(g) + 'が、衰えた' + SG.house(L) + 'から離れた。', 'dip'); SG.chron(SG.house(g) + '、' + SG.house(L) + 'から離れる。');
      if (SG.mine(L)) SG.report({ title: '従属の家が離れた', o: SG.leader(g), good: false, text: 'いまの' + SG.house(L) + 'では、わが家は守れぬ。\n今日よりは、おのれの足で立つ。', note: '兵が少なくなったり、続けて城を失ったりすると、従属した家は離れていきます。' }); return;
    }
    var x = SG.lordFor(g); if (!x || !SG.chance(x.p)) return;
    if (!SG.mine(x.f)) { SG.makeVassal(x.f, g); return; }
    if (one || (S.flag['sub' + g] || -99) > S.t - 5) return; one = true; S.flag['sub' + g] = S.t;
    SG.report({ title: '従属の申し出', o: SG.leader(g), good: true, text: SG.house(S.p) + 'の旗の下に、入れていただきたい。\n家さえ残るなら、毎期の貢ぎものを納めましょう。', opts: [{ l: '属国として迎える', d: SG.own(g).map(function (c) { return SG.C[c].n; }).join('・') + '。毎期、収入の2割ほどが届く', act: ['submit', g] }, { l: '断る', d: '友好 -10', act: ['rel', g, -10] }] });
  });
};
// ほかの家が大きくなったときの知らせ。家ごとに、4・7・10か国で1度ずつ
SG.rumor = function () {
  SG.clans().filter(function (f) { return !SG.mine(f) && SG.lord(f) < 0; }).sort(function (a, b) { return SG.realm(b) - SG.realm(a); }).some(function (f) {
    var n = SG.realm(f), k = n >= 10 ? 10 : n >= 7 ? 7 : n >= 4 ? 4 : 0, key = 'big' + f; if (!k || (S.flag[key] || 0) >= k) return false; S.flag[key] = k; var v = SG.vassals(f).length, near = SG.nbF(S.p).indexOf(f) >= 0;
    SG.report({ title: SG.house(f) + '、' + n + 'か国を従える', o: SG.leader(f), good: false, big: k > 4, text: { 4: '小さき家は、わが旗の下に集まれ。\n逆らう家は、のみこむまでよ。', 7: '諸国の半ばは、もうわしの物。\n次は、どの家が門を開く。', 10: '天下は、もう手の届くところにある。\n残るは、そなたらだけよ。' }[k], note: SG.house(f) + 'は' + SG.own(f).length + '城' + (v ? 'と、従属の家' + v + 'つ' : '') + 'を持ち、兵は' + SG.campN(f) + 'ほど。' + (near ? 'となりの国です。守りを固めるか、同盟で時をかせぎましょう。' : 'まだ国境は接していません。') }); return true;
  });
};
SG.campN = function (f) { return String(Math.round((SG.cpower(f) + SG.sum(SG.vassals(f).map(SG.cpower))) / 100) * 100).replace(/(\d)(?=(\d{3})+$)/g, '$1,'); };
// 従属した家を家中に迎える(6期たち、友好70以上)
SG.canAnnex = function (f, g) { return SG.lord(g) === f && S.t - S.f[g].lordT >= 6 && SG.rel(f, g) >= 65; };
SG.annex = function (f, g) {
  SG.own(g).forEach(function (c) { S.c[c].own = f; S.c[c].took = S.t; });
  SG.men(g).forEach(function (i) { S.o[i].f = f; });
  SG.armies(g).forEach(function (a) { if (SG.armies(f).length >= SG.maxArmies(f)) S.armies = S.armies.filter(function (x) { return x !== a; }); else { a.f = f; a.order = null; } });
  S.f[f].gold += S.f[g].gold; S.f[g].dead = true; S.f[g].lord = null; SG.vassals(g).forEach(function (v) { S.f[v].lord = null; });
  SG.log(SG.house(g) + 'が' + SG.house(f) + 'の家中に加わった。', 'dip'); SG.chron(SG.house(g) + 'の家臣と国が、' + SG.house(f) + 'に合流する。');
};
// ---- 政務の見立て: だれに何をさせるのが、いちばん効くか。only を渡すと、その項目だけから選ぶ ----
SG.govPlan = function (f, w, only) {
  w = w || {}; var best = null, own = SG.own(f), fr = SG.front(f), q = SG.term(), men = SG.idle(f);
  (only ? [only] : SG.GOVK).forEach(function (k) {
    if (SG.govFull(f, k)) return;
    var per = {}; own.forEach(function (c) { // 1上がることの値打ち
      var cs = S.c[c], w0 = SG.C[c].w, foe = k === 'fort' && fr.indexOf(c) >= 0 ? Math.max.apply(null, SG.C[c].nb.map(function (n) { return SG.foes(f, S.c[n].own) ? SG.sum(SG.at(n, S.c[n].own).map(SG.total)) : 0; })) : 0;
      per[c] = k === 'com' ? w0 * (11 + cs.loyal * .138) * .6 / Math.pow(cs.com, .4) : k === 'rice' ? w0 * (56 + cs.loyal * .69) * .6 / Math.pow(cs.rice, .4) * 1.5 / 6 * (q >= 1 && q <= 3 ? 1.25 : 1)
        : k === 'loyal' ? w0 * (Math.pow(cs.com, .6) * .138 + Math.pow(cs.rice, .6) * .69 * .25) + (cs.loyal < 46 ? 5 : cs.loyal < 56 ? 1.5 : 0) : k === 'hei' ? (cs.hei < 46 ? 5 : cs.hei < 55 ? 1.2 : .25)
          : k === 'water' ? (cs.water < 35 ? 2 : cs.water < 55 ? 1 : .2) * (q >= 4 || q <= 1 ? 1.3 : .8) : fr.indexOf(c) >= 0 ? (foe > 5000 ? 3.2 : 1.6) * (cs.fort < 50 ? 1.4 : 1) : .2;
    });
    men.slice().sort(function (a, b) { return SG.stat(b, SG.GOV[k][2]) - SG.stat(a, SG.GOV[k][2]); }).slice(0, 1).forEach(function (i) {
      var up = SG.govRise(f, i, k), v = SG.sum(own.map(function (c) { return up[c] * per[c]; })) * (w[k] || 1); if (!best || v > best.v) best = { v: v, i: i, k: k };
    });
  });
  return best;
};
// 残りの行動をまとめて使う。k を渡すと、その項目だけに投資する(画面からは必ず渡す)
SG.autoGov = function (n, k) { var out = []; while (S.ap > 0 && (n == null || out.length < n) && S.f[S.p].gold >= SG.COST.gov + 40) { var b = SG.govPlan(S.p, null, k); if (!b) break; var r = SG.gov(S.p, b.i, b.k); if (!r.ok) break; out.push(r); } return out; };

// ---- 進言: 期のはじめに家臣が申し出る。採り上げても行動回数を使わない ----
SG.makeProps = function () {
  S.props = []; if (S.t === 0) return;
  var p = S.p, n = SG.rand(); n = n < .15 ? 0 : n < .7 ? 1 : 2;
  var men = SG.shuffle(SG.idle(p).filter(function (i) { return i !== SG.leader(p); }));
  while (n-- > 0 && men.length) {
    var i = men.pop(), q = SG.P[i], ks = [], g = null, c = SG.pick(SG.own(p));
    SG.GOVK.forEach(function (k) { if (!SG.govFull(p, k)) ks.push(k); });
    if (q.ty === '武') ks.push('train'); ks.push('search');
    var nb = SG.nbF(p).filter(function (x) { return SG.foes(p, x) && SG.rel(p, x) > 30; }); if (nb.length) { g = SG.pick(nb); ks.push('friend'); if (SG.rel(p, g) >= 58) ks.push('ally', 'ally'); }
    if (q.role === '猛将' || q.role === '騎将') ks.push('train', 'train', 'fort', 'hei'); if (q.role === '奉行') ks.push('rice', 'com', 'water', 'loyal');
    var k = SG.pick(ks); if (SG.GOV[k] && SG.govFull(p, k)) k = 'search';
    S.props.push({ i: i, k: k, c: c, g: g });
  }
};
SG.doProp = function (x) {
  var o = { free: true, mult: 1.35 };
  if (SG.GOV[x.k]) return SG.gov(S.p, x.i, x.k, o); if (x.k === 'train') return SG.train(S.p, x.i, o); if (x.k === 'search') return SG.search(S.p, x.i, o); return SG.diplo(S.p, x.i, x.g, x.k, o);
};
