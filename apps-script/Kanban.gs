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
 * Từ 2.10.0 (nâng cấp Bảng việc 26/12/2026):
 *  - kanban.board nhớ đệm phần dùng chung, trang hỏi lại bằng mã bản (v): không đổi gì thì trả lời ngay, không đọc Sheet.
 *  - kanban.save, kanban.move nhận bản gốc (base, from): hai người sửa hai mục khác nhau thì gộp, sửa trùng một mục thì báo
 *    trùng (conflict), không ghi đè âm thầm.
 *  - Mỗi thao tác có mã riêng (cid): trang gửi lại khi rớt mạng cũng không tạo trùng thẻ, không gửi trùng mail.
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
  MAIL_CHO_GIAY: 60,  // mail Review, Done chờ chừng này giây; chuyển lại trong lúc chờ thì không gửi
  NHO_GIAY: 90,       // nhớ đệm bảng: sửa thẳng trong Sheet thì sau tối đa chừng này giây trang mới thấy (bấm Tải lại thấy ngay)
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
  var sh = kbSheet_(KB.BOARD), last = sh.getLastRow();
  if (last < 2) return [];
  var out = [];
  sh.getRange(2, 1, last - 1, KB.HEADERS.length).getValues().forEach(function (r, i) {
    if (!String(r[KB.C.ID - 1] || '').trim()) return;
    var c = kbCardOf_(r, who);
    c.row = i + 2;
    out.push(c);
  });
  return out;
}

/** LOG: [{t: Date, who: tên, id, action, detail}]. LOG chỉ ghi nối đuôi theo thời gian, nên có sinceMs thì đọc từ cuối lên, đủ là dừng. */
function kbReadLog_(who, sinceMs) {
  var sh = kbSheet_(KB.LOG), end = sh.getLastRow(), rows = [], KHOI = 1000;
  while (end >= 2) {
    var start = sinceMs ? Math.max(2, end - KHOI + 1) : 2;
    var vals = sh.getRange(start, 1, end - start + 1, 5).getValues(), t0 = vals[0][0];
    rows = vals.concat(rows);
    if (t0 instanceof Date && sinceMs && t0.getTime() < sinceMs) break;
    end = start - 1;
  }
  var out = [];
  rows.forEach(function (r) {
    var t = r[0] instanceof Date ? r[0] : null;
    if (!t || (sinceMs && t.getTime() < sinceMs)) return;
    out.push({ t: t, who: who(r[1]), id: String(r[2] || ''), action: String(r[3] || ''), detail: String(r[4] || '') });
  });
  return out;
}

function kbWriteLog_(user, id, action, detail) {
  kbSheet_(KB.LOG).appendRow(kbLogRow_(user, id, action, detail));
}
function kbLogRow_(user, id, action, detail) {
  return [new Date(), safeCell_(String(user)), id, action, safeCell_(String(detail || '').substring(0, 500))];
}
/** Ghi nhiều dòng nhật ký một lần. */
function kbWriteLogs_(rows) {
  if (!rows.length) return;
  var sh = kbSheet_(KB.LOG), at = sh.getLastRow() + 1;
  ensureRows_(sh, at + rows.length - 1);
  sh.getRange(at, 1, rows.length, 5).setValues(rows);
}

function kbFindRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, KB.C.ID, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === String(id)) return i + 2;
  return -1;
}

/** Mã thẻ mới: luôn tăng, không lấy lại mã của thẻ đã xóa (lấy lại thì thẻ mới dính thảo luận và nhật ký của thẻ cũ). */
function kbNextId_(sh) {
  var last = sh.getLastRow(), max = 0, num = function (v) { var m = String(v).match(/^MC-(\d+)$/); return m ? +m[1] : 0; };
  if (last >= 2) sh.getRange(2, KB.C.ID, last - 1, 1).getValues().forEach(function (r) { max = Math.max(max, num(r[0])); });
  var props = PropertiesService.getScriptProperties(), seen = parseInt(props.getProperty('KB_MA_CUOI'), 10);
  if (isNaN(seen)) { // lần đầu: dò cả LOG để biết mã lớn nhất từng dùng
    seen = 0;
    var lg = kbSheet_(KB.LOG), n = lg.getLastRow();
    if (n >= 2) lg.getRange(2, 3, n - 1, 1).getValues().forEach(function (r) { seen = Math.max(seen, num(r[0])); });
  }
  var next = Math.max(max, seen) + 1;
  props.setProperty('KB_MA_CUOI', String(next));
  return 'MC-' + Utilities.formatString('%03d', next);
}

/** Mọi lượt ghi đi qua khóa này. Đẩy hẳn xuống Sheet rồi mới nhả khóa, để người kế tiếp đọc được bản vừa ghi. */
function kbLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw apiError_('Hệ thống đang bận, vui lòng thử lại sau vài giây.', 'busy');
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { kbBump_(); lock.releaseLock(); }
}

/* ---------------- Nhớ đệm bảng ----------------
 * Mỗi lượt ghi đổi "thế hệ" (gen). Bản nhớ ghi theo gen, nên bản đọc dở trước lúc ghi không bao giờ được dùng lại. */
function kbGen_() {
  var c = CacheService.getScriptCache(), g = c.get('kb_gen');
  if (!g) { g = kbNewGen_(); c.put('kb_gen', g, 21600); }
  return g;
}
function kbNewGen_() { return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
function kbBump_() { try { CacheService.getScriptCache().put('kb_gen', kbNewGen_(), 21600); } catch (e) { } }
function kbCacheGet_(gen) {
  try {
    var z = CacheService.getScriptCache().get('kb_bang_' + gen);
    if (!z) return null;
    return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(z), 'application/x-gzip')).getDataAsString('UTF-8'));
  } catch (e) { return null; }
}
function kbCachePut_(gen, obj) {
  try {
    var z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'application/json')).getBytes());
    if (z.length < 95000) CacheService.getScriptCache().put('kb_bang_' + gen, z, KB.NHO_GIAY);
  } catch (e) { /* không nhớ được thì lần sau đọc lại Sheet */ }
}

/** Mã thao tác do trang sinh ra. Gửi lại cùng mã (rớt mạng, quá giờ) thì trả lại kết quả cũ, không ghi lần hai. */
function kbCid_(b) { var c = String(b.cid || ''); return /^[\w-]{8,64}$/.test(c) ? 'kb_op_' + c : ''; }
function kbSeen_(key) {
  if (!key) return null;
  try { return JSON.parse(CacheService.getScriptCache().get(key) || 'null'); } catch (e) { return null; }
}
/** Chỉ đánh dấu "đã làm" sau khi Sheet nhận xong: ghi hỏng thì lần gửi lại phải được ghi thật. */
function kbMark_(key, val) { if (key) { SpreadsheetApp.flush(); try { CacheService.getScriptCache().put(key, JSON.stringify(val), 21600); } catch (e) { } } }

/* ---------------- API ---------------- */

/** Phần của bảng giống nhau với mọi người. mem: tên và cờ system để nhận ra người đang dùng key (không có email). */
function kbBuildBoard_() {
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
  var pub = {
    cards: cards, archivedCount: all.length - cards.length,
    members: members.filter(function (m) { return !m.system; }).map(function (m) { return { name: m.name, title: kbTitle_(m.name), role: m.role }; }),
    lanes: KB.LANES, statuses: KB.STATUSES, priorities: KB.PRIOS, flags: KB.FLAGS,
    people: sig.people, totals: sig.totals,
    mlc: { mode: meta.mlc_mode || 'test', last: meta.mlc_last || '', trigger: mlcHasTrigger_() }
  };
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(pub), Utilities.Charset.UTF_8);
  return { v: Utilities.base64EncodeWebSafe(h).substring(0, 16), pub: pub, at: new Date().toISOString(),
    mem: members.map(function (m) { return { name: m.name, system: m.system }; }) };
}

/** kanban.board: thẻ đang mở + Done chưa lưu trữ, thành viên (không có email), tâm trạng Ma Lôm Côm từng thẻ.
 *  b.v: mã bản trang đang có, trùng thì chỉ trả { same: true }. b.fresh: bỏ bản nhớ, đọc thẳng Sheet (nút Tải lại). */
function kanbanBoard_(s, b) {
  b = b || {};
  var gen = kbGen_(), d = b.fresh ? null : kbCacheGet_(gen);
  if (!d) { d = kbBuildBoard_(); kbCachePut_(gen, d); }
  var admin = can_(s, 'kanban.admin'), me = kbMe_(s, d.mem);
  var v = d.v + (admin ? 'A' : '') + (can_(s, 'kanban.edit') ? 'E' : '') + (isSuper_(s) ? 'S' : '') + '.' + kbNorm_(me);
  if (b.v && String(b.v) === v) return { ok: true, same: true, v: v, generatedAt: d.at };
  var out = { ok: true, v: v, user: publicUser_(s), me: me, isAdmin: admin, isOwner: admin, isSuper: isSuper_(s), canEdit: can_(s, 'kanban.edit'),
    generatedAt: d.at };
  Object.keys(d.pub).forEach(function (k) { out[k] = d.pub[k]; });
  return out;
}

/** Một dòng BOARD về đúng dạng thẻ mà trang đang dùng. */
function kbCardOf_(r, who) {
  var C = KB.C;
  return {
    id: String(r[C.ID - 1] || '').trim(), lane: String(r[C.LANE - 1] || ''), status: String(r[C.STATUS - 1] || ''),
    task: String(r[C.TASK - 1] || ''), pic: String(r[C.PIC - 1] || ''), sub: String(r[C.SUB - 1] || ''),
    dl: kbDateStr_(r[C.DL - 1]), note: String(r[C.NOTE - 1] || ''), prio: String(r[C.PRIO - 1] || ''),
    flag: String(r[C.FLAG - 1] || ''), order: Number(r[C.ORDER - 1]) || 0,
    by: who ? who(r[C.BY - 1]) : String(r[C.BY - 1] || ''), at: kbIso_(r[C.AT - 1]),
    archived: !!String(r[C.ARCH - 1] || '').trim(), archivedAt: kbIso_(r[C.ARCH - 1])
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

/* Các mục của thẻ, dùng khi so bản gốc, bản sửa và bản đang có trên Sheet. */
var KB_MUC = ['task', 'pic', 'lane', 'status', 'prio', 'flag', 'dl', 'sub', 'note'];
function kbChuan_(f, v) {
  if (f === 'pic') return kbPics_(v).join(', ');
  if (f === 'dl') return kbDateStr_(v);
  if (f === 'task') return String(v || '').replace(/\s+/g, ' ').trim();
  return String(v || '').replace(/\r/g, '').trim();
}
/** Gộp 3 bên: mục người dùng không đụng tới thì giữ theo Sheet; mục cả hai bên cùng sửa khác nhau thì là trùng. */
function kbGop_(o, base, cur) {
  var clash = [], card = { id: o.id };
  KB_MUC.forEach(function (f) {
    var mine = kbChuan_(f, o[f]), was = kbChuan_(f, base[f]), now = kbChuan_(f, cur[f]);
    if (mine === was) { card[f] = now; return; }
    card[f] = mine;
    if (now !== was && now !== mine) clash.push(f);
  });
  return { card: card, clash: clash };
}

/** kanban.save: tạo mới (không có id) hoặc sửa thẻ. b.base: thẻ lúc người dùng mở ra; b.cid: mã thao tác.
 *  Trả về { conflict: true, fields, card } nếu có mục người khác vừa sửa khác đi, khi đó chưa ghi gì. */
function kanbanSave_(s, b) {
  var o = kbCleanCard_(b.card || {}), base = b.base && typeof b.base === 'object' ? b.base : null, cid = kbCid_(b);
  var members = kbMembers_(), who = kbWhoResolver_(members), user = kbActor_(s, members), C = KB.C, W = KB.HEADERS.length;
  var res = kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), now = new Date(), done = kbSeen_(cid), row, r;
    if (done) {
      row = kbFindRow_(sh, done.id);
      return { id: done.id, isNew: done.isNew, repeat: true, card: row > 0 ? kbCardOf_(sh.getRange(row, 1, 1, W).getValues()[0], who) : null };
    }
    if (o.id) {
      row = kbFindRow_(sh, o.id);
      if (row < 0) throw apiError_('Không tìm thấy thẻ ' + o.id + '. Có thể đã bị xóa.', 'input');
      r = sh.getRange(row, 1, 1, W).getValues()[0];
      var oldStatus = String(r[C.STATUS - 1]), oldPic = String(r[C.PIC - 1]);
      if (base) {
        var cur = kbCardOf_(r, who), g = kbGop_(o, base, cur);
        if (g.clash.length) return { conflict: true, fields: g.clash, card: cur };
        g.card.id = o.id;
        KB_MUC.forEach(function (f) { o[f] = g.card[f]; });
      }
      var vals = [o.lane, o.status, safeCell_(o.task), safeCell_(o.pic), safeCell_(o.sub), kbDlValue_(o.dl), safeCell_(o.note), o.prio, o.flag];
      sh.getRange(row, C.LANE, 1, 9).setValues([vals]);
      sh.getRange(row, C.BY, 1, 2).setValues([[user, now]]);
      var logs = [kbLogRow_(user, o.id, 'Cập nhật', o.task)];
      if (oldStatus !== o.status) logs.push(kbLogRow_(user, o.id, 'Chuyển trạng thái', oldStatus + ' -> ' + o.status));
      kbWriteLogs_(logs);
      kbMark_(cid, { id: o.id, isNew: false });
      return { id: o.id, isNew: false, oldStatus: oldStatus, oldPic: oldPic, card: kbCardGhi_(o, Number(r[C.ORDER - 1]) || 0, user, now) };
    }
    var id = kbNextId_(sh), order = sh.getLastRow();
    r = [];
    r[C.ID - 1] = id; r[C.LANE - 1] = o.lane; r[C.STATUS - 1] = o.status; r[C.TASK - 1] = safeCell_(o.task); r[C.PIC - 1] = safeCell_(o.pic);
    r[C.SUB - 1] = safeCell_(o.sub); r[C.DL - 1] = kbDlValue_(o.dl); r[C.NOTE - 1] = safeCell_(o.note); r[C.PRIO - 1] = o.prio; r[C.FLAG - 1] = o.flag;
    r[C.ORDER - 1] = order; r[C.BY - 1] = user; r[C.AT - 1] = now; r[C.ARCH - 1] = '';
    sh.appendRow(r);
    kbWriteLog_(user, id, 'Tạo mới', o.task);
    kbMark_(cid, { id: id, isNew: true });
    o.id = id;
    return { id: id, isNew: true, oldStatus: '', oldPic: '', card: kbCardGhi_(o, order, user, now) };
  });
  if (res.conflict) return { ok: true, conflict: true, fields: res.fields, card: res.card };
  if (!res.repeat) {
    try {
      if (res.oldStatus && res.oldStatus !== o.status) kbMailSau_(o, res.oldStatus, user, members);
      var newPics = kbPics_(o.pic).filter(function (p) { return kbPics_(res.oldPic).indexOf(p) < 0; });
      if (newPics.length) mlcOnAssign_(o, newPics, user, members);
    } catch (e) { console.warn('Mail sự kiện lỗi: ' + e); }
  }
  return { ok: true, id: res.id, isNew: res.isNew, card: res.card };
}
/** Thẻ vừa ghi, trả về để trang dùng luôn mà không phải tải lại cả bảng. */
function kbCardGhi_(o, order, user, now) {
  var c = { id: o.id, order: order, by: user, at: now.toISOString(), archived: false };
  KB_MUC.forEach(function (f) { c[f] = o[f]; });
  return c;
}

/** kanban.move: kéo thả sang cột khác (hoặc đổi thứ tự trong cột). b.from: cột mà người kéo đang nhìn thấy. */
function kanbanMove_(s, b) {
  var id = String(b.id || ''), st = String(b.status || ''), order = Number(b.order), cid = kbCid_(b);
  if (KB.STATUSES.indexOf(st) < 0) throw apiError_('Trạng thái không hợp lệ.', 'input');
  var members = kbMembers_(), who = kbWhoResolver_(members), user = kbActor_(s, members), C = KB.C;
  var res = kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), row = kbFindRow_(sh, id), now = new Date();
    if (row < 0) throw apiError_('Không tìm thấy thẻ ' + id + '.', 'input');
    var card = kbCardOf_(sh.getRange(row, 1, 1, KB.HEADERS.length).getValues()[0], who), old = card.status;
    if (kbSeen_(cid)) return { old: old, card: card, repeat: true };
    if (b.from && old !== String(b.from) && old !== st) return { conflict: true, card: card };
    sh.getRange(row, C.STATUS).setValue(st);
    if (b.order !== undefined && b.order !== null && isFinite(order)) { sh.getRange(row, C.ORDER).setValue(order); card.order = order; }
    sh.getRange(row, C.BY, 1, 2).setValues([[user, now]]);
    if (old !== st) kbWriteLog_(user, id, 'Chuyển trạng thái', old + ' -> ' + st);
    card.status = st; card.by = user; card.at = now.toISOString();
    kbMark_(cid, { id: id });
    return { old: old, card: card };
  });
  if (res.conflict) return { ok: true, conflict: true, fields: ['status'], card: res.card };
  if (!res.repeat && res.old !== st) { try { kbMailSau_(res.card, res.old, user, members); } catch (e) { console.warn('Mail sự kiện lỗi: ' + e); } }
  return { ok: true, card: res.card };
}

/* ---------------- Mail Review, Done chờ một lát ----------------
 * Chuyển cột xong không gửi ngay mà xếp vào hàng chờ (Script property KB_MAIL_CHO, theo mã thẻ), hẹn một trigger chạy sau
 * KB.MAIL_CHO_GIAY giây. Trong lúc chờ mà thẻ quay về cột cũ, hoặc rời Review / Done, thì mail tự hủy. Chuyển tiếp
 * (Review rồi Done) thì chỉ gửi mail của cột cuối. Không hẹn được trigger thì gửi ngay như trước, không để mất mail.
 * Mail giao việc và thảo luận vẫn gửi ngay. */
function kbHangCho_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('KB_MAIL_CHO') || '{}') || {}; } catch (e) { return {}; } }
function kbHangChoGhi_(q) {
  var p = PropertiesService.getScriptProperties();
  if (Object.keys(q).length) p.setProperty('KB_MAIL_CHO', JSON.stringify(q)); else p.deleteProperty('KB_MAIL_CHO');
}
/** Khóa riêng cho hàng chờ, không đụng dữ liệu bảng nên không xóa bản nhớ của bảng. */
function kbKhoaMail_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw apiError_('Hệ thống đang bận.', 'busy');
  try { return fn(); } finally { lock.releaseLock(); }
}
function kbHenMail_(giay) {
  ScriptApp.newTrigger('kbGuiMailCho').timeBased().after(Math.max(giay, 1) * 1000).create();
  PropertiesService.getScriptProperties().setProperty('KB_MAIL_HEN', String(Date.now()));
}
function kbMailSau_(card, old, user, members) {
  var st = card.status, can = st === 'Review' || st === 'Done', ngay = false;
  try {
    kbKhoaMail_(function () {
      var q = kbHangCho_(), x = q[card.id], from = x ? x.f : old;
      if (!x && !can) return;
      if (!can || st === from) { delete q[card.id]; kbHangChoGhi_(q); return; }
      q[card.id] = { f: from, s: st, u: user, t: Date.now() };
      kbHangChoGhi_(q);
      // đã có trigger đang chờ thì dùng chung; hẹn quá 10 phút chưa chạy coi như mất, hẹn lại
      var hen = Number(PropertiesService.getScriptProperties().getProperty('KB_MAIL_HEN')) || 0;
      if (Date.now() - hen < 600000) return;
      try { kbHenMail_(KB.MAIL_CHO_GIAY); }
      catch (e) { console.warn('Không hẹn được mail chờ, gửi ngay: ' + e); delete q[card.id]; kbHangChoGhi_(q); ngay = true; }
    });
  } catch (e) { console.warn('Hàng chờ mail lỗi, gửi ngay: ' + e); ngay = can; }
  if (ngay) mlcOnStatus_(card, old, user, members);
}
/** Trigger tự gọi: gửi các mail đã chờ đủ lâu, còn lại thì hẹn tiếp. Không cần chạy tay. */
function kbGuiMailCho() {
  var gui = [];
  try {
    kbKhoaMail_(function () {
      ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'kbGuiMailCho') ScriptApp.deleteTrigger(t); });
      var p = PropertiesService.getScriptProperties(), q = kbHangCho_(), now = Date.now(), som = 0;
      Object.keys(q).forEach(function (id) {
        var tuoi = (now - q[id].t) / 1000;
        if (tuoi >= KB.MAIL_CHO_GIAY - 5) { if (tuoi < 259200) gui.push({ id: id, x: q[id] }); delete q[id]; }
        else som = Math.max(som, KB.MAIL_CHO_GIAY - tuoi);
      });
      kbHangChoGhi_(q);
      p.deleteProperty('KB_MAIL_HEN');
      if (som) kbHenMail_(som);
    });
  } catch (e) { console.warn('Gửi mail chờ lỗi: ' + e); if (e.code === 'busy') kbHenMail_(KB.MAIL_CHO_GIAY); }
  if (!gui.length) return;
  var members = kbMembers_(), who = kbWhoResolver_(members), sh = kbSheet_(KB.BOARD);
  gui.forEach(function (g) {
    try {
      var row = kbFindRow_(sh, g.id);
      if (row < 0) return;
      var card = kbCardOf_(sh.getRange(row, 1, 1, KB.HEADERS.length).getValues()[0], who);
      if (card.status === g.x.s) mlcOnStatus_(card, g.x.f, g.x.u, members); // thẻ đã sang cột khác (sửa tay trong Sheet) thì thôi
    } catch (e) { console.warn('Mail sự kiện lỗi (' + g.id + '): ' + e); }
  });
}

function kanbanArchive_(s, b, on) {
  var id = String(b.id || ''), members = kbMembers_(), user = kbActor_(s, members), C = KB.C, now = new Date();
  kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), row = kbFindRow_(sh, id);
    if (row < 0) throw apiError_('Không tìm thấy thẻ ' + id + '.', 'input');
    var r = sh.getRange(row, 1, 1, KB.HEADERS.length).getValues()[0];
    if (!!String(r[C.ARCH - 1] || '').trim() === on) return; // đã đúng trạng thái (gửi lại, hoặc người khác vừa làm)
    if (on) sh.getRange(row, C.ARCH).setValue(now); else sh.getRange(row, C.ARCH).clearContent();
    sh.getRange(row, C.BY, 1, 2).setValues([[user, now]]);
    kbWriteLog_(user, id, on ? 'Lưu trữ' : 'Khôi phục', String(r[C.TASK - 1]));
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
    var vals = sh.getRange(2, 1, last - 1, KB.HEADERS.length).getValues(), now = new Date(), cells = [], logs = [];
    vals.forEach(function (r, i) {
      if (!r[C.ID - 1] || String(r[C.ARCH - 1]).trim() || String(r[C.STATUS - 1]) !== 'Done') return;
      var at = r[C.AT - 1];
      if (at instanceof Date && at.getTime() > limit) return;
      cells.push('N' + (i + 2)); // cột Archived
      logs.push(kbLogRow_(user, String(r[C.ID - 1]), 'Lưu trữ hàng loạt', String(r[C.TASK - 1])));
      cnt++;
    });
    if (!cnt) return;
    sh.getRangeList(cells).setValue(now); // ghi một lượt, không ghi từng thẻ
    kbWriteLogs_(logs);
  });
  return { ok: true, done: cnt };
}

function kanbanDelete_(s, b) {
  var id = String(b.id || ''), members = kbMembers_(), user = kbActor_(s, members);
  kbLock_(function () {
    var sh = kbSheet_(KB.BOARD), row = kbFindRow_(sh, id);
    if (row < 0 && kbSeen_(kbCid_(b))) return;
    if (row < 0) throw apiError_('Không tìm thấy thẻ ' + id + '.', 'input');
    var task = String(sh.getRange(row, KB.C.TASK).getValue());
    sh.deleteRow(row);
    kbWriteLog_(user, id, 'Xoá', task);
    kbMark_(kbCid_(b), { id: id });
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
  var cid = kbCid_(b);
  var gop = kbLock_(function () {
    if (kbSeen_(cid)) return true; // gửi lại cùng một thảo luận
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
    kbMark_(cid, { id: cardId });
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
  // Người viết xóa trong 15 phút đầu; người có quyền Quản lý Bảng việc xóa được mọi lúc (anh Hiệp chốt 26/12/2026).
  var cardId = kbLock_(function () {
    var row = kbCmtRow_(sh, b.cmtId);
    if (row < 0) return null;
    var v = sh.getRange(row, 1, 1, 6).getValues()[0];
    var fresh = (v[2] instanceof Date) && (Date.now() - v[2].getTime() <= KB.CMT_SUA_PHUT * 60000);
    if (!can_(s, 'kanban.admin') && !(String(v[3]) === me && fresh))
      throw apiError_(String(v[3]) === me ? 'Đã quá ' + KB.CMT_SUA_PHUT + ' phút, chỉ người Quản lý Bảng việc mới xóa được.' : 'Chỉ người viết hoặc người Quản lý Bảng việc mới xóa được thảo luận này.', 'forbidden');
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

/** Đổi chế độ, lịch Ma Lôm Côm xong thì bỏ bản nhớ của bảng. */
function kbSau_(r) { kbBump_(); return r; }

function kanbanRoute_(action, s, b) {
  switch (action) {
    case 'kanban.board': return kanbanBoard_(s, b);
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
    case 'kanban.mlc.mode': requireSuper_(s); return kbSau_(mlcSetMode_(s, b));
    case 'kanban.mlc.install': requireSuper_(s); return kbSau_(mlcInstall_(s, b));
  }
  throw apiError_('Thao tác không hợp lệ: ' + action, 'input');
}
