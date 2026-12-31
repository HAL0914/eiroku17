// 銭の見通し。1期の支払い、軍団を保つのに最低限いる銭、それを割りこむ使い方への確認。計算は state.js の SG.earn / SG.keep
var UI = typeof UI !== 'undefined' ? UI : {};
(function () {
  function n(v) { return UI.num(v); }
  // 上の帯。いつも見えていて、押すと「銭のみつもり」が開く
  UI.purse = function () {
    var p = S.p, k = SG.keep(p), low = SG.armies(p).length && S.f[p].gold < k.min, e = UI.$('purse');
    e.className = low ? 'low' : ''; e.innerHTML = '<span>1期の支払い <b>' + n(SG.earn(p, SG.term()).out) + '貫</b></span><span>最低限いる銭 <b>' + n(k.min) + '貫</b></span>';
  };
  UI.P.money = function () {
    var p = S.p, q = SG.term(), x = SG.earn(p, q), y = SG.earn(p, 3), g = SG.gifts(p, q), k = SG.keep(p), gold = S.f[p].gold, u = x.up, s = UI.head('銭のみつもり', '手もと ' + n(gold) + '貫');
    function row(h, v, t) { return '<tr><th>' + h + '</th><td>' + v + '</td><td>' + t + '</td></tr>'; }
    s += '<div class="keep' + (gold < k.min ? ' low' : '') + '"><div><small>1期の支払い</small><b>' + n(x.out) + '貫</b></div><div><small>最低限いる銭</small><b>' + n(k.min) + '貫</b></div></div>';
    s += '<p class="' + (gold < k.min ? 'warn' : 'none') + '">' + (gold < k.now ? 'このままでは、この期の終わりに兵へ払う銭が' + n(k.now - gold) + '貫足りません。小さな軍団から散っていきます。' : gold < k.min ? 'この期は払えますが、次の年貢の前に銭が尽きます。' : k.min ? '手もとにこれだけ残しておけば、次の年貢が入るまで、いまの軍団を保てます。' : 'いまは、入ってくる銭だけで軍団を保てます。') + '</p>';
    s += '<h3>この期の終わり</h3><table class="mt">' + row('商業', '+' + n(x.com), '毎期') + row('農業', '+' + n(x.rice), '初秋に' + n(y.rice) + '、早春に半分') + (x.tri ? row('従属先へ', '−' + n(x.tri), '収入の2割ほど') : '') + (g ? row('貢ぎもの', '+' + n(g), '支払いのあとに届く') : '')
      + row('兵の維持', '−' + n(u.army), '約40人で1貫') + row('家臣の禄', '−' + n(u.staff), '級が高いほど多い') + row('領地の費え', (u.land ? '−' : '') + n(u.land), '領地が増えるほど重い') + '</table>';
    // いまの国と軍団のまま、何も使わないとしたときの6期
    s += '<h3>この先の6期 <small>何も使わない場合</small></h3><table class="mt look"><tr><th>期</th><td>入る</td><td>払う</td><td>残り</td></tr>';
    for (var i = 0, v = gold; i < 6; i++) { var t = (q + i) % 6, e = SG.earn(p, t), short = v + e.inc < e.out; v += e.inc - e.out; s += '<tr' + (short ? ' class="neg"' : '') + '><th>' + SG.TERMS[t] + '</th><td>+' + n(e.inc + SG.gifts(p, t)) + '</td><td>−' + n(e.out) + '</td><td>' + (short ? '足りない' : n(v + SG.gifts(p, t))) + '</td></tr>'; if (short) break; v += SG.gifts(p, t); }
    return s + '</table><p class="none">城が増えると、領地の費えも増えます。戦での出入りは入っていません。</p>';
  };
  // はじめて政務を開いたときの1枚。行動の回数と、最低限いる銭の見方だけ。この端末で1度きり(読み込んだ記録でも、始めたばかりでなければ出さない)
  UI.govFirst = function () {
    if (UI.test || S.t > 6 || !Opt.once('gov')) return; var p = S.p, k = SG.keep(p), m = SG.apmax(p), i, pip = ''; for (i = 0; i < m; i++) pip += '<i class="on"></i>';
    G.card({ html: '<div class="gov1"><h2>政務のまえに</h2><section><div class="ap" aria-hidden="true"><span>行動</span>' + pip + '</div><p>1期に使えるのは<b>' + m + '回</b>。政務・人材・外交で分け合い、次の期にもどります。出陣と補充では減りません。</p></section><section><div class="pu" aria-hidden="true">最低限いる銭 <b>' + n(k.min) + '貫</b></div><p>次の年貢まで軍団を保つための銭です。<b>これより多い分</b>が、自由に使える銭です。' + (k.min ? '割りこむ前には確認が出ます。' : 'いまは収入だけで足りるので0貫です。') + '</p></section></div>', opts: [{ l: 'わかった', d: '' }] });
  };
  // cost 貫を使い、1期の支払いが up 貫増えるとき、軍団を保てるか。lv 2: この期の終わりに散る / 1: 次の年貢の前に尽きる
  UI.short = function (cost, up) { var p = S.p, g = S.f[p].gold - cost, k = SG.keep(p, up); return !SG.armies(p).length || g >= k.min ? null : { lv: g < k.now ? 2 : 1, left: g, k: k, up: up || 0 }; };
  UI.warn = function (w, cost, alt) {
    var k = SG.scatter(S.p, cost, w.up);
    return { title: '銭が足りなくなります', o: SG.adviser(), good: false, text: w.lv === 2 ? 'それを使うと、兵に払う銭が足りませぬ。\nこの期の終わりに、' + (k ? k + 'つの' : '') + '軍団が散り散りになります。' : 'それを使うと、次の年貢が入る前に、\n兵に払う銭が尽きてしまいます。', note: '使う銭 ' + n(cost) + '貫 → 手もとの残り ' + n(Math.max(0, w.left)) + '貫\n軍団を保つのに最低限いる銭 ' + n(w.k.min) + '貫', opts: [{ l: 'やめておく', d: '' }, { l: 'それでも使う', d: w.lv === 2 ? '軍団が消えるおそれがあります' : '' }].concat(alt || []) };
  };
  // 銭を使う前に通す。最低限いる銭を割りこむときだけ、確認を取ってから fn を動かす。alt: ほかの手 {l, d, fn}
  UI.spend = function (cost, up, fn, alt) {
    var w = cost > 0 ? UI.short(cost, up) : null; if (!w) return fn();
    G.card(UI.warn(w, cost, alt)).then(function (k) { if (k === 1) fn(); });
  };
})();
