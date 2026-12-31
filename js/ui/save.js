// 記録。端末のブラウザへの保存、記録の一覧、書き出しと読み込み、Claudeアカウントでの引き継ぎ。
// 端末に置くもの: いまの続き(cur)、期のはじめ(snap)、一覧(list)と、その中身(r-番号)。どれも SG.pack で包む。
var Save = {};
(function () {
  var K = 'sengoku17-v3', LIST = K + '-list', REC = K + '-r-', INFO = K + '-info', DEV = K + '-dev', MAX = 12, AUTO = 6, YEAR = 3, WAR = 3, PREV = 3;
  var mem = {}; // 端末に残せない開き方では、閉じるまでここに持っておく
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function put(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { mem[k] = String(v); return false; } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  function json(k, d) { try { return JSON.parse(get(k)) || d; } catch (e) { return d; } }
  Save.ok = put(K + '-test', '1') && get(K + '-test') === '1'; del(K + '-test'); // この開き方で、端末に残せるか
  Save.host = window.claude && window.claude.use ? 'claude' : window.self !== window.top ? 'frame' : 'site';
  var ua = navigator.userAgent, mac = /Safari\//.test(ua) && !/Chrom|Edg|Android/.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), app = window.navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var dev = get(DEV); if (!dev) { dev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); put(DEV, dev); }
  // ---- 読み書き ----
  // 文字列(包んだものでも、古い版のそのままのJSONでも)を、遊べる状態にして返す。だめなら Error
  Save.parse = function (s) {
    if (!s) throw new Error('記録が空です。'); var j = /^\s*\{/.test(s) ? s : SG.unpack(s), x; try { x = SG.upgrade(JSON.parse(j, function (k, v) { return typeof v === 'string' ? v.replace(/[<>"]/g, '') : v; })); } catch (e) { throw new Error('記録を読み取れませんでした。'); }
    if (x && (x.v > SG.VER || x.v === SG.VER && Array.isArray(x.o) && Array.isArray(x.c) && (x.o.length > SG.P.length || x.c.length > SG.C.length))) throw new Error('この記録は、もっと新しい版で残したものです。ゲームを新しい版にしてから、読み込んでください。');
    if (!x || x.v !== SG.VER || !Array.isArray(x.o) || x.o.length !== SG.P.length || !Array.isArray(x.c) || x.c.length !== SG.C.length || !Array.isArray(x.armies) || !Array.isArray(x.f) || !(x.p >= 0 && x.p < SG.F.length) || x.f.length !== SG.F.length || !(x.t >= 0) || x.c.some(function (c) { return !c || !(c.own >= 0 && c.own < SG.F.length); }) || x.armies.some(function (a) { return !a || !SG.C[a.loc] || !Array.isArray(a.u) || a.u.some(function (u) { return !u || !SG.P[u.o]; }); })) throw new Error('この遊びの記録ではないか、版が違うため、読み込めません。');
    x.armies.forEach(function (a) { SG.fixRows(a.u); }); return SG.revive(x);
  };
  function wrap(x) { return SG.pack(JSON.stringify(x)); }
  function meta(x, kind, at) { var own = x.c.reduce(function (a, c, i) { if (c.own === x.p) a.push(i); return a; }, []); return { kind: kind, f: x.p, t: x.t, d: x.diff, ku: own.filter(function (i) { return SG.C[i].home; }).length, ca: own.length, at: at == null ? Date.now() : at, g: x.gid, war: x.pend ? 1 : 0, over: x.over ? 1 : 0 }; }
  function info() { return json(INFO, {}); } function setInfo(o) { put(INFO, JSON.stringify(o)); }
  // いまの続きを残す
  Save.cur = function () { var at = Date.now(), i = info(), w = wrap(S); if (i.m && w === get(K)) return true; /* 変わっていない */ var r = put(K, w); i.m = meta(S, 'cur', at); i.dirty = 1; setInfo(i); later(8000); return r; };
  Save.read = function (k) { try { return Save.parse(get(k || K)); } catch (e) { return null; } };
  Save.snap = function () { put(K + '-snap', wrap(S)); };
  // ---- 一覧 ----
  function list() { var l = json(LIST, null); return Array.isArray(l) ? l : []; }
  function setList(l) { put(LIST, JSON.stringify(l)); }
  function add(x, kind, m, body) {
    var l = list(), e = Object.assign(meta(x, kind), m || {}, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }), lim = { auto: AUTO, war: WAR, prev: PREV }, yr = 0; // 期のはじめの記録は、古くなっても早春のぶんを YEAR 年ぶん残す
    if (!put(REC + e.id, body || wrap(x))) { var old = l.filter(function (r) { return r.kind !== 'man'; }).pop(); if (!old) return null; drop(old.id); l = list(); if (!put(REC + e.id, body || wrap(x))) return null; }
    l.unshift(e); if (lim[kind]) l.filter(function (r) { return r.kind === kind; }).slice(lim[kind]).filter(function (r) { return !(kind === 'auto' && r.t % 6 === 0 && ++yr <= YEAR); }).forEach(function (r) { del(REC + r.id); l = l.filter(function (q) { return q !== r; }); });
    setList(l); return e;
  }
  function drop(id) { del(REC + id); setList(list().filter(function (r) { return r.id !== id; })); }
  Save.auto = function () { add(S, 'auto'); later(1000); };
  Save.war = function () { Save.cur(); add(S, 'war'); };
  // この仕組みができる前の記録を、一覧に入れる
  Save.boot = function () { if (get(LIST) != null) return; setList([]); var old0 = Save.ok && get(K); if (old0) try { var x0 = Save.parse(old0); add(x0, 'auto', { at: 0 }); setInfo({ m: meta(x0, 'cur'), dirty: 1 }); } catch (e) {} }
  // ---- アカウントでの引き継ぎ(claude.ai で、書きこめる人だけ) ----
  var col = null, timer = null, flying = false, again = false; Save.state = Save.host === 'claude' ? 'wait' : 'off'; // off / wait / on / fail
  function limit(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('時間切れ')); }, ms); })]); }
  var due = 0;
  function later(ms) { if (!col) return; var t = Date.now() + ms; if (timer && due <= t) return; clearTimeout(timer); due = t; timer = setTimeout(function () { timer = null; push(); }, ms); } // 先に頼まれた早いほうを守る
  Save.ready = Save.host !== 'claude' ? Promise.resolve(false) : (async function () {
    try { var a = await limit(Promise.all([window.claude.use('db'), window.claude.use('user')]), 15000), uid = a[1] && await limit(a[1].id(), 8000); if (!a[0] || !uid) { Save.state = 'off'; return false; } col = a[0].collection('data/users/' + uid); } catch (e) { Save.state = 'off'; return false; }
    return true;
  })();
  function lost(e) { if (e && /invalid_argument|revoked|not_granted|capability/.test(e.code || '')) { col = null; Save.state = 'off'; } else Save.state = 'fail'; }
  async function push() {
    if (!col || !info().m) return; if (flying) { again = true; return; } flying = true;
    try {
      var c = await limit(col.doc('cur').get(), 12000), i = info(), at = i.m.at, body = get(K); if (c.metadata && c.metadata.fromCache) { later(15000); return; }
      if (c.exists && c.data().at !== i.base && c.data().dev !== dev) { Save.clash = c.data(); Save.state = 'on'; return ask(); }
      if (i.dirty) { await col.doc('cur').set({ d: body, m: i.m, at: at, dev: dev }); i = info(); i.base = at; if (i.m && i.m.at === at) i.dirty = 0; setInfo(i); Save.state = 'on'; } else if (c.exists) Save.state = 'on';
    } catch (e) { lost(e); if (col) later(60000); } finally { flying = false; if (again) { again = false; later(1500); } }
  }
  // 題名の画面で、ほかの端末で進めた続きを受け取る
  Save.pull = async function () {
    if (!await Save.ready || !col) return false;
    try {
      var c = await limit(col.doc('cur').get(), 12000), i = info(), got = false; if (c.exists) Save.state = 'on'; /* まだ何もないときは、一度書きこめるまでアカウントに保存したと言わない(読めても書けない人がいる) */
      if (c.exists && c.data().at !== i.base && c.data().dev !== dev) { var x; try { x = Save.parse(c.data().d); } catch (e) { x = null; } if (x) { if (i.dirty && i.m && get(K)) { Save.clash = c.data(); await ask(true); got = true; } else { take(c.data()); got = true; } } }
      else if (i.dirty || !c.exists) later(1500);
      await recs(); return got;
    } catch (e) { lost(e); return false; }
  };
  function take(c) { put(K, c.d); setInfo({ m: c.m, base: c.at, dirty: 0 }); del(K + '-snap'); }
  // 記録の一覧(手で残したもの)をそろえる。up: アカウントに送ったことがある
  async function recs() {
    var q = await limit(col.get(), 15000), on = {}, l = list(); if (q.metadata && q.metadata.fromCache) return;
    q.docs.forEach(function (d) { if (d.id.indexOf('r-') === 0) on[d.id.slice(2)] = d.data(); });
    l.filter(function (r) { return r.kind === 'man' && r.up && !on[r.id]; }).forEach(function (r) { drop(r.id); });
    Object.keys(on).forEach(function (id) { if (list().some(function (r) { return r.id === id; })) return; if (put(REC + id, on[id].d)) { var n = list(); n.push(Object.assign({}, on[id].m, { id: id, kind: 'man', up: 1 })); setList(n.sort(function (a, b) { return b.at - a.at; })); } });
    l = list(); for (var i = 0; i < l.length; i++) if (l[i].kind === 'man' && !l[i].up) await sendRec(l[i].id);
  }
  async function sendRec(id) { var r = list().find(function (x) { return x.id === id; }), d = get(REC + id); if (!col || !r || !d) return; try { var m = Object.assign({}, r); delete m.up; await col.doc('r-' + id).set({ d: d, m: m, at: r.at, dev: dev }); setList(list().map(function (x) { if (x.id === id) x.up = 1; return x; })); } catch (e) { lost(e); } }
  // 両方の端末で進んでいたとき。選ばなかったほうは一覧に残す
  var asking = false;
  async function ask(title) {
    if (asking || !Save.clash) return; if (!title && (G.busy || G.now() || UI.$('title').className)) { setTimeout(ask, 4000); return; } asking = true;
    var c = Save.clash, i = info(), there = c.m.at > i.m.at, k = await G.card({ title: '2つの端末で進んでいます', text: 'どちらの続きで遊びますか。\n選ばなかったほうも、記録の一覧に残します。', opts: [{ l: 'この端末の続き' + (there ? '' : '(新しい)'), d: Save.line(i.m) }, { l: 'ほかの端末の続き' + (there ? '(新しい)' : ''), d: Save.line(c.m) }] }); Save.clash = null; asking = false;
    if (k === 1) { var x = Save.read(); if (x) add(x, 'man', { at: i.m.at, note: '選ばなかった続き' }); take(c); if (!title) { UI.close(); UI.A.cont(); } }
    else { try { add(Save.parse(c.d), 'man', { at: c.m.at, note: '選ばなかった続き' }); } catch (e) {} i = info(); i.base = c.at; i.dirty = 1; setInfo(i); later(500); }
    if (col) recs().catch(lost);
  }
  // ---- 画面 ----
  function when(at) { if (!at) return '前の版の記録'; var d = new Date(at), n = new Date(); return (d.getFullYear() !== n.getFullYear() ? d.getFullYear() + '/' : '') + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function term(m) { return SG.START + Math.floor(m.t / 6) + '年 ' + SG.TERMS[m.t % 6]; }
  Save.line = function (m) { return SG.house(m.f) + '家・' + term(m) + '・' + m.ku + '国' + m.ca + '城・' + when(m.at) + 'に保存'; };
  var view = 'list', arg = null, sure = null, msg = '';
  function row(r, ago) { // ago: 滅びた画面から出すときの「〇期前」。書き出しと消すは出さない
    var k = { man: r.note || '手で残した記録', auto: '期のはじめ', war: '合戦の直前', prev: '切りかえる前の続き' }[r.kind];
    return '<li class="' + r.kind + '"><div class="svi"><b>' + SG.house(r.f) + '家 ' + term(r) + '</b><small>' + k + '・' + r.ku + '国' + r.ca + '城・' + SG.DIFF[r.d].n + '</small><small>' + (ago == null ? when(r.at) : ago) + '</small></div>' + UI.btn('再開', 'svload', { id: r.id }, { c: 'main svb' }) + (ago == null ? '<div class="svs">' + UI.btn('書き出す', 'svout', { id: r.id }, { c: 'sm' }) + UI.btn(sure === r.id ? '本当に消す' : '消す', 'svdel', { id: r.id }, { c: sure === r.id ? 'sm red' : 'sm' }) + '</div>' : '') + '</li>';
  }
  function html() {
    var l = list(), man = l.filter(function (r) { return r.kind === 'man'; }), au = l.filter(function (r) { return r.kind !== 'man'; }), play = !UI.$('title').className, s = '<h2>' + (play ? '記録' : '記録をえらぶ') + '</h2>' + (msg ? '<p class="svm" role="status">' + msg + '</p>' : '');
    if (view === 'out') return s + '<p>' + Save.line(arg.m) + '</p>' + (Save.host === 'site' || Save.dl ? '<div class="row">' + UI.btn('ファイルに保存する', 'svfile', {}, { c: 'main' }) + '</div><p class="none">' + esc(name(arg.m)) + '</p>' : '<p class="none">この開き方では、ファイルの保存が使えません。下の文字列をコピーして、メモやメールに残してください。</p>') + '<h3>文字列で移す</h3><p class="none">コピーして、別の端末の「記録」→「文字列で読み込む」に貼ると、続きを遊べます。</p><textarea id="svt" readonly rows="4" aria-label="記録の文字列">' + arg.s + '</textarea><div class="row">' + UI.btn('文字列をコピーする', 'svcopy') + UI.btn('一覧へもどる', 'svback') + '</div>';
    if (view === 'in') return s + '<h3>文字列で読み込む</h3><p class="none">書き出した文字列を、はじめから終わりまで貼ってください。</p><textarea id="svt" rows="5" aria-label="記録の文字列を貼る所"></textarea><div class="row">' + UI.btn('読み込む', 'svpaste', {}, { c: 'main' }) + UI.btn('一覧へもどる', 'svback') + '</div>';
    if (play) s += '<div class="row">' + UI.btn('いまの状態を記録する', 'svnew', {}, { c: 'main' }) + '</div>';
    else { var c = Save.read(); if (c && !c.over) s += '<div class="row">' + UI.btn('最後に遊んだところから<small>' + Save.line(info().m || meta(c, 'cur', 0)) + '</small>', 'svcont', {}, { c: 'end' }) + '</div>'; else if (!l.length) s += '<p>まだ記録はありません。書き出しておいたファイルか文字列があれば、ここで読み込めます。</p>'; }
    s += '<div class="row"><label class="b fl">ファイルから読み込む<input type="file" id="svf"></label>' + UI.btn('文字列で読み込む', 'svin') + '</div>';
    s += '<h3>手で残した記録 <small>' + man.length + '/' + MAX + '</small></h3>' + (man.length ? '<ul class="svl">' + man.map(function (r) { return row(r); }).join('') + '</ul>' : '<p class="none">まだありません。</p>') + '<h3>自動の記録</h3>' + (au.length ? '<ul class="svl">' + au.map(function (r) { return row(r); }).join('') + '</ul>' : '<p class="none">期が進むと、直近の' + AUTO + '期ぶんと、その前の早春' + YEAR + '年ぶんが残ります。</p>');
    return s + '<h3>保存について</h3><p class="none">' + Save.where() + '</p>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  Save.where = function () {
    if (!Save.ok) return 'この開き方では、端末に記録が残りません。閉じる前に、ファイルか文字列で書き出してください。';
    if (Save.state === 'on') return 'この端末と、あなたのClaudeアカウントに保存しています。同じアカウントで開けば、パソコンでもスマホでも続きから遊べます。';
    if (Save.state === 'fail') return 'この端末に保存しています。アカウントへの保存には、いまつながりません。つながりしだい、もう一度送ります。';
    var s = 'この端末のブラウザに保存しています。別の端末へは、ファイルか文字列で移せます。';
    if (Save.host !== 'site' && (ios || mac)) return s + (ios ? 'iPhoneやiPadでは' : 'Safariでは') + '、ブラウザを閉じると消えることがあります。やめる前に書き出しておくと安心です。';
    if (Save.host === 'frame') return s + 'ブラウザの設定によっては、閉じると消えることがあります。大事な記録は、書き出しておくと安心です。';
    if (ios && !app) return s + 'iPhoneやiPadのSafariでは、7日ほど開かないと消えることがあります。共有ボタンから「ホーム画面に追加」して、そこから遊ぶと消えにくくなります。ただし、ホーム画面から開くと記録は別になります。先にここで記録を書き出し、ホーム画面から開いたあとで読み込んでください。';
    return s + 'ブラウザの履歴やサイトのデータを消すと、記録も消えます。';
  };
  Save.tip = function () { return !Save.ok ? '<p class="cr warn">この開き方では、閉じると記録が消えます。やめる前に「記録」から書き出し、次に開いたときに読み込んでください。</p>' : Save.host === 'site' && ios && !app ? '<p class="cr">iPhoneやiPadの方へ: 始める前に、共有ボタンから「ホーム画面に追加」し、そこから開くと記録が消えにくくなります。</p>' : Save.host === 'frame' && (ios || mac) ? '<p class="cr warn">' + (ios ? 'iPhoneやiPad' : 'Safari') + 'では、閉じると記録が消えることがあります。やめる前に「記録」から書き出してください。</p>' : ''; }; // まだ記録がない人にだけ、題名の画面で勧める
  function paint() { var e = document.querySelector('#modal .cardw.plain'), o = e && e.querySelector('.ops'); if (!o) return; var y = UI.$('modal').scrollTop; e.innerHTML = '<div class="svw">' + html() + '</div>'; e.appendChild(o); UI.$('modal').scrollTop = view === 'list' ? y : 0; G.fold(view); }
  Save.open = function () { view = 'list'; arg = sure = null; msg = ''; var play = !UI.$('title').className; if (Save.host === 'claude' && Save.dl === undefined) { Save.dl = null; limit(window.claude.use('downloads'), 15000).then(function (d) { Save.dl = d; if (view === 'out') paint(); }, function () {}); } var p = G.card({ html: '<div class="svw">' + html() + '</div>', opts: [{ l: '閉じる', d: '' }] }); if (col) recs().then(paint, lost); return p.then(function () { if (!play && UI.$('title').className === 'on') G.title(); }); };
  function name(m) { return '永禄十七国記_' + SG.house(m.f) + '_' + (SG.START + Math.floor(m.t / 6)) + '年' + SG.TERMS[m.t % 6] + '.txt'; }
  function fileText(r) { return '永禄十七国記 セーブデータ\n' + r.s + '\n'; }
  function shut() { var b = document.querySelector('#modal .ops [data-a=opt]'); if (b) b.click(); }
  // いまの続きを、一覧に残す。新しく始めるときと、ほかの記録に切りかえるとき
  Save.keep = function (x) { var c = Save.read(); if (c && !c.over && c.t > 0 && JSON.stringify(c) !== JSON.stringify(x)) { var i = info(); add(c, 'prev', { at: i.m ? i.m.at : Date.now() }); return true; } return false; };
  // 読み込んだ記録で始める。いまの続きは、一覧に残してから切りかえる
  function start(x) {
    Save.keep(x);
    S = x; S.reports = S.reports || []; Save.cur(); Save.snap(); shut(); setTimeout(function () { UI.close(); UI.A.cont(); UI.toast(SG.house(x.p) + '家・' + SG.date() + 'から再開しました。'); }, 30);
  }
  // 滅びたあとに戻れる、同じ遊びの期のはじめ。新しい順
  Save.past = function () { var seen = {}; return list().filter(function (r) { if (r.kind !== 'auto' || r.over || r.f !== S.p || r.d !== S.diff || r.g !== S.gid || r.t > S.t || seen[r.t]) return false; return seen[r.t] = 1; }); };
  Save.pastHtml = function () { return '<ul class="svl">' + Save.past().map(function (r) { return row(r, S.t - r.t ? S.t - r.t + '期前' : '滅びた期のはじめ'); }).join('') + '</ul>'; };
  function bring(s) { var x; try { x = Save.parse(s); } catch (e) { msg = e.message + ' いまの記録は、そのまま残っています。'; view = view === 'in' ? 'in' : 'list'; var t = UI.$('svt'), v = t && t.value; paint(); if (v && UI.$('svt')) UI.$('svt').value = v; return; } room(); var e = add(x, 'man', { note: '読み込んだ記録' }); if (e) sendRec(e.id); start(x); }
  function room() { var m = list().filter(function (r) { return r.kind === 'man'; }); return m.length < MAX; }
  Object.assign(UI.A, {
    saves: function () { if (!G.busy) Save.open(); },
    svcont: function () { shut(); setTimeout(UI.A.cont, 30); },
    svnew: function () { if (!room()) { msg = '手で残せる記録は' + MAX + 'までです。いらない記録を消してください。'; return paint(); } var e = add(S, 'man'); msg = e ? '記録しました。' : 'この端末に保存できませんでした。書き出しを使ってください。'; if (e) { Snd.se('stamp'); sendRec(e.id); } view = 'list'; paint(); if (!e) { arg = { m: meta(S, 'man'), s: wrap(S) }; view = 'out'; paint(); } },
    svload: function (d) { var x = Save.read(REC + d.id); if (!x) { msg = 'この記録は壊れていて、開けませんでした。'; return paint(); } start(x); },
    svdel: function (d) { if (sure !== d.id) { sure = d.id; return paint(); } sure = null; var r = list().find(function (q) { return q.id === d.id; }); drop(d.id); if (r && r.up && col) col.doc('r-' + d.id).delete().catch(lost); msg = '消しました。'; paint(); },
    svout: function (d) { var r = list().find(function (q) { return q.id === d.id; }), x = Save.read(REC + d.id); if (!r || !x) { msg = 'この記録は壊れていて、書き出せませんでした。'; return paint(); } arg = { m: r, s: wrap(x) }; view = 'out'; msg = ''; paint(); },
    svback: function () { view = 'list'; msg = ''; paint(); }, svin: function () { view = 'in'; msg = ''; paint(); },
    svpaste: function () { bring(UI.$('svt').value); },
    svcopy: function () { var t = UI.$('svt'); function hand() { t.focus(); t.select(); t.setSelectionRange(0, t.value.length); var k = false; try { k = document.execCommand('copy'); } catch (e) {} msg = k ? 'コピーしました。' : '自動でコピーできませんでした。文字列を長押しして、すべて選んでコピーしてください。'; paint(); } try { navigator.clipboard.writeText(t.value).then(function () { msg = 'コピーしました。'; paint(); }, hand); } catch (e) { hand(); } },
    svfile: function () {
      var n = name(arg.m), d = fileText(arg);
      if (Save.dl) { Save.dl.save({ filename: n, data: d }).then(function () { msg = 'ファイルに保存しました。'; paint(); }, function (e) { msg = e && e.code === 'declined' ? '保存をやめました。' : 'ファイルに保存できませんでした。文字列のコピーを使ってください。'; paint(); }); return; }
      var a = document.createElement('a'), u = URL.createObjectURL(new Blob([d], { type: 'text/plain' })); a.href = u; a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); msg = 'ファイルの保存を始めました。端末の「ダウンロード」か「ファイル」を見てください。' + (Save.host === 'frame' ? '見あたらないときは、下の文字列をコピーして残してください。' : ''); paint();
    }
  });
  document.addEventListener('change', function (e) { if (e.target.id !== 'svf') return; var f = e.target.files[0]; if (!f) return; if (f.size > 3e6) { msg = 'この遊びの記録ではないようです。いまの記録は、そのまま残っています。'; return paint(); } var r = new FileReader(); r.onload = function () { bring(String(r.result)); }; r.onerror = function () { msg = 'ファイルを開けませんでした。'; paint(); }; r.readAsText(f); });
  function hide() { if (S && !G.busy && UI.$('title').className === '') { Save.cur(); if (col) { clearTimeout(timer); timer = null; push(); } } }
  window.addEventListener('pagehide', hide); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') hide(); else if (col && UI.$('title').className === '') later(1000); });
  if (!Save.ok && Save.host === 'site') window.addEventListener('beforeunload', function (e) { if (S && !UI.$('title').className) { e.preventDefault(); e.returnValue = ''; } }); // 残せない開き方では、閉じる前に聞く
  if (Save.host === 'site' && navigator.storage && navigator.storage.persist && location.protocol !== 'file:') navigator.storage.persist().catch(function () {});
})();
