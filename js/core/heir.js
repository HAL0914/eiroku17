// 代替わり。名簿の人物が亡くなると、その子が同じ番号を継いで世に出る。だから、期限なしで何代でも続けられる
// 子の印は S.o[i] に置く: nm=名 pa=父の名 b=生まれ年 d=寿命の年 va=能力の父との差 g=何代目か / hy=子が元服する年(まだ世に出ていないとき)
var SG = typeof SG !== 'undefined' ? SG : {};
SG.HEIR_FROM = 1578; // この年からは、亡くなった武将の子が数年で元服する。それまでは名簿の若い世代が出てくる
(function () {
  // 姓が2文字でない人(3文字の名は1文字、5文字の名は3文字が基本。そうでないもの)
  var SEI = { '木下藤吉郎': 2, '竹中半兵衛': 2, '風魔小太郎': 2, '藤林長門守': 2, '柘植三之丞': 2, '黒田官兵衛': 2, '杉谷善住坊': 2, '鈴木出羽守': 2, '下山平兵衛': 2, '日置大膳亮': 2, '大宮含忍斎': 2, '後藤又兵衛': 2, '塙団右衛門': 1, '鬼小島弥太郎': 3, '城戸弥左衛門': 2, '板部岡江雪斎': 3, '石川五右衛門': 2, '山田八右衛門': 2, '大沢次郎左衛門': 2 };
  // 父の名から1字をもらえない名(通称や号)
  var ALIAS = /半蔵|幻庵|一鉄|卜全|孫一|丹波|弾正|監物|才蔵|慶次|鹿介|左近|右近|織部|小六|段蔵|玄以|牛一|勘助|将監|小猿|勢源|浄雲|道順|友梅|幽斎|卜伝|胤栄|証意|.{3,}/, HEAD = '信正吉重久宗義勝光政忠秀', TAIL = '忠政秀正重次高光清吉房親成勝盛直継俊久康義宗定元益広孝貞昌則長家通矩輝', NYO = ['宣如', '琢如', '良如', '寂如', '常如', '住如', '湛如', '従如'];
  SG.sei = function (i) { var n = SG.P[i].n; if (n === '木下藤吉郎' && S && S.flag.hashiba) return '羽柴'; return n.slice(0, SEI[n] || (n.length === 3 ? 1 : n.length === 5 ? 3 : 2)); };
  function used(n) { return SG.byName[n] !== undefined || S.o.some(function (o) { return o.nm === n || o.pa === n; }); }
  SG.childName = function (i) {
    var fa = SG.name(i), s = SG.sei(i), g = fa.slice(s.length), k, n;
    if (/如$/.test(g)) { for (k = 0; k < NYO.length; k++) if (!used(s + NYO[k])) return s + NYO[k]; }
    var h = g.length === 2 && !ALIAS.test(g) ? g[0] : SG.pick(HEAD.split('')), l = SG.shuffle(TAIL.split('').filter(function (c) { return c !== h && c !== g[1]; }));
    for (k = 0; k < l.length; k++) { n = s + h + l[k]; if (!used(n)) return n; }
    l = SG.shuffle(HEAD.split('')); for (k = 0; k < l.length; k++) { n = s + l[k] + h; if (l[k] !== h && !used(n)) return n; } return s + h + SG.pick(l);
  };
  // その子を世に出す。age: 出てくるときの歳
  SG.reborn = function (i, f, age) {
    var o = S.o[i], p = SG.P[i], y = SG.year(), fa = SG.name(i), r0 = o.r; o.nm = SG.childName(i); o.pa = fa; o.g = (o.g || 1) + 1; o.b = y - age; o.d = o.b + SG.ri(56, 80); o.va = [0, 0, 0, 0, 0].map(function () { return SG.ri(-9, 7); });
    o.r = SG.clamp(Math.max(SG.rank0(p, p.b + age), Math.round(r0 * .45)), 1, 10); o.x = SG.XP[o.r]; o.ext = 0; o.inj = 0; o.duty = false; delete o.sick; delete o.tr; delete o.hl; delete o.hy; delete o.no; delete o.lost; SG.unjail(i);
    if (f >= 0) { o.st = 1; o.f = f; } else { o.st = 2; o.f = -1; o.loc = SG.ri(0, 16); }
  };
  // 亡くなったときに、子が元服する年を決めておく
  SG.setHeir = function (i) { if (SG.P[i].ty === '武' && SG.year() >= SG.HEIR_FROM) S.o[i].hy = SG.year() + SG.ri(1, 4); };
  // 年のはじめ。元服する子を返す
  SG.heirsUp = function () {
    var y = SG.year(), come = []; if (y < SG.HEIR_FROM) return come;
    S.o.forEach(function (o, i) { if (o.st !== 3 || SG.P[i].ty !== '武') return; if (o.hy == null) { if (y > SG.dieY(i) + 2) o.hy = y + SG.ri(1, 6); return; } if (o.hy > y) return; var f = o.f >= 0 && SG.alive(o.f) && !S.f[o.f].dead ? o.f : -1; SG.reborn(i, f, SG.ri(16, 22)); if (f === S.p) come.push(i); });
    return come;
  };
})();
SG.bornY = function (i) { var o = S.o[i]; return o.nm ? o.b : SG.P[i].b; };
SG.dieY = function (i) { var o = S.o[i]; return (o.nm ? o.d : SG.P[i].d) + o.ext; };
SG.capS = function (i, k) { var o = S.o[i]; return SG.clamp(SG.P[i].m[k] + (o.va ? o.va[k] : 0), 5, 100); }; // 能力の上限
// 1582年で幕が下りていたころの記録を、続きから遊べるようにする
SG.revive = function (x) {
  // 治水と兵心がなかったころ(Ver. 1.2まで)の記録。毎期の自動の投資はなくなったので(Ver. 1.4)、残っている印も消す
  if (x && x.c) x.c.forEach(function (c, i) { if (c.water == null) c.water = Math.max(SG.C[i].water, 45); if (c.hei == null) c.hei = Math.max(SG.C[i].hei, 50); }); if (x && x.opt) x.opt.auto = false;
  if (x && x.over && (x.over.k === 'great' || x.over.k === 'live')) { x.over = null; var c = x.chron[x.chron.length - 1]; if (c && /時代を越える。|乱世を生き抜く。/.test(c[1])) x.chron.pop(); } return x;
};
