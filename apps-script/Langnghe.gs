/**
 * SHS Marketing Dashboard — Phân hệ TRẠM LẮNG NGHE (trang listening.html)
 * TT.Marcom SHS
 *
 * Đưa giao diện SHS Listening lên dashboard, dùng chung key đăng nhập của dashboard
 * (tạm thời mọi key Viewer/Admin đều xem được; phân quyền theo vai trò làm sau).
 *
 * CÙNG MỘT RULE với SHS Listening cũ (yêu cầu của anh Hiệp 15/12/2026):
 * số liệu lấy thẳng từ hàm api_getDashboard của SHS Listening cũ, chép nguyên vào tệp SLGoc.gs
 * của project này (biến SLGOC, đóng gói kín, đã bỏ API key, KHÔNG đưa lên repo công khai).
 * SLGoc.gs đọc Sheet "SHS SOCIAL LISTENING" (chỉ đọc). Khi sửa rule ở SHS Listening cũ thì chép lại SLGoc.gs.
 * Việc duyệt / sửa phân loại vẫn làm ở SHS Listening cũ.
 */

var LN = {
  RANGES: { '1h': 1, '4h': 1, '8h': 1, '24h': 1, '7d': 1, '30d': 1 },
  MAX_CUSTOM_DAYS: 92,
  CACHE_KEY: 'listening_v3_',
  CACHE_SEC: 300           // giữ 5 phút; Admin bấm "Tải lại" để đọc lại ngay
};

/**
 * listening.feed: dữ liệu cho trang listening.html.
 * b.range: 1h | 4h | 8h | 24h | 7d | 30d | custom (kèm b.fromMs, b.toMs).
 * Trả về đúng kết quả api_getDashboard của SHS Listening cũ:
 * { ok, events, pending, pendingList, from, to, fromMs, toMs, generatedAt, rangeType }.
 */
function listeningFeed_(s, b) {
  b = b || {};
  var range = String(b.range || '24h'), fromMs = null, toMs = null;
  if (range === 'custom') {
    fromMs = Number(b.fromMs); toMs = Number(b.toMs);
    if (!(fromMs > 0) || !(toMs > 0) || fromMs > toMs) throw new Error('Khoảng ngày không hợp lệ');
    if (toMs - fromMs > LN.MAX_CUSTOM_DAYS * 86400e3) throw new Error('Chọn tối đa ' + LN.MAX_CUSTOM_DAYS + ' ngày');
    toMs = Math.min(toMs, Date.now());
  } else if (!LN.RANGES[range]) range = '24h';
  if (typeof SLGOC === 'undefined' || !SLGOC.api_getDashboard)
    throw new Error('Thiếu tệp SLGoc.gs (bản chép mã SHS Listening cũ) trong project Apps Script');
  var fresh = !!b.fresh && can_(s, 'listening.admin');
  var key = LN.CACHE_KEY + (range === 'custom' ? 'c' + Math.floor(fromMs / 6e4) + '_' + Math.floor(toMs / 6e4) : range);
  var out = fresh ? null : lnCacheGet_(key);
  if (!out) {
    out = SLGOC.api_getDashboard(range, fromMs, toMs);
    lnCachePut_(key, out);
  }
  out.ok = true;            // api_getDashboard cũ không có trường ok, trang dashboard cần ok: true
  out.user = publicUser_(s);
  return out;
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
