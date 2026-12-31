// 音楽と効果音。音は audio/ にある。
// 音楽は、いまの画面から鳴らす曲を決め(mood)、前の曲と入れかえる。
// くり返す曲は、頭から鳴らしたあと LOOP の [始まり, 終わり] 秒のあいだをくり返す。
var Snd = {};
(function () {
  var FILE = location.protocol === 'file:' && !SG.one, KEY = 'sengoku17-v3-snd', SEASON = ['spring', 'spring', 'summer', 'autumn', 'autumn', 'winter'];
  var LOOP = { spring: [.25, 114.53571], summer: [.25, 110.25], autumn: [.25, 126.56578], winter: [.25, 131.15907], story: [.25, 133.58333], omen: [.25, 132.25], field: [.25, 125.46737], field_final: [.25, 123.32692], siege: [.25, 129.48075] };
  var vol = 60, use = { bgm: 1, se: 1 }, ctx = null, master = null, bus = {}, on = false, want = null, play = null, tok = 0, timer = 0, raw = {}, pos = {};
  try { var v = localStorage.getItem(KEY); if (v) { v = v.split(','); vol = +v[0] || 0; if (v[3] !== '2') vol = [0, 30, 60, 85][vol] || 0; /* 前の版は4段階 */ use.bgm = +v[1]; use.se = +v[2]; } } catch (e) {}
  function url(n) { return 'audio/bgm_' + n + '.mp3'; }
  function season(n) { return SEASON.indexOf(n) >= 0; }

  // ---- いまの場面の曲。null なら、いまの曲のまま ----
  function mood() {
    var t = UI.$('title').className, c = G.now && G.now(), b = UI.battleNow && UI.battleNow();
    if (/\bend\b/.test(t)) return S.over && /^(unify|tenka|great)$/.test(S.over.k) ? 'end_win' : 'end_lose';
    if (/\bop\b/.test(t)) return 'off'; // 動画のあいだは、動画の音だけ
    if (t) return 'title';
    if (c && c.bgm) return c.bgm;
    if (b) return b;
    return Snd.war ? null : SEASON[SG.term()];
  }
  // 札が続けて出るあいだに曲が行き来しないよう、少し待ってから決める
  Snd.sync = function () { clearTimeout(timer); timer = setTimeout(function () { var m = mood(); if (m === 'off') { want = null; tok++; if (play) { play.stop(.3); play = null; } } else if (m) { want = m; change(); } air(); }, 150); };

  // ---- 読みこみと再生 ----
  function load(n) { if (FILE) return Promise.reject(new Error('file')); return raw[n] || (raw[n] = SG.read(url(n)).catch(function (e) { delete raw[n]; throw e; })); }
  Snd.ready = function () { if (on && vol && use.bgm) [].forEach.call(arguments, function (n) { load(n).catch(function () {}); }); }; // 先に読んでおく
  function change() {
    if (!on || !vol || !use.bgm || !want) return; var n = want, my = ++tok; if (play && play.n === n) return;
    load(n).then(function (a) { return ctx.decodeAudioData(a.slice(0)); }).then(function (buf) { return viaCtx(n, buf); }, function () { return viaTag(n); }).then(function (p) { if (my !== tok) return p.stop(0); if (play) play.stop(1); play = p; p.go(); }, function () { if (my === tok && play) { play.stop(1); play = null; } });
  }
  function again(p) { if (play !== p) return; play = null; if (p.n === 'title') setTimeout(function () { if (!play && want === 'title') change(); }, 5000); } // 1回で終わる曲
  function wrap(n, t) { var l = LOOP[n]; return l && t >= l[1] ? l[0] + (t - l[0]) % (l[1] - l[0]) : t; }
  function viaCtx(n, buf) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), l = LOOP[n], t0 = 0, from = season(n) && pos[n] || 0, p = { n: n }; s.buffer = buf; if (l) { s.loop = true; s.loopStart = l[0]; s.loopEnd = l[1]; } s.connect(g); g.connect(bus.bgm);
    p.go = function () { t0 = ctx.currentTime; g.gain.setValueAtTime(from ? 0 : 1, t0); if (from) g.gain.linearRampToValueAtTime(1, t0 + 1); s.start(0, from); s.onended = function () { again(p); }; };
    p.at = function () { return wrap(n, from + ctx.currentTime - t0); };
    p.stop = function (sec) { if (!t0 && !sec) return; if (season(n)) pos[n] = p.at(); s.onended = null; var t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + sec); s.stop(t + sec); };
    p.pause = p.resume = p.vol = function () {}; return p;
  }
  // ファイルを直接ひらいたときなど、fetch が使えない場合
  function viaTag(n) {
    var a = new Audio(url(n)), l = LOOP[n], tick = 0, p = { n: n }; a.preload = 'auto';
    return new Promise(function (ok, ng) { a.onerror = ng; a.oncanplay = function () { a.oncanplay = null; ok(p); }; a.load();
      p.go = function () { p.vol(); if (season(n) && pos[n]) a.currentTime = pos[n]; p.resume(); a.onended = function () { again(p); }; if (l) tick = setInterval(function () { if (a.currentTime >= l[1]) a.currentTime = wrap(n, a.currentTime); }, 40); };
      p.at = function () { return a.currentTime; };
      p.vol = function () { a.volume = vol / 100; }; p.pause = function () { a.pause(); }; p.resume = function () { var r = a.play(); if (r) r.catch(function () {}); };
      p.stop = function (sec) { if (season(n)) pos[n] = a.currentTime; clearInterval(tick); a.onended = null; var v0 = a.volume, k = 0, f = setInterval(function () { k += .05; if (k >= sec) { a.pause(); a.removeAttribute('src'); clearInterval(f); } else a.volume = v0 * (1 - k / sec); }, 50); };
    });
  }
  Snd.state = function () { return { want: want, play: play && play.n, at: play && play.at(), vol: vol, on: on, air: wind && wind.n, se: heard.slice(-6), ctx: ctx && ctx.state }; };

  // ---- 効果音 ----
  var SE = 'tap open close ng card stamp coin next farm town people build train envoy corps march alarm kakare spear horse bow gun cannon volley crit miss guard skill buff debuff conf heal fire rout assault surround loot wall blade'.split(' ').map(function (n) { return 'se_' + n; }).concat('win lose castle rank join goal'.split(' ').map(function (n) { return 'jgl_' + n; }), 'amb_rain', 'amb_wind');
  var bufs = {}, last = {}, heard = [], count = 0, wind = null;
  function fetchSe() { if (!FILE) SE.forEach(function (n) { SG.read('audio/' + n + '.mp3').then(function (a) { return ctx.decodeAudioData(a); }).then(function (b) { bufs[n] = b; if (/^amb/.test(n)) air(); }).catch(function () {}); }); }
  // n: 'tap' など(短い節は 'jgl_win')。late: 何秒あとに鳴らすか
  Snd.se = function (n, late) {
    if (!/^jgl_/.test(n)) n = 'se_' + n; count++; if (!on || !vol || !use.se || document.hidden) return; var t = Date.now() + (late || 0) * 1000; if (Math.abs(t - (last[n] || 0)) < 70) return; last[n] = t; heard.push(n);
    if (FILE) { setTimeout(function () { var a = new Audio('audio/' + n + '.mp3'); a.volume = vol / 100 * .7; var r = a.play(); if (r) r.catch(function () {}); }, (late || 0) * 1000); return; }
    var b = bufs[n]; if (!b || ctx.state !== 'running') return; var s = ctx.createBufferSource(), at = ctx.currentTime + (late || 0); s.buffer = b; s.connect(bus.se); s.start(at);
    if (/^jgl_/.test(n)) { var g = bus.bgm.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(.25, at, .08); g.setTargetAtTime(1, at + b.duration - .5, .5); } // 節のあいだは曲を下げる
  };
  // 雨と風。野戦の天気と、冬の地図で鳴らしつづける
  function air() {
    var x = UI.wxNow && UI.wxNow(), n = !on || !vol || !use.se || UI.$('title').className ? null : x ? (x === 'rain' || x === 'wind' ? 'amb_' + x : null) : !Snd.war && SG.term() === 5 ? 'amb_wind' : null;
    if (wind && wind.n === n || !wind && !n) return; if (wind) { wind.stop(); wind = null; } if (!n) return;
    if (FILE) { var a = new Audio('audio/' + n + '.mp3'); a.loop = true; a.volume = vol / 100; a.play().catch(function () {}); wind = { n: n, stop: function () { a.pause(); } }; return; }
    var b = bufs[n]; if (!b) return; var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = 10.25; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2); s.connect(g); g.connect(master); s.start();
    wind = { n: n, stop: function () { var t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .25); s.stop(t + 1.5); } };
  }
  // ボタン。押したときの処理がほかの音を鳴らさなければ、ふつうの音を鳴らす
  var ACT = { dock: 'open', home: 'open', money: 'open', menu: 'open', person: 'open', clan: 'open', node: 'open', newcorps: 'open', edit: 'open', move: 'open', help: 'open', conf: 'open', saves: 'open', goal: 'open', net: 'open', close: 'close', dosearch: 'stamp', dis: 'open', start: 'stamp', cont: 'stamp', zend: 'stamp', zask: 'stamp' };
  Snd.press = function (a, f) { var c = count; f(); if (count === c) Snd.se(ACT[a] || 'tap'); };
  // 札
  var CARD = { '登用': 'jgl_join', '目標を果たした': 'jgl_goal', '天下人': 'jgl_goal' };
  Snd.card = function (r) { Snd.se(r.se || (r.kind === 'rank' ? 'jgl_rank' : CARD[r.title] || 'card')); };
  // 野戦のひと動き
  var ARM = ['spear', 'horse', 'bow', 'gun', 'cannon'], SKSE = { '蜻蛉切': 'crit', '一の太刀': 'crit', '太郎太刀': 'crit', '首狩り': 'crit', '火攻め': 'fire', '爆ぜ茶釜': 'cannon', '毘の旗': 'horse', '赤備え突き': 'horse', '忍び火': 'fire' };
  var FX = { allhit: 'volley', atk: 'buff', def: 'buff', up: 'buff', allatk: 'buff', alldef: 'buff', allup: 'buff', heal: 'heal', allheal: 'heal', cure: 'heal', mp: 'heal', counter: 'guard', iron: 'guard', taunt: 'guard', hide: 'guard', ward: 'guard', 'break': 'debuff', weak: 'debuff', down: 'debuff', drain: 'debuff', seal: 'debuff', allseal: 'debuff', allweak: 'debuff', alldown: 'debuff', fog: 'conf', conf: 'conf', pup: 'conf', allconf: 'conf', allfog: 'conf' };
  Snd.blow = function (e, u) {
    var h = (e.hits || []).filter(Boolean), arm = ARM[u.t];
    if (h.length && h.every(function (x) { return x.miss; })) return Snd.se('miss');
    Snd.se(e.k === 'sk' ? SKSE[e.sk] || FX[SG.SK[e.sk].fx[0][0]] || arm : arm);
    if (h.some(function (x) { return x.crit; })) Snd.se('crit', .08); if (e.ctr) Snd.se('spear', .3); if (h.some(function (x) { return x.out; })) Snd.se('rout', .35);
  };
  // 城攻めの1回ぶん。r: siegeRound の結果
  Snd.siege = function (r, over) {
    var k = 0, seen = {}, fort = 0; r.a.forEach(function (x) { fort += x.fort || 0; var n = { go: 'assault', ho: 'surround', ran: 'loot', hou: 'cannon' }[x.k]; if (n && !seen[n]) { seen[n] = 1; Snd.se(n, k++ * .55); } });
    if (over === 'break' || fort >= 20) Snd.se('wall', k * .55 + .2);
  };

  // ---- 音の大きさ(設定の画面は opts.js) ----
  Snd.get = function () { return { vol: vol, bgm: use.bgm, se: use.se }; };
  Snd.vol = function (v, done) { vol = SG.clamp(v, 0, 100); if (done) keep(); apply(); };
  function keep() { try { localStorage.setItem(KEY, [vol, use.bgm, use.se, 2].join()); } catch (e) {} }
  function apply() { // 大きさと入り切りを、いま鳴っている音に反映する
    wake(); if (master) master.gain.setTargetAtTime(vol / 100, ctx.currentTime, .05);
    if (play) { play.vol(); if (!vol || !use.bgm) { play.stop(.2); play = null; } } if (!vol || !use.bgm) tok++; change(); air();
  }
  UI.A.sndk = function (d) { use[d.k] = use[d.k] ? 0 : 1; keep(); apply(); Opt.sync(); };
  // ブラウザは、押すまで音を出させてくれない
  function wake() {
    if (!vol) return; if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); master = ctx.createGain(); master.gain.value = vol / 100; master.connect(ctx.destination);
      bus.bgm = ctx.createGain(); bus.bgm.connect(master); bus.se = ctx.createGain(); bus.se.gain.value = .6; var lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; bus.se.connect(lim); lim.connect(master); fetchSe(); }
    if (ctx.state !== 'running') { var r = ctx.resume(); if (r) r.catch(function () {}); } if (!on) { on = true; Snd.sync(); }
  }
  Snd.boot = function () {
    ['click', 'keydown'].forEach(function (k) { document.addEventListener(k, function () { wake(); }, true); });
    document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) { ctx.suspend(); if (play) play.pause(); } else if (vol) { ctx.resume(); if (play) play.resume(); } });
  };
})();
