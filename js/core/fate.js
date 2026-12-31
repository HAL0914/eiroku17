// 隊が全滅した武将のゆくえ。逃げのびる・負傷・捕虜・討ち死に。
// 人物の st: 4 = 捕虜。f はもとの家のまま、cap に捕らえている家、capT に捕まった期を入れる。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.FATE = { die: .07, cap: .2, hurt: .25, wdie: .02, whurt: .15, calm: 6, lordCalm: 12, keep: 6, rest: 3 };
SG.WHO = function (i) { return SG.name(i) + (i === SG.leader(S.p) ? '様' : ''); };
SG.bushi = function (f) { return SG.men(f).filter(function (i) { return SG.P[i].ty === '武'; }).length; };
SG.jailed = function (f) { return S.o.reduce(function (a, o, i) { if (o.st === 4 && o.cap === f) a.push(i); return a; }, []); }; // その家の牢にいる者
SG.lostMen = function (f) { return S.o.reduce(function (a, o, i) { if (o.st === 4 && o.f === f) a.push(i); return a; }, []); }; // ほかの家に捕まっている家臣
// 全滅した隊の武将ひとりのゆくえを決める。win: 戦そのものは勝った側か、t: 兵科
SG.fateOf = function (i, by, win, t) {
  var o = S.o[i], f = o.f, F = SG.FATE, L = i === SG.leader(f), me = SG.mine(f), q = SG.P[i], die = win ? F.wdie : F.die, cap = win ? 0 : F.cap, hurt = win ? F.whurt : F.hurt;
  if (o.st !== 1 || q.ty !== '武') return 'safe';
  if (q.role === '猛将') die *= 1.5; if (t === 2) cap *= .7; if (q.role === '忍び') { cap *= .5; die *= .7; } cap *= 1.35 - SG.stat(i, 2) / 200; if (o.r <= 3) die *= .7;
  if (L) { die *= .25; cap *= .4; } // 当主は旗本が身をもって逃がす
  if (me) { var k = S.diff === 'easy' ? .6 : S.diff === 'hard' ? 1 : 1; die *= k; cap *= k; if (S.t < F.calm) { die = 0; cap *= .5; } if (L && S.t < F.lordCalm) die = cap = 0; }
  if (SG.bushi(f) <= F.keep || !SG.foes(f, by)) die = cap = 0; // 人の少ない家は、それ以上失わない
  var r = SG.rand(); return r < die ? 'die' : r < die + cap ? 'cap' : r < die + cap + hurt ? 'hurt' : 'safe';
};
// ゆくえを実際に当てはめる。捕虜はほかの家どうしならその場で決着する
SG.applyFate = function (i, by, k, why) {
  var o = S.o[i], f = o.f, me = SG.mine(f), L = i === SG.leader(f);
  if (k === 'hurt') { SG.leaveArmy(i); o.inj = S.t + SG.FATE.rest; }
  if (k === 'die') { SG.log(SG.house(f) + 'の' + SG.name(i) + 'が、' + SG.house(by) + 'との戦で討ち死にした。', 'life'); if (me || SG.mine(by) || L) SG.chron(SG.name(i) + '、' + SG.house(by) + 'との戦に散る。'); SG.die(i); if (me) SG.report({ title: '討ち死に', o: i, good: false, big: L, text: SG.name(i) + '、' + (why || '乱戦のなか') + '討ち死に。\n最後まで、旗を伏せなかったと申します。', note: '亡くなった者は戻りません。軍団の空いた所は「組み替え」で補えます。' }); }
  if (k === 'cap') { if (me || SG.mine(by)) SG.jail(i, by); else SG.aiCaptive(by, i); }
};
// 野戦のあと、全滅した隊をしらべる。結果は [{ i, k, s }]
SG.fieldFate = function (B, r) {
  var out = [], n = [0, 0], c = { die: 0, cap: 0 };
  SG.shuffle(B.u.filter(function (u) { return u.out === 1; })).forEach(function (u) {
    var by = B.f[1 - u.s], win = r.w === u.s, k = SG.fateOf(u.o, by, win, u.t); if (S.o[u.o].st !== 1) return;
    if ((k === 'die' || k === 'cap') && (n[u.s] >= 2 || k === 'die' && c.die)) k = 'hurt'; // 1度の合戦で失うのは2人まで
    if (k === 'die' || k === 'cap') { n[u.s]++; c[k]++; } out.push({ i: u.o, nm: SG.name(u.o), k: k, s: u.s, f: S.o[u.o].f }); SG.applyFate(u.o, by, k);
  });
  return out;
};
// ---- 捕虜 ----
SG.jail = function (i, by) {
  var o = S.o[i], f = o.f, L = i === SG.leader(f); SG.leaveArmy(i); o.st = 4; o.cap = by; o.capT = S.t; o.duty = false; o.inj = 0;
  SG.log(SG.house(f) + 'の' + SG.name(i) + 'が、' + SG.house(by) + 'に捕らわれた。', 'life'); if (L || SG.mine(f)) SG.chron(SG.name(i) + '、' + SG.house(by) + 'に捕らわれる。');
  if (SG.mine(f)) { var c = SG.ransom(i); SG.report({ title: '捕らわれた', o: i, good: false, big: L, text: SG.WHO(i) + 'が、' + SG.house(by) + 'に捕らわれました。\n命は、まだ無事とのこと。', note: '身代金を払うか、捕虜を交換するか、' + SG.house(by) + 'の本城を落とせば戻ります。放っておくと、敵に寝返ったり、斬られたりすることがあります。「人材」の「捕虜」から、いつでも取り戻せます。', opts: [{ l: '身代金 ' + c + '貫を払う', d: 'すぐに戻る', act: ['ransom', i], cost: c }, { l: 'いまは待つ', d: 'あとで「人材」の「捕虜」から', act: ['none'] }] }); }
  if (L && !S.f[f].dead) { S.f[f].reg = i; SG.succeed(f, i, 'cap'); }
};
SG.ransom = function (i) { var o = S.o[i]; return Math.round((60 + Math.max(0, SG.total5(i) - 200) * 1.6 + o.r * 14) * (S.f[o.f].reg === i ? 2 : 1) / 10) * 10; };
// 捕らえた将のうち、だれをどうするか聞くか。1=みな 2=使えそうな者だけ 3=とくに優れた者だけ 4=聞かない。設定(opts.js)が書きかえる
SG.askLv = 2; SG.FEW = 20;
SG.skilled = function (i) { var v = [0, 1, 2, 3].map(function (k) { return SG.stat(i, k); }).sort(function (a, b) { return b - a; }); return v[0] * 2 + v[1]; }; // 得意な能力2つで見た腕前
SG.rankIn = function (i, f) { var v = SG.skilled(i), l = SG.men(f).filter(function (j) { return SG.P[j].ty === '武'; }); return { k: l.filter(function (j) { return SG.skilled(j) > v; }).length + 1, n: l.length }; }; // その家の武将の中なら何番目か
SG.useful = function (i, lv) { // 使えそうか。家臣とくらべて上位(2なら3割、3なら1割)か、固有の技を持つか、いまある家のもとの当主
  lv = lv || SG.askLv; if (lv === 1) return true; if (lv === 4) return false; var r = SG.rankIn(i, S.p), g = S.o[i].f;
  return SG.skills(i).some(function (n) { return SG.SK[n].u; }) || !S.f[g].dead && S.f[g].reg === i || lv === 2 && r.n < SG.FEW || r.k <= Math.ceil(r.n * (lv === 2 ? .3 : .1));
};
SG.tidy = function (l) { // まとめて片付ける。身代金が取れる者は返し、取れない者は解き放つ
  var r = { n: l.length, sold: 0, gold: 0, free: 0 }; l.forEach(function (i) { if (SG.sellPrice(i) >= 50) { r.sold++; r.gold += SG.sellBack(i); } else { r.free++; SG.capFree(S.p, i); } });
  r.m = !r.n ? '' : r.sold && r.free ? '捕虜' + r.n + '人のうち、' + r.sold + '人を身代金' + r.gold + '貫で返し、' + r.free + '人を解き放った。' : r.sold ? '捕虜' + r.n + '人を、身代金' + r.gold + '貫で返した。' : '捕虜' + r.n + '人を解き放った。'; if (r.m) SG.log(r.m, 'life'); return r;
};
SG.unjail = function (i) { var o = S.o[i]; delete o.cap; delete o.capT; delete o.tryT; };
// もとの家へ帰る。家がなければ野に下る
SG.goHome = function (i, rest) {
  var o = S.o[i], f = o.f; SG.unjail(i);
  if (f < 0 || S.f[f].dead || !SG.alive(f)) { o.st = 2; o.f = -1; o.loc = SG.ri(0, 16); o.duty = false; return false; }
  o.st = 1; o.duty = false; o.inj = S.t + (rest == null ? 1 : rest); if (S.f[f].reg === i) { if (SG.mine(f)) S.reports = S.reports.filter(function (r) { return r.title !== '家督' || r.o !== S.f[f].L; }); S.f[f].reg = null; S.f[f].L = i; SG.log(SG.house(f) + 'に' + SG.name(i) + 'が戻り、ふたたび家を率いる。', 'life'); SG.chron(SG.name(i) + '、' + SG.house(f) + 'に戻る。'); }
  return true;
};
SG.payRansom = function (i) { var o = S.o[i], c = SG.ransom(i), p = S.p, g = o.cap; if (o.st !== 4 || !SG.mine(o.f) || S.f[p].gold < c) return { ok: false, msg: '銭が足りません。' }; S.f[p].gold -= c; S.f[g].gold += c; SG.goHome(i, 0); return { ok: true, c: c }; };
SG.sellBack = function (i) { var o = S.o[i], g = o.f, c = Math.min(SG.ransom(i), Math.floor(S.f[g].gold * .8 / 10) * 10); S.f[g].gold -= c; S.f[S.p].gold += c; SG.addRel(S.p, g, 3); SG.goHome(i, 1); return c; };
SG.sellPrice = function (i) { var g = S.o[i].f; return S.f[g].dead ? 0 : Math.min(SG.ransom(i), Math.floor(S.f[g].gold * .8 / 10) * 10); };
SG.swapFor = function (i) { var o = S.o[i]; return SG.jailed(S.p).filter(function (j) { return S.o[j].f === o.cap; }).sort(function (a, b) { return SG.ransom(a) - SG.ransom(b); }).filter(function (j) { return SG.ransom(j) >= SG.ransom(i) * .6; })[0]; }; // 引きかえにできる相手方の捕虜
SG.swap = function (i, j) { SG.goHome(i, 0); SG.goHome(j, 0); };
// 牢にいる敵の将を、もう一度家臣に誘う(1期に1度、行動1)
SG.persuade = function (i) { var o = S.o[i]; if (o.tryT === S.t) return { ok: false, msg: 'この期は、もう話をしました。' }; if (S.ap < 1) return { ok: false, msg: 'この期の行動は使い切りました。' }; S.ap--; o.tryT = S.t; return { ok: true, win: SG.capJoin(S.p, i) }; };
SG.joinChance = function (f, i) { var q = SG.P[i], o = S.o[i], g = o.f, L = SG.leader(f), T = o.st === 4 ? Math.min(.24, (S.t - o.capT) * .04) : 0; return SG.clamp(.34 + (SG.stat(L, 4) - 50) * .006 + (70 - q.loy) * .008 + (S.f[g].dead ? .28 : 0) - (i === S.f[g].L || S.f[g].reg === i ? .45 : 0) + T, .02, .92); };
SG.capJoin = function (f, i) {
  if (!SG.chance(SG.joinChance(f, i))) return false; var o = S.o[i], g = o.f, L = g >= 0 && !S.f[g].dead && SG.leader(g) === i;
  SG.leaveArmy(i); if (g >= 0 && S.f[g].reg === i) S.f[g].reg = null; o.st = 1; o.f = f; SG.unjail(i); o.duty = true; o.inj = 0; if (L) SG.succeed(g, i, true); if (SG.mine(f)) S.stats.hire++; return true;
};
SG.capFree = function (f, i) { var g = S.o[i].f; if (S.o[i].st === 4) { if (SG.goHome(i, 1)) SG.addRel(f, g, 4); return; } var o = S.o[i]; if (S.f[g].dead) { o.st = 2; o.loc = SG.ri(0, 16); o.f = -1; } else { SG.leaveArmy(i); o.inj = S.t + 1; SG.addRel(f, g, 4); } };
SG.capKill = function (f, i) { var g = S.o[i].f; if (S.f[g].reg === i) S.f[g].reg = null; SG.unjail(i); SG.die(i); if (!S.f[g].dead) SG.addRel(f, g, -10); SG.own(f).forEach(function (c) { S.c[c].loyal = Math.max(5, S.c[c].loyal - 1); }); };
SG.aiCaptive = function (f, i) { if (SG.capJoin(f, i)) return; if (SG.chance(SG.F[f].pers === 'hametsu' ? .3 : .1) && SG.bushi(S.o[i].f) > 4) SG.capKill(f, i); else SG.capFree(f, i); };
// 敵の城を落としたとき、そこに捕らわれていた家臣を助け出す
SG.rescue = function (g, home, last) { return SG.lostMen(S.p).filter(function (i) { return S.o[i].cap === g && (home || last || SG.chance(.35)); }).filter(function (i) { SG.goHome(i, 0); return true; }); };
// 期の終わり。捕虜の身の上が動く
SG.jailTurn = function () {
  var p = S.p; S.o.forEach(function (o, i) {
    if (o.st !== 4) return; var f = o.f, k = o.cap, nm = SG.name(i), T = S.t - o.capT, mine = f === p, held = k === p;
    function tell(title, good, text, note) { if (mine || held) SG.report({ title: title, o: i, good: good, text: text, note: note || '' }); }
    if (S.f[k].dead || !SG.alive(k)) { var back = SG.goHome(i, 0); if (mine && back) tell('帰参', true, '捕らえていた家が滅び、' + nm + 'が戻ってまいりました。'); return; }
    if (!S.f[f].dead && SG.ally(f, k)) { SG.goHome(i, 0); return void tell(mine ? '帰参' : '捕虜を返す', true, '同盟のしるしに、' + nm + 'が' + (mine ? '返されました。' : SG.house(f) + 'へ帰りました。')); }
    if (T < 2) return;
    if (held) {
      if (SG.chance(.03)) { SG.goHome(i, 0); return void tell('牢破り', false, nm + 'が、夜のうちに牢を抜けて逃げました。'); }
      var c = SG.sellPrice(i); if (!S.f[f].dead && c >= 100 && T % 4 === 2 && SG.chance(.5)) SG.report({ title: '身代金の使者', o: SG.leader(f), good: true, text: nm + 'を返してもらいたい。\n' + c + '貫で、どうだ。', opts: [{ l: '返す', d: c + '貫を受け取る', act: ['sellback', i] }, { l: '断る', d: '牢に入れておく', act: ['none'] }] });
      return;
    }
    if (SG.chance(.1)) { SG.goHome(i, 1); return void tell('帰参', true, nm + '、' + SG.house(k) + 'の牢を抜け、ただいま戻りました。', '深手を負っているので、来期まで休みます。'); }
    if (SG.chance(SG.joinChance(k, i) * .22)) { if (S.f[f].reg === i) S.f[f].reg = null; o.st = 1; o.f = k; SG.unjail(i); return void tell('寝返り', false, nm + 'が、' + SG.house(k) + 'に仕えることを選びました。', '人徳の高い当主に仕える者や、忠義に厚い者は寝返りにくくなります。'); }
    if (S.f[f].reg !== i && SG.chance(SG.F[k].pers === 'hametsu' ? .05 : .015)) { SG.capKill(k, i); return void tell('訃報', false, nm + 'が、' + SG.house(k) + 'で斬られました。'); }
  });
};
