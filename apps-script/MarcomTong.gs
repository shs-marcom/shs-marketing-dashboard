/**
 * SHS Marketing Dashboard — Phân hệ MARCOM OVERVIEW (trang marcom.html)
 * TT.Marcom SHS
 *
 * Gom số liệu để xem toàn cảnh Marcom, mọi key (Viewer, Admin) đều xem được:
 *  - Kênh sở hữu: Fanpage, YouTube, Website (GA4) — đọc Sheet "SHS Marcom – Số liệu kênh".
 *  - Bài trên website SHS (Tin tức, Nhận định thị trường, Báo cáo phân tích) + lượt xem GA4 — tab Web_Bai_viet.
 *  - Bài đăng FB / YouTube theo nhóm nội dung — tab Phan_loai_noi_dung (cột "chốt": người duyệt chọn, chưa chọn thì máy đoán).
 *  - Website: thêm nguồn truy cập + thời gian tương tác theo ngày — tab GA4_Nguon_Ngay (Website.gs ghi).
 *  - Website: hành động của người xem (7 sự kiện GTM nhóm P1, có số từ 16/12/2026) — tab GA4_Su_kien_Ngay (Sukien.gs ghi).
 *  - PR / báo chí — đọc Sheet "SHS SOCIAL LISTENING", tab "Dữ liệu". Chỉ lấy tin về SHS (3 nhóm trong MT.SHS_GROUPS),
 *    bỏ tin có Nhóm / Trạng thái = "Loại"; cột "(duyệt)" ghi đè cột máy phân loại.
 *  - Nhận định & đề xuất theo tuần / tháng / quý — tab "Nhận định" của Sheet dashboard. Admin bấm "Tạo nhận định"
 *    để Claude (API Anthropic) viết từ số liệu kỳ, hoặc sửa tay. Key API đặt ở Script properties: ANTHROPIC_API_KEY.
 *  - Chuyển đổi — tab "Chuyển đổi" của chính Sheet dashboard.
 *  - Mốc sự kiện trên biểu đồ (đợt quảng cáo, sự kiện) — tab "Mốc sự kiện" của Sheet dashboard, người phụ trách kênh nhập.
 *    Tạo tab lần đầu: chạy mtTaoTabMoc một lần trong Apps Script.
 *  - LinkedIn: trang SHS theo ngày — tab LI_Trang_Ngay (Windsor.ai, NapLichSu.gs của Sheet nguồn ghi 7h sáng, có số từ 01/01/2026).
 *
 * Chỉ ĐỌC hai Sheet nguồn, không ghi gì vào đó. Kết quả được nén và giữ sẵn tối đa 6 tiếng;
 * lịch mtDocSan đọc lại mỗi giờ (6h–22h) nên người mở trang luôn có bản sẵn, không phải chờ.
 * Nút "Làm mới" trên trang (key Admin) đọc lại ngay. Bật lịch: chạy mtBatDocSan một lần trong Apps Script.
 */

var MT = {
  CH_ID: AUTO.SRC_ID,                                          // Sheet Số liệu kênh
  SL_ID: '1n6ic-wXLm74CASDNFnNHtc10cwRTmAyvY5yCGHt6PdE',       // Sheet SHS SOCIAL LISTENING
  SL_TAB: 'Dữ liệu',
  FB_DAY: 'FB_Trang_Ngay', FB_TOTAL: 'FB_TongQuan',
  YT_DAY: 'YT_Kenh_Ngay', YT_TOTAL: 'YT_Kenh_TongQuan',
  LI_DAY: 'LI_Trang_Ngay',
  GA4: 'GA4_Ngay', GA4_SRC: 'GA4_Nguon_Ngay', GA4_EV: 'GA4_Su_kien_Ngay', WEB_POSTS: 'Web_Bai_viet',
  INSIGHT_TAB: 'Nhận định',
  MOC_TAB: 'Mốc sự kiện',
  INS_MAX: 8000,                // số ký tự tối đa mỗi ô Nhận định / Đề xuất
  PL: AUTO.SRC_PL, FB_POSTS: AUTO.SRC_FB, YT_POSTS: AUTO.SRC_YT,
  PR_DAYS: 400,                 // giữ tin PR trong 400 ngày gần nhất
  PR_ITEMS: 400,                // số tin về SHS gửi chi tiết lên trang
  CACHE_KEY: 'marcom_overview_v6',
  CACHE_SEC: 21600, // tối đa của CacheService (6 tiếng); lịch mtDocSan làm mới mỗi giờ
  WARM_FROM: 6, WARM_TO: 22, // giờ VN lịch đọc sẵn chạy (ngoài khung này bỏ qua cho đỡ hạn mức)
  // Anh Hiệp 19/12: bỏ nhóm "Nhận định cổ phiếu SHS" (tin phân tích mã SHS), không hiện, không đếm trên Overview.
  SHS_GROUPS: ['Tin về SHS', 'Lãnh đạo SHS', 'Nhận định chuyên gia SHS'],
  DROP: 'Loại',
  // Không tính tin khai thác đời tư / lifestyle của Chủ tịch HĐQT và gia đình (anh Hiệp yêu cầu 14/12/2026).
  // 1) Tag phụ "Đời sống cá nhân" (máy hoặc người duyệt gắn). 2) Lưới an toàn: tiêu đề nhắc Chủ tịch + từ khóa đời tư.
  PRIVATE_TAG: 'Đời sống cá nhân',
  // Nhóm Lãnh đạo SHS chỉ tính tin tại SHS (anh Hiệp yêu cầu 14/12/2026): bỏ "Cương vị khác" và "Đời sống cá nhân".
  // Tin chưa gắn tag chỉ giữ khi tiêu đề nhắc tới SHS.
  LEADER_GROUP: 'Lãnh đạo SHS',
  AT_SHS_TAG: 'Tại SHS',
  // So SHS sau khi đã bỏ tên Ngân hàng TMCP Sài Gòn - Hà Nội (SHB), giống quy tắc SHS Listening sửa 25/12/2026.
  // Không còn khớp "Chứng khoán Sài Gòn" trơn (trùng Chứng khoán Sài Gòn Thương Tín); nhận cả gạch nối, gạch dài, không gạch.
  SHS_RE: /(\bSHS\b|Chứng khoán Sài Gòn\s*[-–—]?\s*Hà Nội|Sài Gòn\s*[-–—]\s*Hà Nội)/i,
  BANK_RE: /ngân hàng\s+(thương mại cổ phần\s+|tmcp\s+)?sài gòn\s*[-–—]?\s*hà nội|\bSHB\b/gi,
  // Nhắc tới Chủ tịch: tên, chức danh ở SHS/SHB, hoặc cách báo đời sống hay gọi (con trai chủ tịch T&T, bầu Hiển...)
  CHAIR_RE: /(Đỗ Quang Vinh|Quang Vinh|chủ tịch (HĐQT )?SHS|chủ tịch Chứng khoán SHS|chủ tịch Chứng khoán Sài Gòn|(phó TGĐ|phó tổng giám đốc|PCT|phó chủ tịch)( HĐQT)?( ngân hàng)?( SHB)?|T&T|bầu Hiển|Đỗ Quang Hiển|SN 1989|sinh năm 1989)/i,
  LIFE_RE: /(vợ|chồng|con gái|con trai|các con|bố mẹ|làm bố|làm mẹ|bố bỉm|tin vui|chào đời|sinh con|em bé|gia đình|hôn nhân|đám cưới|hẹn hò|bạn gái|tình yêu|biệt thự|siêu xe|du thuyền|hàng hiệu|thời trang|phong cách sống|lifestyle|đời tư|ái nữ|quý tử|thiếu gia|con dâu|con rể|cháu nội|cháu ngoại|sinh nhật|kỳ nghỉ|du lịch|chàng trai|từng phục vụ|cơ ngơi|khối tài sản|học vấn|tuổi 3\d|SN 19\d\d)/i,
  // Tiêu đề gọi thẳng quan hệ gia đình với T&T / bầu Hiển là tin đời tư, không cần thêm từ khóa
  FAMILY_RE: /(con trai|con gái|ái nữ|quý tử|thiếu gia|con dâu|con rể)( của)?( ông| bầu)?( chủ tịch)? ?(T&T|Đỗ Quang Hiển|bầu Hiển|Hiển)/i
};

/* ============================ API ============================ */

function marcomOverview_(s, b) {
  var fresh = !!(b && b.fresh) && can_(s, 'marcom.admin');
  var out = fresh ? null : mtCacheGet_();
  if (!out) {
    out = mtBuild_();
    mtCachePut_(out);
  }
  out.user = publicUser_(s);
  // Anh Hiệp 15/12: Overview ai xem cũng như nhau, không có tin tiêu cực; chi tiết xem ở Trạm lắng nghe.
  var res = mtNoNeg_(out);
  if (!can_(s, 'marcom.admin')) delete res.mocWarn;   // lỗi nhập tab Mốc sự kiện chỉ báo cho người quản trị
  return res;
}

/* Overview không hiện thông tin tin tiêu cực với bất kỳ ai; ai có quyền vào Trạm lắng nghe
 * thì xem chi tiết ở Trạm (anh Hiệp, 15/12/2026). Bỏ ngay ở máy chủ: số trung lập/tiêu cực, tin tiêu cực trong danh sách,
 * câu nhắc tin tiêu cực trong nhận định. Số trung lập cũng bỏ để không suy ra được số tiêu cực. */
var MT_NEG_RE = /ti[eê]u c[uự]c|kh[uủ]ng ho[aả]ng|tin x[aấ]u|ph[aả]n [dứđ]i[eệ]n|b[aấ]t l[oợ]i cho shs/i;
/** Chuẩn hóa chữ đọc từ Sheet: Unicode dựng sẵn (NFC), bỏ khoảng trắng đầu cuối. */
function mtNorm_(x) { var t = String(x === null || x === undefined ? '' : x); return (t.normalize ? t.normalize('NFC') : t).trim(); }
/** Tiêu đề nhắc SHS sau khi bỏ tên ngân hàng SHB. */
function mtShsTitle_(title) { return MT.SHS_RE.test(String(title).replace(MT.BANK_RE, ' ')); }

function mtNoNeg_(out) {
  var o = JSON.parse(JSON.stringify(out));
  if (o.pr) {
    // Anh Hiệp 15/12: người không vào Trạm thấy Trung lập như bản đủ; phần còn lại hiện là "Chưa xác định".
    var ci = o.pr.cols || [], iNeg = ci.indexOf('neg');
    (o.pr.days || []).forEach(function (r) { if (iNeg >= 0) r[iNeg] = null; });
    o.pr.items = (o.pr.items || []).filter(function (x) { return x.s !== 'Tiêu cực'; });
    o.pr.noNeg = true; o.pr.neuShown = true;
  }
  if (o.insights) o.insights = mtInsNoNeg_(o.insights);
  if (o.moc) o.moc = o.moc.filter(function (m) { return !MT_NEG_RE.test(m.name); })
    .map(function (m) { if (MT_NEG_RE.test(m.note)) m.note = ''; return m; });
  return o;
}
function mtInsNoNeg_(list) {
  return (list || []).map(function (x) {
    var y = {}; for (var k in x) y[k] = x[k];
    y.text = mtDropNeg_(x.text); y.reco = mtDropNeg_(x.reco);
    return y;
  });
}
/** Bỏ các câu nhắc tin tiêu cực, giữ nguyên các câu khác và dấu đầu dòng. */
function mtDropNeg_(t) {
  var out = [];
  String(t || '').split('\n').forEach(function (line) {
    if (!MT_NEG_RE.test(line)) { out.push(line); return; }
    var m = line.match(/^(\s*(?:[-*•▲▼]|\d+[.)])?\s*(?:\*\*[^*]{1,40}\*\*:?\s*)?)([\s\S]*)$/);
    var head = m ? m[1] : '', body = m ? m[2] : line;
    var keep = (body.match(/[^.;!?]+[.;!?]*\s*/g) || []).filter(function (x) { return !MT_NEG_RE.test(x); }).join('').trim();
    if (keep) out.push(head + keep);
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function mtInsFor_(s) { return mtInsNoNeg_(mtInsights_()); }

function mtBuild_() {
  var out = { ok: true, at: nowIso_(), warnings: [] };

  var ch = null;
  try { ch = SpreadsheetApp.openById(MT.CH_ID); }
  catch (e) { out.warnings.push('Không mở được Sheet Số liệu kênh: ' + e.message); }
  if (ch) {
    mtTry_(out, 'Fanpage', function () { out.fb = mtFacebook_(ch); });
    mtTry_(out, 'YouTube', function () { out.yt = mtYouTube_(ch); });
    mtTry_(out, 'LinkedIn', function () { out.li = mtLinkedIn_(ch); });
    mtTry_(out, 'Website', function () { out.web = mtGa4_(ch); });
    mtTry_(out, 'Nguồn truy cập website', function () { out.webSrc = mtGa4Src_(ch); });
    mtTry_(out, 'Sự kiện website', function () { out.webEv = mtGa4Ev_(ch); });
    mtTry_(out, 'Bài đăng', function () { out.posts = mtPosts_(ch); });
    mtTry_(out, 'Bài website', function () { out.webPosts = mtWebPosts_(ch); });
  }
  mtTry_(out, 'PR / social listening', function () { out.pr = mtPr_(); });
  mtTry_(out, 'Chuyển đổi', function () { out.conv = mtConv_(); });
  mtTry_(out, 'Mốc sự kiện', function () { out.moc = mtMoc_(out); });
  mtTry_(out, 'Nhận định', function () { out.insights = mtInsights_(); });
  // Có API key Claude chưa (chỉ trả đúng/sai, không bao giờ trả key)
  mtTry_(out, 'Claude', function () { out.ai = { ready: !!PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY') }; });
  if (out.li === undefined) out.li = null;
  return out;
}

function mtTry_(out, label, fn) {
  var t0 = Date.now();
  try { fn(); } catch (e) { out.warnings.push(label + ': ' + (e && e.message ? e.message : e)); }
  // Thời gian đọc từng phần (mili giây) để biết phần nào chậm; chỉ là số, không có nội dung nhạy cảm.
  (out.ms = out.ms || {})[label] = Date.now() - t0;
}

/** Lịch chạy mỗi giờ: đọc sẵn số liệu và giữ trong bộ nhớ đệm để người mở trang không phải chờ. */
function mtDocSan() {
  var h = +Utilities.formatDate(new Date(), TZ, 'H');
  if (h < MT.WARM_FROM || h > MT.WARM_TO) return;
  var t0 = Date.now(), out = mtBuild_();
  var ok = mtCachePut_(out);
  console.log('mtDocSan: ' + (Date.now() - t0) + ' ms, bộ nhớ đệm ' + (ok ? 'đã lưu' : 'KHÔNG lưu được') + ', từng phần: ' + JSON.stringify(out.ms));
}

/** Chạy một lần trong Apps Script để bật lịch đọc sẵn mỗi giờ (chạy lại không tạo trùng). */
function mtBatDocSan() {
  mtTatDocSan();
  ScriptApp.newTrigger('mtDocSan').timeBased().everyHours(1).create();
  mtDocSan();
  return 'Đã bật đọc sẵn mỗi giờ (' + MT.WARM_FROM + 'h–' + MT.WARM_TO + 'h).';
}

function mtTatDocSan() {
  var n = 0;
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'mtDocSan') { ScriptApp.deleteTrigger(tr); n++; }
  });
  return n;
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

/** LinkedIn trang SHS theo ngày (tab LI_Trang_Ngay). Chưa có tab thì trả null, trang hiện ô chờ dữ liệu. */
function mtLinkedIn_(ss) {
  if (!ss.getSheetByName(MT.LI_DAY)) return null;
  var days = autoRows_(ss, MT.LI_DAY).map(function (r) {
    return [toDateStr_(r['Ngày']), mtN_(r['Lượt xem trang']), mtN_(r['Người xem trang']), mtN_(r['Hiển thị']),
      mtN_(r['Hiển thị duy nhất']), mtN_(r['Click']), mtN_(r['Thích']), mtN_(r['Bình luận']), mtN_(r['Chia sẻ']),
      mtN_(r['Tương tác']), mtN_(r['Người theo dõi mới']), mtN_(r['Tổng người theo dõi'])];
  }).filter(function (r) { return r[0]; });
  days.sort(mtByDate_);
  return { cols: ['d', 'pageViews', 'viewers', 'impr', 'imprU', 'clicks', 'likes', 'comments', 'shares', 'eng', 'newF', 'followers'], days: days };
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

/** Sự kiện website nhóm P1 (Sukien.gs ghi). Gửi gọn: tên sự kiện, chiều, giá trị thành chỉ số. */
function mtGa4Ev_(ss) {
  if (!ss.getSheetByName(MT.GA4_EV)) return null;
  var evs = [], dims = [], vals = [], ie = {}, id = {}, iv = {};
  function ix(list, map, k) { if (!(k in map)) { map[k] = list.length; list.push(k); } return map[k]; }
  var days = autoRows_(ss, MT.GA4_EV).map(function (r) {
    var e = String(r['Sự kiện'] || '').trim(), dm = String(r['Chiều'] || '').trim();
    if (!e || !dm) return [null];
    return [toDateStr_(r['Ngày']), ix(evs, ie, e), ix(dims, id, dm), ix(vals, iv, String(r['Giá trị'] || '').trim().slice(0, 160)),
      mtN_(r['Lượt']), mtN_(r['Người dùng'])];
  }).filter(function (r) { return r[0]; });
  days.sort(mtByDate_);
  return { evs: evs, dims: dims, vals: vals, cols: ['d', 'ev', 'dim', 'val', 'n', 'u'], days: days };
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

var MT_PR_COLS = ['Thời gian đăng', 'Phát hiện lúc', 'Nhóm', 'Nhóm (duyệt)', 'Sắc thái', 'Sắc thái (duyệt)',
  'Tag phụ', 'Tag phụ (duyệt)', 'Mức quan trọng', 'Tiêu đề', 'Nguồn', 'Ảnh hưởng nguồn', 'Tập trung SHS',
  'Link', 'Trạng thái'];

/**
 * Đọc các cột cần dùng của tab "Dữ liệu": { col: { tên cột: [giá trị từng dòng] hoặc null }, rows: số dòng, via }.
 * Ưu tiên dịch vụ Sheets API (Apps Script > Dịch vụ > Google Sheets API): lấy mọi cột trong một lượt gọi, không phải
 * mở cả Sheet. Chưa bật dịch vụ hoặc gọi lỗi thì tự quay về cách đọc bằng SpreadsheetApp.
 */
function mtPrCols_() {
  if (typeof Sheets !== 'undefined') {
    try { return mtPrColsApi_(); }
    catch (e) { console.log('mtPrColsApi_ lỗi, đọc bằng SpreadsheetApp: ' + (e && e.message ? e.message : e)); }
  }
  return mtPrColsSheet_();
}

function mtPrColsApi_() {
  var tab = "'" + MT.SL_TAB.replace(/'/g, "''") + "'!";
  // Ngày trả về là số sê-ri theo múi giờ của Sheet, nên chỉ dùng cách này khi Sheet đặt giờ Việt Nam.
  var tz = Sheets.Spreadsheets.get(MT.SL_ID, { fields: 'properties.timeZone' }).properties.timeZone;
  if (tz !== TZ && tz !== 'Asia/Saigon' && tz !== 'Asia/Bangkok') throw new Error('múi giờ Sheet là ' + tz);
  var head = ((Sheets.Spreadsheets.Values.get(MT.SL_ID, tab + '1:1').values || [])[0] || [])
    .map(function (h) { return String(h).trim(); });
  var names = MT_PR_COLS.filter(function (k) { return head.indexOf(k) >= 0; });
  var col = {}, rows = 0;
  MT_PR_COLS.forEach(function (k) { col[k] = null; });
  if (!names.length) return { col: col, rows: 1, via: 'Sheets API' };   // để mtPr_ báo thiếu cột
  var got = Sheets.Spreadsheets.Values.batchGet(MT.SL_ID, {
    ranges: names.map(function (k) { var c = mtColName_(head.indexOf(k) + 1); return tab + c + '2:' + c; }),
    majorDimension: 'COLUMNS', valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER'
  }).valueRanges;
  if (!got || got.length !== names.length) throw new Error('trả về thiếu cột');
  names.forEach(function (k, i) {
    col[k] = (got[i].values && got[i].values[0]) || [];   // cột trống ở cuối bị cắt, chỗ thiếu coi là rỗng
    rows = Math.max(rows, col[k].length);
  });
  return { col: col, rows: rows, via: 'Sheets API' };
}

function mtPrColsSheet_() {
  var sh = SpreadsheetApp.openById(MT.SL_ID).getSheetByName(MT.SL_TAB);
  if (!sh) throw new Error('Không thấy tab "' + MT.SL_TAB + '" trong Sheet SHS SOCIAL LISTENING');
  var rows = sh.getLastRow() - 1, col = {};
  if (rows < 1) return { col: col, rows: 0, via: 'SpreadsheetApp' };
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var at = [];
  MT_PR_COLS.forEach(function (k) { col[k] = null; var i = head.indexOf(k); if (i >= 0) at.push({ k: k, i: i }); });
  at.sort(function (a, b) { return a.i - b.i; });
  // Các cột nằm liền nhau thì đọc chung một lượt
  for (var s = 0, e; s < at.length; s = e) {
    for (e = s + 1; e < at.length && at[e].i === at[e - 1].i + 1;) e++;
    var v = sh.getRange(2, at[s].i + 1, rows, e - s).getValues();
    for (var j = s; j < e; j++) col[at[j].k] = v.map(function (r) { return r[j - s]; });
  }
  return { col: col, rows: rows, via: 'SpreadsheetApp' };
}

/** 1 -> A, 27 -> AA */
function mtColName_(n) {
  var s = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

/** Như toDateStr_, riêng số sê-ri thì tính thẳng, không gọi Utilities từng dòng. */
function mtPrDay_(v) {
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10) : '';
  return toDateStr_(v);
}

function mtPr_() {
  var t0 = Date.now(), src = mtPrCols_(), col = src.col, last = src.rows, tRead = Date.now() - t0;
  if (!last) return { groups: [], cols: [], days: [], items: [], total: 0 };
  ['Nhóm', 'Sắc thái', 'Tiêu đề'].forEach(function (k) {
    if (!col[k]) throw new Error('Tab "' + MT.SL_TAB + '" thiếu cột "' + k + '"');
  });
  var get = function (k, i) { var c = col[k], v = c ? c[i] : ''; return v === undefined ? '' : v; };
  var str = function (k, i) { var v = get(k, i); return v === null || v === undefined ? '' : String(v).trim(); };

  var minDay = Utilities.formatDate(new Date(Date.now() - MT.PR_DAYS * 86400000), TZ, 'yyyy-MM-dd');
  var groups = [], gIdx = {}, agg = {}, items = [], total = 0, privN = 0, roleN = 0;
  for (var i = 0; i < last; i++) {
    if (str('Trạng thái', i) === MT.DROP) continue;
    var g = str('Nhóm (duyệt)', i) || str('Nhóm', i);
    if (!g || g === MT.DROP) continue;
    if (MT.SHS_GROUPS.indexOf(g) < 0) continue;   // chỉ tin về SHS
    var d = mtPrDay_(get('Thời gian đăng', i)) || mtPrDay_(get('Phát hiện lúc', i));
    if (!d || d < minDay) continue;
    var sent = mtNorm_(str('Sắc thái (duyệt)', i) || str('Sắc thái', i));
    var sentLo = sent.toLowerCase();
    if (sentLo === 'tiêu cực') sent = 'Tiêu cực'; else if (sentLo === 'tích cực') sent = 'Tích cực';
    // Anh Hiệp 15/12: Overview không có tin tiêu cực với mọi người, kể cả tổng số tin và danh sách.
    // Chi tiết tin tiêu cực chỉ xem ở Trạm lắng nghe.
    if (sent === 'Tiêu cực') continue;
    var tag = str('Tag phụ (duyệt)', i) || str('Tag phụ', i);
    var title0 = mtNorm_(str('Tiêu đề', i));
    if (tag === MT.PRIVATE_TAG || MT.FAMILY_RE.test(title0) || (MT.CHAIR_RE.test(title0) && MT.LIFE_RE.test(title0))) { privN++; continue; }
    if (g === MT.LEADER_GROUP && tag !== MT.AT_SHS_TAG && !(mtShsTitle_(title0) && (!tag || tag === 'Chưa gắn tag'))) { roleN++; continue; }
    var key = str('Ảnh hưởng nguồn', i) === 'Trọng điểm';
    var focus = str('Tập trung SHS', i) === 'Có';
    if (!(g in gIdx)) { gIdx[g] = groups.length; groups.push(g); }
    var k = d + '|' + gIdx[g];
    var a = agg[k] || (agg[k] = [d, gIdx[g], 0, 0, 0, 0, 0, 0, 0]);
    a[2]++;                                   // tổng
    if (sent === 'Tích cực') a[3]++;
    else a[4]++;                              // trung lập / chưa rõ (cột neg luôn 0)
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
  console.log('mtPr_: ' + src.via + ', ' + last + ' dòng, đọc ' + tRead + ' ms, tính ' + (Date.now() - t0 - tRead) + ' ms');
  return {
    groups: groups, shsGroups: MT.SHS_GROUPS,
    cols: ['d', 'group', 'n', 'pos', 'neu', 'neg', 'keySrc', 'focus', 'competitor'],
    days: days, items: items.slice(0, MT.PR_ITEMS), total: total, privateDropped: privN, roleDropped: roleN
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

/* ============================ Mốc sự kiện trên biểu đồ ============================ */

var MOC_COLS = [['from', 'Từ ngày'], ['to', 'Đến ngày'], ['name', 'Tên mốc'], ['type', 'Loại'], ['ch', 'Kênh'], ['note', 'Ghi chú']];
var MOC_TYPES = ['Quảng cáo', 'Sự kiện', 'Khác'];
var MOC_CH = { 'fanpage': 'fb', 'facebook': 'fb', 'fb': 'fb', 'youtube': 'yt', 'yt': 'yt', 'linkedin': 'li', 'website': 'web', 'web': 'web' };
var MOC_DAYS_MAX = 400;   // đợt dài hơn thường là gõ nhầm năm

/** Đọc tab Mốc sự kiện. Bỏ trống "Đến ngày" = mốc một ngày; bỏ trống "Kênh" hoặc "Tất cả" = mọi kênh; nhiều kênh cách nhau dấu phẩy.
 *  Dòng sai ngày, thiếu tên hoặc sai tên kênh thì bỏ qua, ghi vào out.mocWarn (chỉ Admin thấy). */
function mtMoc_(out) {
  var sh = ss_().getSheetByName(MT.MOC_TAB);
  if (!sh) return [];
  var bad = [], list = [];
  readTable_(sh, MOC_COLS).forEach(function (r) {
    var name = String(r.name || '').trim(), from = toDateStr_(r.from), hasTo = String(r.to || '').trim() !== '';
    var to = hasTo ? toDateStr_(r.to) : from;
    var ch = [], all = false, wrong = false;
    String(r.ch || '').split(/[,;]/).forEach(function (x) {
      x = x.trim().toLowerCase();
      if (!x) return;
      if (x === 'tất cả') all = true;
      else if (MOC_CH[x]) { if (ch.indexOf(MOC_CH[x]) < 0) ch.push(MOC_CH[x]); }
      else wrong = true;
    });
    if (!name && !from) return;   // đang nhập dở, chưa có cả tên lẫn ngày
    if (!name || !mtDayOk_(from) || !mtDayOk_(to) || to < from || wrong ||
        (new Date(to) - new Date(from)) / 86400000 > MOC_DAYS_MAX) { bad.push(name || from); return; }
    var type = String(r.type || '').trim();
    list.push({ from: from, to: to, name: name.slice(0, 80), type: MOC_TYPES.indexOf(type) >= 0 ? type : 'Khác',
      ch: all ? [] : ch, note: String(r.note || '').trim().slice(0, 200) });
  });
  if (bad.length && out) out.mocWarn = 'Tab "' + MT.MOC_TAB + '" có ' + bad.length + ' dòng cần sửa (ngày, tên hoặc kênh): ' + bad.slice(0, 5).join('; ') + '. Các số liệu khác không bị ảnh hưởng.';
  return list.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
}

/** Ngày yyyy-mm-dd có thật trên lịch (31/02 thì không). */
function mtDayOk_(d) {
  var t = new Date(d + 'T00:00:00Z');
  return !!d && !isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

/** Chạy một lần trong Apps Script: tạo tab Mốc sự kiện có sẵn tiêu đề và danh sách chọn. Tab đã có thì không đụng tới. */
function mtTaoTabMoc() {
  if (ss_().getSheetByName(MT.MOC_TAB)) return 'Tab "' + MT.MOC_TAB + '" đã có sẵn, không thay đổi gì.';
  var sh = sheet_(MT.MOC_TAB, MOC_COLS), n = 300;
  sh.getRange(2, 1, n, 2).setNumberFormat('dd/mm/yyyy')
    .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText('Nhập ngày, ví dụ 21/09/2026').build());
  sh.getRange(2, 4, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(MOC_TYPES, true).setAllowInvalid(false).build());
  sh.getRange(2, 5, n, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['Tất cả', 'Fanpage', 'YouTube', 'LinkedIn', 'Website'], true).setAllowInvalid(true)
    .setHelpText('Nhiều kênh thì gõ cách nhau dấu phẩy, ví dụ Fanpage, Website').build());
  [95, 95, 260, 100, 130, 340].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  return 'Đã tạo tab "' + MT.MOC_TAB + '".';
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
      text: String(r.text || '').slice(0, MT.INS_MAX), reco: String(r.reco || '').slice(0, MT.INS_MAX),
      by: String(r.by || ''), at: r.at instanceof Date ? Utilities.formatDate(r.at, TZ, "yyyy-MM-dd'T'HH:mm:ss") : String(r.at || '') };
  }).filter(function (r) { return INS_KINDS.indexOf(r.kind) >= 0 && r.from && (r.text || r.reco); })
    .sort(function (a, b) { return a.from < b.from ? 1 : -1; });
}

/** Admin ghi nhận định cho một kỳ. Cùng loại kỳ + ngày bắt đầu thì ghi đè. */
function marcomInsightSave_(s, b) {
  var k = mtInsightCheck_(b);
  var text = String(b.text || '').trim().slice(0, MT.INS_MAX), reco = String(b.reco || '').trim().slice(0, MT.INS_MAX);
  if (!text && !reco) throw apiError_('Chưa có nội dung nhận định.', 'bad_input');
  var by = b.source === 'claude-code' ? 'Claude Code · ' + s.name : s.name;
  mtInsightUpsert_(k.kind, k.from, k.to, text, reco, by);
  log_(s.name, b.source === 'claude-code' ? 'Ghi nhận định (Claude Code)' : 'Ghi nhận định', k.kind + ' ' + k.from + ' – ' + k.to);
  mtCacheClear_();
  return { ok: true, insights: mtInsFor_(s) };
}

function mtInsightCheck_(b) {
  var kind = String(b.kind || '');
  if (INS_KINDS.indexOf(kind) < 0) throw apiError_('Loại kỳ phải là Tuần, Tháng hoặc Quý.', 'bad_input');
  var from = toDateStr_(b.from), to = toDateStr_(b.to);
  if (!from || !to || from > to) throw apiError_('Kỳ không hợp lệ.', 'bad_input');
  return { kind: kind, from: from, to: to };
}

function mtInsightUpsert_(kind, from, to, text, reco, by) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw apiError_('Hệ thống đang bận lưu dữ liệu của người khác, vui lòng thử lại sau vài giây.', 'busy');
  try {
    var sh = sheet_(MT.INSIGHT_TAB, INS_COLS);
    var values = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), sh.getLastColumn()).getValues();
    var head = values[0].map(function (h) { return String(h).trim(); });
    var names = INS_COLS.map(function (c) { return c[1]; });
    var iKind = head.indexOf(names[0]), iFrom = head.indexOf(names[1]);
    var row = [kind, from, to, text, reco, by, nowIso_()];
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
}

/* ============================ Claude viết nhận định ============================ */

var CLAUDE = {
  URL: 'https://api.anthropic.com/v1/messages',
  VERSION: '2026-10-21',
  BETA: 'server-side-fallback-2026-07-01',
  MODEL: 'claude-opus-5-5',       // đổi được bằng Script property CLAUDE_MODEL
  EFFORT: 'medium',               // low | medium | high; đổi bằng Script property CLAUDE_EFFORT
  MAX_TOKENS: 16000,
  DATA_MAX: 30000                 // số ký tự số liệu tối đa gửi lên
};

var CLAUDE_SYSTEM = [
  'Bạn là chuyên gia chiến lược marketing và truyền thông trong ngành chứng khoán Việt Nam, viết nhận định định kỳ cho Trưởng TT.Marcom của Công ty CP Chứng khoán Sài Gòn – Hà Nội (SHS). Người đọc đã xem thẻ phễu và cột Tín hiệu nhanh, nên không cần nhắc lại số liệu.',
  'Đầu vào là số liệu tổng hợp của một kỳ (tuần, tháng hoặc quý) so với kỳ trước cùng số ngày: phễu khách hàng 7 bước của SHS, nội dung đã đăng, nhóm sản phẩm dịch vụ, các kênh (Website, Fanpage, YouTube, PR báo chí).',
  'Yêu cầu:',
  '- Không đọc lại số liệu từng chỉ số. Chỉ nêu điều số liệu cho thấy: phát hiện, nguyên nhân, hệ quả. Mỗi ý dẫn nhiều nhất 1 đến 2 con số làm bằng chứng.',
  '- Chọn lọc vài ý quan trọng nhất, xét theo logic phễu, rồi nội dung, nhóm sản phẩm dịch vụ, kênh. Chỗ nào không có gì đáng nói thì bỏ qua.',
  '- Nguyên nhân chưa chứng minh được thì ghi rõ là giả thuyết. Chỉ dùng số trong đầu vào, không bịa số. Dùng dấu phẩy thập phân kiểu Việt Nam.',
  '- Mỗi ý mở bằng một nhãn ngắn in đậm và dấu hai chấm, ví dụ "**Chuyển đổi:** ...", cả ý không quá 25 chữ. Trong mỗi ý, bọc đúng một cụm quan trọng nhất bằng ==...==.',
  '- Toàn bài không quá 180 chữ. Tiếng Việt chuyên nghiệp, chắc ý, không sáo rỗng, không gạch ngang dài, không ngôn ngữ khuyến nghị đầu tư hay cam kết lợi nhuận.'
].join('\n');

var CLAUDE_SCHEMA = {
  type: 'object',
  properties: {
    ket_luan: { type: 'string', description: 'Một câu: điều quan trọng nhất của kỳ.' },
    phat_hien: { type: 'array', items: { type: 'string' }, description: '2 đến 3 phát hiện chính, mỗi ý một dòng có nhãn in đậm.' },
    diem_nghen: { type: 'array', items: { type: 'string' }, description: '1 đến 3 điểm nghẽn chiến lược, mỗi ý một dòng có nhãn in đậm.' },
    de_xuat: { type: 'array', items: { type: 'string' }, description: 'Đúng 3 việc làm trong kỳ tới, mỗi việc kèm chỉ số theo dõi trong ngoặc.' }
  },
  required: ['ket_luan', 'phat_hien', 'diem_nghen', 'de_xuat'],
  additionalProperties: false
};

/** Admin bấm Tạo / Tạo lại: gửi số liệu kỳ cho Claude, lưu kết quả vào tab Nhận định. */
function marcomInsightGenerate_(s, b) {
  var k = mtInsightCheck_(b);
  var data = String(b.data || '').trim();
  if (data.length < 50) throw apiError_('Chưa có số liệu kỳ để gửi Claude.', 'bad_input');
  data = data.slice(0, CLAUDE.DATA_MAX);
  var props = PropertiesService.getScriptProperties();
  var key = String(props.getProperty('ANTHROPIC_API_KEY') || '').trim();
  if (!key) throw apiError_('Chưa có ANTHROPIC_API_KEY trong Script properties của Apps Script. Quản trị viên thêm key rồi thử lại.', 'not_configured');
  var effort = String(props.getProperty('CLAUDE_EFFORT') || CLAUDE.EFFORT).trim();
  if (['low', 'medium', 'high'].indexOf(effort) < 0) effort = CLAUDE.EFFORT;
  var model = String(props.getProperty('CLAUDE_MODEL') || CLAUDE.MODEL).trim();

  var out = mtClaudeCall_(key, model, effort, 'Kỳ ' + k.kind.toLowerCase() + ' từ ' + k.from + ' đến ' + k.to + '.\n\n' + data);
  var sec = function (h, v) { v = String(v || '').trim(); return v ? '## ' + h + '\n' + v : ''; };
  var list = function (a) { return (a || []).map(function (x) { return '- ' + String(x).trim(); }).filter(function (x) { return x.length > 2; }).join('\n'); };
  var text = [sec('Kết luận', out.ket_luan), sec('Phát hiện chính', list(out.phat_hien)), sec('Điểm nghẽn', list(out.diem_nghen))]
    .filter(String).join('\n\n').slice(0, MT.INS_MAX);
  var reco = list(out.de_xuat).slice(0, MT.INS_MAX);
  if (!text && !reco) throw apiError_('Claude trả về nội dung rỗng, vui lòng thử lại.', 'claude_error');
  mtInsightUpsert_(k.kind, k.from, k.to, text, reco, 'Claude · ' + s.name);
  log_(s.name, 'Claude viết nhận định', k.kind + ' ' + k.from + ' – ' + k.to);
  mtCacheClear_();
  return { ok: true, insights: mtInsFor_(s) };
}

function mtClaudeCall_(key, model, effort, userText) {
  var body = {
    model: model,
    max_tokens: CLAUDE.MAX_TOKENS,
    system: CLAUDE_SYSTEM,
    messages: [{ role: 'user', content: userText }],
    output_config: { effort: effort, format: { type: 'json_schema', schema: CLAUDE_SCHEMA } },
    fallbacks: 'default'
  };
  var res;
  try {
    res = UrlFetchApp.fetch(CLAUDE.URL, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': CLAUDE.VERSION, 'anthropic-beta': CLAUDE.BETA },
      payload: JSON.stringify(body)
    });
  } catch (e) {
    throw apiError_('Không gọi được Claude (' + String(e && e.message || e).slice(0, 160) + '). Nếu lỗi do quá thời gian, đặt Script property CLAUDE_EFFORT = low rồi thử lại.', 'claude_error');
  }
  var code = res.getResponseCode(), json = null;
  try { json = JSON.parse(res.getContentText()); } catch (e) { }
  if (code !== 200 || !json) {
    var m = (json && json.error && json.error.message ? json.error.message : 'không rõ nguyên nhân') + ' (HTTP ' + code + ')';
    if (code === 401) m = 'API key không hợp lệ (401). Kiểm tra lại ANTHROPIC_API_KEY.';
    if (code === 429) m = 'hết hạn mức gọi tạm thời (429). Thử lại sau ít phút.';
    if (code === 529 || code === 503) m = 'máy chủ Claude đang quá tải (' + code + '). Thử lại sau ít phút.';
    throw apiError_('Claude báo lỗi: ' + String(m).slice(0, 300), 'claude_error');
  }
  if (json.stop_reason === 'refusal') throw apiError_('Claude từ chối viết nhận định cho số liệu này. Thử lại hoặc viết tay.', 'claude_error');
  if (json.stop_reason === 'max_tokens') throw apiError_('Claude viết quá dài và bị cắt. Thử lại.', 'claude_error');
  var txt = (json.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
  try { return JSON.parse(txt); }
  catch (e) { throw apiError_('Không đọc được kết quả của Claude, vui lòng thử lại.', 'claude_error'); }
}

/* ============================ Tiện ích ============================ */

function mtN_(v) { return toNumOrNull_(v); }
function mtByDate_(a, b) { return a[0] < b[0] ? -1 : (a[0] > b[0] ? 1 : 0); }

/** CacheService giới hạn 100KB mỗi khóa. Số liệu cả năm khá lớn nên nén gzip rồi chuyển base64 (toàn ký tự ASCII,
 *  1 byte/ký tự), chia phần 90.000 ký tự. Trước đây lưu chữ thô 30.000 ký tự/phần và bỏ qua nếu quá 60 phần,
 *  nên khi số liệu lớn lên, bộ nhớ đệm không giữ được và lần mở nào cũng phải đọc lại từ đầu. Trả true nếu lưu được. */
function mtCachePut_(obj) {
  try {
    var c = CacheService.getScriptCache();
    var gz = Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'application/json'));
    var s = Utilities.base64Encode(gz.getBytes()), size = 90000, parts = {};
    var n = Math.ceil(s.length / size);
    if (n > 200) return false;
    for (var i = 0; i < n; i++) parts[MT.CACHE_KEY + '_' + i] = s.substr(i * size, size);
    parts[MT.CACHE_KEY] = String(n);
    c.putAll(parts, MT.CACHE_SEC);
    return true;
  } catch (e) { console.log('mtCachePut_: ' + e); return false; }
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
    var bytes = Utilities.base64Decode(s);
    return JSON.parse(Utilities.ungzip(Utilities.newBlob(bytes, 'application/x-gzip')).getDataAsString());
  } catch (e) { return null; }
}

/* ===================== Nhận định tự động (Claude Code trên máy quản trị viên) ===================== */

/** 'yyyy-MM-dd' lùi n ngày. */
function mtLuiNgay_(ymd, n) {
  var p = String(ymd).split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] - n));
  return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd');
}

/**
 * Các kỳ đã kết thúc nhưng chưa có nhận định, kèm bản số liệu để Claude viết.
 * Mỗi loại (Tuần / Tháng / Quý) chỉ xét kỳ vừa kết thúc gần nhất.
 * Không bao giờ đề nghị ghi đè nhận định do người viết; bản do Claude viết khi kỳ còn chạy thì được viết lại.
 * b.kinds: ['Tuần','Tháng','Quý'] (mặc định cả ba). b.force: viết lại kể cả khi đã có bản Claude đủ kỳ.
 */
function marcomInsightPending_(s, b) {
  PropertiesService.getScriptProperties().setProperty(TT.P_MASO, nowIso_()); // đèn trạng thái của Ma Số
  var kinds = (b && b.kinds && b.kinds.length ? b.kinds : INS_KINDS).filter(function (k) { return INS_KINDS.indexOf(k) >= 0; });
  var data = marcomOverview_(s, { fresh: true });
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var items = [], skipped = [];
  var convDen = (data.conv || []).reduce(function (m, r) { return (r.tot != null || r.paid != null) && r.date > m ? r.date : m; }, '');  // ngày cuối có số TK mở mới / nộp tiền
  MarcomCore.withData(data, today, function () {
    kinds.forEach(function (kind) {
      var per = MarcomCore.insPeriods(kind).filter(function (x) { return !x.running; })[0];
      if (!per) return;
      var ex = MarcomCore.insFor(per);
      if (ex && !/^Claude/.test(String(ex.by || ''))) { skipped.push(kind + ' ' + per.label + ': đã có bản do ' + ex.by + ' viết'); return; }
      if (ex && ex.to >= per.to && !(b && b.force)) { skipped.push(kind + ' ' + per.label + ': đã có'); return; }
      // Tuần: chờ có số chuyển đổi tới cuối tuần (ít nhất thứ Sáu) rồi mới viết (anh Hiệp chốt 30/12/2026).
      if (kind === 'Tuần' && convDen < mtLuiNgay_(per.to, 2)) {
        skipped.push(kind + ' ' + per.label + ': chờ số chuyển đổi (mới có tới ' + (convDen || 'chưa có') + ')'); return;
      }
      items.push({ kind: kind, from: per.from, to: per.to, label: per.label, data: MarcomCore.insightData(per) });
    });
  });
  return { ok: true, today: today, items: items, skipped: skipped, warnings: data.warnings || [] };
}
