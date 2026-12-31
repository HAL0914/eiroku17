// 選んで進む出来事。史実をもとにした「もしも」。条件がそろった期のはじめに1つ起きる。
// go() は { msg, good } を返す。戦になるものは { battle, me, after(win) }。
var SG = typeof SG !== 'undefined' ? SG : {};
(function () {
  function I(n) { return SG.byName[n]; }
  function at(n, id) { var i = I(n); return i != null && !S.o[i].nm && S.o[i].st === 1 && S.o[i].f === SG.fid(id) ? i : null; }
  function mine(n) { var i = I(n); return i != null && !S.o[i].nm && S.o[i].st === 1 && S.o[i].f === S.p ? i : null; }
  function me() { return S.f[S.p]; } function own() { return SG.own(S.p); } function n(f) { return SG.kuni(f); }
  function is(id) { return SG.F[S.p].id === id; } function gold(v) { me().gold = Math.max(0, me().gold + v); }
  function all(k, v) { own().forEach(function (c) { S.c[c][k] = SG.clamp(S.c[c][k] + v, 5, SG.capOf(c, k)); }); }
  function join(i) { if (S.o[i].st === 4) SG.unjail(i); var f = S.o[i].f; SG.leaveArmy(i); S.o[i].st = 1; S.o[i].f = S.p; if (f >= 0 && f !== S.p && !S.f[f].dead && SG.leader(f) === i) SG.succeed(f, i, true); S.o[i].duty = false; S.o[i].inj = 0; }
  function role(r) { var m = SG.men(S.p).filter(function (i) { return SG.P[i].ty === '武' && i !== SG.leader(S.p); }), a = m.filter(function (i) { return r.indexOf(SG.P[i].role) >= 0; }); return (a.length ? a : m.length ? m : [SG.leader(S.p)]).sort(function (a, b) { return SG.total5(b) - SG.total5(a); })[0]; }
  function rel(id, v) { SG.addRel(S.p, SG.fid(id), v); }
  function halve(f, k) { SG.armies(f).forEach(function (a) { SG.bleed(a, SG.total(a) * k); }); }
  function fake(f, ids, m) { return { id: -1 - SG.ri(1, 9999), f: f, loc: 16, guest: null, u: ids.filter(function (i) { return i != null; }).slice(0, 4).map(function (i) { var t = SG.bestType(i); return { o: i, t: t, n: Math.round(SG.maxT(i, t) * m / 10) * 10 }; }) }; }
  var owari = 16, suruga = 6, mino = 8;
  SG.STORY = [
    { id: 'okehazama', bgm: 'omen', title: '桶狭間', face: function () { return I('今川義元'); },
      when: function () { return is('oda') && S.t >= 2 && S.t <= 8 && at('今川義元', 'imagawa') != null && S.c[suruga].own === SG.fid('imagawa') && S.c[owari].own === S.p && SG.at(owari, S.p).length && !SG.ally(S.p, SG.fid('imagawa')); },
      text: '今川義元が、大軍を率いて尾張へ向かってくる。評定では籠城の声ばかりが上がった。\n夜更け、物見が駆け込む。「義元の本隊、桶狭間にて休んでおります!」\n空には黒い雲が広がっている。',
      choices: [
        { l: '雨にまぎれて本陣を突く', d: '尾張の軍団で義元の首をねらう。勝てば今川は大きく崩れる', go: function () {
          var a = SG.at(owari, S.p).sort(function (x, y) { return SG.apower(y) - SG.apower(x); })[0], y = I('今川義元'), d = fake(SG.fid('imagawa'), [y, at('松井宗信', 'imagawa'), at('井伊直盛', 'imagawa'), at('庵原忠胤', 'imagawa')], 1.15), B = SG.fbNew(a, d, { wx: 'rain', land: owari });
          B.u.forEach(function (u) { if (u.s) { u.m = 46; SG.addBuff(u, 'def', -.25, 4); } else { u.m = 96; u.tp = u.tpm; } }); B.title = '桶狭間の戦い'; B.fake = 1;
          return { battle: B, me: 0, after: function (w) {
            var im = SG.fid('imagawa'); if (!w) { all('loyal', -6); return { msg: '奇襲は失敗した。それでも今川の兵は嵐に足を取られ、駿河へ引き返していった。', good: false }; }
            SG.die(y); halve(im, .45); SG.own(im).forEach(function (c) { S.c[c].loyal = Math.max(20, S.c[c].loyal - 18); S.c[c].fort = Math.round(S.c[c].fort * .7); }); gold(600); all('loyal', 12); SG.gainXp(I('織田信長'), 700); SG.chron('桶狭間。今川義元、討ち死に。');
            return { msg: '今川義元、討ち死に!\n織田の名は天下にとどろいた。今川の兵は大きく減り、戦利の銭600貫を得た。', good: true };
          } };
        } },
        { l: '清洲に籠もってやり過ごす', d: '尾張の城防と民心が少し下がるが、戦わずにすむ', go: function () { S.c[owari].fort = Math.round(S.c[owari].fort * .8); all('loyal', -8); return { msg: '今川の大軍は村を焼き、やがて兵糧が尽きて引き上げた。', good: false }; } },
        { l: '銭を積んで和を請う', d: '400貫。今川と12期の同盟', ok: function () { return me().gold >= 400; }, go: function () { gold(-400); SG.makeAlly(S.p, SG.fid('imagawa'), 12); return { msg: '今川と和を結んだ。家臣たちは黙って席を立った。', good: false }; } }] },
    { id: 'okehazama2', bgm: 'omen', title: '桶狭間の雨', face: function () { return I('今川義元'); },
      when: function () { return is('imagawa') && S.t >= 2 && S.t <= 8 && mine('今川義元') != null && at('織田信長', 'oda') != null; },
      text: '尾張への道の途中、桶狭間で昼餉をとる。村の者が酒を運んできた。\n西の空が、にわかに暗くなる。何か胸さわぎがする。',
      choices: [
        { l: '丘に見張りを立て、守りを固める', d: '織田の奇襲を待ちかまえて討つ', go: function () { halve(SG.fid('oda'), .4); S.c[owari].fort = Math.round(S.c[owari].fort * .6); return { msg: '雨の中から織田の兵が飛び出してきた。だが槍ぶすまが待っていた。\n織田の兵は大きく減り、尾張の城の守りも弱った。', good: true }; } },
        { l: '輿を急がせ、駿河へ引く', d: '何も失わない', go: function () { return { msg: '嵐が過ぎると、丘には無数の足跡が残っていた。\n「……あぶないところであったな」', good: true }; } }] },
    { id: 'kiyosu', title: '清洲の客', face: function () { return is('oda') ? I('徳川家康') : I('織田信長'); },
      when: function () { return S.t >= 4 && (is('oda') || is('tokugawa')) && SG.alive(SG.fid('oda')) && SG.alive(SG.fid('tokugawa')) && at('徳川家康', 'tokugawa') != null && at('織田信長', 'oda') != null && !SG.ally(SG.fid('oda'), SG.fid('tokugawa')) && SG.lord(SG.fid('tokugawa')) < 0; },
      text: '織田信長と徳川家康が、清洲の広間で向き合った。供はわずか。\n「幼き日に、川で遊んだのを覚えておるか」\n「はい。……背中を預け合えませぬか」',
      choices: [
        { l: '手を取り合う', d: '織田と徳川が30期の同盟を結ぶ', go: function () { SG.makeAlly(SG.fid('oda'), SG.fid('tokugawa'), 30); SG.setRel(SG.fid('oda'), SG.fid('tokugawa'), 85); return { msg: '清洲で固い同盟が結ばれた。片方の背中は、もう気にしなくてよい。', good: true }; } },
        { l: '断って、いつか討つ', d: '同盟はしない。友好 -15', go: function () { SG.addRel(SG.fid('oda'), SG.fid('tokugawa'), -15); return { msg: '相手は静かに頭を下げ、去っていった。', good: false }; } }] },
    { id: 'sunomata', title: '川べりの一夜城', face: function () { return I('木下藤吉郎'); },
      when: function () { return is('oda') && S.t >= 6 && mine('木下藤吉郎') != null && S.c[mino].own !== S.p && SG.foes(S.p, S.c[mino].own) && S.c[owari].own === S.p; },
      text: '「殿、墨俣に城を築けば、美濃は目の前。川の上から材木を流し、一晩で組み上げてみせまする」\n木下藤吉郎が、にやりと笑う。',
      choices: [
        { l: 'やらせてみる', d: '200貫。うまくいけば美濃の城防が大きく下がる', ok: function () { return me().gold >= 200; }, go: function () { gold(-200); var i = I('木下藤吉郎'), c = S.c[mino]; if (SG.chance(.75)) { c.fort = Math.max(10, Math.round(c.fort - 34)); c.loyal = Math.max(10, c.loyal - 12); SG.gainXp(i, 600); return { msg: '夜が明けると、墨俣に城が立っていた!\n美濃の城防 -34、民心 -12。藤吉郎は大きな功を立てた。', good: true }; } SG.gainXp(i, 120); return { msg: '敵に気づかれ、材木は流された。藤吉郎は泥まみれで戻ってきた。', good: false }; } },
        { l: '見送る', d: '何も起きない', go: function () { return { msg: '藤吉郎は残念そうに下がった。', good: false }; } }] },
    { id: 'hanbei', title: '十六人の城取り', face: function () { return I('竹中半兵衛'); },
      when: function () { return S.t >= 14 && at('竹中半兵衛', 'saito') != null && !is('saito') && SG.nbF(S.p).indexOf(SG.fid('saito')) >= 0; },
      text: '斎藤家の竹中半兵衛が、わずか十六人で主君の城を乗っ取り、すぐに返して山にこもったという。\n「主君を諫めたまでのこと。いまは書を読んで暮らしております」',
      choices: [
        { l: '三たび訪ねて迎える', d: '200貫。半兵衛が仕えるかもしれない', ok: function () { return me().gold >= 200; }, go: function () { gold(-200); var i = I('竹中半兵衛'); if (SG.chance(mine('木下藤吉郎') != null ? .85 : .6)) { join(i); S.stats.hire++; return { msg: '「そこまで仰せなら」\n竹中半兵衛が家中に加わった!', good: true }; } return { msg: '庵はもぬけの殻だった。', good: false }; } },
        { l: '混乱に乗じて噂をまく', d: '60貫。斎藤家の国の民心と城防が下がる', go: function () { gold(-60); SG.own(SG.fid('saito')).forEach(function (c) { S.c[c].loyal = Math.max(10, S.c[c].loyal - 18); S.c[c].fort = Math.round(S.c[c].fort * .75); }); return { msg: '「斎藤はもう終わりだ」\n噂は一晩で美濃じゅうに広がった。', good: true }; } }] },
    { id: 'kenka', title: '猿と熊', face: function () { return I('柴田勝家'); },
      when: function () { return S.t >= 9 && mine('柴田勝家') != null && mine('木下藤吉郎') != null; },
      text: '軍議で、柴田勝家と木下藤吉郎が言い争いになった。\n「草履取り上がりが、戦を語るな!」\n「力まかせでは、城は落ちませぬ」\n皆があなたを見ている。',
      choices: [{ l: '勝家の肩を持つ', d: '勝家に功績 +400', go: function () { SG.gainXp(I('柴田勝家'), 400); return { msg: '勝家は胸を張り、藤吉郎は笑って頭をかいた。目は笑っていない。', good: true }; } }, { l: '藤吉郎の肩を持つ', d: '藤吉郎に功績 +400', go: function () { SG.gainXp(I('木下藤吉郎'), 400); return { msg: '「さすがは殿!」\n勝家は足音荒く出ていった。', good: true }; } }, { l: '二人に酒をつぐ', d: '80貫。二人とも功績 +220', go: function () { gold(-80); SG.gainXp(I('柴田勝家'), 220); SG.gainXp(I('木下藤吉郎'), 220); return { msg: '夜が更けるころには、二人は肩を組んで歌っていた。', good: true }; } }] },
    { id: 'kawanakajima', bgm: 'field_final', title: '川中島', face: function () { return I('上杉謙信'); },
      when: function () { return S.t >= 7 && S.t % 6 === 3 && !is('takeda') && !is('uesugi') && at('武田信玄', 'takeda') != null && at('上杉謙信', 'uesugi') != null && !SG.ally(SG.fid('takeda'), SG.fid('uesugi')); },
      text: '霧の川中島で、武田信玄と上杉謙信がぶつかった。\n謙信はただ一騎で、信玄の本陣に斬り込んだという。両家とも深く傷ついた。',
      choices: [{ l: '信玄に見舞いを送る', d: '120貫。武田との友好 +25', go: function () { cut(); gold(-120); rel('takeda', 25); return { msg: '「かたじけない」\n短い返書に、花押だけが力強かった。', good: true }; } }, { l: '謙信に見舞いを送る', d: '120貫。上杉との友好 +25', go: function () { cut(); gold(-120); rel('uesugi', 25); return { msg: '越後から、見事な太刀がひと振り届いた。', good: true }; } }, { l: '静かに見守る', d: '両家の兵は3割減る', go: function () { cut(); return { msg: '川霧が晴れると、そこには折れた旗だけが残っていた。', good: true }; } }] },
    { id: 'rakuichi', title: '楽市', face: function () { return role(['奉行']); }, when: function () { return n(S.p) >= 2 && S.t >= 6; },
      text: '「座の決まりを取り払い、だれでも商いができるようにすれば、町は栄えましょう。\nただし、古くからの商人と寺は怒りまする」',
      choices: [{ l: '市を開く', d: 'すべての国の商業 +12。本願寺との友好 -15', go: function () { own().forEach(function (c) { S.c[c].com = Math.min(SG.C[c].com[1], S.c[c].com + 12); }); rel('honganji', -15); return { msg: '諸国から商人が集まりはじめた。', good: true }; } }, { l: '座から冥加金を取る', d: '銭500貫。民心 -5', go: function () { gold(500); all('loyal', -5); return { msg: '商人たちは渋い顔で500貫を納めた。', good: true }; } }] },
    { id: 'nanban', title: '海のむこうの客', face: function () { return I('ルイス・フロイス') != null ? I('ルイス・フロイス') : role(['奉行']); }, when: function () { return S.t >= 16 && own().some(function (c) { return SG.C[c].port; }); },
      text: '背の高い異国の男が、地球儀と葡萄酒を携えてやってきた。\n「布教をお許しくだされば、良い鉄砲と硝石を都合いたしましょう」',
      choices: [{ l: '布教を許す', d: '軍団の兵が全て満ちる。本願寺との友好 -20', go: function () { SG.armies(S.p).forEach(function (a) { a.u.forEach(function (u) { u.n = Math.max(u.n, SG.maxT(u.o, u.t)); }); }); rel('honganji', -20); return { msg: '港に荷が揚がった。新しい鉄砲と南蛮の銭を目当てに、兵が集まってくる。', good: true }; } }, { l: '地球儀だけ受け取る', d: '当主に功績 +500', go: function () { SG.gainXp(SG.leader(S.p), 500); return { msg: '「地が丸いとは、理にかなう」\nその一言は、諸国の語り草になった。', good: true }; } }] },
    { id: 'kikin', title: '長雨の飢え', face: function () { return role(['奉行']); }, when: function () { return S.t >= 8 && SG.term() === 4 && me().gold > 500; },
      text: '長雨で、村に食べるものがない。城の蔵には米がある。\n「蔵を開けば民は救われます。されど、兵を養う銭も減りまする」',
      choices: [{ l: '蔵を開く', d: '銭の4分の1を使う。すべての国の民心 +15', go: function () { gold(-Math.round(me().gold * .25)); all('loyal', 15); return { msg: '民は城に向かって手を合わせた。', good: true }; } }, { l: '兵を優先する', d: '民心 -10', go: function () { all('loyal', -10); return { msg: '村から、煙が上がらなくなった。', good: false }; } }] },
    { id: 'yoshiaki', title: '流浪の使い', face: function () { return I('明智光秀'); }, when: function () { return S.t >= 12 && n(S.p) >= 3 && S.o[I('明智光秀')].st === 2 && !S.o[I('明智光秀')].nm; },
      text: '諸国を流れ歩いていた明智光秀が、都の公方の使いとしてやってきた。\n「あなたさまのお力で、都に静けさを取り戻していただきたい」',
      choices: [{ l: '公方を助けると約束する', d: '200貫。光秀が加わる。足利との友好 +20、三好との友好 -15', go: function () { gold(-200); join(I('明智光秀')); S.stats.hire++; if (!is('ashikaga')) rel('ashikaga', 20); if (!is('miyoshi')) rel('miyoshi', -15); return { msg: '明智光秀が家中に加わった。', good: true }; } }, { l: '丁重に断る', d: '何も起きない', go: function () { return { msg: '光秀は深く頭を下げ、雪の中を去った。', good: false }; } }] },
    { id: 'chaki', title: '茶入と火薬', face: function () { return I('松永久秀'); }, when: function () { return n(S.p) >= 4 && at('松永久秀', 'miyoshi') != null && !is('miyoshi'); },
      text: '三好家の松永久秀から、天下の名物茶入が届いた。\n「三好にはもう先がござらぬ。わしを使うてみませぬか」\n文の墨から、火薬の匂いがする。',
      choices: [{ l: '久秀を召し抱える', d: '知略の名将が加わる。三好との友好 -25', go: function () { join(I('松永久秀')); S.stats.hire++; rel('miyoshi', -25); return { msg: '松永久秀が家中に加わった。皆がざわめいている。', good: true }; } }, { l: '茶器だけ受け取り、文は三好へ送る', d: '三好の国の民心が下がる。三好との友好 +20', go: function () { SG.own(SG.fid('miyoshi')).forEach(function (c) { S.c[c].loyal = Math.max(10, S.c[c].loyal - 15); }); rel('miyoshi', 20); return { msg: '三好家は疑心にゆれている。', good: true }; } }] },
    { id: 'eizan', bgm: 'omen', title: '山の僧兵', face: function () { return role(['軍師', '猛将']); }, when: function () { return S.c[10].own === S.p && n(S.p) >= 4 && !is('honganji'); },
      text: '比叡の山の僧兵が、敵の兵をかくまっている。\n「山ごと焼き払うべし」「仏罰が当たりまする」\n評定は割れた。',
      choices: [{ l: '焼き払う', d: '敵対する国すべての城防 -15%。どの家とも友好 -6、自国の民心 -8', go: function () { S.c.forEach(function (c) { if (SG.foes(S.p, c.own)) c.fort = Math.round(c.fort * .85); }); SG.clans().forEach(function (f) { SG.addRel(S.p, f, -6); }); all('loyal', -8); return { msg: '夜空が赤く染まった。\n諸国はあなたを、魔王と呼びはじめた。', good: false }; } }, { l: '寺領を認めて和解する', d: '400貫。すべての国の民心 +8', go: function () { gold(-400); all('loyal', 8); return { msg: '山は静かに門を閉じた。', good: true }; } }] },
    { id: 'yasuke', title: '黒き侍', face: function () { return I('弥助'); }, when: function () { return n(S.p) >= 5 && S.ev.nanban !== undefined && S.t >= 30; },
      text: '宣教師の供に、墨を塗ったように黒い、六尺を超える大男がいた。\n洗わせてみても、色は落ちない。力は十人力だという。',
      choices: [{ l: '侍として召し抱える', d: '弥助(武勇にすぐれる)が加わる', go: function () { join(I('弥助')); S.o[I('弥助')].r = 8; S.o[I('弥助')].x = SG.XP[8]; S.stats.hire++; return { msg: '弥助が家中に加わった!', good: true }; } }, { l: '褒美を与えて帰す', d: '民心 +4', go: function () { all('loyal', 4); return { msg: '男は深く礼をして去った。', good: true }; } }] },
    { id: 'honnoji', bgm: 'omen', title: '本能寺', face: function () { return I('明智光秀'); }, when: function () { return n(S.p) >= 9 && mine('織田信長') != null && mine('明智光秀') != null && SG.leader(S.p) === I('織田信長') && S.t >= 36; },
      text: '夜明け前、寺の外が騒がしい。\n「何者の企てぞ」\n「旗は桔梗。明智どのと見えまする!」\n近くにいる兵は、わずかしかない。',
      choices: [
        { l: '是非に及ばず。弓を取る', d: '少ない兵で迎え撃つ。負ければ信長は命を落とす', go: function () { return revolt(.85); } },
        { l: '抜け道から落ち延びる', d: '6割で逃げきる。失敗すれば、さらに少ない兵で戦う', go: function () { if (!SG.chance(.6)) return revolt(.65); var i = I('明智光秀'); SG.leaveArmy(i); S.o[i].st = 2; S.o[i].f = -1; S.o[i].loc = SG.ri(0, 16); S.o[i].no = {}; S.o[i].no[S.p] = 999; gold(-500); return { msg: '間一髪で逃げきった。光秀は兵に見放され、行方をくらませた。', good: true }; } }] },
    { id: 'hashiba', title: '新しい名', face: function () { return I('木下藤吉郎'); }, when: function () { return mine('木下藤吉郎') != null && S.o[I('木下藤吉郎')].r >= 12 && !S.flag.hashiba; },
      text: '「丹羽さまと柴田さま、お二人から一字ずつ頂戴し、羽柴と名乗りとうございまする」\n藤吉郎が、額を畳にすりつけている。',
      choices: [{ l: '許す', d: '名が羽柴秀吉になる。功績 +600', go: function () { S.flag.hashiba = 1; SG.gainXp(I('木下藤吉郎'), 600); return { msg: '羽柴秀吉。その名を、まだだれも知らない。', good: true }; } }, { l: '笑って許し、銭も持たせる', d: '100貫。名が変わり、功績 +900', go: function () { gold(-100); S.flag.hashiba = 1; SG.gainXp(I('木下藤吉郎'), 900); return { msg: '秀吉は城下じゅうに餅をまいて歩いた。', good: true }; } }] },
    { id: 'tenno', title: '都の使い', face: function () { return I('千利休') != null ? I('千利休') : role(['奉行']); }, when: function () { return S.c[13].own === S.p && !is('ashikaga'); },
      text: '御所の築地は崩れ、庭には草が茂っている。\n「都を治める者として、何をなさいますか」',
      choices: [{ l: '御所を直し、道を開く', d: '400貫。どの家とも友好 +10', go: function () { gold(-400); SG.clans().forEach(function (f) { SG.addRel(S.p, f, 10); }); return { msg: '「あの家は、ただの荒武者ではない」\n都の評判は、諸国へ流れていった。', good: true }; } }, { l: '町衆から矢銭を取る', d: '銭700貫。山城の民心 -20', go: function () { gold(700); S.c[13].loyal = Math.max(8, S.c[13].loyal - 20); return { msg: '町衆は戸を閉ざし、700貫を差し出した。', good: false }; } }] }
  ];
  function cut() { halve(SG.fid('takeda'), .3); halve(SG.fid('uesugi'), .3); }
  function revolt(m) {
    var t = I('明智光秀'), nb = I('織田信長'); SG.leaveArmy(t); var mates = SG.men(S.p).filter(function (i) { return i !== nb && i !== t && SG.P[i].ty === '武'; }).sort(function (a, b) { return SG.total5(b) - SG.total5(a); }).slice(0, 2), mt = ['斎藤利三'].map(I).filter(function (i) { return i != null && mates.indexOf(i) < 0; });
    var A = fake(S.p, [t].concat(mt), 1.0), D = fake(S.p, [nb].concat(mates), m), B = SG.fbNew(A, D, { wx: 'fine', land: 13 }); A.u.length; B.u.forEach(function (u) { u.m = u.s ? 100 : 70; if (u.s) u.tp = u.tpm; }); B.title = '本能寺の変'; B.fake = 1; B.rebel = 1;
    return { battle: B, me: 1, after: function (w) { SG.die(t); if (w) { all('loyal', 8); SG.chron('本能寺に火の手。信長、謀反をしのぐ。'); return { msg: '謀反人は討たれた。\n炎の中から現れた信長に、家臣たちは息をのんだ。', good: true }; } SG.chron('本能寺に火の手。信長、炎の中に消える。'); SG.die(nb); return { msg: '信長は炎の中に消えた。\n光秀もまた、駆けつけた家臣に討たれた。', good: false }; } };
  }
  SG.nextStory = function () { if (S.over || SG.year() > 1600 || (S.ev._t != null && S.t - S.ev._t < 2)) return null; for (var i = 0; i < SG.STORY.length; i++) { var e = SG.STORY[i]; if (S.ev[e.id] === undefined && e.when()) return e; } return null; };
  SG.storyDone = function (id) { S.ev[id] = 1; S.ev._t = S.t; };
  // プレイヤーがいない場所でも歴史は動く
  SG.history = function () { if (S.ev.oke3 || is('oda') || is('imagawa') || S.t < 2 || at('織田信長', 'oda') == null) return; S.ev.oke3 = 1; var y = at('今川義元', 'imagawa'), o = SG.fid('oda'); if (y != null && SG.alive(o) && S.c[owari].own === o && SG.chance(.7)) { halve(SG.fid('imagawa'), .4); SG.die(y); SG.gainXp(I('織田信長'), 700); SG.log('桶狭間で、織田信長が今川義元を討った。', 'war'); SG.chron('桶狭間。今川義元、織田信長に討たれる。'); SG.report({ title: '桶狭間', pic: 'okehazama', o: I('織田信長'), big: true, text: '尾張の織田信長が、嵐にまぎれて今川の本陣を突いた。\n今川義元、討ち死に。\n諸国がざわめいている。' }); } };
})();
