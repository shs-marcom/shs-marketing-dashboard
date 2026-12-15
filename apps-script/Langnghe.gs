/**
 * SHS Marketing Dashboard — Phân hệ TRẠM LẮNG NGHE (trang listening.html)
 * TT.Marcom SHS
 *
 * Đưa giao diện SHS Listening lên dashboard, dùng chung key đăng nhập của dashboard
 * (tạm thời mọi key Viewer/Admin đều xem được; phân quyền theo vai trò làm sau).
 *
 * Nguồn: Sheet "SHS SOCIAL LISTENING", tab "Dữ liệu" (MT.SL_ID trong MarcomTong.gs).
 * Chỉ ĐỌC, không ghi gì vào Sheet nguồn. Việc duyệt / sửa phân loại vẫn làm ở SHS Listening cũ.
 *  - Bỏ tin có Trạng thái hoặc Nhóm = "Loại" (chỉ đếm số tin đã loại).
 *  - Cột "(duyệt)" ghi đè cột máy phân loại.
 *  - Trả về: bảng đếm theo ngày × nhóm × sắc thái × mức quan trọng × nguồn trọng điểm (cho số tổng, biểu đồ)
 *    và danh sách tin chi tiết (mới nhất trước, tối đa LN.MAX_ITEMS tin).
 */

var LN = {
  DAYS: [7, 30, 90],
  MAX_ITEMS: 2500,
  SUM_DAYS: 30,            // chỉ gửi Tóm tắt / Đoạn cần chú ý khi xem tối đa 30 ngày (cho nhẹ)
  CACHE_KEY: 'listening_v1_',
  CACHE_SEC: 900,          // giữ 15 phút; Admin bấm "Làm mới" để đọc lại ngay
  SENT: ['Tích cực', 'Trung lập', 'Tiêu cực'],
  IMP: ['Rất quan trọng', 'Quan trọng', 'Trung bình', 'Thấp', 'Theo dõi']
};

function listeningFeed_(s, b) {
  var days = Number(b && b.days) || 30;
  if (LN.DAYS.indexOf(days) < 0) days = 30;
  var fresh = !!(b && b.fresh) && s.role === 'admin';
  var key = LN.CACHE_KEY + days;
  var out = fresh ? null : lnCacheGet_(key);
  if (!out) {
    out = lnBuild_(days);
    lnCachePut_(key, out);
  }
  out.user = publicUser_(s);
  return out;
}

function lnBuild_(days) {
  var ss = SpreadsheetApp.openById(MT.SL_ID);
  var sh = ss.getSheetByName(MT.SL_TAB);
  if (!sh) throw new Error('Không thấy tab "' + MT.SL_TAB + '" trong Sheet SHS SOCIAL LISTENING');
  var out = {
    ok: true, at: nowIso_(), days: days, sent: LN.SENT, imp: LN.IMP, shsGroups: MT.SHS_GROUPS,
    groups: [], srcs: [], agg: [], aggCols: ['d', 'group', 'sent', 'imp', 'keySrc', 'n'],
    items: [], total: 0, dropped: 0, capped: false, withSummary: days <= LN.SUM_DAYS
  };
  var last = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (last < 2) return out;
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  var C = function (k) { return head.indexOf(k); };
  var need = ['Nhóm', 'Sắc thái', 'Tiêu đề'];
  need.forEach(function (k) { if (C(k) < 0) throw new Error('Tab "' + MT.SL_TAB + '" thiếu cột "' + k + '"'); });

  var minDay = Utilities.formatDate(new Date(Date.now() - (days - 1) * 86400000), TZ, 'yyyy-MM-dd');
  var cFound = C('Phát hiện lúc'), cPost = C('Thời gian đăng');

  // Tin được ghi nối tiếp theo thời gian phát hiện: dò từ cuối lên để chỉ đọc phần cần.
  var start = 2;
  if (cFound >= 0) {
    var found = sh.getRange(2, cFound + 1, last - 1, 1).getValues();
    var stop = Utilities.formatDate(new Date(Date.now() - (days + 14) * 86400000), TZ, 'yyyy-MM-dd');
    for (var r = found.length - 1; r >= 0; r--) {
      var fd = toDateStr_(found[r][0]);
      if (fd && fd < stop) { start = r + 3; break; }
    }
  }
  if (start > last) return out;
  var rows = sh.getRange(start, 1, last - start + 1, lastCol).getValues();

  var v = function (row, k) { var i = C(k); if (i < 0) return ''; var x = row[i]; return x === null || x === undefined ? '' : x; };
  var t = function (row, k, max) { var x = String(v(row, k)).replace(/\s+/g, ' ').trim(); return max ? x.slice(0, max) : x; };
  var gIdx = {}, sIdx = {}, agg = {}, items = [];
  LN.SENT.forEach(function (x, i) { sIdx[x] = i; });
  var iIdx = {}; LN.IMP.forEach(function (x, i) { iIdx[x] = i; });

  for (var j = 0; j < rows.length; j++) {
    var row = rows[j];
    if (!t(row, 'Tiêu đề') && !t(row, 'Link')) continue;
    var dt = lnDateTime_(v(row, 'Thời gian đăng')) || lnDateTime_(v(row, 'Phát hiện lúc'));
    if (!dt || dt.slice(0, 10) < minDay) continue;
    var g = t(row, 'Nhóm (duyệt)') || t(row, 'Nhóm');
    if (t(row, 'Trạng thái') === MT.DROP || g === MT.DROP) { out.dropped++; continue; }
    if (!g) g = 'Chưa phân nhóm';
    var sent = t(row, 'Sắc thái (duyệt)') || t(row, 'Sắc thái');
    var si = sent in sIdx ? sIdx[sent] : 1;
    var imp = t(row, 'Mức quan trọng'), ii = imp in iIdx ? iIdx[imp] : -1;
    var keySrc = t(row, 'Ảnh hưởng nguồn') === 'Trọng điểm' ? 1 : 0;
    if (!(g in gIdx)) { gIdx[g] = out.groups.length; out.groups.push(g); }
    var gi = gIdx[g];
    var ak = dt.slice(0, 10) + '|' + gi + '|' + si + '|' + ii + '|' + keySrc;
    (agg[ak] || (agg[ak] = [dt.slice(0, 10), gi, si, ii, keySrc, 0]))[5]++;
    out.total++;
    var url = t(row, 'Link');
    var it = {
      d: dt, g: gi, s: si, i: ii, k: keySrc,
      tag: t(row, 'Tag phụ (duyệt)') || t(row, 'Tag phụ'),
      t: t(row, 'Tiêu đề', 220), src: t(row, 'Nguồn', 60), ev: t(row, 'Sự kiện', 90),
      kw: t(row, 'Từ khóa xuất hiện', 90), f: t(row, 'Tập trung SHS') === 'Có' ? 1 : 0,
      url: /^https?:\/\//i.test(url) ? url : ''
    };
    if (out.withSummary) {
      it.sum = t(row, 'Tóm tắt', 360);
      it.att = t(row, 'Đoạn cần chú ý', 240);
    }
    items.push(it);
  }
  items.sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : 0); });
  if (items.length > LN.MAX_ITEMS) { out.capped = true; items = items.slice(0, LN.MAX_ITEMS); }
  out.items = items;
  out.agg = Object.keys(agg).map(function (k) { return agg[k]; }).sort(mtByDate_);
  return out;
}

/** Ngày giờ về 'yyyy-MM-dd HH:mm' từ Date, 'dd/MM/yyyy HH:mm', ISO hoặc chỉ ngày. */
function lnDateTime_(x) {
  if (x === null || x === undefined || x === '') return '';
  if (x instanceof Date) return isNaN(x.getTime()) ? '' : Utilities.formatDate(x, TZ, 'yyyy-MM-dd HH:mm');
  var s = String(x).trim();
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/);
  if (m) return m[3] + '-' + pad2_(m[2]) + '-' + pad2_(m[1]) + ' ' + (m[4] ? pad2_(m[4]) + ':' + m[5] : '00:00');
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return m[1] + '-' + pad2_(m[2]) + '-' + pad2_(m[3]) + ' ' + (m[4] ? pad2_(m[4]) + ':' + m[5] : '00:00');
  var d = toDateStr_(x);
  return d ? d + ' 00:00' : '';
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
