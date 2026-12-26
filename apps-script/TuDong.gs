/**
 * SHS Marketing Dashboard — Đồng bộ tự động từ Sheet "SHS Marcom – Số liệu kênh"
 * TT.Marcom SHS
 *
 * Việc làm:
 *  1. Đưa bài Facebook / YouTube mới vào tab "Chờ duyệt" (kèm nhóm nội dung máy đoán).
 *  2. Quản trị viên duyệt theo 1 trong 2 cách:
 *     - Trang Quản trị dữ liệu → tab "Chờ duyệt" (tên người duyệt lấy theo key Admin).
 *     - Sheet Số liệu kênh → tab Phan_loai_noi_dung: tick "Đã duyệt" + ghi "Người duyệt"
 *       (tên phải khớp một key Admin đang dùng, nếu không bài vẫn ở trạng thái chờ).
 *     Bài được duyệt thì thêm 1 dòng vào Checklist (chỉ thêm, không sửa dòng có sẵn).
 *  3. Cập nhật Hiển thị / Tương tác cho mọi dòng Checklist Facebook / YouTube có link khớp.
 *  4. Bài máy đoán độ chắc chưa "Cao" (từ khóa không khớp, tiêu đề viết thường, tiêu đề ngắn...) được AI đoán lại
 *     Cấp 1/2/3 theo Danh mục chương trình (dùng AI của Ma Bút: GEMINI_API_KEY hoặc ANTHROPIC_API_KEY).
 *     Mỗi bài chỉ hỏi AI một lần. AI lỗi thì giữ máy đoán, đồng bộ vẫn chạy.
 *
 * Chỉ ĐỌC Sheet Số liệu kênh, không ghi gì vào đó.
 * Chạy tự động mỗi sáng (menu SHS Dashboard → Bật đồng bộ số liệu kênh mỗi sáng),
 * hoặc bấm "Lấy bài mới" trong tab Chờ duyệt của trang Quản trị dữ liệu.
 */

var AUTO = {
  SRC_ID: '1lIYlT_HAJ428XF5wWet0xfj9L8pcKrBu8T655acQE6I', // Sheet "SHS Marcom – Số liệu kênh"
  SRC_PL: 'Phan_loai_noi_dung',
  SRC_FB: 'FB_Bai_viet',
  SRC_YT: 'YT_Video',
  QUEUE: 'Chờ duyệt',
  WHO: 'Tự động - Số liệu kênh',
  FROM: '2026-12-01',        // chỉ đưa vào hàng chờ bài đăng từ ngày này (bài cũ hơn đã nhập tay)
  PM: 'Product Marketing',
  GROUP: 'Kênh sở hữu',
  CHANNEL: { Facebook: 'Facebook SHS', YouTube: 'YouTube SHS' },
  PIC_DEFAULT: 'Marcom',     // PIC khi duyệt trên Sheet (trên trang quản trị thì người duyệt tự chọn)
  STATUS_DONE: 'Hoàn thành',
  TITLE_KEY_CHARS: 25,
  AI_MAX: 25,                // tối đa số bài nhờ AI đoán mỗi lần đồng bộ
  AI_CONF: 'AI',             // giá trị cột "Độ chắc" khi nhóm do AI đoán
  TRIGGER_HOUR: 8            // Sheet Số liệu kênh chạy lúc 7h, dashboard lấy lúc 8h
};

var Q_STATE = { WAIT: 'Chờ duyệt', OK: 'Đã duyệt', NO: 'Không đưa lên', DUP: 'Đã có sẵn' };

var Q_COLS = [
  ['key', 'Mã nguồn'], ['src', 'Kênh nguồn'], ['postId', 'ID bài'], ['date', 'Ngày đăng'],
  ['content', 'Nội dung'], ['url', 'Link'], ['views', 'Lượt xem'], ['eng', 'Tương tác'],
  ['cap1', 'Cấp 1 gợi ý'], ['cap2', 'Cấp 2 gợi ý'], ['cap3', 'Cấp 3 gợi ý'], ['conf', 'Độ chắc'], ['item', 'Hạng mục gợi ý'],
  ['state', 'Trạng thái'], ['reviewer', 'Người duyệt'], ['reviewedAt', 'Duyệt lúc'], ['via', 'Cách duyệt'],
  ['ckId', 'ID dòng Checklist'], ['note', 'Ghi chú'], ['seenAt', 'Cập nhật lúc'], ['ai', 'AI đoán']
];
var Q_NUM = { views: 1, eng: 1 };

/* =========================================================================
 * API (gọi từ route_ trong Code.gs) — đều cần key Admin
 * ========================================================================= */

function pendingList_(s) {
  return { ok: true, rows: readQueue_(), lastSync: readMeta_()['auto_sync_at'] || '', user: publicUser_(s) };
}

function pendingSync_(s) {
  var r = autoSync_(s.name);
  var out = pendingList_(s);
  out.summary = r;
  return out;
}

/** b.items: [{ key, cap1, cap2, cap3, item, pic, content, note }] */
function pendingApprove_(s, b) {
  var items = Array.isArray(b.items) ? b.items : [];
  if (!items.length) throw apiError_('Chưa chọn bài nào.', 'validation');
  if (items.length > 200) throw apiError_('Mỗi lần duyệt tối đa 200 bài.', 'validation');
  var lock = lock_();
  try {
    var q = readQueue_(), byKey = {};
    q.forEach(function (r) { byKey[r.key] = r; });
    var ckSh = sheet_(SHEETS.checklist, CK_COLS);
    var t = readTableRows_(ckSh, CK_COLS);
    var seen = autoSeen_(t.items.map(function (it) { return normalizeCkRow_(it.obj); }));
    var cat = autoCatalog_();
    var now = nowIso_(), fresh = [], skipped = [];
    items.forEach(function (it) {
      var r = byKey[String(it.key || '')];
      if (!r) { skipped.push({ key: it.key, reason: 'Không còn trong hàng chờ.' }); return; }
      if (r.state !== Q_STATE.WAIT) { skipped.push({ key: r.key, reason: 'Bài đã ở trạng thái "' + r.state + '"' + (r.reviewer ? ' (' + r.reviewer + ')' : '') + '.' }); return; }
      var dup = autoIsDupe_(seen, r);
      if (dup) {
        r.state = Q_STATE.DUP; r.note = 'Đã có trên Checklist (' + dup + ')'; r.seenAt = now;
        skipped.push({ key: r.key, reason: r.note }); return;
      }
      var row = autoCkRow_(r, {
        cap1: it.cap1, cap2: it.cap2, cap3: it.cap3, item: it.item, pic: it.pic,
        content: it.content, note: it.note
      }, s.name, now);
      var err = autoValidate_(row, cat);
      if (err) { skipped.push({ key: r.key, reason: err }); return; }
      fresh.push(row);
      autoRemember_(seen, r);
      r.state = Q_STATE.OK; r.reviewer = s.name; r.reviewedAt = now; r.via = 'Trang quản trị'; r.ckId = row.id; r.note = ''; r.seenAt = now;
    });
    autoAppendCk_(ckSh, t, fresh);
    writeQueue_(q);
    if (fresh.length) log_(s.name, 'Duyệt bài số liệu kênh', fresh.length + ' bài thêm vào Checklist' + (skipped.length ? ', ' + skipped.length + ' bài bỏ qua' : ''));
    return { ok: true, added: fresh.length, rows: fresh.map(normalizeCkRow_), skipped: skipped, queue: q };
  } finally { lock.releaseLock(); }
}

/** b.keys: [...]; b.reopen = true để đưa bài "Không đưa lên" về lại "Chờ duyệt". */
function pendingReject_(s, b) {
  var keys = Array.isArray(b.keys) ? b.keys.map(String) : [];
  if (!keys.length) throw apiError_('Chưa chọn bài nào.', 'validation');
  var lock = lock_();
  try {
    var q = readQueue_(), want = {}, n = 0, now = nowIso_();
    keys.forEach(function (k) { want[k] = 1; });
    q.forEach(function (r) {
      if (!want[r.key]) return;
      if (b.reopen) {
        if (r.state !== Q_STATE.NO) return;
        r.state = Q_STATE.WAIT; r.reviewer = ''; r.reviewedAt = ''; r.via = ''; r.note = 'Mở lại bởi ' + s.name;
      } else {
        if (r.state !== Q_STATE.WAIT) return;
        r.state = Q_STATE.NO; r.reviewer = s.name; r.reviewedAt = now; r.via = 'Trang quản trị'; r.note = String(b.note || '');
      }
      r.seenAt = now; n++;
    });
    writeQueue_(q);
    if (n) log_(s.name, b.reopen ? 'Mở lại bài chờ duyệt' : 'Không đưa bài lên dashboard', n + ' bài');
    return { ok: true, changed: n, queue: q };
  } finally { lock.releaseLock(); }
}

/* =========================================================================
 * Đồng bộ (trình kích hoạt mỗi sáng, menu, hoặc nút "Lấy bài mới")
 * ========================================================================= */

/** Hàm cho trình kích hoạt theo giờ. */
function tuDongDongBo() { autoSync_(AUTO.WHO); }

/** Menu: chạy ngay và báo kết quả. */
function menuDongBoNgay() {
  var r = autoSync_(AUTO.WHO);
  SpreadsheetApp.getUi().alert('Đồng bộ số liệu kênh',
    r.newPending + ' bài Product Marketing mới chờ duyệt\n' + r.approvedSheet + ' bài duyệt trên Sheet đã thêm vào Checklist\n' +
    r.refreshed + ' dòng Checklist cập nhật Hiển thị / Tương tác' +
    (r.warnings.length ? '\n\nLưu ý:\n- ' + r.warnings.slice(0, 8).join('\n- ') : ''),
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/** Menu: bật chạy mỗi sáng (chạy lại không tạo trùng). */
function menuBatDongBo() {
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'tuDongDongBo') ScriptApp.deleteTrigger(tr);
  });
  ScriptApp.newTrigger('tuDongDongBo').timeBased().everyDays(1).atHour(AUTO.TRIGGER_HOUR).inTimezone(TZ).create();
  SpreadsheetApp.getUi().alert('Đã bật', 'Mỗi sáng khoảng ' + AUTO.TRIGGER_HOUR + 'h hệ thống tự lấy bài mới và cập nhật số liệu kênh.', SpreadsheetApp.getUi().ButtonSet.OK);
}

function menuTatDongBo() {
  var n = 0;
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'tuDongDongBo') { ScriptApp.deleteTrigger(tr); n++; }
  });
  SpreadsheetApp.getUi().alert(n ? 'Đã tắt đồng bộ mỗi sáng.' : 'Đồng bộ mỗi sáng chưa bật.');
}

function autoSync_(who) {
  var src = autoReadSource_();
  var warnings = [];
  var ai = autoAIGuess_(src.posts, warnings); // gọi AI ngoài khóa để không giữ khóa lâu
  var lock = lock_();
  try {
    var now = nowIso_();
    var q = readQueue_(), byKey = {};
    q.forEach(function (r) { byKey[r.key] = r; });

    var ckSh = sheet_(SHEETS.checklist, CK_COLS);
    var t = readTableRows_(ckSh, CK_COLS);
    t.items.forEach(function (it) { it.obj = normalizeCkRow_(it.obj); });
    var seen = autoSeen_(t.items.map(function (it) { return it.obj; }));
    var admins = autoAdmins_();
    var cat = autoCatalog_();

    // 1) Hàng chờ: thêm bài mới, cập nhật gợi ý cho bài còn chờ
    var added = [];
    src.posts.forEach(function (p) {
      var r = byKey[p.key];
      if (!r) {
        if (!p.date || p.date < AUTO.FROM) return;
        r = { key: p.key, src: p.src, postId: p.postId, state: Q_STATE.WAIT, reviewer: '', reviewedAt: '', via: '', ckId: '', note: '', ai: '' };
        var dup = autoIsDupe_(seen, p);
        if (dup) { r.state = Q_STATE.DUP; r.note = 'Đã có trên Checklist (' + dup + ')'; }
        else added.push(r);
        q.push(r); byKey[p.key] = r;
      } else if (r.state === Q_STATE.DUP && !autoIsDupe_(seen, p)) {
        // Bản cũ so link YouTube / Facebook dạng ?v= ?fbid= bỏ mất mã bài nên báo trùng nhầm: kiểm lại, không trùng thì đưa về chờ duyệt
        r.state = Q_STATE.WAIT; r.note = 'Mở lại: lần trước hệ thống nhận nhầm là trùng';
        added.push(r);
      }
      r.date = p.date; r.url = p.url; r.views = p.views; r.eng = p.eng;
      if (ai[p.key]) r.ai = ai[p.key].text; // lưu cả với bài trùng để không hỏi AI lại
      if (r.state === Q_STATE.WAIT) {
        r.content = p.content; r.cap1 = p.cap1; r.cap2 = p.cap2; r.cap3 = p.cap3; r.conf = p.conf;
        r.item = autoItem_(p.src, p.url, p.content);
        // Người duyệt đã chọn chương trình trên Sheet thì giữ lựa chọn đó; chưa chọn thì AI (nếu có) thay máy đoán
        if (!p.picked && r.ai) autoApplyAI_(r);
      }
      r.seenAt = now;
    });
    var newPending = added.filter(function (r) { return r.state === Q_STATE.WAIT && r.cap1 === AUTO.PM; }).length;

    // 2) Duyệt trên Sheet: tick "Đã duyệt" + tên người duyệt khớp key Admin
    var fresh = [];
    src.posts.forEach(function (p) {
      if (!p.sheetOk) return;
      var r = byKey[p.key];
      if (!r || r.state !== Q_STATE.WAIT) return;
      var name = autoMatchAdmin_(admins, p.sheetBy);
      if (!name) {
        r.note = p.sheetBy ? 'Tên người duyệt "' + p.sheetBy + '" chưa khớp key Admin nào' : 'Đã tick nhưng chưa ghi Người duyệt';
        warnings.push(p.src + ' ' + (p.date || '') + ': ' + r.note);
        return;
      }
      if (p.cap1 !== AUTO.PM) {
        r.state = Q_STATE.NO; r.reviewer = name; r.reviewedAt = now; r.via = 'Sheet';
        r.note = 'Duyệt trên Sheet: nhóm ' + (p.cap1 || 'chưa rõ') + ', không thuộc Product Marketing';
        return;
      }
      var dup = autoIsDupe_(seen, r);
      if (dup) { r.state = Q_STATE.DUP; r.note = 'Đã có trên Checklist (' + dup + ')'; return; }
      var row = autoCkRow_(r, { pic: AUTO.PIC_DEFAULT, note: p.sheetNote }, name, now);
      var err = autoValidate_(row, cat);
      if (err) { r.note = err; warnings.push(p.src + ' ' + (p.date || '') + ': ' + err); return; }
      fresh.push(row);
      autoRemember_(seen, r);
      r.state = Q_STATE.OK; r.reviewer = name; r.reviewedAt = now; r.via = 'Sheet'; r.ckId = row.id; r.note = '';
    });

    // 3) Cập nhật Hiển thị / Tương tác cho dòng Checklist có link khớp
    var refreshed = 0;
    t.items.forEach(function (it) {
      var o = it.obj;
      if (!/facebook|youtube/i.test(o.channel) || !o.url) return;
      var m = autoMetricFor_(src, o.url);
      if (!m) return;
      var changed = false;
      if (m.views !== null && m.views !== o.views) { o.views = m.views; changed = true; }
      if (m.eng !== null && m.eng !== o.eng) { o.eng = m.eng; changed = true; }
      if (!changed) return;
      o.updatedBy = AUTO.WHO; o.updatedAt = now;
      ckSh.getRange(it.row, 1, 1, t.width).setValues([ckRowValues_(t, it.vals, o)]);
      refreshed++;
    });

    autoAppendCk_(ckSh, t, fresh);
    writeQueue_(q);
    setMeta_('auto_sync_at', now);
    log_(who, 'Đồng bộ số liệu kênh', newPending + ' bài Product Marketing mới chờ duyệt, ' + fresh.length + ' bài duyệt trên Sheet, ' +
      refreshed + ' dòng cập nhật số' + (warnings.length ? ', ' + warnings.length + ' lưu ý' : ''));
    return { newPending: newPending, approvedSheet: fresh.length, refreshed: refreshed, warnings: warnings, at: now };
  } finally { lock.releaseLock(); }
}

/* =========================================================================
 * Đọc Sheet Số liệu kênh (chỉ đọc)
 * ========================================================================= */

function autoReadSource_() {
  var ss;
  try { ss = SpreadsheetApp.openById(cfg_('sheet.so_lieu_kenh', AUTO.SRC_ID)); }
  catch (e) { throw apiError_('Không mở được Sheet Số liệu kênh: ' + e.message, 'source'); }
  var metrics = {}, linkIdx = {};
  var put = function (key, url, views, eng) {
    var m = { views: views, eng: eng };
    metrics[key] = m;
    if (url) {
      linkIdx[autoNormLink_(url)] = m;
      autoLinkIds_(url).forEach(function (id) { linkIdx['#' + id] = m; });
    }
    var id = key.split('|')[1];
    linkIdx['#' + id] = m;
    if (id.indexOf('_') > 0) linkIdx['#' + id.split('_')[1]] = m;
  };
  autoRows_(ss, AUTO.SRC_FB).forEach(function (r) {
    var id = String(r['Post ID'] || ''); if (!id) return;
    var eng = autoNum_(r['Cảm xúc']) + autoNum_(r['Bình luận']) + autoNum_(r['Chia sẻ']);
    put('Facebook|' + id, r['Link'], autoNumOrNull_(r['Lượt xem']), eng);
  });
  autoRows_(ss, AUTO.SRC_YT).forEach(function (r) {
    var id = String(r['Video ID'] || ''); if (!id) return;
    put('YouTube|' + id, r['Link'], autoNumOrNull_(r['Lượt xem']), autoNum_(r['Lượt thích']) + autoNum_(r['Bình luận']));
  });
  var posts = autoRows_(ss, AUTO.SRC_PL).map(function (r) {
    var src = String(r['Kênh'] || ''), id = String(r['ID'] || '');
    if (!src || !id) return null;
    var key = src + '|' + id, m = metrics[key] || {};
    return {
      key: key, src: src, postId: id, date: toDateStr_(r['Ngày đăng']),
      content: String(r['Nội dung / Tiêu đề'] || '').trim(), url: String(r['Link'] || '').trim(),
      views: m.views !== undefined ? m.views : autoNumOrNull_(r['Lượt xem']), eng: m.eng !== undefined ? m.eng : null,
      cap1: String(r['Cấp 1 chốt'] || '').trim(), cap2: String(r['Cấp 2 chốt'] || '').trim(), cap3: String(r['Cấp 3 chốt'] || '').trim(),
      conf: String(r['Độ chắc'] || ''),
      kw: String(r['Từ khóa khớp'] || '').trim(),
      picked: String(r['Chương trình người duyệt chọn'] || '').trim(),
      sheetOk: r['Đã duyệt'] === true || String(r['Đã duyệt']).toUpperCase() === 'TRUE',
      sheetBy: String(r['Người duyệt'] || '').trim(), sheetNote: String(r['Ghi chú'] || '').trim()
    };
  }).filter(Boolean);
  return { posts: posts, metrics: metrics, linkIdx: linkIdx };
}

/** Đọc 1 tab theo tiêu đề cột: mảng object { 'Tên cột': giá trị }. */
function autoRows_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var head = v[0].map(function (h) { return String(h).trim(); });
  return v.slice(1).map(function (row) {
    var o = {}; head.forEach(function (h, i) { if (h) o[h] = row[i]; }); return o;
  });
}

function autoMetricFor_(src, url) {
  var m = src.linkIdx[autoNormLink_(url)];
  if (m) return m;
  var ids = autoLinkIds_(url);
  for (var i = 0; i < ids.length; i++) { if (src.linkIdx['#' + ids[i]]) return src.linkIdx['#' + ids[i]]; }
  return null;
}

/* =========================================================================
 * Dòng Checklist, chống trùng, người duyệt
 * ========================================================================= */

function autoCkRow_(r, pick, who, now) {
  var o = {};
  CK_COLS.forEach(function (c) { o[c[0]] = ''; });
  var p = r.date ? r.date.split('-') : null;
  o.id = newId_();
  o.date = r.date || '';
  o.week = p ? isoWeek_(+p[0], +p[1], +p[2]) : '';
  o.month = p ? +p[1] : '';
  o.cap1 = String(pick.cap1 || r.cap1 || '').trim();
  o.cap2 = String(pick.cap2 !== undefined && pick.cap2 !== null ? pick.cap2 : r.cap2 || '').trim();
  o.cap3 = String(pick.cap3 !== undefined && pick.cap3 !== null ? pick.cap3 : r.cap3 || '').trim();
  if (o.cap2 === '(chưa phân nhóm)') o.cap2 = '';
  if (o.cap3 === '(chưa phân nhóm)') o.cap3 = '';
  o.group = AUTO.GROUP;
  o.channel = AUTO.CHANNEL[r.src] || r.src;
  o.item = String(pick.item || r.item || autoItem_(r.src, r.url, r.content));
  o.content = String(pick.content || r.content || '').replace(/[ \t]+/g, ' ').trim();
  o.pic = String(pick.pic || AUTO.PIC_DEFAULT);
  o.qty = 1;
  o.status = AUTO.STATUS_DONE;
  o.views = r.views === '' ? null : r.views;
  o.eng = r.eng === '' ? null : r.eng;
  o.conv = null;
  o.url = r.url || '';
  o.note = String(pick.note || '').trim() || 'Từ Sheet Số liệu kênh';
  o.createdBy = who; o.createdAt = now; o.updatedBy = who; o.updatedAt = now;
  return o;
}

function autoCatalog_() {
  return {
    L: catalogLists_(),
    pics: readTable_(sheet_(SHEETS.pics, CATALOG_COLS.pics), CATALOG_COLS.pics).map(function (x) { return String(x.pic).trim(); })
  };
}

/** Kiểm tra theo danh mục như trang Quản trị dữ liệu. Trả '' nếu hợp lệ. */
function autoValidate_(o, cat) {
  var L = cat.L;
  if (!o.date) return 'Thiếu ngày đăng';
  if (!o.cap1) return 'Thiếu Cấp 1';
  if (!L.P.some(function (x) { return x.cap1 === o.cap1; })) return 'Cấp 1 "' + o.cap1 + '" chưa có trong danh mục';
  if (o.cap2 && !L.P.some(function (x) { return x.cap1 === o.cap1 && x.cap2 === o.cap2; })) return 'Cấp 2 "' + o.cap2 + '" không thuộc Cấp 1 đã chọn';
  if (o.cap3 && !L.P.some(function (x) { return x.cap1 === o.cap1 && (!o.cap2 || x.cap2 === o.cap2) && x.cap3 === o.cap3; })) return 'Cấp 3 "' + o.cap3 + '" không thuộc Cấp 1 / Cấp 2 đã chọn';
  if (!L.H.some(function (x) { return x.group === o.group && x.channel === o.channel; })) return 'Kênh "' + o.channel + '" chưa có trong Danh sách kênh';
  if (o.item && !L.H.some(function (x) { return x.group === o.group && x.channel === o.channel && x.item === o.item; })) return 'Hạng mục "' + o.item + '" không thuộc kênh ' + o.channel;
  if (cat.pics.indexOf(o.pic) < 0) return 'PIC "' + o.pic + '" chưa có trong danh mục PIC';
  if (!o.content) return 'Thiếu nội dung';
  return '';
}

function autoAppendCk_(sh, t, fresh) {
  if (!fresh.length) return;
  var start = sh.getLastRow() + 1;
  ensureRows_(sh, start + fresh.length - 1);
  var blank = []; for (var c = 0; c < t.width; c++) blank.push('');
  var block = fresh.map(function (o) { return ckRowValues_(t, blank, o); });
  setCkFormats_(sh, t, start, block.length);
  sh.getRange(start, 1, block.length, t.width).setValues(block);
  if (readMeta_()['sheet_entry'] === '1') applyCkValidation_(sh, t.map, start, block.length);
}

/** Bộ dò trùng từ các dòng Checklist Facebook / YouTube. */
function autoSeen_(rows) {
  var seen = { links: {}, ids: {}, titles: {} };
  rows.forEach(function (o) {
    var src = /youtube/i.test(o.channel) ? 'YouTube' : /facebook/i.test(o.channel) ? 'Facebook' : '';
    if (!src) return;
    if (o.url) {
      seen.links[autoNormLink_(o.url)] = 1;
      autoLinkIds_(o.url).forEach(function (id) { seen.ids[id] = 1; });
    }
    var tk = autoTitleKey_(src, o.date, o.content);
    if (tk) seen.titles[tk] = 1;
  });
  return seen;
}

/** p: { src, postId, url, date, content } — trả lý do trùng hoặc ''. */
function autoIsDupe_(seen, p) {
  if (p.url && seen.links[autoNormLink_(p.url)]) return 'trùng link';
  var id = String(p.postId || '');
  var ids = [id].concat(id.indexOf('_') > 0 ? [id.split('_')[1]] : []);
  if (ids.some(function (x) { return x && seen.ids[x]; })) return 'trùng mã bài trong link';
  var tk = autoTitleKey_(p.src, p.date, p.content);
  if (tk && seen.titles[tk]) return 'trùng ngày + tiêu đề';
  return '';
}

function autoRemember_(seen, p) {
  if (p.url) seen.links[autoNormLink_(p.url)] = 1;
  if (p.postId) seen.ids[String(p.postId)] = 1;
  var tk = autoTitleKey_(p.src, p.date, p.content);
  if (tk) seen.titles[tk] = 1;
}

/** Tham số giữ lại khi so link: mã bài nằm trong tham số (youtube.com/watch?v=, facebook.com/photo?fbid=, permalink.php?story_fbid=&id=).
 *  Bản cũ bỏ hết phần sau "?" nên mọi video YouTube /watch bị coi là một link: báo trùng nhầm và lấy nhầm số của video khác. */
var AUTO_LINK_KEYS = { v: 1, fbid: 1, story_fbid: 1, id: 1 };

function autoNormLink_(u) {
  var s = String(u).trim().replace(/^https?:\/\/(www\.|m\.|mobile\.|web\.)?/i, '').split('#')[0];
  var cut = s.indexOf('?');
  var path = (cut < 0 ? s : s.slice(0, cut)).toLowerCase().replace(/\/+$/, '');
  if (cut < 0) return path;
  var keep = [];
  s.slice(cut + 1).split('&').forEach(function (kv) {
    var i = kv.indexOf('='), k = (i < 0 ? kv : kv.slice(0, i)).toLowerCase();
    if (AUTO_LINK_KEYS[k] && i > 0 && kv.slice(i + 1)) keep.push(k + '=' + kv.slice(i + 1));
  });
  keep.sort();
  return keep.length ? path + '?' + keep.join('&') : path;
}

/** Mã bài / video trong link: mã 11 ký tự của YouTube, số dài hoặc pfbid của Facebook. */
function autoLinkIds_(u) {
  var s = String(u), ids = [];
  var yt = s.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([A-Za-z0-9_-]{11})/);
  if (yt) ids.push(yt[1]);
  (s.match(/\d{9,}/g) || []).forEach(function (n) { ids.push(n); });
  var pf = s.match(/pfbid[0-9A-Za-z]+/);
  if (pf) ids.push(pf[0]);
  return ids;
}

function autoTitleKey_(src, date, title) {
  var t = autoNorm_(title).replace(/[^a-z0-9]+/g, ' ').trim().slice(0, AUTO.TITLE_KEY_CHARS);
  var d = toDateStr_(date);
  if (!d || t.length < 10) return '';
  return src + '|' + d + '|' + t;
}

function autoNorm_(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ');
}

/** Hạng mục theo Danh sách kênh của dashboard. */
function autoItem_(src, url, title) {
  if (src === 'YouTube') return /\/shorts\//i.test(url) || /#shorts/i.test(title) ? 'Shorts' : 'Video';
  return /\/(reel|reels|videos?|watch|stories)\b|fb\.watch/i.test(url) ? 'FB Video / Story / Reel' : 'FB Post';
}

/** Tên các key Admin đang dùng (chỉ đọc cột Tên, Loại, Trạng thái). */
function autoAdmins_() {
  return readTable_(sheet_(SHEETS.keys, KEY_COLS), KEY_COLS)
    .filter(function (k) { return can_(k, 'product.edit') && isActive_(k) && String(k.name || '').trim(); }) // key có quyền sửa Product marketing
    .map(function (k) { return String(k.name).trim(); });
}

/** Khớp tên ghi trên Sheet với tên key Admin: khớp cả tên, hoặc phần trước dấu " - " (VD "Ngọc" ↔ "Ngọc - Marcom"), và phải duy nhất. */
function autoMatchAdmin_(admins, typed) {
  var n = autoNorm_(typed).trim();
  if (!n) return '';
  var full = admins.filter(function (a) { return autoNorm_(a).trim() === n; });
  if (full.length === 1) return full[0];
  var short = admins.filter(function (a) { return autoNorm_(a.split(' - ')[0]).trim() === n; });
  return short.length === 1 ? short[0] : '';
}

/* =========================================================================
 * AI đoán nhóm nội dung cho bài máy đoán chưa chắc
 * ========================================================================= */

/** Trả { key: { cap1, cap2, cap3, why, text } } cho các bài cần hỏi AI. Lỗi thì ghi vào warnings và trả {}. */
function autoAIGuess_(posts, warnings) {
  var out = {};
  var conf;
  try { conf = mbAIConf_(); } catch (e) { return out; }
  if (!conf.ok) return out;
  var q = {};
  try { readQueue_().forEach(function (r) { q[r.key] = r; }); } catch (e) { return out; }
  var need = posts.filter(function (p) {
    if (!p.date || p.date < AUTO.FROM || p.picked || p.conf === 'Cao') return false;
    var r = q[p.key];
    if (!r) return true;                                    // bài mới (nếu trùng Checklist thì kết quả không dùng tới, chấp nhận)
    return (r.state === Q_STATE.WAIT || r.state === Q_STATE.DUP) && !r.ai;
  }).slice(0, AUTO.AI_MAX);
  if (!need.length) return out;

  var L = catalogLists_().P.filter(function (x) { return x.cap1; });
  var cat = uniqList_(L.map(function (x) { return [x.cap1, x.cap2, x.cap3].join(' | '); }));
  var system = [
    'Bạn phân loại bài đăng Fanpage và video YouTube của Công ty CP Chứng khoán Sài Gòn – Hà Nội (SHS) vào Danh mục chương trình của TT.Marcom.',
    'Chỉ chọn đúng một dòng có trong danh mục (chép nguyên văn Cấp 1, Cấp 2, Cấp 3; Cấp 2/Cấp 3 để trống nếu dòng danh mục để trống).',
    'Hiểu theo nghĩa của tiêu đề, không phụ thuộc chữ hoa hay chữ thường, có dấu hay không dấu, có emoji hay không.',
    'Product Marketing: bài giới thiệu, quảng bá sản phẩm, dịch vụ, nền tảng, công cụ, nội dung phân tích, nhận định thị trường, báo cáo, chương trình video của SHS (Market Navigator, Stock Stories...), ưu đãi, hướng dẫn khách hàng.',
    'Brand: tin về doanh nghiệp SHS (giải thưởng, lãnh đạo, kết quả kinh doanh, cổ tức, thông báo doanh nghiệp, văn phòng, tài trợ, talkshow đối tác, ngày lễ, văn hóa).',
    '"Máy đoán" là kết quả dò từ khóa, chỉ để tham khảo, có thể sai.',
    'Lý do: tối đa 15 từ, tiếng Việt.'
  ].join('\n');
  var user = 'DANH MỤC (Cấp 1 | Cấp 2 | Cấp 3):\n' + cat.join('\n') + '\n\nBÀI CẦN PHÂN LOẠI:\n' +
    need.map(function (p, i) {
      return (i + 1) + '. [' + p.src + (p.src === 'YouTube' && /\/shorts\//i.test(p.url) ? ' Shorts' : '') + '] ' + p.content.replace(/\s+/g, ' ').slice(0, 300) +
        ' (máy đoán: ' + [p.cap1, p.cap2, p.cap3].filter(Boolean).join(' / ') + (p.kw ? '; từ khóa: ' + p.kw : '') + ')';
    }).join('\n');
  var schema = {
    type: 'object',
    properties: { items: { type: 'array', items: { type: 'object',
      properties: { i: { type: 'integer' }, cap1: { type: 'string' }, cap2: { type: 'string' }, cap3: { type: 'string' }, why: { type: 'string' } },
      required: ['i', 'cap1', 'cap2', 'cap3', 'why'] } } },
    required: ['items']
  };
  var res;
  try { res = mbAI_(conf, 'low', user, system, schema); }
  catch (e) { warnings.push('AI chưa đoán được nhóm nội dung (' + String(e && e.message || e).slice(0, 160) + '), tạm giữ máy đoán'); return out; }
  (res && res.items || []).forEach(function (it) {
    var p = need[(+it.i || 0) - 1];
    if (!p) return;
    var g = { cap1: String(it.cap1 || '').trim(), cap2: String(it.cap2 || '').trim(), cap3: String(it.cap3 || '').trim(), why: String(it.why || '').trim() };
    var ok = L.some(function (x) { return x.cap1 === g.cap1 && x.cap2 === g.cap2 && x.cap3 === g.cap3; }) ||
      (!g.cap3 && L.some(function (x) { return x.cap1 === g.cap1 && (!g.cap2 || x.cap2 === g.cap2); }));
    if (!ok) return;
    g.text = JSON.stringify(g);
    out[p.key] = g;
  });
  return out;
}

/** Đưa kết quả AI (cột "AI đoán") vào gợi ý của bài đang chờ. */
function autoApplyAI_(r) {
  var g;
  try { g = JSON.parse(r.ai); } catch (e) { return; }
  if (!g || !g.cap1) return;
  r.cap1 = g.cap1; r.cap2 = g.cap2 || ''; r.cap3 = g.cap3 || ''; r.conf = AUTO.AI_CONF;
  if (!/^Mở lại/.test(r.note || '')) r.note = g.why ? 'AI: ' + g.why : '';
}

/* =========================================================================
 * Tab "Chờ duyệt"
 * ========================================================================= */

function readQueue_() {
  return readTable_(sheet_(AUTO.QUEUE, Q_COLS), Q_COLS).filter(function (r) { return r.key; }).map(function (r) {
    r.key = String(r.key); r.src = String(r.src || ''); r.postId = String(r.postId || '');
    r.date = toDateStr_(r.date);
    r.views = toNumOrNull_(r.views); r.eng = toNumOrNull_(r.eng);
    ['content', 'url', 'cap1', 'cap2', 'cap3', 'conf', 'item', 'state', 'reviewer', 'via', 'ckId', 'note', 'ai'].forEach(function (k) {
      r[k] = r[k] === null || r[k] === undefined ? '' : String(r[k]);
    });
    r.reviewedAt = toIsoStr_(r.reviewedAt); r.seenAt = toIsoStr_(r.seenAt);
    return r;
  });
}

function writeQueue_(q) {
  q.sort(function (a, b) { return a.date === b.date ? 0 : (a.date < b.date ? 1 : -1); });
  writeTable_(sheet_(AUTO.QUEUE, Q_COLS), Q_COLS, q, Q_NUM);
}

function autoNum_(v) { var n = toNumOrNull_(v); return n === null ? 0 : n; }
function autoNumOrNull_(v) { return toNumOrNull_(v); }
