// 設定(音と文字の大きさ)と、オープニングの動画。設定は、この端末にだけ残す。音の設定は sound.js
var Opt = {};
(function () {
  var KEY = 'sengoku17-v3-opt', FS = [['小', .9], ['標準', 1], ['大', 1.15], ['特大', 1.3]], o = { fs: 1, cap: 2, seen: {} }, CAP = [['みな聞く', '捕らえた将を、ひとり残らず聞きます。'], ['使えそうな者', '腕前がうちの武将の上位3割に入る者と、固有の技を持つ者、当主だった者だけを聞きます。武将が' + SG.FEW + '人より少ないうちは、みな聞きます。'], ['とくに優れた者', '腕前がうちの武将の上位1割に入る者と、固有の技を持つ者、当主だった者だけを聞きます。'], ['聞かない', 'だれも聞かずに片付けます。']];
  try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && FS[x.fs]) o.fs = x.fs; if (x && CAP[x.cap - 1]) o.cap = x.cap; if (x && x.seen) o.seen = x.seen; } catch (e) {} SG.askLv = o.cap;
  Opt.scale = function () { return FS[o.fs][1]; };
  function size() { document.documentElement.style.setProperty('--fsu', Opt.scale()); }
  size();
  // ---- 設定の画面 ----
  Opt.btn = function () { return '<button type="button" class="gear" data-a="conf" aria-label="設定"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M10.2 3h3.6l.5 2.6 1.7 1 2.5-.9 1.8 3.1-2 1.7v2l2 1.7-1.8 3.1-2.5-.9-1.7 1-.5 2.6h-3.6l-.5-2.6-1.7-1-2.5.9-1.8-3.1 2-1.7v-2l-2-1.7 1.8-3.1 2.5.9 1.7-1z"/><circle cx="12" cy="11.5" r="3"/></svg></button>'; };
  function sw(k, l, on) { return '<button type="button" class="sw" role="switch" aria-checked="' + !!on + '" data-a="sndk" data-k="' + k + '"><span>' + l + '</span><i aria-hidden="true"></i><b>' + (on ? '入' : '切') + '</b></button>'; }
  UI.A.conf = function () {
    var s = Snd.get(); if (document.querySelector('#modal .conf')) return;
    return G.card({ html: '<div class="conf"><h2>設定</h2><section><h3>音</h3><label class="vol"><span>音量</span><input type="range" id="volr" min="0" max="100" step="5" value="' + s.vol + '"><output id="volo">' + s.vol + '</output></label>' + sw('bgm', 'BGM', s.bgm) + sw('se', '効果音', s.se)
      + '</section><section><h3>文字の大きさ</h3><div class="row fsz">' + FS.map(function (f, i) { return UI.btn(f[0], 'fsz', { k: i }, { c: i === o.fs ? 'on' : '' }); }).join('') + '</div><p class="smp">殿、出陣の支度がととのいました。</p><p class="none">合戦の画面では、札からはみ出さないところまで大きくなります。設定は、この端末に残ります。</p></section>' + Opt.capUI() + '</div>', opts: [{ l: '閉じる', d: '' }] });
  };
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  Opt.once = function (k) { if (o.seen[k]) return false; o.seen[k] = 1; keep(); return true; }; // この端末で1度だけ出す案内
  // 捕らえた将を聞く基準。設定の画面と、「人材」の「捕虜」に出す
  Opt.capUI = function () { return '<section class="capo"><h3>捕らえた将の扱いを聞く</h3><div class="row fsz">' + CAP.map(function (c, i) { return UI.btn(c[0], 'capo', { k: i + 1 }, { c: i + 1 === o.cap ? 'on' : '' }); }).join('') + '</div><p class="none">' + CAP[o.cap - 1][1] + (o.cap > 1 ? '聞かない者は、身代金を取って返すか、解き放ちます。' : '') + '</p></section>'; };
  UI.A.capo = function (d) { o.cap = SG.askLv = +d.k; keep(); document.querySelectorAll('.capo').forEach(function (e) { e.outerHTML = Opt.capUI(); }); G.refit(); };
  UI.A.fsz = function (d) {
    o.fs = +d.k; keep(); size(); document.querySelectorAll('.fsz [data-a=fsz]').forEach(function (b) { b.classList.toggle('on', +b.dataset.k === o.fs); });
    if (S && !UI.$('title').className) UI.drawMap(); if (UI.battleFit) UI.battleFit(); G.refit();
  };
  Opt.sync = function () { var s = Snd.get(); document.querySelectorAll('.sw').forEach(function (b) { var on = !!s[b.dataset.k]; b.setAttribute('aria-checked', on); b.querySelector('b').textContent = on ? '入' : '切'; }); };
  document.addEventListener('input', function (e) { if (e.target.id === 'volr') { UI.$('volo').textContent = e.target.value; Snd.vol(+e.target.value); } });
  document.addEventListener('change', function (e) { if (e.target.id === 'volr') { Snd.vol(+e.target.value, true); Snd.se('tap'); } });
  // ---- 動画(オープニングとエンディング) ----
  // ブラウザは、押すまで音つきの動画を流させてくれない。はじめに1回押してもらう。go: もう押したあとなら、すぐ流す
  var fin = null;
  Opt.opening = function (next, go) { if (!SG.OPENING || !go && location.hash === '#menu') return next(); movie(SG.OPENING, next, go); };
  Opt.ending = function (next) { if (fin) return; if (SG.ENDING.end) new Image().src = SG.url(SG.ENDING.end); movie(SG.ENDING, next, true); }; // 呼ばれたときには、もう押したあと
  function movie(m, next, go) {
    var t = UI.$('title'), over = false, film = document.documentElement.classList; t.className = 'on op'; film.add('film'); Snd.sync();
    fin = function () { if (over) return; over = true; fin = null; film.remove('film'); var v = t.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } next(); };
    var skip = '<button type="button" class="b sm skip" data-a="opskip">飛ばす</button>';
    if (go) return roll(); t.innerHTML = '<button type="button" class="gate" data-a="opgo"' + (m.poster ? ' style="background-image:url(' + SG.url(m.poster) + ')"' : '') + '><span>永禄十七国記</span><small>押してはじめる</small></button>' + skip;
    UI.A.opgo = roll;
    function roll() {
      t.innerHTML = '<video playsinline preload="auto"' + (m.poster ? ' poster="' + SG.url(m.poster) + '"' : '') + '></video><p class="opw" role="status">読み込んでいます</p>' + skip;
      var v = t.querySelector('video'), s = Snd.get(), w = t.querySelector('.opw'); v.muted = !s.vol || !s.bgm; v.volume = s.vol / 100 * (m.vol || 1);
      v.onended = v.onerror = function () { if (fin) fin(); }; v.onplaying = function () { w.hidden = true; }; v.onwaiting = function () { w.hidden = false; }; v.src = SG.url(m.src);
      var p = v.play(); if (p) p.catch(function () { if (over) return; v.muted = true; v.play().catch(function () { if (fin) fin(); }); });
    }
  }
  UI.A.opskip = function () { if (fin) fin(); }; UI.A.opsee = function () { Opt.opening(G.title, true); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fin) fin(); });
})();
