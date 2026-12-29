/* =========================================================================
 * Ma Loa – duyệt bài qua chat riêng với bot Zalo (29/12/2026)
 *
 * Bài vào "Chờ duyệt"  →  bot nhắn đủ các bản kèm mã 4 số cho người duyệt đã nối Zalo
 *   →  người duyệt trả lời "ok 4821" hoặc "trả 4821 lý do"  →  Ma Loa duyệt, xếp giờ như bấm trên trang.
 *
 * Ai duyệt được: tài khoản Zalo phải nối bằng mã 6 số lấy ở trang Ma Loa (mã dùng một lần, sống 10 phút), và key
 * của người đó còn quyền Quản lý ở đúng lúc trả lời. Khóa key hoặc hạ quyền thì tin Zalo hết hiệu lực ngay.
 * Mã 4 số gắn với đúng bản đã gửi: bài sửa sau khi gửi thì mã cũ không duyệt được, bot gửi bản mới kèm mã mới.
 * Bot chỉ nghe chat riêng, không nghe trong nhóm.
 *
 * Nhận tin bằng webhook: Zalo gọi thẳng địa chỉ /exec kèm khóa bí mật trên địa chỉ (?zalo=...), vì Apps Script không đọc
 * được header. Không dùng getUpdates: Zalo không giữ tin gửi lúc không có ai đang hỏi, hỏi mỗi phút là mất tin (29/12/2026).
 * Apps Script chạy xong doPost rồi mới trả 302, Zalo không đi theo 302 nên có thể báo webhook lỗi và gửi lại; tin trùng
 * bị chặn theo message_id. Lịch mỗi phút (dbZalo) chỉ để gửi bài mới chờ duyệt, gửi xong thì tự tắt.
 *
 * Bật: dán token vào Script property DB_ZALO_TOKEN. Tắt: xóa property đó.
 * ========================================================================= */

var DBZ = {
  P_TOKEN: 'DB_ZALO_TOKEN',
  P_NGUOI: 'DB_ZALO_NGUOI',     // JSON { id Zalo: { kid, ten } }
  P_BAI: 'DB_ZALO_BAI',         // JSON [{ ma, id, rev, cho, gui, lan, luc }], bài gần nhất ở cuối
  P_LICH: 'DB_ZALO_LICH',       // '1' khi lịch mỗi phút đang bật
  P_KHOA: 'DB_ZALO_KHOA',       // khóa bí mật trên địa chỉ webhook, máy tự tạo
  URL: 'https://bot-api.zaloplatforms.com/bot',
  TRANG: 'https://shs-marcom.github.io/shs-marketing-dashboard/dangbai.html',
  DAI: 1900,                    // Zalo nhận tối đa 2.000 ký tự một tin
  NHO: 60                       // số mã giữ lại để trả lời "bài này đã xử lý"
};
var DBZ_HD = 'Cách trả lời:\n• ok 4821: duyệt bài mã 4821\n• trả 4821 lý do: gửi lại người nhập\n• ds: xem các bài đang chờ';

function dbzNguoi_() { return dbJson_(dbProp_(DBZ.P_NGUOI), {}); }
function dbzBai_() { return dbJson_(dbProp_(DBZ.P_BAI), []); }
function dbzGhi_(k, v) { maXoProps_().setProperty(k, JSON.stringify(v)); }
function dbzCoBot_() { return !!dbProp_(DBZ.P_TOKEN).trim(); }
function dbzBat_() { return dbzCoBot_() && Object.keys(dbzNguoi_()).length > 0; }

/* ---------------- Gọi Zalo ---------------- */

/** Token nằm trong địa chỉ, nên lỗi mạng không bao giờ được chép nguyên văn. */
function dbzGoi_(viec, p) {
  var res, j = null;
  try { res = UrlFetchApp.fetch(DBZ.URL + dbProp_(DBZ.P_TOKEN).trim() + '/' + viec, { method: 'post', contentType: 'application/json', payload: JSON.stringify(p || {}), muteHttpExceptions: true, followRedirects: false }); }
  catch (e) { throw dbLoi_('Zalo: mất kết nối (' + viec + ').', false); }
  try { j = JSON.parse(res.getContentText()); } catch (e) { j = null; }
  if (j && j.ok) return j.result;
  var ma = j && j.error_code || res.getResponseCode();
  throw dbLoi_('Zalo báo lỗi ' + ma + ' (' + viec + '): ' + (+ma === 401 || +ma === 404 ? 'token không đúng hoặc đã đổi' : +ma === 429 ? 'hết lượt tin của tháng' : dbSach_(j && j.description || 'không rõ lý do')) + '.', true);
}
function dbzNhan_(id, chu) { dbzCat_(chu).forEach(function (t) { dbzGoi_('sendMessage', { chat_id: id, text: t }); }); }
/** Cắt tin dài theo dòng; một dòng quá dài thì cắt ngang. */
function dbzCat_(t) {
  var o = [], b = '';
  String(t).split('\n').forEach(function (d) {
    while (d.length > DBZ.DAI) { if (b) { o.push(b); b = ''; } o.push(d.slice(0, DBZ.DAI)); d = d.slice(DBZ.DAI); }
    if (b && b.length + d.length + 1 > DBZ.DAI) { o.push(b); b = d; } else b = b ? b + '\n' + d : d;
  });
  if (b.trim()) o.push(b);
  return o;
}

/* ---------------- Bài chờ duyệt ---------------- */

/** Gọi mỗi khi ghi tab Bài: bài mới chờ duyệt thì cấp mã, bài hết chờ hoặc đã sửa thì mã cũ hết hiệu lực. */
function dbzDanhDau_(bai) {
  if (!dbzBat_()) return;
  var ds = dbzBai_(), cu = JSON.stringify(ds), cho = {};
  bai.forEach(function (x) { if (x.status === DB_ST.CHO) cho[x.id] = String(x.rev); });
  ds.forEach(function (d) { if (d.cho && cho[d.id] !== d.rev) d.cho = 0; });
  Object.keys(cho).forEach(function (id) {
    if (ds.some(function (d) { return d.cho && d.id === id; })) return;
    ds.push({ ma: dbzMa_(ds), id: id, rev: cho[id], cho: 1, gui: 0, lan: 0, luc: '' });
  });
  var bo = ds.length - DBZ.NHO; ds = ds.filter(function (d) { return d.cho || bo-- <= 0; });
  if (JSON.stringify(ds) !== cu) dbzGhi_(DBZ.P_BAI, ds);
  if (dbzConGui_(ds)) dbzLich_(true);
}
function dbzMa_(ds) {
  for (var i = 0; i < 200; i++) { var m = String(1000 + Math.floor(Math.random() * 9000)); if (!ds.some(function (d) { return d.ma === m; })) return m; }
  throw apiError_('Không cấp được mã bài.', 'error');
}

/** Lịch mỗi phút chỉ bật khi cần, để không tốn thời gian chạy cả ngày. */
function dbzLich_(bat) {
  if ((dbProp_(DBZ.P_LICH) === '1') === !!bat) return;
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dbZalo') ScriptApp.deleteTrigger(t); });
  if (bat) { ScriptApp.newTrigger('dbZalo').timeBased().everyMinutes(1).create(); maXoProps_().setProperty(DBZ.P_LICH, '1'); }
  else maXoProps_().deleteProperty(DBZ.P_LICH);
}

function dbzConGui_(ds) { return ds.some(function (d) { return d.cho && !d.gui && d.lan < 3; }); }

/** Lịch gọi: gửi bài mới chờ duyệt, hết bài thì tự tắt. dbQuet cũng gọi 15 phút một lần, phòng khi lịch này hỏng. */
function dbZalo() {
  var c = CacheService.getScriptCache();
  if (c.get('dbz_chay')) return; c.put('dbz_chay', '1', 100);
  try { if (dbzBat_()) dbzGui_(); if (!dbzBat_() || !dbzConGui_(dbzBai_())) dbzLich_(false); }
  catch (e) { console.warn('Ma Loa Zalo: ' + dbSach_(e && e.message || e)); }
  finally { c.remove('dbz_chay'); }
}

function dbzGui_() {
  if (!dbzConGui_(dbzBai_())) return;
  var lock = lock_(), viec = [];
  try {   // đánh dấu trước khi gửi: thà thiếu một tin còn hơn nhắn đi nhắn lại
    var bai = dbDocBai_(), luot = dbDocLuot_(), ds;
    dbzDanhDau_(bai); ds = dbzBai_();
    ds.forEach(function (d) {
      if (!d.cho || d.gui || d.lan >= 3) return;
      var x = dbTim_(bai, d.id); d.gui = 1; d.lan++; d.luc = nowIso_().slice(0, 16);
      viec.push({ d: d, tin: dbzSoan_(d, x, luot.filter(function (l) { return l.bai === x.id && l.status !== DB_LT.HUY; })) });
    });
    dbzGhi_(DBZ.P_BAI, ds);
  } finally { lock.releaseLock(); }
  viec.forEach(function (v) {
    var duoc = 0, loi = '';
    Object.keys(dbzNguoi_()).forEach(function (id) { try { v.tin.forEach(function (t) { dbzNhan_(id, t); }); duoc++; } catch (e) { loi = e.message; } });
    if (duoc) return;
    console.warn('Ma Loa Zalo: chưa gửi được bài ' + v.d.ma + '. ' + loi);
    var l2 = lock_();
    try { var ds2 = dbzBai_(); ds2.forEach(function (d) { if (d.ma === v.d.ma) d.gui = 0; }); dbzGhi_(DBZ.P_BAI, ds2); } finally { l2.releaseLock(); }
  });
}

/** Các tin của một bài: tóm tắt, từng kênh nguyên văn, rồi cách trả lời. */
function dbzSoan_(d, x, luot) {
  var tep = dbJson_(x.tep, []), vid = tep.filter(function (t) { return t.loai === 'video'; }).length, anh = tep.length - vid;
  var luuY = dbLyDoDuyet_(x, luot).filter(function (t) { return !/^Đang đặt mọi bài/.test(t) && !/^Cần xác nhận số liệu/.test(t); });
  var dau = ['[' + d.ma + '] CHỜ DUYỆT: ' + x.ten, 'Người nhập: ' + x.by + (x.nguoiDuyetGoc ? '. Ghi là ' + x.nguoiDuyetGoc + ' đã duyệt nội dung gốc' : ''),
    'Kênh: ' + luot.map(function (l) { return DB.KENH[l.kenh] + (l.gio ? ' (hẹn ' + dbGioChu_(l.gio) + ')' : ''); }).join(', '),
    'Tệp: ' + ([vid ? vid + ' video' : '', anh ? anh + ' ảnh' : ''].filter(Boolean).join(', ') || 'không có')];
  if (x.note) dau.push(x.note);
  if (luuY.length) dau.push('Nên xem lại:\n• ' + luuY.join('\n• '));
  if (x.xacNhan) dau.push('CẦN XÁC NHẬN: ' + x.xacNhan);
  return [dau.join('\n')].concat(luot.map(function (l) { return '[' + d.ma + '] ' + DB.KENH[l.kenh].toUpperCase() + '\n\n' + [l.tieuDe, l.noiDung, l.the].filter(Boolean).join('\n\n'); }))
    .concat(['Trả lời để xử lý:\n• ok ' + d.ma + (x.xacNhan ? ' xác nhận' : '') + ': duyệt, Ma Loa chọn giờ\n• trả ' + d.ma + ' lý do: gửi lại người nhập\n\nXem ảnh, video: ' + DBZ.TRANG + '#duyet=' + x.id]);
}

/* ---------------- Đọc tin ---------------- */

/** doPost gọi khi địa chỉ có ?zalo=. Sai khóa thì bỏ qua. Lỗi khi xử lý không trả ra ngoài. */
function dbzHook_(khoa, body) {
  if (!dbProp_(DBZ.P_KHOA) || khoa !== dbProp_(DBZ.P_KHOA) || !dbzCoBot_()) return { ok: false };
  var u = body && (body.result || body), m = u && u.message, c = CacheService.getScriptCache();
  if (!m || !m.message_id || !m.from) return { ok: true };   // Zalo gọi thử địa chỉ
  var k = 'dbz_tin_' + m.message_id; if (c.get(k)) return { ok: true }; c.put(k, '1', 21600);
  try { dbzXuLy_(m); } catch (e) { console.warn('Ma Loa Zalo: ' + dbSach_(e && e.message || e)); }
  return { ok: true };
}
/** Báo cho Zalo địa chỉ nhận tin. Zalo lưu địa chỉ kể cả khi lần gọi thử báo lỗi vì 302. */
function dbzMoHook_() {
  var url = String(ScriptApp.getService().getUrl() || '').replace(/\/a\/macros\/[^/]+\/s\//, '/macros/s/');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) throw apiError_('Không lấy được địa chỉ dashboard để nhận tin Zalo.', 'config');
  if (!dbProp_(DBZ.P_KHOA)) maXoProps_().setProperty(DBZ.P_KHOA, randomToken_());
  dbzGoi_('setWebhook', { url: url + '?zalo=' + encodeURIComponent(dbProp_(DBZ.P_KHOA)), secret_token: dbProp_(DBZ.P_KHOA) });
}
function dbzKhongDau_(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim(); }

function dbzXuLy_(m) {
  if (m.from.is_bot || (m.chat && m.chat.chat_type && m.chat.chat_type !== 'PRIVATE')) return;
  var id = String(m.from.id), chu = String(m.text || '').trim(), t = dbzKhongDau_(chu), c = CacheService.getScriptCache(), k;
  if ((k = /^(?:noi )?(\d{6})$/.exec(t))) return dbzNoi_(id, k[1]);
  var ng = dbzNguoi_()[id];
  if (!ng) {   // người lạ: trả lời một lần rồi thôi, tránh bị phá hết lượt tin
    if (c.get('dbz_la_' + id)) return; c.put('dbz_la_' + id, '1', 21600);
    return dbzNhan_(id, 'Tài khoản Zalo này chưa nối với dashboard Marcom SHS. Người duyệt mở trang Ma Loa, thẻ Cài đặt, bấm "Nối Zalo của tôi" rồi nhắn mã 6 số vào đây.');
  }
  var key = readTable_(sheet_(SHEETS.keys, KEY_COLS), KEY_COLS).filter(function (r) { return r.id === ng.kid; })[0];
  if (!key || !isActive_(key) || !can_(key, 'dangbai.admin')) {
    dbzGo_(id); return dbzNhan_(id, 'Tài khoản dashboard đã nối không còn quyền duyệt bài, nên em gỡ kết nối này.');
  }
  if (!chu) return dbzNhan_(id, 'Em chỉ đọc được tin chữ.\n' + DBZ_HD);
  if (/^(ds|danh sach|cho)$/.test(t)) return dbzNhan_(id, dbzDanhSach_());
  k = /^(ok|oke|okay|duyet|dong y|tra lai|tra|sua)(?![a-z])[\s:,.]*(?:#?(\d{4})(?!\d))?/.exec(t);
  if (!k) return dbzNhan_(id, DBZ_HD);
  var ds = dbzBai_(), cho = ds.filter(function (d) { return d.cho; }), d = null;
  if (k[2]) {
    d = ds.filter(function (y) { return y.ma === k[2]; })[0];
    if (!d) return dbzNhan_(id, 'Không có bài mã ' + k[2] + '.\n' + dbzDanhSach_());
  } else {
    if (cho.length !== 1 || !cho[0].gui) return dbzNhan_(id, cho.length ? 'Đang có ' + cho.length + ' bài chờ, thêm mã bài giúp em.\n' + dbzDanhSach_() : 'Không có bài nào chờ duyệt.');
    d = cho[0];
  }
  var x = dbDocBai_().filter(function (b) { return b.id === d.id; })[0];
  if (!x) return dbzNhan_(id, 'Bài mã ' + d.ma + ' không còn trên dashboard.');
  if (!d.cho || x.status !== DB_ST.CHO || String(x.rev) !== d.rev) return dbzNhan_(id, dbzDaXuLy_(d, x, ds));
  // Quyền và mã đã kiểm ở trên; dbDuyet_, dbTraLai_ kiểm lại số bản và trạng thái trong khóa ghi.
  var s = { id: key.id, name: key.name + ' (qua Zalo)' };
  try {
    if (/^(tra|sua)/.test(k[1])) {
      dbTraLai_(s, { id: x.id, rev: d.rev, note: dbzLyDo_(chu, d.ma) });
      return dbzNhan_(id, 'Đã trả lại "' + x.ten + '" cho ' + x.by + '. Bài nằm ở Bản nháp.');
    }
    // "ok nhưng sửa dòng đầu" không phải là duyệt: sau mã chỉ được là lời xác nhận hoặc tiếng đệm.
    if (!/^[\s.,!]*(da )?(xac nhan)?[\s.,!]*((nhe|nha|em|a|di|luon)[\s.,!]*)*$/.test(t.slice(k[0].length))) return dbzNhan_(id, 'Em chưa chắc ý anh/chị nên chưa duyệt. Muốn duyệt thì nhắn riêng: ok ' + d.ma + '. Cần sửa thì nhắn: trả ' + d.ma + ' kèm lý do.');
    if (x.xacNhan && !/xac nhan/.test(t)) return dbzNhan_(id, 'Bài ' + d.ma + ' còn mục cần xác nhận: ' + x.xacNhan + '.\nĐã kiểm thì nhắn: ok ' + d.ma + ' xác nhận');
    var kq = dbDuyet_(s, { id: x.id, rev: d.rev, xacNhan: !!x.xacNhan }).luot.filter(function (l) { return l.status === DB_LT.LICH; });
    var thu = kq.filter(function (l) { return !dbLaThat_(l.kenh); });
    return dbzNhan_(id, 'Đã duyệt "' + x.ten + '".\n' + kq.map(function (l) { return '• ' + DB.KENH[l.kenh] + ': ' + dbGioChu_(l.gio); }).join('\n') +
      (thu.length ? '\nChạy thử, chưa gửi ra ngoài: ' + thu.map(function (l) { return DB.KENH[l.kenh]; }).join(', ') + '.' : '') + '\nMuốn dừng: ' + DBZ.TRANG);
  } catch (e) { return dbzNhan_(id, 'Chưa xử lý được bài ' + d.ma + ': ' + dbSach_(e && e.message || e)); }
}
/** Lý do là phần chữ gốc sau mã bài, hoặc sau từ "trả", "trả lại", "sửa". */
function dbzLyDo_(chu, ma) {
  var i = chu.indexOf(ma);
  return (i >= 0 && i < 20 ? chu.slice(i + ma.length) : chu.replace(/^\S+(\s+lại(?=\s|$))?/i, '')).replace(/^[\s:,.–-]+/, '').trim();
}
function dbzDaXuLy_(d, x, ds) {
  if (x.status === DB_ST.CHO) { var m = ds.filter(function (y) { return y.cho && y.id === x.id; })[0]; return 'Bài mã ' + d.ma + ' đã được sửa sau khi em gửi.' + (m ? ' Bản mới có mã ' + m.ma + (m.gui ? '.' : ', em gửi ngay sau đây.') : ''); }
  return 'Bài mã ' + d.ma + ' "' + x.ten + '": ' + (x.status === DB_ST.OK ? x.duyetBy + ' đã duyệt lúc ' + dbGioChu_(x.duyetAt) : x.status === DB_ST.HUY ? 'đã hủy' : (x.note || 'đang là bản nháp')) + '.';
}
function dbzDanhSach_() {
  var cho = dbzBai_().filter(function (d) { return d.cho; }), bai = cho.length ? dbDocBai_() : [];
  return cho.length ? 'Bài chờ duyệt:\n' + cho.map(function (d) { var x = bai.filter(function (b) { return b.id === d.id; })[0]; return '• ' + d.ma + ': ' + (x ? x.ten : ''); }).join('\n') : 'Không có bài nào chờ duyệt.';
}

/* ---------------- Nối tài khoản ---------------- */

/** Trang gọi: kiểm token còn đúng rồi cấp mã 6 số cho chính người đang đăng nhập. */
function dbzMaNoi_(s) {
  if (!dbzCoBot_()) throw apiError_('Chưa có token bot Zalo. Dán token vào Script property DB_ZALO_TOKEN trước.', 'config');
  var bot;
  try { bot = dbzGoi_('getMe'); dbzMoHook_(); } catch (e) { throw apiError_(e.message, 'config'); }
  var ma = String(100000 + Math.floor(Math.random() * 900000));
  CacheService.getScriptCache().put('dbz_ma_' + ma, JSON.stringify({ kid: s.id, ten: s.name }), 600);
  return { ok: true, ma: ma, bot: String(bot && (bot.display_name || bot.account_name) || '') };
}
function dbzNoi_(id, ma) {
  var c = CacheService.getScriptCache(), sai = +c.get('dbz_sai_' + id) || 0, tong = +c.get('dbz_sai') || 0;
  if (sai >= 5 || tong >= 30) return;   // dò mã: im lặng một giờ
  var v = dbJson_(c.get('dbz_ma_' + ma), null);
  if (!v) { c.put('dbz_sai_' + id, String(sai + 1), 3600); c.put('dbz_sai', String(tong + 1), 3600); return dbzNhan_(id, 'Mã không đúng hoặc đã quá 10 phút. Lấy mã mới ở trang Ma Loa, thẻ Cài đặt.'); }
  c.remove('dbz_ma_' + ma);
  var lock = lock_();
  try {
    var ds = dbzNguoi_(); Object.keys(ds).forEach(function (k) { if (ds[k].kid === v.kid) delete ds[k]; });   // một người một tài khoản Zalo
    ds[id] = v; dbzGhi_(DBZ.P_NGUOI, ds); dbzDanhDau_(dbDocBai_());
  } finally { lock.releaseLock(); }
  log_(v.ten, 'dangbai.zalo.noi', '');
  dbzNhan_(id, 'Đã nối Zalo này với ' + v.ten + '. Từ giờ bài chờ duyệt sẽ tới đây.\n' + DBZ_HD);
}
function dbzGo_(id) { var ds = dbzNguoi_(); delete ds[id]; dbzGhi_(DBZ.P_NGUOI, ds); }
/** Gỡ của mình; Super gỡ được của người khác. */
function dbzGoApi_(s, b) {
  var kid = String(b.kid || s.id); if (kid !== s.id) requireSuper_(s);
  var lock = lock_();
  try { var ds = dbzNguoi_(); Object.keys(ds).forEach(function (k) { if (ds[k].kid === kid) { log_(s.name, 'dangbai.zalo.go', ds[k].ten); delete ds[k]; } }); dbzGhi_(DBZ.P_NGUOI, ds); }
  finally { lock.releaseLock(); }
  return { ok: true };
}
function dbzState_(s) {
  var ds = dbzNguoi_();
  return { co: dbzCoBot_(), nguoi: Object.keys(ds).map(function (k) { return { kid: ds[k].kid, ten: ds[k].ten, toi: ds[k].kid === s.id }; }) };
}
