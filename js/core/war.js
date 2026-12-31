// 戦の流れ。出陣した軍団が集まり、守り手は野戦か籠城を選ぶ。野戦は軍団どうしの勝ち抜き、そのあと3回の城攻め。
var SG = typeof SG !== 'undefined' ? SG : {};
// 今期の戦の一覧。プレイヤーが関わる戦を先に
SG.warList = function () {
  var m = {}; S.armies.forEach(function (a) { if (a.order == null) return; var g = S.c[a.order].own; if (g !== a.f && SG.foes(a.f, g)) { var k = a.f + '>' + a.order; (m[k] = m[k] || { f: a.f, to: a.order, a: [] }).a.push(a.id); } });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (x, y) { function v(w) { return SG.mine(w.f) ? 0 : SG.mine(S.c[w.to].own) ? 1 : 2; } return v(x) - v(y); });
};
// 味方の移動(戦の前に済ませる)
SG.moveOwn = function () { S.armies.forEach(function (a) { if (a.order != null && S.c[a.order].own === a.f) { var o = a.order; a.order = null; if (SG.room(o, a.f)) { a.loc = o; a.used = true; } } }); };
SG.warStart = function (w) {
  w.a = w.a.filter(function (id) { var a = SG.army(id); return a && a.order === w.to; }); w.g = S.c[w.to].own;
  if (!w.a.length || !SG.foes(w.f, w.g)) { w.a.forEach(function (id) { SG.army(id).order = null; }); return null; }
  w.d = SG.at(w.to, w.g).filter(function (a) { return a.order == null; }).map(function (a) { return a.id; }); // 出陣中の軍団は留守
  w.help = []; SG.C[w.to].nb.forEach(function (n) { if (S.c[n].own === w.g) SG.at(n, w.g).forEach(function (a) { if (a.order == null && !a.used) w.help.push(a.id); }); });
  w.aid = []; SG.C[w.to].nb.forEach(function (n) { // 同盟国からの援軍
    var h = S.c[n].own; if (h === w.g || h === w.f || !SG.ally(h, w.g) || SG.ally(h, w.f) || SG.mine(h) || w.aid.length) return;
    var a = SG.at(n, h).filter(function (a) { return a.order == null && !a.used && SG.total(a) > 1500; }).sort(function (x, y) { return SG.apower(y) - SG.apower(x); })[0];
    if (a && SG.chance(SG.clamp((SG.rel(h, w.g) - 35) / 55, .1, .85))) { w.help.push(a.id); w.aid.push(a.id); }
  });
  if (SG.mine(w.g)) S.hit = S.t; S.f[w.g].hitT = S.t; S.f[w.g].hitF = w.f; w.ai = 0; w.di = 0; w.fields = []; w.loss = [0, 0]; w.phase = 'choose'; w.win = null; w.gold = 0; w.a0 = SG.sum(w.a.map(function (i) { return SG.total(SG.army(i)); })); w.d0 = SG.sum(w.d.map(function (i) { return SG.total(SG.army(i)); }));
  w.a.forEach(function (i) { SG.army(i).tired = false; SG.army(i).used = true; }); w.d.forEach(function (i) { SG.army(i).tired = false; });
  SG.addRel(w.f, w.g, -14); SG.nbF(w.g).forEach(function (h) { if (h !== w.f && h !== w.g && SG.rel(h, w.g) > 60) SG.addRel(h, w.f, -3); });
  return w;
};
// 守り手が野戦を選ぶとき、出す軍団(3つまで。となりの城からの加勢も入れられる)
SG.warField = function (w, ids) { w.line = ids.slice(0, SG.C[w.to].cap); w.line.forEach(function (i) { var a = SG.army(i); a.used = a.used || a.loc !== w.to; }); w.phase = 'field'; };
SG.warSiege = function (w) { w.phase = 'siege'; };
SG.aiDefend = function (w) { // 野戦か籠城か
  var all = w.d.concat(w.help).filter(SG.army).sort(function (x, y) { return SG.apower(SG.army(y)) - SG.apower(SG.army(x)); }).slice(0, SG.C[w.to].cap);
  var my = SG.sum(all.map(function (i) { return SG.apower(SG.army(i)); })), en = SG.sum(w.a.map(function (i) { return SG.apower(SG.army(i)); })), cav = SG.F[w.g].pers === 'haken' ? .1 : SG.trait(w.g, 'hojo hatakeyama tsutsui') ? -.25 : 0;
  return all.length && my > en * (.68 - cav) ? all : null;
};
SG.warBattle = function (w, o) { // 次の野戦。なければ null
  w.a = w.a.filter(SG.army); w.line = (w.line || []).filter(SG.army);
  while (w.ai < w.a.length && SG.army(w.a[w.ai]).beat) w.ai++;
  if (w.phase !== 'field') return null;
  var a = w.a.map(SG.army).filter(function (x) { return !x.beat; })[0], d = w.line.map(SG.army).filter(function (x) { return !x.beat; })[0];
  if (!a) { w.phase = 'end'; w.win = false; return null; }
  if (!d) { w.phase = 'siege'; return null; }
  var B = SG.fbNew(a, d, Object.assign({ land: w.to }, o || {})); B.more = [w.a, w.line].map(function (l) { return l.filter(function (i) { return !SG.army(i).beat; }).length - 1; }); return B; // more: 控えている軍団の数
};
SG.cheer = function (f, d) { SG.own(f).forEach(function (c) { S.c[c].hei = SG.clamp(S.c[c].hei + d, 5, 100); }); }; // 戦の勝ち負けは、国じゅうの兵心に響く
SG.warBattleEnd = function (w, B) {
  var r = SG.fbClose(B); w.loss[0] += r.loss[0]; w.loss[1] += r.loss[1]; r.f = B.f; w.fields.push({ w: r.w, why: r.why });
  var lose = SG.army(r.w === 0 ? B.D : B.A); if (lose) { lose.beat = true; lose.broke = S.t; }
  if (B.over.all) { if (r.w === 1) { w.phase = 'end'; w.win = false; } else w.phase = 'siege'; } // 全軍で退却。寄せ手は国へ帰り、守り手は城に入る
  r.fate = SG.fieldFate(B, r); (w.fate = w.fate || []).push.apply(w.fate, r.fate);
  if (SG.mine(B.f[0]) || SG.mine(B.f[1])) S.stats[SG.mine(B.f[r.w]) ? 'win' : 'lose']++;
  SG.cheer(B.f[1 - r.w], -2); SG.cheer(B.f[r.w], 1);
  if (SG.mine(w.f) && SG.trait(w.g, 'anegakoji')) { /* 山国。城攻めで効く */ }
  return r;
};
// 兵を失う
SG.bleed = function (a, x) { var T = SG.total(a); if (!T) return; a.u.forEach(function (u) { u.n = Math.max(0, Math.round((u.n - x * u.n / T) / 10) * 10); }); };
// 戦のおわり。城が落ちたかどうかで後しまつをする
SG.warEnd = function (w, sack) {
  var z = w.z, c = S.c[w.to], res = { to: w.to, f: w.f, g: w.g, took: false, caps: [], loss: w.loss.map(Math.round), gold: w.gold, fall: false }, as = w.a.map(SG.army).filter(Boolean);
  if (z && (z.over === 'break' || z.over === 'yield')) { res.took = true; SG.fall(w, res, sack); }
  else { c.hit = S.t; if (z) { c.fort = Math.round(Math.max(z.fort, 3)); c.shock = Math.round(Math.max(0, z.mor0 - z.mor)); } /* 城の傷も、城兵の弱りも、次の期へ持ちこす */ as.forEach(function (a) { a.order = null; a.u.slice().forEach(function (u) { if (z && u.n <= 0) { var k = SG.fateOf(u.o, w.g, false, u.t), s = { i: u.o, nm: SG.name(u.o), k: k, s: 0, f: a.f }; (w.fate = w.fate || []).push(s); SG.applyFate(u.o, w.g, k, '城壁の下で'); } }); }); if (z && z.r) SG.gainXp(SG.leader(w.g), 80); SG.log(SG.house(w.f) + 'が' + SG.cname(w.to) + '(' + SG.house(w.g) + ')を攻めたが、退いた。', 'war'); }
  if (SG.mine(w.f) || SG.mine(w.g)) res.caps = (w.fate || []).filter(function (x) { return x.k === 'cap' && !SG.mine(x.f) && res.caps.indexOf(x.i) < 0; }).map(function (x) { return x.i; }).concat(res.caps).filter(function (i) { return S.o[i].st === 4 && S.o[i].cap === S.p; });
  S.armies.forEach(function (a) { delete a.beat; delete a.tired; a.fee = 0; }); S.armies.slice().forEach(SG.sweep); w.phase = 'done'; w.res = res; return res;
};
SG.siegeOut = function (w) { // 城方が城を捨てたときの、兵の行き先。0=逃げる城がない 1=つながる城へ逃げる -1=最後の城(SG.fall と同じ決まり)
  var g = w.g, home = SG.C[w.to].home, open = home ? SG.own(g).filter(function (n) { return n !== w.to && SG.C[n].p === w.to && !SG.at(n, g).length; }) : [];
  return SG.own(g).length === 1 + open.length ? -1 : SG.C[w.to].nb.some(function (n) { return S.c[n].own === g && open.indexOf(n) < 0 && SG.room(n, g); }) ? 1 : 0;
};
SG.fall = function (w, res, sack) {
  var c = S.c[w.to], z = w.z, g = w.g, f = w.f, as = w.a.map(SG.army).filter(Boolean), tea = as.some(function (a) { return SG.guestKind(a) === '茶'; });
  var out = SG.C[w.to].nb.filter(function (n) { return S.c[n].own === g; }), in_ = SG.at(w.to, g).slice();
  // 本城が落ちると、同じ国の軍団のいない支城は門を開く
  var open = SG.C[w.to].home ? SG.own(g).filter(function (n) { return n !== w.to && SG.C[n].p === w.to && !SG.at(n, g).length; }) : [], last = SG.own(g).length === 1 + open.length;
  out = out.filter(function (n) { return open.indexOf(n) < 0; }); res.open = open;
  in_.forEach(function (a) {
    var esc = out.filter(function (n) { return SG.room(n, g); })[0], men = a.u.map(function (u) { return u.o; });
    if (esc != null && !last) { a.loc = esc; a.order = null; a.used = true; SG.bleed(a, SG.total(a) * (z.over === 'yield' ? .12 : .3)); men.forEach(function (i) { if (a.u[0].o !== i && SG.P[i].ty === '武' && SG.chance(z.over === 'yield' ? .08 : .2)) { a.u = SG.fixRows(a.u.filter(function (u) { return u.o !== i; })); res.caps.push(i); } }); }
    else { S.armies = S.armies.filter(function (x) { return x !== a; }); men.forEach(function (i) { if (!last && SG.chance(.45) && i !== SG.leader(g)) res.caps.push(i); }); }
  });
  var left = SG.sum(in_.map(SG.total)), cap0 = SG.maxArmies(f); c.own = f; c.took = S.t; c.from = g; c.shock = 0; c.fort = Math.max(8, Math.round((z.over === 'break' ? z.fort0 * .4 : z.fort * .8) + 6));
  c.loyal = Math.round(SG.clamp(c.loyal * (z.over === 'yield' ? .82 : .66) + (tea ? 10 : 0), 8, 80)); c.hei = Math.round(SG.clamp(c.hei * (z.over === 'yield' ? .8 : .65), 12, 70)); SG.cheer(g, -2); S.f[g].worn = (S.f[g].worn || 0) + 1; if (z.over === 'break') { c.rice = Math.round(c.rice * .92); c.com = Math.round(c.com * .9); }
  open.forEach(function (n) { var x = S.c[n]; x.own = f; x.took = S.t; x.loyal = Math.round(x.loyal * .8); x.hei = Math.round(x.hei * .8); x.fort = Math.round(x.fort * .7); });
  if (SG.mine(f)) { res.levy = SG.addLevy(SG.C[w.to].home, left); res.slot = [cap0, SG.maxArmies(f)]; }
  if (SG.trait(g, 'honganji')) c.loyal = Math.max(8, c.loyal - 10);
  var spoil = Math.round((c.com * 2.2 + 60) * (SG.C[w.to].home ? 1 : .6) * (tea ? 1.5 : 1)) + (last ? Math.round(S.f[g].gold * .5) : 0); if (sack) { spoil += Math.round((c.com * 6 + c.rice * 3) * (SG.C[w.to].home ? 1 : .6)); c.com = Math.round(c.com * .62); c.rice = Math.round(c.rice * .75); c.loyal = Math.max(5, c.loyal - 25); S.f[f].bad = S.t + 7; SG.clans().forEach(function (h) { if (h !== f) SG.addRel(f, h, -6); }); }
  S.f[f].gold += spoil; res.gold += spoil;
  // 入城: 最初の軍団から3つまで
  as.forEach(function (a) { a.order = null; if (SG.room(w.to, f)) { a.loc = w.to; } }); if (SG.mine(f)) S.stats.took++;
  S.o.forEach(function (o, i) { if (o.st === 2 && o.no) delete o.no[f]; });
  SG.log(SG.house(f) + 'が' + SG.house(g) + 'から' + SG.cname(w.to) + 'を奪った。', 'war'); if (SG.C[w.to].home || SG.mine(f) || SG.mine(g)) SG.chron(SG.house(f) + '、' + SG.cname(w.to) + 'を落とす。');
  if (last) { res.fall = true; SG.ruin(g, f, res); }
  res.caps = res.caps.filter(function (i) { return S.o[i].st === 1; }); res.caps.forEach(SG.leaveArmy);
  if (SG.mine(f)) { res.saved = SG.rescue(g, SG.C[w.to].home, last); res.caps.forEach(function (i) { SG.jail(i, f); }); } else { res.caps.forEach(function (i) { if (SG.mine(S.o[i].f) && !last) SG.jail(i, f); else SG.aiCaptive(f, i); }); res.caps = []; }
};
SG.ruin = function (g, f, res) { // 家がほろぶ
  if (SG.mine(g)) S.fell = { f: f, L: SG.leader(f), nm: SG.name(SG.leader(f)), c: res.to }; // 終わりの画面に出す、滅ぼした相手
  S.f[g].dead = true; S.f[g].lord = null; S.f[g].gold = 0; SG.vassals(g).forEach(function (v) { S.f[v].lord = null; });
  S.armies = S.armies.filter(function (a) { return a.f !== g; });
  S.o.forEach(function (o, i) { if (o.st === 1 && o.f === g) { if (i === SG.leader(g) ? SG.chance(.7) : SG.chance(.5)) { if (res.caps.indexOf(i) < 0) res.caps.push(i); } else if (res.caps.indexOf(i) < 0) { o.st = 2; o.f = -1; o.lost = S.t; o.loc = SG.C[SG.pick([res.to].concat(SG.C[res.to].nb))].p; o.duty = false; } } });
  SG.log(SG.house(g) + 'は滅んだ。', 'fall'); SG.chron(SG.house(g) + '、滅ぶ。');
};
SG.die = function (i) { var o = S.o[i], f = o.f, was = o.st; SG.leaveArmy(i); o.st = 3; SG.setHeir(i); if (was === 1 && f >= 0 && !S.f[f].dead && S.f[f].L === i) SG.succeed(f, i); if (f >= 0 && S.f[f].reg === i) S.f[f].reg = null; };
SG.succeed = function (f, old, left) {
  var was = SG.name(old), men = SG.men(f).filter(function (i) { return SG.P[i].ty === '武'; }), h = SG.F[f].heir.map(function (n) { return SG.byName[n]; }).filter(function (i) { return i != null && i !== old && S.o[i].st === 1 && S.o[i].f === f && !S.o[i].nm; })[0];
  // 決まった跡継ぎがいなければ、一門のうち大人で一番の者。それもいなければ、亡くなった当主の子が継ぐ
  if (h == null && (left || SG.year() < SG.HEIR_FROM)) h = men.filter(function (i) { return SG.sei(i) === SG.sei(old) && SG.age(i) >= 15; }).sort(function (a, b) { return SG.total5(b) - SG.total5(a); })[0];
  if (h == null && !left) { SG.reborn(old, f, SG.ri(18, 26)); h = old; }
  if (h == null) h = men.sort(function (a, b) { return SG.stat(b, 0) + SG.stat(b, 3) + SG.stat(b, 4) - SG.stat(a, 0) - SG.stat(a, 3) - SG.stat(a, 4); })[0];
  if (h == null) { h = S.o.reduce(function (a, o, i) { return a == null && o.st === 2 && SG.P[i].ty === '武' ? i : a; }, null); if (h != null) SG.hire(f, h); }
  if (h == null) return; S.f[f].L = h; SG.own(f).forEach(function (c) { S.c[c].loyal = Math.max(5, S.c[c].loyal - 6); });
  SG.log(SG.house(f) + 'は' + SG.name(h) + 'が跡を継いだ。', 'life'); SG.chron(was + (left === 'cap' ? '捕らわれ、' : left ? '去り、' : '没し、') + SG.name(h) + 'が' + SG.house(f) + 'を継ぐ。');
  if (SG.mine(f)) SG.report({ title: '家督', o: h, good: true, big: true, text: left === 'cap' ? was + '様がお戻りになるまで、\nこの' + SG.name(h) + 'が家をお預かりいたす。' : was + '様のご遺志、' + (h === old ? '嫡男の' : 'この') + SG.name(h) + 'が継ぎまする。\n皆の者、力を貸してくれ。' });
};
// 画面なしで最後まで
SG.autoWar = function (w) {
  if (!SG.warStart(w)) return null; var ln = SG.aiDefend(w); if (ln) SG.warField(w, ln); else SG.warSiege(w);
  var B; while ((B = SG.warBattle(w))) { SG.fbAuto(B); SG.warBattleEnd(w, B); }
  if (w.phase === 'siege') { SG.siegeNew(w); SG.siegeRun(w); }
  return SG.warEnd(w, SG.F[w.f].pers === 'hametsu' && SG.chance(.3));
};
