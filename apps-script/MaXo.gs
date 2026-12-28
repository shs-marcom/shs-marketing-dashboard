/* =========================================================================
 * Ma Xó – quản trị agent đăng bài nội bộ (từ 23/12/2026; phiên bản API xem API_VERSION trong Code.gs)
 *
 * Ma Xó chạy ngoài dashboard (lịch tự động trong trình duyệt của TT.Marcom), quét bài mới,
 * biên tập và hẹn giờ đăng lên trang nội bộ. Dashboard chỉ là bàn điều khiển:
 *  - Người có quyền Làm: gửi bài Ma Xó bỏ sót (Ma Xó làm ở lượt quét thành công kế tiếp),
 *    yêu cầu gỡ một bài đã hẹn giờ, hủy yêu cầu của mình khi chưa làm.
 *  - Người có quyền Quản lý: tạm dừng / chạy lại, danh sách loại trừ, cấp phiên làm việc cho Ma Xó.
 *  - Ma Xó (bằng phiên riêng, chỉ dùng được các lệnh maxo.bot.*): đọc việc chờ + cài đặt,
 *    đánh dấu đã làm / bỏ qua, ghi nhật ký mỗi lượt quét.
 * Dữ liệu: 2 tab trong Sheet dashboard ("Ma Xó – Yêu cầu", "Ma Xó – Nhật ký");
 * cài đặt (tạm dừng, loại trừ, phiên Ma Xó) ở Script properties, không nằm trong mã.
 * ========================================================================= */

var MAXO = {
  SHEET_REQ: 'Ma Xó – Yêu cầu',
  SHEET_LOG: 'Ma Xó – Nhật ký',
  P_PAUSE: 'MAXO_PAUSE',
  P_EXCLUDE: 'MAXO_EXCLUDE',
  P_BOT: 'MAXO_BOT',
  // Người gửi email. Người nhận đặt trong Script property ở mục "to", cách nhau dấu phẩy, không ghi vào mã.
  MAIL: {
    maxo: { name: 'Ma Xó', to: 'MAXO_MAIL_TO', count: 'MAXO_MAIL_', perDay: 5 },
    macat: { name: 'Ma Cắt', to: 'MACAT_MAIL_TO', count: 'MACAT_MAIL_', perDay: 3 },
    tau: { name: 'Tàu Marcom', to: 'TT_MAIL_TO', count: 'TT_MAIL_', perDay: 3, noiBo: true } // chỉ TrangThai.gs dùng, phiên Ma Xó không gọi được
  },
  BOT_DAYS: 60,          // phiên Ma Xó hết hạn sau 60 ngày, cấp lại trên trang Ma Xó
  TYPES: ['Đăng thêm', 'Gỡ bài hẹn'],
  OPEN: 'Chờ Ma Xó',
  DONE: ['Đã đăng', 'Đã hẹn giờ', 'Đã gỡ', 'Bỏ qua', 'Cần người xem'],
  CANCELLED: 'Đã hủy',
  LOG_RESULTS: ['Có bài lên', 'Không có bài mới', 'Tạm dừng', 'Lỗi']
};

var MAXO_REQ_COLS = [
  ['id', 'ID'], ['type', 'Loại'], ['link', 'Link bài'], ['note', 'Ghi chú'],
  ['by', 'Người gửi'], ['at', 'Gửi lúc'], ['status', 'Trạng thái'],
  ['result', 'Ma Xó ghi'], ['postLink', 'Link bài trên trang nội bộ'], ['doneAt', 'Xử lý lúc']
];
var MAXO_LOG_COLS = [
  ['at', 'Thời gian'], ['result', 'Kết quả'], ['count', 'Số bài'], ['detail', 'Chi tiết'], ['links', 'Link bài']
];

/* ---------------- Định tuyến ---------------- */

/** Lệnh của người dùng (đã đăng nhập bằng key). Quyền xem đã kiểm ở route_. */
function maXoRoute_(action, s, b) {
  switch (action) {
    case 'maxo.state': return maXoState_(s);
    case 'maxo.req.add': requirePerm_(s, 'maxo.edit'); return maXoReqAdd_(s, b);
    case 'maxo.req.cancel': requirePerm_(s, 'maxo.edit'); return maXoReqCancel_(s, b);
    case 'maxo.pause': requirePerm_(s, 'maxo.admin'); return maXoPause_(s, b);
    case 'maxo.exclude.save': requirePerm_(s, 'maxo.admin'); return maXoExcludeSave_(s, b);
    case 'maxo.bot.grant': requirePerm_(s, 'maxo.admin'); return maXoBotGrant_(s);
    case 'maxo.bot.revoke': requirePerm_(s, 'maxo.admin'); return maXoBotRevoke_(s);
    default: throw apiError_('Hành động không được hỗ trợ: ' + action, 'bad_action');
  }
}

/** Lệnh của Ma Xó: không cần key người dùng, chỉ cần phiên Ma Xó còn hạn. */
function maXoBotRoute_(action, b) {
  maXoBotCheck_(b.botToken);
  switch (action) {
    case 'maxo.bot.jobs': return maXoBotJobs_();
    case 'maxo.bot.done': return maXoBotDone_(b);
    case 'maxo.bot.log': return maXoBotLog_(b);
    case 'maxo.bot.mail': return maXoBotMail_(b);
    default: throw apiError_('Hành động không được hỗ trợ: ' + action, 'bad_action');
  }
}

/* ---------------- Cài đặt ---------------- */

function maXoProps_() { return PropertiesService.getScriptProperties(); }

function maXoPauseInfo_() {
  var raw = maXoProps_().getProperty(MAXO.P_PAUSE);
  var p = null;
  try { p = raw ? JSON.parse(raw) : null; } catch (e) { p = null; }
  if (!p || !p.on) return { on: false };
  // Hết hạn tạm dừng thì tự chạy lại.
  if (p.until && String(p.until) < nowIso_().slice(0, 10)) return { on: false, expired: p.until };
  return p;
}

function maXoExclude_() { return String(maXoProps_().getProperty(MAXO.P_EXCLUDE) || ''); }

function maXoBotInfo_() {
  var raw = maXoProps_().getProperty(MAXO.P_BOT), o = null;
  try { o = raw ? JSON.parse(raw) : null; } catch (e) { o = null; }
  return o;
}

/* ---------------- Người dùng ---------------- */

function maXoState_(s) {
  var reqs = readTable_(sheet_(MAXO.SHEET_REQ, MAXO_REQ_COLS), MAXO_REQ_COLS).map(maXoReqOut_);
  reqs.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  var logs = readTable_(sheet_(MAXO.SHEET_LOG, MAXO_LOG_COLS), MAXO_LOG_COLS).map(function (r) {
    return { at: toIsoStr_(r.at), result: String(r.result || ''), count: +r.count || 0, detail: String(r.detail || ''), links: String(r.links || '') };
  });
  logs.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  var bot = maXoBotInfo_(), admin = can_(s, 'maxo.admin');
  return {
    ok: true,
    canEdit: can_(s, 'maxo.edit'), canAdmin: admin,
    me: s.name,
    pause: maXoPauseInfo_(),
    exclude: admin ? maXoExclude_() : '',
    excludeCount: maXoExclude_().split('\n').filter(function (x) { return x.trim(); }).length,
    bot: bot ? { exp: bot.exp, by: bot.by, at: bot.at, lastSeen: bot.lastSeen || '' } : null,
    types: MAXO.TYPES,
    requests: reqs.slice(0, 80),
    log: logs.slice(0, 40)
  };
}

function maXoReqOut_(r) {
  return {
    id: String(r.id || ''), type: String(r.type || ''), link: String(r.link || ''), note: String(r.note || ''),
    by: String(r.by || ''), at: toIsoStr_(r.at), status: String(r.status || ''), result: String(r.result || ''),
    postLink: String(r.postLink || ''), doneAt: toIsoStr_(r.doneAt)
  };
}

function maXoReqAdd_(s, b) {
  var type = String(b.type || '').trim();
  if (MAXO.TYPES.indexOf(type) < 0) throw apiError_('Loại yêu cầu không hợp lệ.', 'bad_input');
  var link = String(b.link || '').trim();
  var note = String(b.note || '').trim().slice(0, 1000);
  if (!/^https?:\/\/\S+$/i.test(link)) throw apiError_('Cần dán link bài (bắt đầu bằng http).', 'bad_input');
  if (link.length > 600) throw apiError_('Link quá dài.', 'bad_input');
  var lock = lock_();
  try {
    var sh = sheet_(MAXO.SHEET_REQ, MAXO_REQ_COLS);
    var rows = readTable_(sh, MAXO_REQ_COLS);
    var key = maXoLinkKey_(link);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].status === MAXO.OPEN && rows[i].type === type && maXoLinkKey_(rows[i].link) === key)
        throw apiError_('Bài này đã nằm trong hàng chờ của Ma Xó.', 'duplicate');
    }
    var row = { id: newId_(), type: type, link: link, note: note, by: s.name, at: nowIso_(), status: MAXO.OPEN, result: '', postLink: '', doneAt: '' };
    rows.push(row);
    writeTable_(sh, MAXO_REQ_COLS, rows);
    log_(s.name, 'maxo.req.add', type + ': ' + link);
    return { ok: true, request: maXoReqOut_(row) };
  } finally { lock.releaseLock(); }
}

function maXoReqCancel_(s, b) {
  var lock = lock_();
  try {
    var sh = sheet_(MAXO.SHEET_REQ, MAXO_REQ_COLS);
    var rows = readTable_(sh, MAXO_REQ_COLS), hit = null;
    for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(b.id)) hit = rows[i];
    if (!hit) throw apiError_('Không tìm thấy yêu cầu.', 'not_found');
    if (hit.status !== MAXO.OPEN) throw apiError_('Ma Xó đã xử lý yêu cầu này, không hủy được nữa.', 'bad_state');
    if (hit.by !== s.name && !can_(s, 'maxo.admin')) throw apiError_('Chỉ người gửi hoặc người quản lý Ma Xó được hủy.', 'forbidden');
    hit.status = MAXO.CANCELLED; hit.result = 'Hủy bởi ' + s.name; hit.doneAt = nowIso_();
    writeTable_(sh, MAXO_REQ_COLS, rows);
    log_(s.name, 'maxo.req.cancel', hit.link);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function maXoPause_(s, b) {
  if (b.on) {
    var until = String(b.until || '').trim();
    if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) throw apiError_('Ngày chạy lại không hợp lệ.', 'bad_input');
    var p = { on: true, until: until, reason: String(b.reason || '').trim().slice(0, 300), by: s.name, at: nowIso_() };
    maXoProps_().setProperty(MAXO.P_PAUSE, JSON.stringify(p));
    log_(s.name, 'maxo.pause', (until ? 'tới hết ' + until : 'tới khi bật lại') + (p.reason ? ' – ' + p.reason : ''));
  } else {
    maXoProps_().deleteProperty(MAXO.P_PAUSE);
    log_(s.name, 'maxo.resume', '');
  }
  return { ok: true, pause: maXoPauseInfo_() };
}

function maXoExcludeSave_(s, b) {
  var t = String(b.text || '').replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); })
    .filter(function (x) { return x; }).slice(0, 200).join('\n');
  if (t.length > 8000) throw apiError_('Danh sách loại trừ quá dài (tối đa 8.000 ký tự).', 'bad_input');
  maXoProps_().setProperty(MAXO.P_EXCLUDE, t);
  log_(s.name, 'maxo.exclude.save', t.split('\n').filter(String).length + ' dòng');
  return { ok: true, exclude: t };
}

/* ---------------- Phiên làm việc của Ma Xó ---------------- */

function maXoBotGrant_(s) {
  var token = randomToken_(), salt = Utilities.getUuid();
  var exp = Utilities.formatDate(new Date(Date.now() + MAXO.BOT_DAYS * 86400000), TZ, 'yyyy-MM-dd');
  maXoProps_().setProperty(MAXO.P_BOT, JSON.stringify({ salt: salt, hash: hashKey_(salt, token), exp: exp, by: s.name, at: nowIso_() }));
  log_(s.name, 'maxo.bot.grant', 'hết hạn ' + exp);
  // Mã phiên chỉ trả về một lần; trang Ma Xó cất trong trình duyệt nơi Ma Xó chạy, không hiện ra màn hình.
  return { ok: true, botToken: token, exp: exp };
}

function maXoBotRevoke_(s) {
  maXoProps_().deleteProperty(MAXO.P_BOT);
  log_(s.name, 'maxo.bot.revoke', '');
  return { ok: true };
}

function maXoBotCheck_(token) {
  var o = maXoBotInfo_();
  if (!token || !o || !o.hash) throw apiError_('Ma Xó chưa được cấp phiên làm việc. Người quản lý cấp lại trên trang Ma Xó.', 'session');
  if (hashKey_(o.salt, String(token)) !== o.hash) throw apiError_('Phiên của Ma Xó không còn hiệu lực. Người quản lý cấp lại trên trang Ma Xó.', 'session');
  if (o.exp && o.exp < nowIso_().slice(0, 10)) throw apiError_('Phiên của Ma Xó đã hết hạn. Người quản lý cấp lại trên trang Ma Xó.', 'session');
  // Ghi lần cuối Ma Xó ghé (tối đa 10 phút một lần).
  var now = nowIso_();
  if (!o.lastSeen || o.lastSeen.slice(0, 15) !== now.slice(0, 15)) {
    o.lastSeen = now;
    maXoProps_().setProperty(MAXO.P_BOT, JSON.stringify(o));
  }
  return o;
}

/* ---------------- Lệnh của Ma Xó ---------------- */

function maXoBotJobs_() {
  var rows = readTable_(sheet_(MAXO.SHEET_REQ, MAXO_REQ_COLS), MAXO_REQ_COLS).map(maXoReqOut_)
    .filter(function (r) { return r.status === MAXO.OPEN; });
  rows.sort(function (a, b) { return a.at < b.at ? -1 : 1; }); // cũ trước
  return {
    ok: true,
    pause: maXoPauseInfo_(),
    exclude: maXoExclude_().split('\n').filter(function (x) { return x.trim(); }),
    jobs: rows,
    statuses: MAXO.DONE,
    logResults: MAXO.LOG_RESULTS
  };
}

function maXoBotDone_(b) {
  var status = String(b.status || '').trim();
  if (MAXO.DONE.indexOf(status) < 0) throw apiError_('Trạng thái không hợp lệ. Dùng: ' + MAXO.DONE.join(', '), 'bad_input');
  var lock = lock_();
  try {
    var sh = sheet_(MAXO.SHEET_REQ, MAXO_REQ_COLS);
    var rows = readTable_(sh, MAXO_REQ_COLS), hit = null;
    for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(b.id)) hit = rows[i];
    if (!hit) throw apiError_('Không tìm thấy yêu cầu.', 'not_found');
    if (hit.status !== MAXO.OPEN) return { ok: true, already: hit.status };
    hit.status = status;
    hit.result = String(b.result || '').trim().slice(0, 1000);
    hit.postLink = String(b.postLink || '').trim().slice(0, 600);
    hit.doneAt = nowIso_();
    writeTable_(sh, MAXO_REQ_COLS, rows);
    log_('Ma Xó', 'maxo.bot.done', status + ': ' + hit.link);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function maXoBotLog_(b) {
  var result = String(b.result || '').trim();
  if (MAXO.LOG_RESULTS.indexOf(result) < 0) throw apiError_('Kết quả không hợp lệ. Dùng: ' + MAXO.LOG_RESULTS.join(', '), 'bad_input');
  var sh = sheet_(MAXO.SHEET_LOG, MAXO_LOG_COLS);
  sh.appendRow([nowIso_(), result, Math.max(0, parseInt(b.count, 10) || 0),
    safeCell_(String(b.detail || '').trim().slice(0, 2000)), safeCell_(String(b.links || '').trim().slice(0, 2000))]);
  var last = sh.getLastRow();
  if (last > 3001) sh.deleteRows(2, last - 2001); // giữ ~2.000 lượt gần nhất
  return { ok: true };
}

/** Agent gửi email báo kết quả bằng phiên Ma Xó (Ma Cắt chạy trên cùng trình duyệt nên dùng chung phiên).
 *  b.sender chọn tên người gửi trong MAXO.MAIL, bỏ trống là Ma Xó. Người nhận cố định ở Script property
 *  của từng tên, lời gọi không đổi được người nhận. Mỗi tên có bộ đếm và mức tối đa riêng mỗi ngày. */
function maXoBotMail_(b) {
  var id = String(b.sender || 'maxo');
  if (!Object.prototype.hasOwnProperty.call(MAXO.MAIL, id) || MAXO.MAIL[id].noiBo) throw apiError_('Tên người gửi email không hợp lệ.', 'bad_input');
  var lock = lock_();
  try { return maXoGuiMail_(id, b.subject, b.html); } finally { lock.releaseLock(); }
}

/** Gửi mail bằng tên của agent id. Nơi gọi phải giữ khóa (lock_). thu = true: chỉ gửi người nhận đầu tiên. */
function maXoGuiMail_(id, subject, html, thu) {
  var m = MAXO.MAIL[id];
  var to = String(maXoProps_().getProperty(m.to) || '').split(',')
    .map(function (x) { return x.trim(); }).filter(function (x) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); });
  if (!to.length) throw apiError_('Chưa đặt người nhận email của ' + m.name + ' (Script property ' + m.to + ').', 'config');
  if (thu) to = to.slice(0, 1);
  subject = String(subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
  html = String(html || '').trim();
  if (!subject || !html) throw apiError_('Thiếu tiêu đề hoặc nội dung email.', 'bad_input');
  if (html.length > 100000) throw apiError_('Nội dung email quá dài.', 'bad_input');
  var key = m.count + nowIso_().slice(0, 10).replace(/-/g, '');
  var n = parseInt(maXoProps_().getProperty(key), 10) || 0;
  if (n >= m.perDay) throw apiError_(m.name + ' đã gửi đủ ' + m.perDay + ' email hôm nay.', 'quota');
  MailApp.sendEmail({ to: to.join(','), subject: subject, htmlBody: html, name: m.name });
  maXoProps_().setProperty(key, String(n + 1));
  // Dọn bộ đếm các ngày trước của chính người gửi này.
  maXoProps_().getKeys().forEach(function (k) {
    if (k !== key && k.indexOf(m.count) === 0 && /^\d{8}$/.test(k.slice(m.count.length))) maXoProps_().deleteProperty(k);
  });
  log_(m.name, 'maxo.bot.mail', subject);
  return { ok: true, sentToday: n + 1, limit: m.perDay };
}

/* ---------------- Tiện ích ---------------- */

/** So link bỏ tham số theo dõi và dấu / cuối, để không nhận trùng một bài. */
function maXoLinkKey_(link) {
  return String(link || '').trim().toLowerCase()
    .replace(/^https?:\/\/(www\.|m\.|web\.)?/, '')
    .replace(/[?&](mibextid|rdid|share_url|__cft__\[0\]|__tn__|ref|fbclid)=[^&#]*/g, '')
    .replace(/[?#].*$/, function (q) { return /story_fbid|id=|v=/.test(q) ? q : ''; })
    .replace(/\/+$/, '');
}
