/* =========================================================================
 * Ma Loa – duyệt bài qua bot Zalo, chat riêng hoặc trong nhóm (29/12/2026)
 *
 * Bài vào "Chờ duyệt"  →  bot nhắn đủ các bản kèm mã 4 số cho người duyệt đã nối Zalo
 *   →  người duyệt trả lời "ok 4821" hoặc "trả 4821 lý do"  →  Ma Loa duyệt, xếp giờ như bấm trên trang.
 *
 * Ai duyệt được: tài khoản Zalo phải nối bằng mã 6 số lấy ở trang Ma Loa (mã dùng một lần, sống 10 phút), và key
 * của người đó còn quyền Quản lý ở đúng lúc trả lời. Khóa key hoặc hạ quyền thì tin Zalo hết hiệu lực ngay.
 * Mã 4 số gắn với đúng bản đã gửi: bài sửa sau khi gửi thì mã cũ không duyệt được, bot gửi bản mới kèm mã mới.
 * Hiểu câu nói thường, nhóm duyệt, nhận bài và sửa bài qua Zalo: DangBaiNhom.gs.
 *
 * Nhận tin bằng webhook: Zalo gọi thẳng địa chỉ /exec kèm khóa bí mật trên địa chỉ (?zalo=...), vì Apps Script không đọc
 * được header. Không dùng getUpdates: Zalo không giữ tin gửi lúc không có ai đang hỏi, hỏi mỗi phút là mất tin (29/12/2026).
 * Apps Script chạy xong doPost rồi mới trả 302, Zalo không đi theo 302 nên có thể báo webhook lỗi và gửi lại; tin trùng
 * bị chặn theo message_id. Lịch mỗi phút (dbZalo) chỉ để soạn và gửi bài chờ duyệt, xong thì tự tắt.
 *
 * Bật: dán token vào Script property DB_ZALO_TOKEN. Tắt: xóa property đó.
 * ========================================================================= */

var DBZ = {
  P_TOKEN: 'DB_ZALO_TOKEN',
  P_NGUOI: 'DB_ZALO_NGUOI',     // JSON { id Zalo: { kid, ten, xung } }
  P_BAI: 'DB_ZALO_BAI',         // JSON [{ ma, id, rev, cho, gui, lan, luc, doi, tu }], bài gần nhất ở cuối; doi, tu: kênh vừa sửa và mã của bản trước
  P_LICH: 'DB_ZALO_LICH',       // '1' khi lịch mỗi phút đang bật
  P_DEM: 'DB_ZALO_DEM',         // "2026-12:43": số tin bot đã gửi trong tháng, để so với hạn mức
  P_KHOA: 'DB_ZALO_KHOA',       // khóa bí mật trên địa chỉ webhook, máy tự tạo
  URL: 'https://bot-api.zaloplatforms.com/bot',
  TRANG: 'https://shs-marcom.github.io/shs-marketing-dashboard/dangbai.html',
  DAI: 1900,                    // Zalo nhận tối đa 2.000 ký tự một tin
  HAN: 3000,                    // gói Basic miễn phí: số tin mỗi tháng
  NHO: 60                       // số mã giữ lại để trả lời "bài này đã xử lý"
};
var DBZ_HD = 'Cách trả lời:\n• ok 4821: duyệt bài mã 4821\n• trả 4821 lý do: gửi lại người nhập\n• dừng 4821: không đăng bài này nữa\n• xem 4821: gửi đủ nội dung các bản\n• ds: xem các bài đang chờ\nHoặc cứ nói bình thường, em chưa chắc thì em hỏi lại.';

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
function dbzNhan_(id, chu) { dbzCat_(chu).forEach(function (t) { dbzGoi_('sendMessage', { chat_id: id, text: t }); dbzDem_(1); }); }
/** Đếm gần đúng (hai lượt chạy cùng lúc có thể đếm hụt một tin). */
function dbzDem_(them) {
  var th = nowIso_().slice(0, 7), v = dbProp_(DBZ.P_DEM).split(':'), n = v[0] === th ? +v[1] || 0 : 0;
  if (them) maXoProps_().setProperty(DBZ.P_DEM, th + ':' + (n + them));
  return n + (them || 0);
}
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
  if (c.get('dbz_chay')) return; c.put('dbz_chay', '1', 330);
  try { if (dbzBat_()) { dbzSoanHet_(); dbzGui_(); } if (!dbzBat_() || !dbzConGui_(dbzBai_()) && !dbzGom_().length) dbzLich_(false); }
  catch (e) { console.warn('Ma Loa Zalo: ' + dbSach_(e && e.message || e)); }
  finally { c.remove('dbz_chay'); }
}

function dbzGui_() {
  if (!dbzConGui_(dbzBai_())) return;
  var mau = ttThu_(dbMau_), lock = lock_(), viec = [];
  try {   // đánh dấu trước khi gửi: thà thiếu một tin còn hơn nhắn đi nhắn lại
    var bai = dbDocBai_(), luot = dbDocLuot_(), ds;
    dbzDanhDau_(bai); ds = dbzBai_();
    ds.forEach(function (d) {
      if (!d.cho || d.gui || d.lan >= 3) return;
      var x = dbTim_(bai, d.id); d.gui = 1; d.lan++; d.luc = nowIso_().slice(0, 16);
      viec.push({ d: d, tin: dbzSoan_(d, x, luot.filter(function (l) { return l.bai === x.id && l.status !== DB_LT.HUY; }), dbzDuKien_(x, luot, mau)) });
    });
    dbzGhi_(DBZ.P_BAI, ds);
  } finally { lock.releaseLock(); }
  if (!viec.length) return;
  // Nhiều bài cùng lúc (VD best cut đầu tuần) thì ghép vào chung tin cho đỡ tốn lượt.
  var goi = [], ma = viec.map(function (v) { return v.d.ma; }).join(', '), duoc = 0, loi = '';
  viec.forEach(function (v) { var c = goi.length - 1; if (c >= 0 && goi[c].length + v.tin.length + 6 <= DBZ.DAI) goi[c] += '\n\n———\n' + v.tin; else goi.push(v.tin); });
  var gui = function (id) { try { goi.forEach(function (t) { dbzNhan_(id, t); }); dbzNk_(id, 'Bot', 'gửi bài ' + ma + ' chờ duyệt'); duoc++; } catch (e) { loi = e.message; } };
  dbzDich_().forEach(gui);
  if (!duoc && dbzNhom_()) Object.keys(dbzNguoi_()).forEach(gui);   // bot bị đưa ra khỏi nhóm thì quay về nhắn riêng
  if (duoc) return;
  console.warn('Ma Loa Zalo: chưa gửi được bài ' + ma + '. ' + loi);
  var l2 = lock_();
  try { var ds2 = dbzBai_(); ds2.forEach(function (d) { if (viec.some(function (v) { return v.d.ma === d.ma; })) d.gui = 0; }); dbzGhi_(DBZ.P_BAI, ds2); } finally { l2.releaseLock(); }
}

/** Giờ đăng dự kiến từng kênh nếu bài được duyệt ngay bây giờ: { fb: '11:30 29/12' }. Xếp thử trên bản sao, không ghi gì. */
function dbzDuKien_(x, luot, mau) {
  var o = {}; if (!mau || mau.hong) return o;
  var ds = luot.map(function (l) { return Object.assign({}, l); }), som = dbCong_(nowIso_(), DB.CHO_PHUT);
  ds.forEach(function (l) {
    if (l.bai !== x.id || l.status === DB_LT.HUY) return;
    try { if (!l.gio) dbXepGio_(l, ds, mau, som); l.status = DB_LT.LICH; o[l.kenh] = dbGioChu_(l.gio); } catch (e) { console.warn('Ma Loa Zalo: ' + dbSach_(e && e.message || e)); }
  });
  return o;
}
/** Link quản lý bài trên Tàu Marcom: bài chưa duyệt thì mở để sửa, đã duyệt thì mở lịch đăng. */
function dbzLink_(x) { return DBZ.TRANG + '#bai=' + x.id; }

/** Mỗi bài đúng MỘT tin: tóm tắt từng kênh và link xem đủ. Bản sửa theo lời nhắn thì kèm nguyên văn phần vừa sửa. */
function dbzSoan_(d, x, luot, gio) {
  var tep = dbJson_(x.tep, []), vid = tep.filter(function (t) { return t.loai === 'video'; }).length, anh = tep.length - vid, quaZalo = x.nguon === 'Nhóm Zalo', ma = d.ma + (x.xacNhan ? ' xác nhận' : '');
  var luuY = dbLyDoDuyet_(x, luot).filter(function (t) { return !/^Đang đặt mọi bài/.test(t) && !/^Cần xác nhận số liệu/.test(t) && !/chưa có trong danh sách người duyệt$/.test(t); });
  var khi = function (l) { return gio && gio[l.kenh] ? ' ' + gio[l.kenh] + (l.gio ? ' (người gửi hẹn)' : '') : ''; };
  var doi = d.doi ? luot.filter(function (l) { return d.doi.indexOf(l.kenh) >= 0; }) : [], dau, cuoi;
  if (doi.length) {
    dau = '[' + d.ma + '] BẢN SỬA của ' + d.tu + ': ' + doi.map(function (l) { return DB.KENH[l.kenh]; }).join(', ') + '\n';
    cuoi = '\n\n' + (x.xacNhan ? 'Còn phải xác nhận: ' + x.xacNhan + '\n' : '') + 'Xem đủ các bản: ' + dbzLink_(x) + '\nDuyệt: ok ' + ma;
    var cho = Math.floor((DBZ.DAI - dau.length - cuoi.length) / doi.length) - 20;
    return dau + doi.map(function (l) { return '\n' + (doi.length > 1 ? DB.KENH[l.kenh].toUpperCase() + '\n' : '') + dbzRut_(dbzVan_(l), cho); }).join('\n') + cuoi;
  }
  dau = '[' + d.ma + '] CHỜ DUYỆT: ' + x.ten + '\n' + x.by.replace(/ \(Zalo\)$/, '') + ' gửi, ' + ([vid ? vid + ' video' : '', anh ? anh + ' ảnh' : ''].filter(Boolean).join(', ') || 'không có ảnh') +
    (x.nguoiDuyetGoc && !quaZalo ? '. Ghi là ' + x.nguoiDuyetGoc + ' đã duyệt' : '') + '\n\nGiờ đăng dự kiến nếu duyệt ngay:\n' +
    luot.map(function (l) { return '• ' + DB.KENH[l.kenh] + khi(l) + ': ' + (l.kenh === 'fb' ? (quaZalo ? 'giữ nguyên caption' : 'caption đã nhập') : '"' + dbzRut_(l.tieuDe || mbFirstLine_(l.noiDung), 90) + '"'); }).join('\n');
  cuoi = (x.note ? '\n' + dbzRut_(x.note, 200) : '') + (luuY.length ? '\nNên xem lại: ' + dbzRut_(luuY.join('; '), 400) : '') + (x.xacNhan ? '\nCẦN XÁC NHẬN: ' + x.xacNhan : '') +
    '\n\nXem đủ các bản, tự sửa: ' + dbzLink_(x) + '\nDuyệt: ok ' + ma + '. Cần sửa thì nói em.';
  return dau + cuoi;
}
function dbzVan_(l) { return [l.tieuDe, l.noiDung, l.the].filter(Boolean).join('\n\n'); }
function dbzRut_(t, dai) { t = String(t); return t.length <= dai ? t : t.slice(0, Math.max(0, dai - 1)).replace(/\s+\S*$/, '') + '…'; }

/* ---------------- Đọc tin ---------------- */

/** doPost gọi khi địa chỉ có ?zalo=. Sai khóa thì bỏ qua. Lỗi khi xử lý không trả ra ngoài. */
function dbzHook_(khoa, body) {
  if (!dbProp_(DBZ.P_KHOA) || khoa !== dbProp_(DBZ.P_KHOA) || !dbzCoBot_()) return { ok: false };
  var u = body && (body.result || body), m = u && u.message, c = CacheService.getScriptCache();
  if (!m || !m.message_id || !m.from) return { ok: true };   // Zalo gọi thử địa chỉ
  // Loại tin chưa có trong tài liệu: ghi tên các trường (không ghi nội dung) để biết đường xử lý.
  if (u.event_name && !/^message\.(text|image|file)\.received$/.test(u.event_name)) console.log('Zalo ' + u.event_name + ': ' + Object.keys(m).join(', '));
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

/** x: { noi: nơi trả lời, id: người nhắn, rieng, ten, xung, Xung, ng, key, s } */
function dbzXuLy_(m) {
  if (m.from.is_bot) return;
  var id = String(m.from.id), rieng = !m.chat || !m.chat.chat_type || String(m.chat.chat_type).toUpperCase() === 'PRIVATE';   // loại chat lạ thì coi là nhóm
  var x = { id: id, rieng: rieng, noi: rieng ? id : String(m.chat.id), ten: String(m.from.display_name || 'Người gửi').slice(0, 60), xung: 'anh/chị', ng: dbzNguoi_()[id] || null, key: null };
  var chu = String(m.text || m.caption || '').normalize('NFC').trim(), tep = dbzTepTin_(m), k, c = CacheService.getScriptCache();
  if (!rieng) chu = dbzBoTag_(chu);
  var t = dbzKhongDau_(chu), nhom = !rieng && dbzNhom_(), trongNhom = !!(nhom && nhom.id === x.noi);
  if ((k = /^(?:noi )?(\d{6})$/.exec(t))) {
    if (rieng) return dbzNoi_(id, k[1]);
    if (c.get('dbz_ma_' + k[1])) { c.remove('dbz_ma_' + k[1]); dbzDap_(x, 'Mã nối phải nhắn riêng cho em. Mã này lộ trong nhóm nên em hủy rồi, lấy mã khác ở trang Ma Loa giúp em.'); }
    return;
  }
  if (x.ng) {
    x.key = readTable_(sheet_(SHEETS.keys, KEY_COLS), KEY_COLS).filter(function (r) { return r.id === x.ng.kid; })[0];
    if (!x.key || !isActive_(x.key) || !can_(x.key, 'dangbai.admin')) {
      dbzGo_(id); x.key = null; x.ng = null;
      if (!trongNhom) return dbzDap_(x, 'Tài khoản dashboard đã nối không còn quyền duyệt bài, nên em gỡ kết nối này.');
    } else { x.ten = x.ng.ten; x.xung = x.ng.xung || x.xung; x.s = Object.assign({}, x.key, { name: x.key.name + ' (qua Zalo)' }); }
  }
  x.Xung = x.xung.charAt(0).toUpperCase() + x.xung.slice(1);
  if (!x.key && !trongNhom) {   // người lạ: trả lời một lần rồi thôi, tránh bị phá hết lượt tin
    if (rieng) dbzDapMotLan_(x, 'la', 'Tài khoản Zalo này chưa nối với dashboard Marcom SHS. Người duyệt mở trang Ma Loa, thẻ Cài đặt, bấm "Nối Zalo của tôi" rồi nhắn mã 6 số vào đây.');
    return;
  }
  if (x.key && /^(noi|ket noi) nhom$/.test(t)) return rieng ? dbzDap_(x, 'Thêm em vào nhóm duyệt, rồi trong nhóm tag em và nhắn "nối nhóm" ạ.') : dbzNoiNhom_(x);
  if (x.key && /^(go|bo|ngat) nhom$/.test(t)) return dbzBoNhom_(x);
  if (!rieng && !trongNhom) return dbzDapMotLan_(x, 'nhom', 'Em chưa nối với nhóm này. Tag em và nhắn "nối nhóm" thì bài chờ duyệt sẽ vào đây.');

  if (!chu && !tep.length) return dbzDapMotLan_(x, 'chu', 'Em chưa đọc được tin này. Ảnh thì gửi kèm caption, video thì gửi link Drive giúp em.');
  if (x.key && (k = /^(?:cứ )?gọi (?:tôi|mình|anh|chị|em) là ((?:anh|chị|em|cô|chú|bạn|sếp)[\p{L} ]{0,26})$/iu.exec(chu.replace(/( (nhé|nha|đi|em))*[.!]*$/i, '')))) {
    var ds0 = dbzNguoi_(); ds0[id].xung = k[1].trim(); dbzGhi_(DBZ.P_NGUOI, ds0); return dbzDap_(x, 'Dạ, em nhớ rồi ' + k[1].trim() + '.');
  }
  // Bản làm lại của bài đã gửi: "sửa 4821" kèm cả caption mới hoặc ảnh, link mới.
  if ((k = /^(?:sửa|thay|bản mới|sua|ban moi)\s+(\d{4})\s*[:\n]?\s*/i.exec(chu)) && dbzLaBai_(chu.slice(k[0].length), tep)) return dbzNhanBai_(x, chu.slice(k[0].length), tep, k[1]);
  if (dbzLaBai_(chu, tep) && (tep.length || !/^(ok|duyet|tra|tra lai|sua|dung) /.test(t))) return dbzNhanBai_(x, chu, tep, '');
  if (/^(ds|danh sach|cho)$/.test(t)) return dbzDap_(x, dbzDanhSach_());
  if (/^(cam on|cam on (em|bot|nhe|nha)|thanks|thank you|tks|thank)( (em|bot|nhe|nha|nhieu))*[.! ]*$/.test(t)) return;   // không tốn tin cho lời cảm ơn
  if ((k = /^xem[\s:]+#?(\d{4})(?!\d)(.*)$/.exec(t))) return dbzXem_(x, k[1], dbzKenhNoi_(k[2]));
  var nk = dbzNk_(x.noi), cb = dbzCbql_(t); dbzNk_(x.noi, x.ten, chu);
  if (cb && trongNhom) return dbzXacNhanCbql_(x, cb);
  if (x.key) {
    if (dbzTraLoiHoi_(x, chu)) return;
    if (/^dừng (hết|tất cả|mọi bài)/i.test(chu)) { dbDungBam_(x.s, { on: true, lyDo: 'Nhắn qua Zalo' }); return dbzDap_(x, 'Em dừng mọi bài rồi. Mở lại ở trang Ma Loa: ' + DBZ.TRANG); }
    if (dbzLenh_(x, chu, t)) return;
  }
  if (!x.key && /^(ok|oke|duyet|tra|dung)[\s:,.]*#?\d{4}/.test(t)) return dbzDap_(x, 'Việc này em chờ ' + (dbzTenDuyet_() || 'người duyệt') + ' nhắn mới làm được ạ.');
  dbzNoiChuyen_(x, chu, nk);
}

/** Câu đúng mẫu thì làm ngay, không qua AI. Trả false khi không phải mẫu. */
function dbzLenh_(x, chu, t) {
  var ai = mbAIConf_('phanloai').ok, k = /^(ok|oke|okay|duyet|dong y|tra lai|tra|sua)(?![a-z])[\s:,.]*(?:#?(\d{4})(?!\d))?/.exec(t), h = /^dừng[\s:,.]*#?(\d{4})(?!\d)/i.exec(chu);
  if (h) { dbzLam_(x, 'dung', h[1], {}); return true; }
  if (!k || /^tra loi/.test(t) || k[1] === 'sua' && ai) return false;
  var ds = dbzBai_(), cho = ds.filter(function (d) { return d.cho; }), tra = /^(tra|sua)/.test(k[1]);
  // "ok nhưng sửa dòng đầu" không phải là duyệt: sau mã chỉ được là lời xác nhận hoặc tiếng đệm.
  var sach = tra || /^[\s.,!]*(da )?(xac nhan)?[\s.,!]*((nhe|nha|em|a|di|luon)[\s.,!]*)*$/.test(t.slice(k[0].length));
  if (!sach && ai) return false;
  if (k[2]) { dbzLam_(x, sach ? (tra ? 'tra' : 'duyet') : 'ro', k[2], { lyDo: dbzLyDo_(chu, k[2]), xacNhan: /xac nhan/.test(t) }); return true; }
  if (cho.length !== 1 || !cho[0].gui) { dbzDap_(x, cho.length ? 'Đang có ' + cho.length + ' bài chờ, thêm mã bài giúp em.\n' + dbzDanhSach_() : 'Không có bài nào chờ duyệt.'); return true; }
  dbzLam_(x, sach ? (tra ? 'tra' : 'duyet') : 'ro', cho[0].ma, { lyDo: dbzLyDo_(chu, cho[0].ma), xacNhan: /xac nhan/.test(t) });
  return true;
}

/** Duyệt, trả, dừng một bài theo mã. o.rev: số bản lúc bot hỏi lại, để không làm nhầm trên bản mới hơn. */
function dbzLam_(x, viec, ma, o) {
  var ds = dbzBai_(), d = ds.filter(function (y) { return y.ma === ma; })[0];
  if (!d) return dbzDap_(x, 'Không có bài mã ' + ma + '.\n' + dbzDanhSach_());
  var b = dbDocBai_().filter(function (y) { return y.id === d.id; })[0];
  if (!b) return dbzDap_(x, 'Bài mã ' + d.ma + ' không còn trên dashboard.');
  if (viec === 'dung') {
    try { if (b.status === DB_ST.HUY) return dbzDap_(x, dbzDaXuLy_(d, b, ds)); return dbzDung_(x, d, b); }
    catch (e) { return dbzDap_(x, 'Em chưa dừng được bài ' + d.ma + ': ' + dbSach_(e && e.message || e)); }
  }
  if (!d.cho || b.status !== DB_ST.CHO || String(b.rev) !== d.rev || o.rev && o.rev !== d.rev) return dbzDap_(x, dbzDaXuLy_(d, b, ds));
  if (viec === 'ro') return dbzDap_(x, 'Em chưa chắc ý ' + x.xung + ' nên chưa duyệt. Muốn duyệt thì nhắn riêng: ok ' + d.ma + '. Cần sửa thì nhắn: trả ' + d.ma + ' kèm lý do.');
  // Quyền và mã đã kiểm ở trên; dbDuyet_, dbTraLai_ kiểm lại số bản và trạng thái trong khóa ghi.
  try {
    if (viec === 'tra') {
      dbTraLai_(x.s, { id: b.id, rev: d.rev, note: o.lyDo });
      return dbzDap_(x, 'Đã trả lại "' + b.ten + '" cho ' + b.by + '. ' + (b.nguon === 'Nhóm Zalo' ? 'Tự sửa ở ' + dbzLink_(b) + ', hoặc tag em, nhắn "sửa ' + d.ma + '" rồi dán caption mới.' : 'Bài nằm ở Bản nháp.'));
    }
    if (b.xacNhan && !o.xacNhan) return dbzDap_(x, 'Bài ' + d.ma + ' còn mục cần xác nhận: ' + b.xacNhan + '.\nĐã kiểm thì nhắn: ok ' + d.ma + ' xác nhận');
    var kq = dbDuyet_(x.s, { id: b.id, rev: d.rev, xacNhan: !!b.xacNhan }).luot.filter(function (l) { return l.status === DB_LT.LICH; });
    var thu = kq.filter(function (l) { return !dbLaThat_(l.kenh); });
    return dbzDap_(x, 'Đã duyệt "' + b.ten + '"' + (x.rieng ? '' : ' theo lời ' + x.ten) + '. Giờ đăng dự kiến:\n' + dbzLichChu_(kq, thu) + '\nDừng: dừng ' + d.ma + '\nQuản lý bài trên Tàu Marcom: ' + dbzLink_(b));
  } catch (e) { return dbzDap_(x, 'Chưa xử lý được bài ' + d.ma + ': ' + dbSach_(e && e.message || e)); }
}
/** Lịch đăng gọn: "• Facebook: 11:30 29/12", kèm một dòng nếu đang chạy thử. */
function dbzLichChu_(ds, thu) {
  return ds.map(function (l) { return '• ' + DB.KENH[l.kenh] + ': ' + dbGioChu_(l.gio); }).join('\n') + (thu.length ? '\nChạy thử, chưa gửi ra ngoài: ' + thu.map(function (l) { return DB.KENH[l.kenh]; }).join(', ') + '.' : '');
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
  try { bot = dbzGoi_('getMe'); dbzGhiTen_(bot); dbzMoHook_(); } catch (e) { throw apiError_(e.message, 'config'); }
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
  dbzNhan_(id, 'Đã nối Zalo này với ' + v.ten + '. ' + (dbzNhom_() ? 'Từ giờ duyệt được ở đây và trong nhóm duyệt.' : 'Từ giờ bài chờ duyệt sẽ tới đây.') + '\n' + DBZ_HD + '\nMuốn em xưng hô khác thì nhắn, ví dụ: gọi tôi là anh Nam.');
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
  return { co: dbzCoBot_(), tin: dbzDem_(0), han: DBZ.HAN, nhom: dbzNhom_() && { by: dbzNhom_().by, luc: dbzNhom_().luc }, nguoi: Object.keys(ds).map(function (k) { return { kid: ds[k].kid, ten: ds[k].ten, toi: ds[k].kid === s.id }; }) };
}
