/**
 * SHS Marketing Dashboard — Phân hệ TRẠM LẮNG NGHE (trang listening.html)
 * TT.Marcom SHS
 *
 * Đưa giao diện SHS Listening lên dashboard, dùng chung key đăng nhập của dashboard
 * (tạm thời mọi key Viewer/Admin đều xem được; phân quyền theo vai trò làm sau).
 *
 * Nguồn: Sheet "SHS SOCIAL LISTENING", tab "Dữ liệu" (MT.SL_ID trong MarcomTong.gs).
 * Chỉ ĐỌC, không ghi gì vào Sheet nguồn. Việc duyệt / sửa phân loại vẫn làm ở SHS Listening cũ.
 *  - Bỏ tin có Trạng thái hoặc Nhóm = "Loại", bỏ nhóm Hệ sinh thái (trang cũ cũng không hiện).
 *  - Cột "(duyệt)" ghi đè cột máy phân loại. Tin chưa có Nhóm = đang chờ AI phân loại.
 *  - Trả về dạng dữ liệu của trang SHS Listening cũ (sự kiện đã gộp tin trùng) để dùng lại nguyên UX cũ.
 */

var LN = {
  RANGES: { '1h': 3600e3, '4h': 4 * 3600e3, '8h': 8 * 3600e3, '24h': 24 * 3600e3, '7d': 7 * 86400e3, '30d': 30 * 86400e3 },
  MAX_CUSTOM_DAYS: 92,
  CACHE_KEY: 'listening_v2_',
  CACHE_SEC: 300,          // giữ 5 phút; Admin bấm "Tải lại" để đọc lại ngay
  PEND_MAX: 300,
  // Tên nhóm trong Sheet -> mã nhóm của giao diện SHS Listening cũ
  GKEY: { 'Lãnh đạo SHS': 'LANH_DAO', 'Tin về SHS': 'SHS', 'Nhận định chuyên gia SHS': 'CHUYEN_GIA',
          'Nhận định cổ phiếu SHS': 'CO_PHIEU_SHS', 'Tin ngành chứng khoán': 'NGANH' },
  SKIP: ['HE_SINH_THAI', 'Hệ sinh thái', 'LOAI'],
  SENT: ['Tiêu cực', 'Trung lập', 'Tích cực'],
  TIER: { 'Trọng điểm': 0, 'Trung bình': 1, 'Thấp': 2 }
};

/**
 * listening.feed: dữ liệu cho trang listening.html (giao diện SHS Listening cũ).
 * b.range: 1h | 4h | 8h | 24h | 7d | 30d | custom (kèm b.fromMs, b.toMs).
 * Trả về đúng dạng api_getDashboard cũ: { events, pending, pendingList, from, to, fromMs, toMs, generatedAt }.
 * Gộp tin trùng thành sự kiện theo cột "Sự kiện" trong cùng nhóm (bản dựng lại, cần đối chiếu với trang cũ).
 */
function listeningFeed_(s, b) {
  b = b || {};
  var range = String(b.range || '24h');
  var now = Date.now(), fromMs, toMs;
  if (range === 'custom') {
    fromMs = Number(b.fromMs); toMs = Number(b.toMs);
    if (!(fromMs > 0) || !(toMs > 0) || fromMs > toMs) throw new Error('Khoảng ngày không hợp lệ');
    if (toMs - fromMs > LN.MAX_CUSTOM_DAYS * 86400e3) throw new Error('Chọn tối đa ' + LN.MAX_CUSTOM_DAYS + ' ngày');
    toMs = Math.min(toMs, now);
  } else {
    if (!LN.RANGES[range]) range = '24h';
    toMs = now; fromMs = now - LN.RANGES[range];
  }
  var fresh = !!b.fresh && s.role === 'admin';
  var key = LN.CACHE_KEY + (range === 'custom' ? 'c' + Math.floor(fromMs / 6e4) + '_' + Math.floor(toMs / 6e4) : range);
  var out = fresh ? null : lnCacheGet_(key);
  if (!out) {
    out = lnBuild_(fromMs, toMs);
    lnCachePut_(key, out);
  }
  out.user = publicUser_(s);
  return out;
}

function lnBuild_(fromMs, toMs) {
  var ss = SpreadsheetApp.openById(MT.SL_ID);
  var sh = ss.getSheetByName(MT.SL_TAB);
  if (!sh) throw new Error('Không thấy tab "' + MT.SL_TAB + '" trong Sheet SHS SOCIAL LISTENING');
  var fmt = function (ms) { return Utilities.formatDate(new Date(ms), TZ, 'HH:mm dd/MM/yyyy'); };
  var out = { ok: true, events: [], pending: 0, pendingList: [], from: fmt(fromMs), to: fmt(toMs),
              fromMs: fromMs, toMs: toMs, generatedAt: fmt(Date.now()) };
  var last = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (last < 2) return out;
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  var C = function (k) { return head.indexOf(k); };
  ['Nhóm', 'Tiêu đề'].forEach(function (k) { if (C(k) < 0) throw new Error('Tab "' + MT.SL_TAB + '" thiếu cột "' + k + '"'); });

  // Không giả định thứ tự dòng (Sheet có thể chèn tin mới ở trên hoặc nối ở dưới):
  // đọc 2 cột thời gian, tìm các dòng nằm trong khoảng xem, rồi chỉ đọc khối dòng bao quanh chúng.
  var cPost = C('Thời gian đăng'), cFound = C('Phát hiện lúc');
  if (cPost < 0 && cFound < 0) throw new Error('Tab "' + MT.SL_TAB + '" thiếu cột "Thời gian đăng" / "Phát hiện lúc"');
  var n = last - 1;
  var colPost = cPost >= 0 ? sh.getRange(2, cPost + 1, n, 1).getValues() : null;
  var colFound = cFound >= 0 ? sh.getRange(2, cFound + 1, n, 1).getValues() : null;
  var lo = -1, hi = -1;
  for (var r = 0; r < n; r++) {
    var tm = (colPost && lnMs_(colPost[r][0])) || (colFound && lnMs_(colFound[r][0])) || 0;
    if (tm && tm >= fromMs && tm <= toMs) { if (lo < 0) lo = r; hi = r; }
  }
  if (lo < 0) return out;
  var start = lo + 2;
  var rows = sh.getRange(start, 1, hi - lo + 1, lastCol).getValues();
  var v = function (row, k) { var i = C(k); if (i < 0) return ''; var x = row[i]; return x === null || x === undefined ? '' : x; };
  var t = function (row, k, max) { var x = String(v(row, k)).replace(/\s+/g, ' ').trim(); return max ? x.slice(0, max) : x; };
  var normEv = function (x) { return String(x || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); };

  var evs = {};
  for (var j = 0; j < rows.length; j++) {
    var row = rows[j];
    var title = t(row, 'Tiêu đề', 300), link = t(row, 'Link');
    if (!title && !link) continue;
    var ms = lnMs_(v(row, 'Thời gian đăng')) || lnMs_(v(row, 'Phát hiện lúc'));
    if (!ms || ms < fromMs || ms > toMs) continue;
    if (t(row, 'Trạng thái') === MT.DROP) continue;
    var gname = t(row, 'Nhóm (duyệt)') || t(row, 'Nhóm');
    if (gname === MT.DROP || LN.SKIP.indexOf(gname) >= 0) continue;
    var src = t(row, 'Nguồn', 80), tier = t(row, 'Ảnh hưởng nguồn');
    if (!/^https?:\/\//i.test(link)) link = '';
    if (!gname) {   // AI chưa phân loại
      out.pending++;
      if (out.pendingList.length < LN.PEND_MAX) out.pendingList.push({ title: title, link: link, source: src, tier: tier, time: ms });
      continue;
    }
    var gkey = LN.GKEY[gname] || (/^[A-Z_]+$/.test(gname) ? gname : '');
    if (!gkey) continue;
    var tag = t(row, 'Tag phụ (duyệt)') || t(row, 'Tag phụ');
    var sent = t(row, 'Sắc thái (duyệt)') || t(row, 'Sắc thái');
    if (LN.SENT.indexOf(sent) < 0) sent = 'Trung lập';
    var label = normEv(t(row, 'Sự kiện'));
    var ek = gkey + '|' + (gkey === 'LANH_DAO' || gkey === 'NGANH' ? tag : '') + '|' + (label || ('#' + (link || title)));
    var art = { title: title, link: link, source: src, tier: tier, time: ms,
                sent: sent, tag: tag, kw: t(row, 'Từ khóa xuất hiện', 200), sum: t(row, 'Tóm tắt', 600),
                quote: t(row, 'Đoạn cần chú ý', 400), focus: t(row, 'Tập trung SHS') === 'Có',
                verify: /xác minh/i.test(t(row, 'Lý do') + ' ' + t(row, 'Ghi chú')) };
    (evs[ek] || (evs[ek] = { gkey: gkey, tag: tag, arts: [] })).arts.push(art);
  }

  var tr = function (x) { return x in LN.TIER ? LN.TIER[x] : 3; };
  out.events = Object.keys(evs).map(function (k) {
    var e = evs[k], A = e.arts;
    A.sort(function (a, b) { return a.time - b.time; });
    // Bài đại diện: nguồn ảnh hưởng cao nhất, rồi bài đăng sớm nhất. Sắc thái sự kiện: bài tiêu cực nhất.
    var rep = A.slice().sort(function (a, b) { return tr(a.tier) - tr(b.tier) || a.time - b.time; })[0];
    var sent = A.reduce(function (m, a) { return LN.SENT.indexOf(a.sent) < LN.SENT.indexOf(m) ? a.sent : m; }, 'Tích cực');
    var sm = {};
    A.forEach(function (a) {
      var nm = a.source || '(không rõ nguồn)';
      (sm[nm] || (sm[nm] = { name: nm, tier: a.tier, link: a.link, count: 0 })).count++;
    });
    var sources = Object.keys(sm).map(function (n) { return sm[n]; })
      .sort(function (a, b) { return tr(a.tier) - tr(b.tier) || b.count - a.count; });
    var pick = function (f) { if (rep[f]) return rep[f]; for (var i = 0; i < A.length; i++) if (A[i][f]) return A[i][f]; return ''; };
    return {
      gkey: e.gkey, tag: e.tag, sent: sent, title: rep.title, link: rep.link,
      kw: pick('kw'), sum: pick('sum'), quote: pick('quote'),
      sources: sources,
      articles: A.map(function (a) { return { title: a.title, link: a.link, source: a.source, tier: a.tier, time: a.time }; }),
      times: A.map(function (a) { return a.time; }),
      count: A.length, last: A[A.length - 1].time,
      focus: A.some(function (a) { return a.focus; }), verify: A.some(function (a) { return a.verify; })
    };
  });
  out.pendingList.sort(function (a, b) { return b.time - a.time; });
  return out;
}

/** Thời điểm (ms) từ Date, 'dd/MM/yyyy HH:mm', ISO; chuỗi không có múi giờ hiểu là giờ Việt Nam. */
function lnMs_(x) {
  if (x === null || x === undefined || x === '') return 0;
  if (x instanceof Date) return isNaN(x.getTime()) ? 0 : x.getTime();
  if (typeof x === 'number') return x > 1e11 ? x : 0;
  var s = String(x).trim(), m;
  var vn = function (y, mo, d, h, mi) { return Date.UTC(+y, +mo - 1, +d, +(h || 0), +(mi || 0)) - 7 * 3600e3; };
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/);
  if (m) return vn(m[3], m[2], m[1], m[4], m[5]);
  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) { var d = new Date(s); return isNaN(d.getTime()) ? 0 : d.getTime(); }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return vn(m[1], m[2], m[3], m[4], m[5]);
  return 0;
}

/* Bộ nhớ đệm chia phần (giới hạn 100KB mỗi khóa). Quá 90 phần thì không giữ, lần sau đọc lại. */
function lnCachePut_(key, obj) {
  try {
    var c = CacheService.getScriptCache();
    var s = JSON.stringify(obj), size = 30000, parts = {};
    var n = Math.ceil(s.length / size);
    if (n > 90) return;
    for (var i = 0; i < n; i++) parts[key + '_' + i] = s.substr(i * size, size);
    parts[key] = String(n);
    c.putAll(parts, LN.CACHE_SEC);
  } catch (e) { }
}

function lnCacheGet_(key) {
  try {
    var c = CacheService.getScriptCache();
    var n = +c.get(key);
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push(key + '_' + i);
    var got = c.getAll(keys), s = '';
    for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; s += got[keys[j]]; }
    return JSON.parse(s);
  } catch (e) { return null; }
}
