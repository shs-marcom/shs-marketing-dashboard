/* Giả lập vừa đủ các dịch vụ Google Apps Script để chạy mã apps-script/ ngoài Google (Node và trình duyệt).
 * Dùng cho tools/thu-dang-bai.js và bản chạy thử trên trình duyệt. Không gọi mạng: UrlFetchApp trả theo hàm `mang`.
 *   const g = giaLapGoogle({ bayGio: '2026-12-29T09:00', mang(url, opt) { return { code, text, bytes, head } } });
 *   g.dich  : { SpreadsheetApp, UrlFetchApp, ... , Date }   g.goi : mọi lời gọi UrlFetchApp   g.tua(phút) : cho đồng hồ chạy */
(function (root) {
  function giaLapGoogle(cfg) {
    cfg = cfg || {};
    var lech = 0, goi = [], mail = [], props = Object.assign({}, cfg.props || {}), cache = {}, trig = [];
    var RD = Date, t0 = RD.parse((cfg.bayGio || '2026-12-29T09:00') + ':00+07:00'), dau = RD.now();
    var ms = function () { return t0 + lech + (cfg.dongBang ? 0 : RD.now() - dau); };
    function D(a) { var x = arguments; if (!(this instanceof D)) return new RD(ms()).toString(); return x.length === 0 ? new RD(ms()) : x.length === 1 ? new RD(a) : new (Function.prototype.bind.apply(RD, [null].concat([].slice.call(x))))(); }
    D.now = ms; D.parse = RD.parse; D.UTC = RD.UTC; D.prototype = RD.prototype;

    function Sheet(ten) { this.ten = ten; this.o = []; }
    Sheet.prototype = {
      getName: function () { return this.ten; },
      getLastRow: function () { for (var i = this.o.length; i > 0; i--) if (this.o[i - 1].some(function (v) { return v !== '' && v !== undefined; })) return i; return 0; },
      getLastColumn: function () { return this.o.reduce(function (m, r) { return Math.max(m, r.length); }, 0); },
      getMaxRows: function () { return Math.max(1000, this.o.length); }, getMaxColumns: function () { return 30; },
      insertRowsAfter: function () { }, setFrozenRows: function () { },
      deleteRows: function (r, n) { this.o.splice(r - 1, n); },
      appendRow: function (r) { this.o[this.getLastRow()] = r.slice(); },
      getRange: function (r, c, n, m) {
        var o = this.o, R = { setFontWeight: self, setBackground: self, setFontColor: self, setNumberFormats: self, setNumberFormat: self };
        n = n || 1; m = m || 1;
        function self() { return R; }
        R.getValues = function () { var out = []; for (var i = 0; i < n; i++) { var d = []; for (var j = 0; j < m; j++) { var v = (o[r - 1 + i] || [])[c - 1 + j]; d.push(v === undefined ? '' : v); } out.push(d); } return out; };
        R.getValue = function () { return R.getValues()[0][0]; };
        R.setValues = function (v) { v.forEach(function (d, i) { var k = r - 1 + i; o[k] = o[k] || []; d.forEach(function (x, j) { while (o[k].length < c + j) o[k].push(''); o[k][c - 1 + j] = x; }); }); return R; };
        R.setValue = function (v) { return R.setValues([[v]]); };
        R.clearContent = function () { for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) if (o[r - 1 + i]) o[r - 1 + i][c - 1 + j] = ''; return R; };
        return R;
      }
    };
    function Book(tabs) { this.t = {}; var me = this; Object.keys(tabs || {}).forEach(function (k) { var s = new Sheet(k); s.o = tabs[k].map(function (r) { return r.slice(); }); me.t[k] = s; }); }
    Book.prototype = { getSheetByName: function (n) { return this.t[n] || null; }, insertSheet: function (n) { return (this.t[n] = new Sheet(n)); } };
    var chinh = new Book(cfg.tab), ngoai = {};
    Object.keys(cfg.sheetNgoai || {}).forEach(function (id) { ngoai[id] = new Book(cfg.sheetNgoai[id]); });

    /* SHA-256 */
    var K = []; (function () { var p = [], i = 2; while (K.length < 64) { if (p.every(function (q) { return i % q; })) { p.push(i); K.push(((Math.cbrt(i) % 1) * 4294967296) | 0); } i++; } })();
    function sha(b) {
      var H = [2, 3, 5, 7, 11, 13, 17, 19].map(function (p) { return ((Math.sqrt(p) % 1) * 4294967296) | 0; }), l = b.length;
      b = b.concat([128]); while (b.length % 64 !== 56) b.push(0);
      for (var s = 7; s >= 0; s--) b.push(Math.floor(l * 8 / Math.pow(256, s)) & 255);
      var rr = function (x, n) { return (x >>> n) | (x << (32 - n)); };
      for (var i = 0; i < b.length; i += 64) {
        var w = []; for (var t = 0; t < 64; t++) w[t] = t < 16 ? (b[i + t * 4] << 24) | (b[i + t * 4 + 1] << 16) | (b[i + t * 4 + 2] << 8) | b[i + t * 4 + 3]
          : (w[t - 16] + (rr(w[t - 15], 7) ^ rr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) + w[t - 7] + (rr(w[t - 2], 17) ^ rr(w[t - 2], 19) ^ (w[t - 2] >>> 10))) | 0;
        var h = H.slice();
        for (t = 0; t < 64; t++) {
          var a = (h[7] + (rr(h[4], 6) ^ rr(h[4], 11) ^ rr(h[4], 25)) + ((h[4] & h[5]) ^ (~h[4] & h[6])) + K[t] + w[t]) | 0;
          var c = ((rr(h[0], 2) ^ rr(h[0], 13) ^ rr(h[0], 22)) + ((h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]))) | 0;
          h = [(a + c) | 0, h[0], h[1], h[2], (h[3] + a) | 0, h[4], h[5], h[6]];
        }
        H = H.map(function (x, j) { return (x + h[j]) | 0; });
      }
      var out = []; H.forEach(function (x) { for (var s = 24; s >= 0; s -= 8) out.push(((x >>> s) & 255) << 24 >> 24); }); return out;
    }
    var utf8 = function (s) { return Array.from(new TextEncoder().encode(s)); };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var dich = {
      Date: D,
      SpreadsheetApp: { getActiveSpreadsheet: function () { return chinh; }, openById: function (id) { if (!ngoai[id]) throw new Error('Không có Sheet ' + id); return ngoai[id]; }, flush: function () { } },
      PropertiesService: { getScriptProperties: function () { return {
        getProperty: function (k) { return k in props ? props[k] : null; }, setProperty: function (k, v) { props[k] = String(v); }, deleteProperty: function (k) { delete props[k]; },
        setProperties: function (o) { Object.keys(o).forEach(function (k) { props[k] = String(o[k]); }); }, getKeys: function () { return Object.keys(props); } }; } },
      CacheService: { getScriptCache: function () { return {
        get: function (k) { var c = cache[k]; return c && c.h > ms() ? c.v : null; }, put: function (k, v, s) { cache[k] = { v: String(v), h: ms() + (s || 600) * 1000 }; }, remove: function (k) { delete cache[k]; } }; } },
      LockService: { getScriptLock: function () { return { tryLock: function () { return true; }, releaseLock: function () { } }; }, getUserLock: function () { return { tryLock: function () { return true; }, releaseLock: function () { } }; } },
      Utilities: {
        formatDate: function (d, tz, f) { var x = new RD(d.getTime() + (tz === 'UTC' ? 0 : 7 * 3600000)); return f.replace(/'T'/g, 'T').replace('yyyy', x.getUTCFullYear()).replace('MM', pad(x.getUTCMonth() + 1)).replace('dd', pad(x.getUTCDate())).replace('HH', pad(x.getUTCHours())).replace('mm', pad(x.getUTCMinutes())).replace('ss', pad(x.getUTCSeconds())).replace(/^H$/, x.getUTCHours()); },
        getUuid: function () { return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); }); },
        computeDigest: function (a, s) { return sha(utf8(s)); }, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, sleep: function () { },
        base64Encode: function (s) { var b = typeof s === 'string' ? utf8(s) : s, t = ''; b.forEach(function (x) { t += String.fromCharCode(x & 255); }); return btoa(t); },
        base64Decode: function (s) { return Array.from(atob(s), function (c) { return c.charCodeAt(0); }); } },
      UrlFetchApp: { fetchAll: function (ds) { return ds.map(function (d) { return dich.UrlFetchApp.fetch(d.url, d); }); }, fetch: function (url, opt) {
        opt = opt || {}; var g = { url: url, opt: opt }; goi.push(g);
        var r = (cfg.mang || function () { return { code: 404, text: '' }; })(url, opt, g); if (r.nem) throw new Error(r.nem);
        var by = r.bytes || (r.text !== undefined ? utf8(r.text) : []);
        return { getResponseCode: function () { return r.code || 200; }, getContentText: function () { return r.text || ''; }, getAllHeaders: function () { return r.head || {}; },
          getBlob: function () { return { getBytes: function () { return by; }, setName: function () { return this; } }; } };
      } },
      ScriptApp: { getService: function () { return { getUrl: function () { return cfg.diaChi || 'https://script.google.com/macros/s/AKgia-lap_1/exec'; } }; }, getOAuthToken: function () { return 'token-gia'; }, getIdentityToken: function () { return cfg.the === undefined ? 'a.b.c' : cfg.the; }, getProjectTriggers: function () { return trig.slice(); }, deleteTrigger: function (t) { trig.splice(trig.indexOf(t), 1); },
        newTrigger: function (f) { var b = { getHandlerFunction: function () { return f; } }; ['timeBased', 'everyMinutes', 'everyHours', 'everyDays', 'atHour', 'inTimezone'].forEach(function (k) { b[k] = function () { return b; }; }); b.create = function () { trig.push(b); }; return b; } },
      MailApp: { sendEmail: function (m) { mail.push(m); } },
      ContentService: { MimeType: {}, createTextOutput: function (t) { return { setMimeType: function () { return t; } }; } },
      Logger: { log: function () { } }
    };
    return { dich: dich, goi: goi, mail: mail, props: props, sheet: chinh, ngoai: ngoai, trig: trig, tua: function (p) { lech += p * 60000; }, luc: function () { return dich.Utilities.formatDate(new RD(ms()), 'VN', "yyyy-MM-dd'T'HH:mm"); } };
  }
  if (typeof module !== 'undefined') module.exports = giaLapGoogle; else root.giaLapGoogle = giaLapGoogle;
})(typeof window !== 'undefined' ? window : this);
