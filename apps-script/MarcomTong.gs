/**
 * SHS Marketing Dashboard — Phân hệ Marcom tổng (trang marcom.html)
 * TT.Marcom SHS
 *
 * Gom số liệu để xem toàn cảnh Marcom, mọi key (Viewer, Admin) đều xem được:
 *  - Kênh sở hữu: Fanpage, YouTube, Website (GA4) — đọc Sheet "SHS Marcom – Số liệu kênh".
 *  - Bài trên website SHS (Tin tức, Nhận định thị trường, Báo cáo phân tích) + lượt xem GA4 — tab Web_Bai_viet.
 *  - Bài đăng FB / YouTube theo nhóm nội dung — tab Phan_loai_noi_dung (cột "chốt": người duyệt chọn, chưa chọn thì máy đoán).
 *  - Website: thêm nguồn truy cập + thời gian tương tác theo ngày — tab GA4_Nguon_Ngay (Website.gs ghi).
 *  - PR / báo chí — đọc Sheet "SHS SOCIAL LISTENING", tab "Dữ liệu". Chỉ lấy tin về SHS (4 nhóm trong MT.SHS_GROUPS),
 *    bỏ tin có Nhóm / Trạng thái = "Loại"; cột "(duyệt)" ghi đè cột máy phân loại.
 *  - Nhận định & đề xuất theo tuần / tháng / quý — tab "Nhận định" của Sheet dashboard (Admin ghi từ trang).
 *  - Chuyển đổi — tab "Chuyển đổi" của chính Sheet dashboard.
 *  - LinkedIn: chưa có dữ liệu, giao diện để sẵn ô.
 *
 * Chỉ ĐỌC hai Sheet nguồn, không ghi gì vào đó. Kết quả được giữ 10 phút cho nhanh;
 * nút "Làm mới" trên trang (key Admin) đọc lại ngay.
 */

var MT = {
  CH_ID: AUTO.SRC_ID,                                          // Sheet Số liệu kênh
  SL_ID: '1n6ic-wXLm74CASDNFnNHtc10cwRTmAyvY5yCGHt6PdE',       // Sheet SHS SOCIAL LISTENING
  SL_TAB: 'Dữ liệu',
  FB_DAY: 'FB_Trang_Ngay', FB_TOTAL: 'FB_TongQuan',
  YT_DAY: 'YT_Kenh_Ngay', YT_TOTAL: 'YT_Kenh_TongQuan',
  GA4: 'GA4_Ngay', GA4_SRC: 'GA4_Nguon_Ngay', WEB_POSTS: 'Web_Bai_viet',
  INSIGHT_TAB: 'Nhận định',
  PL: AUTO.SRC_PL, FB_POSTS: AUTO.SRC_FB, YT_POSTS: AUTO.SRC_YT,
  PR_DAYS: 400,                 // giữ tin PR trong 400 ngày gần nhất
  PR_ITEMS: 400,                // số tin về SHS gửi chi tiết lên trang
  CACHE_KEY: 'marcom_overview_v2',
  CACHE_SEC: 600,
  SHS_GROUPS: ['Tin về SHS', 'Lãnh đạo SHS', 'Nhận định chuyên gia SHS', 'Nhận định cổ phiếu SHS'],
  DROP: 'Loại'
};

/* ============================ API ============================ */

function marcomOverview_(s, b) {
  var fresh = !!(b && b.fresh) && s.role === 'admin';
  var out = fresh ? null : mtCacheGet_();
  if (!out) {
    out = mtBuild_();
    mtCachePut_(out);
  }
  out.user = publicUser_(s);
  return out;
}

function mtBuild_() {
  var out = { ok: true, at: nowIso_(), warnings: [] };

  var ch = null;
  try { ch = SpreadsheetApp.openById(MT.CH_ID); }
  catch (e) { out.warnings.push('Không mở được Sheet Số liệu kênh: ' + e.message); }
  if (ch) {
    mtTry_(out, 'Fanpage', function () { out.fb = mtFacebook_(ch); });
    mtTry_(out, 'YouTube', function () { out.yt = mtYouTube_(ch); });
    mtTry_(out, 'Website', function () { out.web = mtGa4_(ch); });
    mtTry_(out, 'Nguồn truy cập website', function () { out.webSrc = mtGa4Src_(ch); });
    mtTry_(out, 'Bài đăng', function () { out.posts = mtPosts_(ch); });
    mtTry_(out, 'Bài website', function () { out.webPosts = mtWebPosts_(ch); });
  }
  mtTry_(out, 'PR / social listening', function () { out.pr = mtPr_(); });
  mtTry_(out, 'Chuyển đổi', function () { out.conv = mtConv_(); });
  mtTry_(out, 'Nhận định', function () { out.insights = mtInsights_(); });
  out.li = null; // LinkedIn: chờ dữ liệu
  return out;
}

function mtTry_(out, label, fn) {
  try { fn(); } catch (e) { out.warnings.push(label + ': ' + (e && e.message ? e.message : e)); }
}

/* ============================ Kênh sở hữu ============================ */

function mtFacebook_(ss) {
  var days = autoRows_(ss, MT.FB_DAY).map(function (r) {
    return [toDateStr_(r['Ngày']), mtN_(r['page_follows']), mtN_(r['page_daily_follows_unique']),
      mtN_(r['page_daily_unfollows_unique']), mtN_(r['page_post_engagements']), mtN_(r['page_media_view']),
      mtN_(r['page_total_media_view_unique']), mtN_(r['page_views_total'])];
  }).filter(function (r) { return r[0]; });
  days.sort(mtByDate_);
  var tot = autoRows_(ss, MT.FB_TOTAL).map(function (r) {
    return { d: toDateStr_(r['Ngày']), followers: mtN_(r['Người theo dõi']), likes: mtN_(r['Lượt thích trang']) };
  }).filter(function (r) { return r.d; });
  tot.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  return { cols: ['d', 'follows', 'newF', 'unF', 'eng', 'views', 'viewers', 'pageViews'], days: days, totals: tot };
}

function mtYouTube_(ss) {
  var days = autoRows_(ss, MT.YT_DAY).map(function (r) {
    return [toDateStr_(r['Ngày']), mtN_(r['Lượt xem']), mtN_(r['Phút xem']), mtN_(r['Lượt thích']),
      mtN_(r['Bình luận']), mtN_(r['Chia sẻ']), mtN_(r['Đăng ký mới']), mtN_(r['Hủy đăng ký'])];
  }).filter(function (r) { return r[0]; });
  days.sort(mtByDate_);
  var tot = autoRows_(ss, MT.YT_TOTAL).map(function (r) {
    return { d: toDateStr_(r['Ngày']), subs: mtN_(r['Tổng người đăng ký']), views: mtN_(r['Tổng lượt xem']), videos: mtN_(r['Số video']) };
  }).filter(function (r) { return r.d; });
  tot.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  return { cols: ['d', 'views', 'minutes', 'likes', 'comments', 'shares', 'subsGained', 'subsLost'], days: days, totals: tot };
}

function mtGa4_(ss) {
  var props = [], idx = {};
  var days = autoRows_(ss, MT.GA4).map(function (r) {
    var p = String(r['Thuộc tính'] || '').trim() || String(r['Property ID'] || '');
    if (!(p in idx)) { idx[p] = props.length; props.push(p); }
    return [toDateStr_(r['Ngày']), idx[p], mtN_(r['Người dùng hoạt động']), mtN_(r['Người dùng mới']),
      mtN_(r['Phiên']), mtN_(r['Phiên tương tác']), mtN_(r['Lượt xem trang']), mtN_(r['Sự kiện chính'])];
  }).filter(function (r) { return r[0]; });
  days.sort(mtByDate_);
  return { props: props, cols: ['d', 'prop', 'users', 'newUsers', 'sessions', 'engaged', 'pageViews', 'keyEvents'], days: days };
}

/** Nguồn truy cập website theo ngày (chỉ có sau khi cài Website.gs). */
function mtGa4Src_(ss) {
  if (!ss.getSheetByName(MT.GA4_SRC)) return null;
  var srcs = [], idx = {};
  var days = autoRows_(ss, MT.GA4_SRC).map(function (r) {
    var g = String(r['Nguồn'] || '').trim() || '(khác)';
    if (!(g in idx)) { idx[g] = srcs.length; srcs.push(g); }
    return [toDateStr_(r['Ngày']), idx[g], mtN_(r['Phiên']), mtN_(r['Phiên tương tác']),
      mtN_(r['Thời gian tương tác (giây)']), mtN_(r['Người dùng mới']), mtN_(r['Sự kiện chính']), mtN_(r['Lượt xem trang'])];
  }).filter(function (r) { return r[0]; });
  days.sort(mtByDate_);
  return { srcs: srcs, cols: ['d', 'src', 'sessions', 'engaged', 'dur', 'newUsers', 'keyEvents', 'pageViews'], days: days };
}

/** Bài FB / YouTube kèm nhóm nội dung. Nhóm = Cấp 2 nếu là Product Marketing, còn lại = Cấp 1. */
function mtPosts_(ss) {
  var src = autoReadSource_();
  var out = [];
  autoRows_(ss, MT.PL).forEach(function (r) {
    var kenh = String(r['Kênh'] || '').trim();
    var id = String(r['ID'] || '').trim();
    if (!kenh || !id) return;
    var ok = r['Đã duyệt'] === true || String(r['Đã duyệt']).toUpperCase() === 'TRUE';
    // Cột "chốt" = lựa chọn của người duyệt, chưa chọn thì là nhóm máy đoán
    var c1 = String(r['Cấp 1 chốt'] || r['Cấp 1 (máy đoán)'] || '').trim();
    var c2 = String(r['Cấp 2 chốt'] || r['Cấp 2 (máy đoán)'] || '').trim();
    var c3 = String(r['Cấp 3 chốt'] || r['Chương trình (máy đoán)'] || '').trim();
    var group = c1 === AUTO.PM ? (mtClean_(c2) || 'Product Marketing (chưa rõ nhóm)') : (mtClean_(c1) || 'Chưa phân nhóm');
    var m = src.metrics[kenh + '|' + id] || {};
    var url = String(r['Link'] || '');
    out.push([kenh === 'YouTube' ? 'yt' : 'fb', toDateStr_(r['Ngày đăng']),
      String(r['Nội dung / Tiêu đề'] || '').slice(0, 120), /^https:\/\//i.test(url) ? url : '',
      m.views != null ? m.views : mtN_(r['Lượt xem']), m.eng != null ? m.eng : null,
      group, mtClean_(c3), ok ? 1 : 0]);
  });
  out = out.filter(function (p) { return p[1]; });
  out.sort(function (a, b) { return a[1] < b[1] ? 1 : -1; });
  return { cols: ['ch', 'd', 'title', 'url', 'views', 'eng', 'group', 'cap3', 'approved'], rows: out };
}

/** Bài trên website: [mục, ngày đăng, tiêu đề, link, lượt xem tổng, người dùng tổng, lượt xem 30 ngày, nguồn ngày]. */
function mtWebPosts_(ss) {
  if (!ss.getSheetByName(MT.WEB_POSTS)) return null;   // chưa cài Website.gs
  var rows = autoRows_(ss, MT.WEB_POSTS).map(function (r) {
    var muc = String(r['Mục'] || '').trim();
    var url = String(r['Link'] || '');
    return [muc, toDateStr_(r['Ngày đăng']), String(r['Tiêu đề'] || r['Đường dẫn'] || '').slice(0, 140),
      /^https:\/\/(www\.)?shs\.com\.vn\//i.test(url) ? url : '',
      mtN_(r['Lượt xem (tổng)']) || 0, mtN_(r['Người dùng (tổng)']) || 0, mtN_(r['Lượt xem 30 ngày']) || 0,
      /GA4/.test(String(r['Nguồn ngày đăng'] || '')) ? 1 : 0];
  }).filter(function (r) { return r[0] && r[0] !== 'Bỏ'; });
  return { cols: ['muc', 'd', 'title', 'url', 'views', 'users', 'views30', 'dateGuess'], rows: rows };
}

function mtClean_(v) {
  v = String(v || '').trim();
  return /^\(?chưa phân nhóm\)?$/i.test(v) ? '' : v;
}

/* ============================ PR / social listening ============================ */

function mtPr_() {
  var ss = SpreadsheetApp.openById(MT.SL_ID);
  var sh = ss.getSheetByName(MT.SL_TAB);
  if (!sh) throw new Error('Không thấy tab "' + MT.SL_TAB + '" trong Sheet SHS SOCIAL LISTENING');
  var last = sh.getLastRow();
  var empty = { groups: [], cols: [], days: [], items: [], total: 0 };
  if (last < 2) return empty;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var want = ['Thời gian đăng', 'Phát hiện lúc', 'Nhóm', 'Nhóm (duyệt)', 'Sắc thái', 'Sắc thái (duyệt)',
    'Tag phụ', 'Tag phụ (duyệt)', 'Mức quan trọng', 'Tiêu đề', 'Nguồn', 'Ảnh hưởng nguồn', 'Tập trung SHS',
    'Link', 'Trạng thái'];
  var col = {};
  want.forEach(function (k) {
    var i = head.indexOf(k);
    col[k] = i < 0 ? null : sh.getRange(2, i + 1, last - 1, 1).getValues();
  });
  ['Nhóm', 'Sắc thái', 'Tiêu đề'].forEach(function (k) {
    if (!col[k]) throw new Error('Tab "' + MT.SL_TAB + '" thiếu cột "' + k + '"');
  });
  var get = function (k, i) { var c = col[k]; return c ? c[i][0] : ''; };
  var str = function (k, i) { var v = get(k, i); return v === null || v === undefined ? '' : String(v).trim(); };

  var minDay = Utilities.formatDate(new Date(Date.now() - MT.PR_DAYS * 86400000), TZ, 'yyyy-MM-dd');
  var groups = [], gIdx = {}, agg = {}, items = [], total = 0;
  for (var i = 0; i < last - 1; i++) {
    if (str('Trạng thái', i) === MT.DROP) continue;
    var g = str('Nhóm (duyệt)', i) || str('Nhóm', i);
    if (!g || g === MT.DROP) continue;
    if (MT.SHS_GROUPS.indexOf(g) < 0) continue;   // chỉ tin về SHS
    var d = toDateStr_(get('Thời gian đăng', i)) || toDateStr_(get('Phát hiện lúc', i));
    if (!d || d < minDay) continue;
    var sent = str('Sắc thái (duyệt)', i) || str('Sắc thái', i);
    var tag = str('Tag phụ (duyệt)', i) || str('Tag phụ', i);
    var key = str('Ảnh hưởng nguồn', i) === 'Trọng điểm';
    var focus = str('Tập trung SHS', i) === 'Có';
    if (!(g in gIdx)) { gIdx[g] = groups.length; groups.push(g); }
    var k = d + '|' + gIdx[g];
    var a = agg[k] || (agg[k] = [d, gIdx[g], 0, 0, 0, 0, 0, 0, 0]);
    a[2]++;                                   // tổng
    if (sent === 'Tích cực') a[3]++;
    else if (sent === 'Tiêu cực') a[5]++;
    else a[4]++;                              // trung lập / chưa rõ
    if (key) a[6]++;                          // nguồn trọng điểm
    if (focus) a[7]++;                        // tập trung vào SHS
    if (tag === 'Đối thủ') a[8]++;            // nhắc đối thủ
    total++;
    if (MT.SHS_GROUPS.indexOf(g) >= 0) {
      var url = str('Link', i);
      items.push({
        d: d, t: str('Tiêu đề', i).slice(0, 160), src: str('Nguồn', i).slice(0, 60), g: g, s: sent,
        imp: str('Mức quan trọng', i), key: key ? 1 : 0, f: focus ? 1 : 0,
        url: /^https:\/\//i.test(url) ? url : ''
      });
    }
  }
  var rank = { 'Rất quan trọng': 3, 'Quan trọng': 2 };
  items.sort(function (a, b) { return a.d === b.d ? (rank[b.imp] || 0) - (rank[a.imp] || 0) : (a.d < b.d ? 1 : -1); });
  var days = Object.keys(agg).map(function (k) { return agg[k]; });
  days.sort(mtByDate_);
  return {
    groups: groups, shsGroups: MT.SHS_GROUPS,
    cols: ['d', 'group', 'n', 'pos', 'neu', 'neg', 'keySrc', 'focus', 'competitor'],
    days: days, items: items.slice(0, MT.PR_ITEMS), total: total
  };
}

/* ============================ Chuyển đổi ============================ */

function mtConv_() {
  var rows = readTable_(sheet_(SHEETS.conv, CONV_COLS), CONV_COLS).map(function (r) {
    r.date = toDateStr_(r.date);
    CONV_COLS.forEach(function (c) { if (c[0] !== 'date') r[c[0]] = toNumOrNull_(r[c[0]]); });
    return r;
  }).filter(function (r) { return r.date; });
  rows.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  return rows;
}

/* ============================ Nhận định & đề xuất ============================ */

var INS_COLS = [['kind', 'Loại kỳ'], ['from', 'Từ ngày'], ['to', 'Đến ngày'], ['text', 'Nhận định'],
  ['reco', 'Đề xuất'], ['by', 'Người viết'], ['at', 'Cập nhật lúc']];
var INS_KINDS = ['Tuần', 'Tháng', 'Quý'];

function mtInsights_() {
  var sh = ss_().getSheetByName(MT.INSIGHT_TAB);
  if (!sh) return [];
  return readTable_(sh, INS_COLS).map(function (r) {
    return { kind: String(r.kind || '').trim(), from: toDateStr_(r.from), to: toDateStr_(r.to),
      text: String(r.text || '').slice(0, 4000), reco: String(r.reco || '').slice(0, 4000),
      by: String(r.by || ''), at: r.at instanceof Date ? Utilities.formatDate(r.at, TZ, "yyyy-MM-dd'T'HH:mm:ss") : String(r.at || '') };
  }).filter(function (r) { return INS_KINDS.indexOf(r.kind) >= 0 && r.from && (r.text || r.reco); })
    .sort(function (a, b) { return a.from < b.from ? 1 : -1; });
}

/** Admin ghi nhận định cho một kỳ. Cùng loại kỳ + ngày bắt đầu thì ghi đè. */
function marcomInsightSave_(s, b) {
  var kind = String(b.kind || '');
  if (INS_KINDS.indexOf(kind) < 0) throw apiError_('Loại kỳ phải là Tuần, Tháng hoặc Quý.', 'bad_input');
  var from = toDateStr_(b.from), to = toDateStr_(b.to);
  if (!from || !to || from > to) throw apiError_('Kỳ không hợp lệ.', 'bad_input');
  var text = String(b.text || '').trim().slice(0, 4000), reco = String(b.reco || '').trim().slice(0, 4000);
  if (!text && !reco) throw apiError_('Chưa có nội dung nhận định.', 'bad_input');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw apiError_('Hệ thống đang bận lưu dữ liệu của người khác, vui lòng thử lại sau vài giây.', 'busy');
  try {
    var sh = sheet_(MT.INSIGHT_TAB, INS_COLS);
    var values = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), sh.getLastColumn()).getValues();
    var head = values[0].map(function (h) { return String(h).trim(); });
    var names = INS_COLS.map(function (c) { return c[1]; });
    var iKind = head.indexOf(names[0]), iFrom = head.indexOf(names[1]);
    var row = [kind, from, to, text, reco, s.name, nowIso_()];
    var line = head.map(function (h) { var j = names.indexOf(h); return j < 0 ? '' : row[j]; });
    var at = -1;   // số dòng thật trên Sheet (tính cả dòng trống)
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][iKind]).trim() === kind && toDateStr_(values[r][iFrom]) === from) { at = r + 1; break; }
    }
    var target = at > 0 ? at : sh.getLastRow() + 1;
    var rg = sh.getRange(target, 1, 1, line.length);
    rg.setNumberFormat('@');   // giữ ngày dạng chữ yyyy-mm-dd
    rg.setValues([line]);
  } finally { lock.releaseLock(); }
  log_(s.name, 'Ghi nhận định', kind + ' ' + from + ' – ' + to);
  mtCacheClear_();
  return { ok: true, insights: mtInsights_() };
}

/* ============================ Tiện ích ============================ */

function mtN_(v) { return toNumOrNull_(v); }
function mtByDate_(a, b) { return a[0] < b[0] ? -1 : (a[0] > b[0] ? 1 : 0); }

/** CacheService giới hạn 100KB mỗi khóa: chia nhỏ chuỗi JSON. */
function mtCachePut_(obj) {
  try {
    var c = CacheService.getScriptCache();
    var s = JSON.stringify(obj), size = 90000, parts = {};
    var n = Math.ceil(s.length / size);
    if (n > 20) return;
    for (var i = 0; i < n; i++) parts[MT.CACHE_KEY + '_' + i] = s.substr(i * size, size);
    parts[MT.CACHE_KEY] = String(n);
    c.putAll(parts, MT.CACHE_SEC);
  } catch (e) { /* không giữ được thì lần sau đọc lại */ }
}

function mtCacheClear_() {
  try {
    var c = CacheService.getScriptCache();
    var n = +c.get(MT.CACHE_KEY) || 0, keys = [MT.CACHE_KEY];
    for (var i = 0; i < n; i++) keys.push(MT.CACHE_KEY + '_' + i);
    c.removeAll(keys);
  } catch (e) { }
}

function mtCacheGet_() {
  try {
    var c = CacheService.getScriptCache();
    var n = +c.get(MT.CACHE_KEY);
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push(MT.CACHE_KEY + '_' + i);
    var got = c.getAll(keys), s = '';
    for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; s += got[keys[j]]; }
    return JSON.parse(s);
  } catch (e) { return null; }
}
