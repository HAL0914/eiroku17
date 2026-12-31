// セーブデータの包み。文字列(JSON)を縮めて、開いても読めない形の文字列にする。版の番号と検査の値つき。
// 形: EJK1.<本文>. 本文は base64url で、[検査の値4バイト][もとの長さ4バイト][縮めて混ぜたバイト列]
// 強い暗号ではない。うっかり読めたり、書きかえや途中で切れたものを読み込んだりしないためのもの。
var SG = typeof SG !== 'undefined' ? SG : {};
SG.PACK = 'EJK1';
(function () {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', R = {}; for (var i = 0; i < 64; i++) R[A[i]] = i;
  function utf8(s) { var o = []; for (var i = 0; i < s.length; i++) { var c = s.codePointAt(i); if (c > 65535) i++; if (c < 128) o.push(c); else if (c < 2048) o.push(192 | c >> 6, 128 | c & 63); else if (c < 65536) o.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63); else o.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63); } return o; }
  function text(b) { var s = [], p = ''; for (var i = 0; i < b.length;) { var c = b[i++]; if (c >= 240) c = (c & 7) << 18 | (b[i++] & 63) << 12 | (b[i++] & 63) << 6 | b[i++] & 63; else if (c >= 224) c = (c & 15) << 12 | (b[i++] & 63) << 6 | b[i++] & 63; else if (c >= 192) c = (c & 31) << 6 | b[i++] & 63; p += String.fromCodePoint(c); if (p.length > 4096) { s.push(p); p = ''; } } return s.join('') + p; }
  // LZW。符号の長さは9〜16ビットで、辞書がいっぱいになったら作り直す
  function squeeze(b) {
    var o = [], acc = 0, n = 0, d = new Map(), next = 256, w = 9, cur = b[0]; function put(c) { acc = acc * Math.pow(2, w) + c; n += w; while (n >= 8) { n -= 8; var k = Math.pow(2, n), h = Math.floor(acc / k); o.push(h & 255); acc -= h * k; } }
    if (!b.length) return o;
    for (var i = 1; i < b.length; i++) { var k = cur * 256 + b[i], v = d.get(k); if (v !== undefined) { cur = v; continue; } put(cur); if (next < 65536) { d.set(k, next++); if (next > Math.pow(2, w) && w < 16) w++; } else { d = new Map(); next = 256; w = 9; } cur = b[i]; }
    put(cur); if (n) o.push(acc * Math.pow(2, 8 - n) & 255); return o;
  }
  function spread(z, len) {
    var o = [], acc = 0, n = 0, p = 0, w = 9, pre = [], ch = [], next = 256, last = -1, first = 0;
    while (o.length < len) {
      if (last >= 0) { var sz = next + 1; if (next >= 65536) { next = 256; w = 9; pre = []; ch = []; last = -1; } else if (sz > Math.pow(2, w) && w < 16) w++; }
      while (n < w) { if (p >= z.length) throw new Error('短い'); acc = acc * 256 + z[p++]; n += 8; } n -= w; var k = Math.pow(2, n), c = Math.floor(acc / k); acc -= c * k;
      var s = [], x = c; if (last >= 0 && c === next) { x = last; s.push(first); } else if (c > next || (last < 0 && c > 255)) throw new Error('壊れた符号');
      while (x > 255) { s.push(ch[x]); x = pre[x]; } s.push(x); first = x; for (var i = s.length - 1; i >= 0; i--) o.push(s[i]);
      if (last >= 0) { pre[next] = last; ch[next] = first; next++; } last = c;
    }
    return o;
  }
  function check(b) { var a = 1, c = 0; for (var i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; c = (c + a) % 65521; } return [c >> 8, c & 255, a >> 8, a & 255]; }
  function mix(b, k) { var x = (k[0] << 24 | k[1] << 16 | k[2] << 8 | k[3]) ^ 0x17560519; return b.map(function (v) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return v ^ x & 255; }); }
  SG.pack = function (s) {
    var b = utf8(s), k = check(b), n = b.length, z = k.concat([n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], mix(squeeze(b), k)), o = [];
    for (var i = 0; i < z.length; i += 3) { var v = z[i] << 16 | (z[i + 1] || 0) << 8 | (z[i + 2] || 0); o.push(A[v >> 18], A[v >> 12 & 63], i + 1 < z.length ? A[v >> 6 & 63] : '', i + 2 < z.length ? A[v & 63] : ''); }
    return SG.PACK + '.' + o.join('') + '.';
  };
  // 読めなければ Error。まわりに別の文が付いていたり、途中で改行されていたりしてもよい
  SG.unpack = function (s) {
    var t = String(s).replace(/[\s\u200b\ufeff]+/g, ''), m = t.match(/EJK(\d+)\.([A-Za-z0-9_-]+)/); if (!m) throw new Error('この遊びの記録ではないようです。'); if (m[1] !== '1') throw new Error('新しい版で作られた記録です。ページを開き直してから、もう一度お試しください。');
    var c = m[2], z = [], bad = new Error('記録が途中で切れているか、書きかわっています。'); for (var i = 0; i < c.length; i += 4) { var v = R[c[i]] << 18 | (R[c[i + 1]] || 0) << 12 | (R[c[i + 2]] || 0) << 6 | (R[c[i + 3]] || 0); z.push(v >> 16 & 255); if (i + 2 < c.length) z.push(v >> 8 & 255); if (i + 3 < c.length) z.push(v & 255); }
    var k = z.slice(0, 4), n = (z[4] << 24 | z[5] << 16 | z[6] << 8 | z[7]) >>> 0; if (z.length < 9 || n > 4e6) throw bad; var b; try { b = spread(mix(z.slice(8), k), n); } catch (e) { throw bad; }
    if (b.length !== n || check(b).join() !== k.join()) throw bad; return text(b);
  };
})();
