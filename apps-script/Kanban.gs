/**
 * SHS Marketing Dashboard — BẢNG VIỆC MARCOM (Kanban, trang kanban.html)
 * TT.Marcom SHS
 *
 * Board Kanban cũ (web app "Marcom SHS Kanban", đăng nhập Google) chuyển nhà sang dashboard theo yêu cầu
 * của anh Hiệp 15/12/2026: đăng nhập bằng key dashboard, dùng chung cho cả team.
 * Đọc và ghi đúng Sheet MARCOM BOARD của board cũ (tab BOARD, MEMBERS, COMMENTS, LOG), cùng cột, cùng mã MC-xxx,
 * nên board cũ vẫn chạy song song cho tới khi anh chuyển hẳn.
 *
 * Người dùng: key nhân sự (Viewer, Admin) xem, tạo, sửa, giao, chuyển thẻ và thảo luận. Key Khách được tick Bảng việc thì chỉ xem.
 * Lưu trữ, khôi phục, xóa thẻ: chỉ key Chủ hệ thống (anh Hiệp chốt 15/12/2026). Xem danh sách đã lưu trữ: ai vào được Bảng việc cũng xem được.
 * Tên người thao tác: lấy từ tên key, khớp với cột Tên của tab MEMBERS (bỏ dấu, bỏ Mr/Ms). Không khớp thì ghi tên key.
 * Email của thành viên chỉ đọc ở máy chủ để gửi mail, không bao giờ trả về trang.
 *
 * Mail sự kiện (được giao, chờ duyệt, hoàn thành, thảo luận) và mail hằng ngày của Ma Lôm Côm nằm ở MaLomCom.gs.
 */

var KB = {
  SHEET_ID: '1lRLq7gtlDE-FiP4s4D-ABQHlwaNEYoXj0_qgg3Diu5c',
  BOARD: 'BOARD', MEMBERS: 'MEMBERS', LOG: 'LOG', CMT: 'COMMENTS',
  LANES: ['BRT (Expedite)', 'Branding', 'PR', 'Marketing', 'Internal Com.', 'Design', 'Other'],
  STATUSES: ['Backlog', 'To-do', 'Doing', 'Review', 'Done'],
  PRIOS: ['Cao', 'TB', 'Thấp'],
  FLAGS: ['Chú ý', 'Nghẽn'],
  HEADERS: ['ID', 'Swimlane', 'Status', 'Task', 'PIC', 'SubTask', 'Deadline', 'Note', 'Priority', 'Flag', 'Order', 'UpdatedBy', 'UpdatedAt', 'Archived'],
  C: { ID: 1, LANE: 2, STATUS: 3, TASK: 4, PIC: 5, SUB: 6, DL: 7, NOTE: 8, PRIO: 9, FLAG: 10, ORDER: 11, BY: 12, AT: 13, ARCH: 14 },
  CMT_GOP_PHUT: 10,   // cùng người, cùng thẻ, cách nhau dưới 10 phút: coi như viết tiếp, không gửi thêm mail
  CMT_SUA_PHUT: 15,   // người viết được sửa, xóa thảo luận trong 15 phút đầu
  BOARD_URL: 'https://shs-marcom.github.io/shs-marketing-dashboard/kanban.html'
};

/* ---------------- Đọc Sheet ---------------- */

/* Mở Sheet MARCOM BOARD một lần cho mỗi lượt gọi (mỗi lần openById tốn vài trăm ms). */
var KB_SS_ = null, KB_SH_ = {};
function kbSs_() { return KB_SS_ || (KB_SS_ = SpreadsheetApp.openById(cfg_('sheet.marcom_board', KB.SHEET_ID))); }
function kbSheet_(name) {
  if (KB_SH_[name]) return KB_SH_[name];
  var sh = kbSs_().getSheetByName(name);
  if (!sh) throw new Error('Sheet MARCOM BOARD thiếu tab ' + name);
  return (KB_SH_[name] = sh);
}

/** Chuẩn hóa tên để so khớp: thường, bỏ dấu, bỏ Mr/Ms. */
function kbNorm_(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase().replace(/\b(mr|ms|mrs|anh|chi)\b\.?/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Thành viên từ tab MEMBERS. Có email (chỉ dùng ở máy chủ). */
function kbMembers_() {
  var sh = kbSheet_(KB.MEMBERS), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getValues().filter(function (r) { return String(r[0]).trim(); }).map(function (r) {
    var name = String(r[0]).trim();
    return {
      name: name, login: String(r[1] || '').trim().toLowerCase(), notify: String(r[2] || r[1] || '').trim(),
      role: String(r[3] || '').trim(), admin: String(r[4] || '').trim().toLowerCase() === 'admin',
      system: kbNorm_(name) === 'admin'   // tài khoản chung "Admin", không phải một người
    };
  });
}

/** Danh xưng theo anh Hiệp: Mr Hiệp, Mr Nam, Mr An; còn lại Ms. */
var KB_MR = { 'hiep': 1, 'nam': 1, 'an': 1 };
function kbTitle_(name) {
  if (!name) return '';
  var n = kbNorm_(name);
  if (n === 'admin') return 'Admin';
  return (KB_MR[n] ? 'Mr ' : 'Ms ') + name;
}

/** Ai đã làm: email (board cũ ghi email) hoặc tên (board mới ghi tên) đổi về tên thành viên. */
function kbWhoResolver_(members) {
  var byMail = {}, byName = {};
  members.forEach(function (m) {
    if (m.login) byMail[m.login] = m.name;
    if (m.notify) byMail[m.notify.toLowerCase()] = m.name;
    byName[kbNorm_(m.name)] = m.name;
  });
  return function (v) {
    var s = String(v || '').trim();
    if (!s) return '';
    if (s.indexOf('@') > 0) return byMail[s.toLowerCase()] || s.split('@')[0];
    return byName[kbNorm_(s)] || s;
  };
}

/** Người đang dùng key → tên thành viên (theo cột Thành viên của key, nếu trống thì khớp từng chữ trong tên key). */
function kbMe_(s, members) {
  // key đã được Chủ hệ thống gắn với một người trong MEMBERS (cms → Key truy cập) thì dùng đúng người đó
  var set = String(s.member || '').trim();
  if (set && members.some(function (m) { return m.name === set; })) return set;
  var whole = kbNorm_(s.name), toks = whole.split(' ');
  var hit = members.filter(function (m) { return !m.system && kbNorm_(m.name) === whole; })[0] ||
    members.filter(function (m) { return !m.system && toks.indexOf(kbNorm_(m.name)) >= 0; })[0];
  return hit ? hit.name : '';
}
function kbActor_(s, members) { return kbMe_(s, members) || String(s.name || 'Không rõ'); }

function kbDateStr_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[0] : '';
}
function kbIso_(v) { return v instanceof Date && !isNaN(v) ? v.toISOString() : ''; }
function kbPics_(pic) { return String(pic || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
function kbSubCount_(sub) {
  var done = 0, total = 0;
  String(sub || '').split('\n').forEach(function (l) {
    var m = l.match(/^\s*\[( |x|X)\]/);
    if (m) { total++; if (m[1] !== ' ') done++; }
  });
  return { done: done, total: total };
}

/** Toàn bộ dòng BOARD (cả thẻ đã lưu trữ), mỗi thẻ kèm số dòng. */
function kbReadCards_(who) {
  var sh = kbSheet_(KB.BOARD), last = sh.getLastRow(), C = KB.C;
  if (last < 2) return [];
  var out = [];
  sh.getRange(2, 1, last - 1, KB.HEADERS.length).getValues().forEach(function (r, i) {
    var id = String(r[C.ID - 1] || '').trim();
    if (!id) return;
    out.push({
      row: i + 2, id: id, lane: String(r[C.LANE - 1] || ''), status: String(r[C.STATUS - 1] || ''),
      task: String(r[C.TASK - 1] || ''), pic: String(r[C.PIC - 1] || ''), sub: String(r[C.SUB - 1] || ''),
      dl: kbDateStr_(r[C.DL - 1]), note: String(r[C.NOTE - 1] || ''), prio: String(r[C.PRIO - 1] || ''),
      flag: String(r[C.FLAG - 1] || ''), order: Number(r[C.ORDER - 1]) || 0,
      by: who ? who(r[C.BY - 1]) : String(r[C.BY - 1] || ''), at: kbIso_(r[C.AT - 1]),
      archived: !!String(r[C.ARCH - 1] || '').trim(), archivedAt: kbIso_(r[C.ARCH - 1])
    });
  });
  return out;
}

/** LOG: [{t: Date, who: tên, id, action, detail}] */
function kbReadLog_(who, sinceMs) {
  var sh = kbSheet_(KB.LOG), last = sh.getLastRow();
  if (last < 2) return [];
  var out = [];
  sh.getRange(2, 1, last - 1, 5).getValues().forEach(function (r) {
    var t = r[0] instanceof Date ? r[0] : null;
    if (!t || (sinceMs && t.getTime() < sinceMs)) return;
    out.push({ t: t, who: who(r[1]), id: String(r[2] || ''), action: String(r[3] || ''), detail: String(r[4] || '') });
  });
  return out;
}

function kbWriteLog_(user, id, action, detail) {
  kbSheet_(KB.LOG).appendRow([new Date(), safeCell_(String(user)), id, action, safeCell_(String(detail || '').substring(0, 500))]);
}

function kbFindRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, KB.C.ID, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === String(id)) return i + 2;
  return -1;
}

function kbNextId_(sh) {
  var last = sh.getLastRow(), max = 0;
  if (last >= 2) sh.getRange(2, KB.C.ID, last - 1, 1).getValues().forEach(function (r) {
    var n = parseInt(String(r[0]).replace('MC-', ''), 10);
    if (!isNaN(n) && n > max) max = n;
  });
  return 'MC-' + Utilities.formatString('%03d', max + 1);
}

function kbLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw apiError_('Hệ thống đang bận, vui lòng thử lại sau vài giây.', 'busy');
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ---------------- API ---------------- */

/** kanban.board: thẻ đang mở + Done chưa lưu trữ, thành viên (không có email), tâm trạng Ma Lôm Côm từng thẻ. */
function kanbanBoard_(s) {
  var members = kbMembers_(), who = kbWhoResolver_(members);
  var all = kbReadCards_(who), cards = all.filter(function (c) { return !c.archived; });
  var log = kbReadLog_(who, Date.now() - 60 * 86400e3);
  var cmts = kbCommentCounts_();
  var sig = mlcSignals_(all, members, log, null);
  cards.forEach(function (c) {
    c.cmt = cmts[c.id] || 0;
    var m = sig.byCard[c.id];
    if (m) c.mlc = { mood: m.mood, slug: m.slug, why: m.why, snooze: !!m.snooze };
    delete c.row;
  });
  var meta = readMeta_();
  return {
    ok: true, user: publicUser_(s), me: kbMe_(s, members), isAdmin: can_(s, 'kanban.admin'), isOwner: can_(s, 'kanban.admin'), isSuper: isSuper_(s), canEdit: can_(s, 'kanban.edit'),
    cards: cards, archivedCount: all.length - cards.length,
    members: members.filter(function (m) { return !m.system; }).map(function (m) { return { name: m.name, title: kbTitle_(m.name), role: m.role }; }),
    lanes: KB.LANES, statuses: KB.STATUSES, priorities: KB.PRIOS, flags: KB.FLAGS,
    people: sig.people, totals: sig.totals,
    mlc: { mode: meta.mlc_mode || 'test', last: meta.mlc_last || '', trigger: mlcHasTrigger_() },
    generatedAt: new Date().toISOString()
  };
}

function kbCleanCard_(c) {
  var o = {
    id: String(c.id || '').trim(), lane: String(c.lane || '').trim(), status: String(c.status || '').trim(),
    task: String(c.task || '').replace(/\s+/g, ' ').trim(), pic: kbPics_(c.pic).join(', '),
    sub: String(c.sub || '').replace(/\r/g, '').trim(), dl: kbDateStr_(c.dl), note: String(c.note || '').trim(),
    prio: String(c.prio || '').trim(), flag: String(c.flag || '').trim()
  };
  if (!o.task) throw apiError_('Thiếu tên đầu việc.', 'input');
  if (o.task.length > 300) throw apiError_('Tên đầu việc quá dài (tối đa 300 ký tự).', 'input');
  if (KB.LANES.indexOf(o.lane) < 0) throw apiError_('Chọn mảng (swimlane).', 'input');
  if (KB.STATUSES.indexOf(o.status) < 0) throw apiError_('Chọn trạng thái.', 'input');
  if (o.prio && KB.PRIOS.indexOf(o.prio) < 0) o.prio = '';
  if (o.flag && KB.FLAGS.indexOf(o.flag) < 0) o.flag = '';
  if (o.note.length > 3000 || o.sub.length > 3000) throw apiError_('Ghi chú hoặc việc con quá dài (tối đa 3000 ký tự).', 'input');
  return o;
}
function kbDlValue_(d) { return d ? new Date(d + 'T00:00:00+07:00') : ''; }

/** kanban.save: tạo mới (không có id) hoặc sửa thẻ. */
function kanbanSave_(s, b) {
  var o = kbCleanCard_(b.card || {});
  var members = kbMembers_(), user = kbActor_(s, members), C = KB.C;
  var res = kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), now = new Date();
    if (o.id) {
      var row = kbFindRow_(sh, o.id);
      if (row < 0) throw apiError_('Không tìm thấy thẻ ' + o.id + '. Có thể đã bị xóa.', 'input');
      var old = sh.getRange(row, 1, 1, KB.HEADERS.length).getValues()[0];
      sh.getRange(row, C.LANE, 1, 9).setValues([[o.lane, o.status, safeCell_(o.task), safeCell_(o.pic), safeCell_(o.sub), kbDlValue_(o.dl), safeCell_(o.note), o.prio, o.flag]]);
      sh.getRange(row, C.BY, 1, 2).setValues([[user, now]]);
      kbWriteLog_(user, o.id, 'Cập nhật', o.task);
      if (String(old[C.STATUS - 1]) !== o.status) kbWriteLog_(user, o.id, 'Chuyển trạng thái', String(old[C.STATUS - 1]) + ' -> ' + o.status);
      return { id: o.id, isNew: false, oldStatus: String(old[C.STATUS - 1]), oldPic: String(old[C.PIC - 1]) };
    }
    var id = kbNextId_(sh), r = [];
    r[C.ID - 1] = id; r[C.LANE - 1] = o.lane; r[C.STATUS - 1] = o.status; r[C.TASK - 1] = safeCell_(o.task); r[C.PIC - 1] = safeCell_(o.pic);
    r[C.SUB - 1] = safeCell_(o.sub); r[C.DL - 1] = kbDlValue_(o.dl); r[C.NOTE - 1] = safeCell_(o.note); r[C.PRIO - 1] = o.prio; r[C.FLAG - 1] = o.flag;
    r[C.ORDER - 1] = sh.getLastRow(); r[C.BY - 1] = user; r[C.AT - 1] = now; r[C.ARCH - 1] = '';
    sh.appendRow(r);
    kbWriteLog_(user, id, 'Tạo mới', o.task);
    return { id: id, isNew: true, oldStatus: '', oldPic: '' };
  });
  o.id = res.id;
  try {
    if (res.oldStatus && res.oldStatus !== o.status) mlcOnStatus_(o, res.oldStatus, user, members);
    var newPics = kbPics_(o.pic).filter(function (p) { return kbPics_(res.oldPic).indexOf(p) < 0; });
    if (newPics.length) mlcOnAssign_(o, newPics, user, members);
  } catch (e) { console.warn('Mail sự kiện lỗi: ' + e); }
  return { ok: true, id: res.id, isNew: res.isNew };
}

/** kanban.move: kéo thả sang cột khác (hoặc đổi thứ tự trong cột). */
function kanbanMove_(s, b) {
  var id = String(b.id || ''), st = String(b.status || ''), order = Number(b.order);
  if (KB.STATUSES.indexOf(st) < 0) throw apiError_('Trạng thái không hợp lệ.', 'input');
  var members = kbMembers_(), user = kbActor_(s, members), C = KB.C;
  var res = kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), row = kbFindRow_(sh, id);
    if (row < 0) throw apiError_('Không tìm thấy thẻ ' + id + '.', 'input');
    var v = sh.getRange(row, 1, 1, KB.HEADERS.length).getValues()[0], old = String(v[C.STATUS - 1]);
    sh.getRange(row, C.STATUS).setValue(st);
    if (isFinite(order)) sh.getRange(row, C.ORDER).setValue(order);
    sh.getRange(row, C.BY, 1, 2).setValues([[user, new Date()]]);
    if (old !== st) kbWriteLog_(user, id, 'Chuyển trạng thái', old + ' -> ' + st);
    return { old: old, card: { id: id, task: String(v[C.TASK - 1]), pic: String(v[C.PIC - 1]), lane: String(v[C.LANE - 1]), status: st,
      dl: kbDateStr_(v[C.DL - 1]), prio: String(v[C.PRIO - 1]), flag: String(v[C.FLAG - 1]), note: String(v[C.NOTE - 1]) } };
  });
  if (res.old !== st) { try { mlcOnStatus_(res.card, res.old, user, members); } catch (e) { console.warn('Mail sự kiện lỗi: ' + e); } }
  return { ok: true };
}

function kanbanArchive_(s, b, on) {
  var id = String(b.id || ''), members = kbMembers_(), user = kbActor_(s, members);
  kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), row = kbFindRow_(sh, id);
    if (row < 0) throw apiError_('Không tìm thấy thẻ ' + id + '.', 'input');
    if (on) sh.getRange(row, KB.C.ARCH).setValue(new Date()); else sh.getRange(row, KB.C.ARCH).clearContent();
    sh.getRange(row, KB.C.BY, 1, 2).setValues([[user, new Date()]]);
    kbWriteLog_(user, id, on ? 'Lưu trữ' : 'Khôi phục', String(sh.getRange(row, KB.C.TASK).getValue()));
  });
  return { ok: true };
}

/** kanban.archived: danh sách thẻ đã lưu trữ (mới nhất trước), để khôi phục. */
function kanbanArchived_(s) {
  var who = kbWhoResolver_(kbMembers_());
  var list = kbReadCards_(who).filter(function (c) { return c.archived; })
    .sort(function (a, b) { return a.archivedAt < b.archivedAt ? 1 : -1; }).slice(0, 300)
    .map(function (c) { return { id: c.id, task: c.task, lane: c.lane, status: c.status, pic: c.pic, archivedAt: c.archivedAt }; });
  return { ok: true, items: list };
}

/** kanban.archiveDone: lưu trữ hàng loạt thẻ Done không động tới từ N ngày (mặc định 30). */
function kanbanArchiveDone_(s, b) {
  var n = Math.max(1, Number(b.days) || 30), limit = Date.now() - n * 86400e3;
  var members = kbMembers_(), user = kbActor_(s, members), C = KB.C, cnt = 0;
  kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), last = sh.getLastRow();
    if (last < 2) return;
    var vals = sh.getRange(2, 1, last - 1, KB.HEADERS.length).getValues(), now = new Date();
    vals.forEach(function (r, i) {
      if (!r[C.ID - 1] || String(r[C.ARCH - 1]).trim() || String(r[C.STATUS - 1]) !== 'Done') return;
      var at = r[C.AT - 1];
      if (at instanceof Date && at.getTime() > limit) return;
      sh.getRange(i + 2, C.ARCH).setValue(now);
      kbWriteLog_(user, String(r[C.ID - 1]), 'Lưu trữ hàng loạt', String(r[C.TASK - 1]));
      cnt++;
    });
  });
  return { ok: true, done: cnt };
}

function kanbanDelete_(s, b) {
  var id = String(b.id || ''), members = kbMembers_(), user = kbActor_(s, members);
  kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), row = kbFindRow_(sh, id);
    if (row < 0) throw apiError_('Không tìm thấy thẻ ' + id + '.', 'input');
    var task = String(sh.getRange(row, KB.C.TASK).getValue());
    sh.deleteRow(row);
    kbWriteLog_(user, id, 'Xoá', task);
  });
  return { ok: true };
}

/** kanban.history: nhật ký của một thẻ (mới nhất trước). */
function kanbanHistory_(s, b) {
  var id = String(b.id || ''), who = kbWhoResolver_(kbMembers_());
  var items = kbReadLog_(who, 0).filter(function (x) { return x.id === id; }).reverse().slice(0, 60)
    .map(function (x) { return { at: x.t.toISOString(), who: x.who, action: x.action, detail: x.detail }; });
  return { ok: true, items: items };
}

/* ---------------- Thảo luận (tab COMMENTS: ID, CardID, Thời gian, Người, Nội dung, Đã sửa) ---------------- */

function kbCmtSheet_() {
  var ss = kbSs_(), sh = ss.getSheetByName(KB.CMT);
  if (!sh) throw new Error('Sheet MARCOM BOARD thiếu tab ' + KB.CMT);
  return sh;
}

function kbCommentCounts_() {
  var sh = kbCmtSheet_(), last = sh.getLastRow(), out = {};
  if (last < 2) return out;
  sh.getRange(2, 2, last - 1, 1).getValues().forEach(function (r) { var k = String(r[0]); if (k) out[k] = (out[k] || 0) + 1; });
  return out;
}

function kanbanComments_(s, b) {
  var cardId = String(b.cardId || ''), members = kbMembers_(), me = kbActor_(s, members), admin = can_(s, 'kanban.admin');
  var sh = kbCmtSheet_(), last = sh.getLastRow(), items = [];
  if (last >= 2) sh.getRange(2, 1, last - 1, 6).getValues().forEach(function (r) {
    if (!r[0] || String(r[1]) !== cardId) return;
    var t = r[2], whoName = String(r[3]);
    var fresh = (t instanceof Date) && (Date.now() - t.getTime() < KB.CMT_SUA_PHUT * 60000);
    items.push({ id: String(r[0]), at: kbIso_(t), who: whoName, text: String(r[4]), edited: String(r[5] || '') === 'x',
      canEdit: fresh && whoName === me, canDelete: (fresh && whoName === me) || admin });
  });
  return { ok: true, me: me, items: items };
}

function kbCmtRow_(sh, cmtId) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(cmtId)) return i + 2;
  return -1;
}

function kanbanCommentAdd_(s, b) {
  var cardId = String(b.cardId || ''), t = String(b.text || '').trim();
  if (!cardId) throw apiError_('Thiếu mã thẻ.', 'input');
  if (!t) throw apiError_('Nội dung thảo luận đang trống.', 'input');
  if (t.length > 2000) throw apiError_('Nội dung quá dài (tối đa 2000 ký tự).', 'input');
  var members = kbMembers_(), me = kbActor_(s, members);
  var gop = kbLock_(function () {
    var sh = kbCmtSheet_(), last = sh.getLastRow(), max = 0, recent = false;
    if (last >= 2) {
      var rows = sh.getRange(2, 1, last - 1, 4).getValues();
      rows.forEach(function (r) { var n = parseInt(String(r[0]).replace('CM-', ''), 10); if (!isNaN(n) && n > max) max = n; });
      for (var i = rows.length - 1; i >= Math.max(0, rows.length - 40); i--) {
        var r = rows[i];
        if (String(r[1]) === cardId && String(r[3]) === me && r[2] instanceof Date && Date.now() - r[2].getTime() < KB.CMT_GOP_PHUT * 60000) { recent = true; break; }
      }
    }
    sh.appendRow(['CM-' + Utilities.formatString('%04d', max + 1), cardId, new Date(), me, safeCell_(t), '']);
    kbWriteLog_(me, cardId, 'Thảo luận', t.substring(0, 120));
    return recent;
  });
  if (!gop) { try { mlcOnComment_(cardId, me, t, members); } catch (e) { console.warn('Mail thảo luận lỗi: ' + e); } }
  return kanbanComments_(s, b);
}

function kanbanCommentEdit_(s, b) {
  var t = String(b.text || '').trim();
  if (!t) throw apiError_('Nội dung thảo luận đang trống.', 'input');
  if (t.length > 2000) throw apiError_('Nội dung quá dài (tối đa 2000 ký tự).', 'input');
  var me = kbActor_(s, kbMembers_()), sh = kbCmtSheet_();
  // Tìm dòng và ghi trong cùng một khóa: hai thao tác cùng lúc không làm lệch số dòng.
  var cardId = kbLock_(function () {
    var row = kbCmtRow_(sh, b.cmtId);
    if (row < 0) throw apiError_('Không tìm thấy thảo luận.', 'input');
    var v = sh.getRange(row, 1, 1, 6).getValues()[0];
    if (String(v[3]) !== me) throw apiError_('Chỉ người viết mới sửa được thảo luận của mình.', 'forbidden');
    if (!(v[2] instanceof Date) || Date.now() - v[2].getTime() > KB.CMT_SUA_PHUT * 60000)
      throw apiError_('Đã quá ' + KB.CMT_SUA_PHUT + ' phút, không sửa được nữa.', 'forbidden');
    sh.getRange(row, 5, 1, 2).setValues([[safeCell_(t), 'x']]);
    kbWriteLog_(me, String(v[1]), 'Sửa thảo luận', 'Cũ: ' + String(v[4]).substring(0, 100) + ' | Mới: ' + t.substring(0, 100));
    return String(v[1]);
  });
  return kanbanComments_(s, { cardId: cardId });
}

function kanbanCommentDelete_(s, b) {
  var me = kbActor_(s, kbMembers_()), sh = kbCmtSheet_();
  // Tìm dòng và xóa trong cùng một khóa: hai thao tác cùng lúc không xóa nhầm dòng.
  // Quyền giữ nguyên như cũ (s.role === 'admin'); xem báo cáo audit mục quyền xóa thảo luận.
  var cardId = kbLock_(function () {
    var row = kbCmtRow_(sh, b.cmtId);
    if (row < 0) return null;
    var v = sh.getRange(row, 1, 1, 6).getValues()[0];
    var fresh = (v[2] instanceof Date) && (Date.now() - v[2].getTime() <= KB.CMT_SUA_PHUT * 60000);
    if (s.role !== 'admin' && !(String(v[3]) === me && fresh))
      throw apiError_(String(v[3]) === me ? 'Đã quá ' + KB.CMT_SUA_PHUT + ' phút, chỉ Admin mới xóa được.' : 'Chỉ người viết hoặc Admin mới xóa được thảo luận này.', 'forbidden');
    sh.deleteRow(row);
    kbWriteLog_(me, String(v[1]), 'Xoá thảo luận', String(v[4]).substring(0, 120));
    return String(v[1]);
  });
  return cardId === null ? kanbanComments_(s, b) : kanbanComments_(s, { cardId: cardId });
}

/* Đường vào từ Code.gs (route_) */
/** Lưu trữ, khôi phục, xóa thẻ: chỉ người có mức Quản lý ở Bảng việc (anh Hiệp chốt 15/12/2026). */
function kbOwner_(s) {
  if (!can_(s, 'kanban.admin')) throw apiError_('Chỉ người có quyền Quản lý Bảng việc mới lưu trữ, khôi phục hoặc xóa thẻ.', 'forbidden');
}

function kanbanRoute_(action, s, b) {
  switch (action) {
    case 'kanban.board': return kanbanBoard_(s);
    case 'kanban.save': requirePerm_(s, 'kanban.edit'); return kanbanSave_(s, b);
    case 'kanban.move': requirePerm_(s, 'kanban.edit'); return kanbanMove_(s, b);
    case 'kanban.history': return kanbanHistory_(s, b);
    case 'kanban.comments': return kanbanComments_(s, b);
    case 'kanban.comment.add': requirePerm_(s, 'kanban.edit'); return kanbanCommentAdd_(s, b);
    case 'kanban.comment.edit': requirePerm_(s, 'kanban.edit'); return kanbanCommentEdit_(s, b);
    case 'kanban.comment.delete': requirePerm_(s, 'kanban.edit'); return kanbanCommentDelete_(s, b);
    case 'kanban.archive': kbOwner_(s); return kanbanArchive_(s, b, true);
    case 'kanban.unarchive': kbOwner_(s); return kanbanArchive_(s, b, false);
    case 'kanban.archived': return kanbanArchived_(s);   // ai vào được Bảng việc cũng xem được (như board cũ)
    case 'kanban.archiveDone': kbOwner_(s); return kanbanArchiveDone_(s, b);
    case 'kanban.delete': kbOwner_(s); return kanbanDelete_(s, b);
    case 'kanban.mlc.preview': requirePerm_(s, 'kanban.admin'); return mlcPreview_(s);
    case 'kanban.mlc.send': requireSuper_(s); return mlcSendNow_(s);
    case 'kanban.mlc.mode': requireSuper_(s); return mlcSetMode_(s, b);
    case 'kanban.mlc.install': requireSuper_(s); return mlcInstall_(s, b);
  }
  throw apiError_('Thao tác không hợp lệ: ' + action, 'input');
}
