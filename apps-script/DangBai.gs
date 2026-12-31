/* =========================================================================
 * Ma Loa – đăng bài đã duyệt lên Facebook, YouTube, LinkedIn (29/12/2026)
 *
 * Luồng: caption Facebook đã duyệt + ảnh/video  →  soạn bản riêng cho YouTube, LinkedIn
 *        →  người có quyền Quản lý duyệt cả ba bản một lần  →  máy chọn giờ  →  đến giờ thì đăng
 *        →  đo sau 1, 3, 7 ngày  →  đề xuất cải tiến, người duyệt mới áp dụng.
 *
 * Hai đường vào: nhập tay trên dangbai.html; best cut Ma Cắt đưa lên Drive (Mail_Ma_Cat.json).
 *
 * MẶC ĐỊNH CHẠY THỬ: kênh nào chưa có trong Script property DB_KENH_THAT thì đi hết luồng nhưng không gọi
 * tới nền tảng (dbGoi_ trong DangBaiKenh.gs chặn ở một chỗ duy nhất).
 *
 * Chốt an toàn: chỉ đăng khi dấu vân tay nội dung khớp lúc duyệt (sửa sau duyệt thì phải duyệt lại, kể cả sửa
 * thẳng trong Sheet); ghi "Đang đăng" trước khi gọi nền tảng; không chắc bài đã lên hay chưa thì dừng, chờ người xem,
 * không tự gửi lại; nút dừng có hiệu lực tới lúc bài được gửi đi.
 *
 * Duyệt qua bot Zalo: DangBaiZalo.gs; nhận bài, sửa bài, nói chuyện trong nhóm: DangBaiNhom.gs.
 * Bật: đặt Script properties (xem README) rồi chạy dbChuanBi một lần. Tắt: dbTatLich.
 * Thử không cần Google: node tools/thu-dang-bai.js
 * ========================================================================= */

var DB = {
  SHEET_BAI: 'Ma Loa – Bài',
  SHEET_LUOT: 'Ma Loa – Lượt đăng',
  SHEET_DX: 'Ma Loa – Đề xuất',
  SHEET_LI: 'Ma Loa – LinkedIn cũ',   // số bài LinkedIn trước đây, nhập một lần (Sheet Số liệu kênh chưa có LinkedIn)
  P_THAT: 'DB_KENH_THAT',              // "fb,yt,li": kênh được đăng thật; trống = chạy thử hết
  P_BC: 'DB_BESTCUT',                  // 'duyet' (mặc định) | 'tudong'
  P_DUNG: 'DB_DUNG',
  P_DUYET: 'DB_DUYET',                 // 'hai' (mặc định: người có quyền Quản lý duyệt trên trang) | 'zalo' (đã duyệt ngoài trang thì người nhập tự lên lịch, chỉ bài có lưu ý mới chờ)
  P_NGUOI: 'DB_NGUOI_DUYET',           // tên những người được duyệt nội dung, cách nhau dấu phẩy
  P_KHUNG: 'DB_KHUNG',                 // khung giờ sau khi áp dụng đề xuất; trống = KHUNG bên dưới
  P_GHICHU: 'DB_GHICHU',               // ghi chú cách viết theo kênh, chỉ thêm khi đề xuất được duyệt
  P_MUOI: 'DB_MUOI',
  P_NHIP: 'DB_NHIP',                   // lần cuối lịch quét chạy
  P_QUET: 'DB_QUET', QUET_PHUT: 10,    // nhịp lịch quét đang bật; khác QUET_PHUT thì dbQuet tự đổi lịch (anh Hiệp 30/12/2026: "Facebook dùng hẹn giờ nhé. Quét 10 phút / lần để kiểm bài và gửi link")
  HEN: ['fb', 'li'],                   // kênh nhận bài trước kèm giờ đăng: Facebook tự hẹn, LinkedIn qua Buffer. Bỏ 'li' thì LinkedIn đăng theo lượt quét như cũ
  HEN_SOM: 15, HEN_XA: 29 * 1440,      // giao trước giờ đăng ít nhất 15 phút (Facebook đòi 10), xa nhất 29 ngày (Facebook nhận tới 30)
  P_KE: 'DB_KE',                       // giờ của lượt gần nhất, để lịch quét thoát sớm khi chưa có việc
  KENH: { fb: 'Facebook', yt: 'YouTube', li: 'LinkedIn' },
  // Khung giờ khởi điểm là giả định, máy sẽ thử dần rồi nghiêng về khung có số tốt. LinkedIn chỉ ngày làm việc.
  KHUNG: { fb: ['07:30', '11:30', '17:00', '19:30', '20:45'], yt: ['11:30', '17:30', '19:30', '20:45'], li: ['08:30', '10:00', '11:30', '14:30', '16:30'] },
  NGAY_TOI_DA: { fb: 3, yt: 2, li: 1 }, // số bài máy tự xếp mỗi ngày trên một kênh
  CACH_PHUT: 150,                      // hai bài cùng kênh cách nhau ít nhất
  CHO_PHUT: 30,                        // từ lúc duyệt tới lúc đăng, đủ để bấm dừng
  CHO_PHUT_TU_DONG: 180,               // best cut không có người duyệt thì chờ lâu hơn
  TRE_PHUT: 120,                       // trễ hơn mức này (vì tạm dừng, lịch lỗi) thì chọn giờ khác, không đăng dồn
  TRANH: [{ thu: 1, tu: '08:00', den: '09:30' }], // giờ phát Market Navigator
  DO_NGAY: [1, 3, 7],
  BC_TOI_DA: 2,                        // anh Hiệp 28/12/2026: số chỉ một chủ đề tối đa 2 best cut
  TRUNG_NGAY: 60,
  FROM_HOUR: 6, TO_HOUR: 22
};
var DB_ST = { NHAP: 'Nháp', CHO: 'Chờ duyệt', OK: 'Đã duyệt', HUY: 'Đã hủy' };
var DB_LT = { CHO: 'Chờ duyệt', LICH: 'Đã lên lịch', HEN: 'Đã hẹn giờ', DANG: 'Đang đăng', XONG: 'Đã đăng', THU: 'Đã chạy thử', LOI: 'Lỗi', XEM: 'Cần người xem', HUY: 'Đã hủy' };

var DB_BAI_COLS = [
  ['id', 'ID'], ['nguon', 'Nguồn'], ['ten', 'Tên bài'], ['goc', 'Caption Facebook đã duyệt'], ['tep', 'Ảnh, video (JSON)'],
  ['nguoiDuyetGoc', 'Ai duyệt nội dung gốc'], ['xacNhan', 'Cần xác nhận trước khi đăng'], ['status', 'Trạng thái'],
  ['by', 'Người nhập'], ['at', 'Nhập lúc'], ['duyetBy', 'Người duyệt đăng'], ['duyetAt', 'Duyệt lúc'], ['van', 'Vân tay lúc duyệt'], ['note', 'Ghi chú'], ['rev', 'Bản'], ['bang', 'Ảnh chụp lúc duyệt'], ['boKenh', 'Kênh không đề xuất và lý do (JSON)']
];
var DB_LUOT_COLS = [
  ['id', 'ID'], ['bai', 'ID bài'], ['kenh', 'Kênh'], ['tieuDe', 'Tiêu đề'], ['noiDung', 'Nội dung'], ['the', 'Hashtag'],
  ['gio', 'Giờ đăng'], ['cach', 'Ai chọn giờ'], ['lyDo', 'Vì sao giờ này'], ['status', 'Trạng thái'], ['soan', 'Bản do ai soạn'],
  ['ma', 'Mã bài trên nền tảng'], ['link', 'Link'], ['dangLuc', 'Đăng lúc'], ['nhatKy', 'Nhật ký'], ['so', 'Số đo (JSON)'], ['dong', 'Phương án dòng đầu (JSON)'], ['hen', 'Hẹn trên kênh']
];
var DB_DX_COLS = [
  ['id', 'ID'], ['at', 'Lúc'], ['kenh', 'Kênh'], ['loai', 'Loại'], ['noi', 'Đề xuất'], ['canCu', 'Căn cứ'], ['giaTri', 'Giá trị áp dụng'],
  ['status', 'Trạng thái'], ['by', 'Người xử lý'], ['xuLyLuc', 'Xử lý lúc']
];

/* ---------------- Định tuyến ---------------- */

/** Quyền Xem đã kiểm ở route_ (Code.gs). Làm: nhập, sửa, gửi duyệt, tự lên lịch bài đủ điều kiện (dbLenLich_), hủy và đổi giờ bài mình nhập,
 *  bấm dừng khi có sự cố. Quản lý: duyệt mọi bài, cho chạy lại. Super: cách duyệt, kênh đăng thật. */
function dangBaiRoute_(action, s, b) {
  switch (action) {
    case 'dangbai.state': return dbState_(s);
    case 'dangbai.soan': requirePerm_(s, 'dangbai.edit'); return dbSoanApi_(s, b);
    case 'dangbai.kiem': requirePerm_(s, 'dangbai.edit'); return dbKiemApi_(b);
    case 'dangbai.lenlich': requirePerm_(s, 'dangbai.edit'); return dbLenLich_(s, b);
    case 'dangbai.cachduyet': requireSuper_(s); return dbCachDuyet_(s, b);
    case 'dangbai.luu': requirePerm_(s, 'dangbai.edit'); return dbLuu_(s, b);
    case 'dangbai.duyet': requirePerm_(s, 'dangbai.admin'); return dbDuyet_(s, { id: b.id, rev: b.rev, xacNhan: b.xacNhan });   // duyệt thẳng bản nháp chỉ dành cho bot, sau khi đã hỏi lại
    case 'dangbai.tralai': requirePerm_(s, 'dangbai.admin'); return dbTraLai_(s, b);
    case 'dangbai.huy': requirePerm_(s, 'dangbai.edit'); return dbHuy_(s, b);
    case 'dangbai.doigio': requirePerm_(s, 'dangbai.edit'); return dbDoiGio_(s, b);
    case 'dangbai.thulai': requirePerm_(s, 'dangbai.admin'); return dbThuLai_(s, b);
    case 'dangbai.daxem': requirePerm_(s, 'dangbai.admin'); return dbDaXem_(s, b);
    case 'dangbai.dung': requirePerm_(s, b.on ? 'dangbai.edit' : 'dangbai.admin'); return dbDungBam_(s, b);
    case 'dangbai.bestcut': requirePerm_(s, 'dangbai.admin'); return dbCheDoBestCut_(s, b);
    case 'dangbai.kenhthat': requireSuper_(s); return dbKenhThat_(s, b);
    case 'dangbai.dexuat': requirePerm_(s, 'dangbai.admin'); return dbDeXuatXuLy_(s, b);
    case 'dangbai.zalo.ma': requirePerm_(s, 'dangbai.admin'); return dbzMaNoi_(s);
    case 'dangbai.zalo.go': requirePerm_(s, 'dangbai.admin'); return dbzGoApi_(s, b);
    case 'dangbai.tep.mo': requirePerm_(s, 'dangbai.edit'); return dbTepMo_(s, b);
    case 'dangbai.tep.xem': return dbTepXem_(b);
    case 'dangbai.tep.gui': requirePerm_(s, 'dangbai.edit'); return dbTepGui_(s, b);
    default: throw apiError_('Hành động không được hỗ trợ: ' + action, 'bad_action');
  }
}

/* ---------------- Đọc, ghi ---------------- */

function dbProp_(k) { return String(maXoProps_().getProperty(k) || ''); }
/** Trống thì xóa hẳn: trang Cài đặt dự án không cho lưu khi có dòng trống. */
function dbGhiProp_(k, v) { if (v) maXoProps_().setProperty(k, v); else maXoProps_().deleteProperty(k); }
function dbJson_(t, macDinh) { try { return JSON.parse(t) || macDinh; } catch (e) { return macDinh; } }
function dbDocBai_() { return readTable_(sheet_(DB.SHEET_BAI, DB_BAI_COLS), DB_BAI_COLS).map(function (r) { DB_BAI_COLS.forEach(function (c) { r[c[0]] = toIsoStr_(r[c[0]]); }); return r; }); }
function dbDocLuot_() { return readTable_(sheet_(DB.SHEET_LUOT, DB_LUOT_COLS), DB_LUOT_COLS).map(function (r) { DB_LUOT_COLS.forEach(function (c) { r[c[0]] = toIsoStr_(r[c[0]]); }); return r; }); }
function dbDocDx_() { return readTable_(sheet_(DB.SHEET_DX, DB_DX_COLS), DB_DX_COLS).map(function (r) { DB_DX_COLS.forEach(function (c) { r[c[0]] = toIsoStr_(r[c[0]]); }); return r; }); }
function dbGhiBai_(rows) { writeTable_(sheet_(DB.SHEET_BAI, DB_BAI_COLS), DB_BAI_COLS, rows); ttThu_(function () { dbzDanhDau_(rows); }); }   // Zalo hỏng không được làm hỏng việc lưu bài
function dbGhiLuot_(rows) {
  var ke = dbKe_(rows);
  if (ke) dbGhiProp_(DB.P_KE, ke);   // đặt mốc trước: script bị ngắt ngay sau khi ghi bảng thì lịch quét vẫn biết có việc
  writeTable_(sheet_(DB.SHEET_LUOT, DB_LUOT_COLS), DB_LUOT_COLS, rows);
  if (!ke) dbGhiProp_(DB.P_KE, '');
}
/** Lúc gần nhất phải quay lại xem bảng. '0' = ngay lượt quét tới. */
function dbKe_(rows) {
  var ke = '', now = nowIso_().slice(0, 16), dung = !!dbProp_(DB.P_DUNG);
  rows.forEach(function (l) {
    var g = '';
    if (l.status === DB_LT.DANG) g = '0';   // Đang đăng: phải quay lại xem
    else if (l.status === DB_LT.HEN) g = dbNenGo_(l) && l.gio > dbCong_(now, 2) ? '0' : l.gio;
    else if (l.status === DB_LT.LICH) g = dung || !/^cho/.test(l.hen) || !dbLaThat_(l.kenh) ? l.gio : dbCanHen_(l, now) ? '0' : l.gio > dbCong_(now, DB.HEN_XA) ? dbCong_(l.gio, -DB.HEN_XA) : l.gio;
    if (g && (!ke || g < ke)) ke = g;
  });
  return ke;
}
function dbTim_(rows, id, ten) {
  var hit = rows.filter(function (r) { return r.id === String(id || ''); })[0];
  if (!hit) throw apiError_('Không tìm thấy ' + (ten || 'bài') + '.', 'not_found');
  return hit;
}
function dbNhatKy_(l, chu) { l.nhatKy = (l.nhatKy ? l.nhatKy + '\n' : '') + nowIso_().slice(0, 16).replace('T', ' ') + ' ' + chu; if (l.nhatKy.length > 8000) l.nhatKy = '…' + l.nhatKy.slice(-7800); }
function dbLaThat_(kenh) { return dbProp_(DB.P_THAT).split(',').map(function (x) { return x.trim(); }).indexOf(kenh) >= 0; }

/** Danh sách tệp gửi từ trang: chỉ giữ trường cần, mã Drive phải đúng dạng. */
function dbTepVao_(tep) {
  return (Array.isArray(tep) ? tep : []).slice(0, 20).map(function (t) {
    var id = String((t && t.id) || ''), m = /[-\w]{20,}/.exec(id);
    if (!m) throw apiError_('Link Drive không đúng. Dán link chia sẻ của tệp.', 'validation');
    return { id: m[0], loai: t.loai === 'video' ? 'video' : 'anh', ten: String(t.ten || '').slice(0, 200), mb: +t.mb || 0, giay: Math.round(+t.giay || 0), rieng: !!t.rieng };
  });
}

/* ---------------- Trạng thái cho trang ---------------- */

function dbState_(s) {
  var luot = dbDocLuot_(), theoBai = {};
  luot.forEach(function (l) { l.so = dbJson_(l.so, {}); l.dong = dbJson_(l.dong, []); (theoBai[l.bai] = theoBai[l.bai] || []).push(l); });
  var bai = dbDocBai_().map(function (x) {
    return { id: x.id, nguon: x.nguon, ten: x.ten, goc: x.goc, tep: dbJson_(x.tep, []), nguoiDuyetGoc: x.nguoiDuyetGoc, xacNhan: x.xacNhan,
      status: x.status, by: x.by, at: x.at, duyetBy: x.duyetBy, duyetAt: x.duyetAt, note: x.note, rev: x.rev, bang: x.bang, boKenh: dbJson_(x.boKenh, {}), luot: theoBai[x.id] || [],
      vuong: x.status === DB_ST.CHO ? dbLyDoDuyet_(x, theoBai[x.id] || []) : [] };
  });
  bai.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  return {
    ok: true, now: nowIso_(), me: s.name, canEdit: can_(s, 'dangbai.edit'), canAdmin: can_(s, 'dangbai.admin'), isSuper: isSuper_(s),
    kenh: DB.KENH, that: Object.keys(DB.KENH).filter(dbLaThat_), dung: dbJson_(dbProp_(DB.P_DUNG), null), bestcut: dbProp_(DB.P_BC) || 'duyet',
    cachDuyet: dbProp_(DB.P_DUYET) || 'hai', nguoiDuyet: dbNguoiDuyet_(), zalo: can_(s, 'dangbai.admin') ? dbzState_(s) : null,
    ai: ttThu_(function () { return mbAIConf_().ok; }) === true, bai: bai.slice(0, 80),
    deXuat: dbDocDx_().filter(function (d) { return d.status === DB_ST.CHO; })
  };
}

/* ---------------- Nhập, duyệt ---------------- */

/** Vân tay của đúng những gì sẽ lên kênh. Giờ đăng không tính, đổi giờ không cần duyệt lại nội dung. */
function dbVan_(bai, luot) {
  var muoi = dbProp_(DB.P_MUOI);
  if (!muoi) { muoi = randomToken_(); maXoProps_().setProperty(DB.P_MUOI, muoi); }
  var ban = luot.filter(function (l) { return l.bai === bai.id && l.status !== DB_LT.HUY; })
    .map(function (l) { return [l.id, l.kenh, l.tieuDe, l.noiDung, l.the]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
  return hashKey_(muoi, JSON.stringify([bai.id, dbJson_(bai.tep, []).map(function (t) { return t.id; }), ban]).normalize('NFC'));
}

/** Trùng = cùng caption hoặc cùng tệp, trên cùng một kênh. Kênh khác thì được: LinkedIn lỗi, hủy rồi nhập lại riêng LinkedIn là việc bình thường. */
function dbTrung_(bai, luot, x) {
  var tu = Utilities.formatDate(new Date(Date.now() - DB.TRUNG_NGAY * 86400000), TZ, "yyyy-MM-dd'T'HH:mm:ss");
  var rut = function (t) { return autoNorm_(t).replace(/\s+/g, ' ').trim(); }, tep = x.tep.map(function (t) { return t.id; });
  var hit = bai.filter(function (b) {
    if (b.id === x.id || b.status === DB_ST.HUY || b.at < tu) return false;
    var kenh = luot.filter(function (l) { return l.bai === b.id && l.status !== DB_LT.HUY; }).map(function (l) { return l.kenh; });
    if (kenh.length && x.kenh.length && !x.kenh.some(function (k) { return kenh.indexOf(k) >= 0; })) return false;
    return (x.goc && rut(b.goc) === rut(x.goc)) || dbJson_(b.tep, []).some(function (t) { return tep.indexOf(t.id) >= 0; });
  })[0];
  return hit ? hit.ten || hit.id : '';
}

/** b: { id?, rev?, ten, goc, tep, nguoiDuyetGoc, ban: { fb: { dang, tieuDe, noiDung, the, gio, soan } ... }, gui } */
function dbLuu_(s, b) {
  var goc = String(b.goc || '').trim(), tep = dbTepVao_(b.tep), ban = b.ban || {};
  if (ban.fb) ban.fb.noiDung = dbHoa_(ban.fb.noiDung);   // LinkedIn đã viết hoa lúc soạn, người sửa tay sau đó thì giữ theo người sửa
  if (!goc) throw apiError_('Chưa có caption Facebook đã duyệt.', 'validation');
  if (goc.length > 10000) throw apiError_('Caption quá dài.', 'validation');
  var chon = Object.keys(DB.KENH).filter(function (k) { return ban[k] && ban[k].dang; });
  if (b.gui) {
    if (!chon.length) throw apiError_('Chưa chọn kênh nào.', 'validation');
    if (!String(b.nguoiDuyetGoc || '').trim()) throw apiError_('Ghi rõ ai đã duyệt nội dung này.', 'validation');
    var kiem = dbKiemHet_(ban, goc, tep), chan = [];
    chon.forEach(function (k) { kiem[k].forEach(function (x) { if (x.muc === 'chan') chan.push(DB.KENH[k] + ': ' + x.chu); }); });
    if (chan.length) throw apiError_(chan.join(' '), 'validation');
  }
  var lock = lock_();
  try {
    var bai = dbDocBai_(), luot = dbDocLuot_(), now = nowIso_(), x;
    if (b.id) {
      x = dbTim_(bai, b.id);
      if (x.rev !== String(b.rev || '')) throw apiError_('Người khác vừa sửa bài này. Tải lại trang để lấy bản mới.', 'conflict');
      if (x.status === DB_ST.HUY) throw apiError_('Bài đã hủy, không sửa được.', 'bad_state');
      if (luot.some(function (l) { return l.bai === x.id && l.status === DB_LT.DANG && l.gio > now.slice(0, 16); })) throw apiError_('Bài đang được gửi sang kênh để hẹn giờ. Khoảng 10 phút nữa sửa lại giúp.', 'bad_state');
      if (luot.some(function (l) { return l.bai === x.id && [DB_LT.DANG, DB_LT.XONG, DB_LT.XEM].indexOf(l.status) >= 0; }))
        throw apiError_('Bài đã lên hoặc đang lên ít nhất một kênh, không sửa ở đây được nữa. Hủy lượt chưa đăng rồi nhập bài mới.', 'bad_state');
    } else {
      x = { id: newId_(), nguon: s.zalo ? 'Nhóm Zalo' : 'Nhập tay', by: s.name, at: now, xacNhan: '', rev: '0' };
      bai.push(x);
    }
    var trung = dbTrung_(bai, luot, { id: x.id, goc: goc, tep: tep, kenh: chon });
    if (trung) throw apiError_('Trùng với bài "' + trung + '" đã có trong ' + DB.TRUNG_NGAY + ' ngày qua (cùng caption hoặc cùng tệp). Nếu bài đó đã xóa trên kênh: vào trang Ma Loa, thẻ Lịch đăng, bấm bài cũ rồi chọn "Đã xóa trên kênh", xong gửi lại.', 'duplicate');
    if (b.id) dbGoDuoc_(luot, function (l) { return l.bai === x.id; });
    var daDuyet = x.status === DB_ST.OK;
    x.ten = (String(b.ten || '').trim() || mbFirstLine_(goc)).slice(0, 150); x.goc = goc; x.tep = JSON.stringify(tep);
    x.nguoiDuyetGoc = String(b.nguoiDuyetGoc || '').trim().slice(0, 100); x.bang = /^[-\w]{20,}$/.test(String(b.bang || '')) ? String(b.bang) : '';
    var bo = {}, boCu = dbJson_(x.boKenh, {});   // vì sao Ma Loa không đề xuất kênh này; kênh người dùng tự bỏ thì không ghi
    Object.keys(DB.KENH).forEach(function (k) { var v = ban[k] || {}, l = !v.dang && (v.viBo !== undefined ? v.viBo : boCu[k]); if (l) bo[k] = String(l).slice(0, 160); });
    x.boKenh = Object.keys(bo).length ? JSON.stringify(bo) : '';
    x.status = b.gui ? DB_ST.CHO : DB_ST.NHAP; x.duyetBy = ''; x.duyetAt = ''; x.van = ''; x.rev = String((+x.rev || 0) + 1);
    if (daDuyet) x.note = 'Sửa sau khi duyệt lúc ' + now.slice(0, 16).replace('T', ' ') + ', cần duyệt lại.';
    luot = luot.filter(function (l) { return l.bai !== x.id; }).concat(dbTaoLuot_(x, ban));
    dbGhiBai_(bai); dbGhiLuot_(luot);
    log_(s.name, b.gui ? 'dangbai.gui' : 'dangbai.luu', x.ten + (daDuyet ? ' (sửa sau duyệt)' : ''));
    return { ok: true, id: x.id, rev: x.rev };
  } finally { lock.releaseLock(); }
}

function dbTaoLuot_(x, ban) {
  return Object.keys(DB.KENH).filter(function (k) { return ban[k] && ban[k].dang; }).map(function (k) {
    var v = ban[k], gio = dbGioVao_(v.gio);
    return { id: newId_() + k, bai: x.id, kenh: k, tieuDe: String(v.tieuDe || '').trim(), noiDung: String(v.noiDung || '').trim(), the: dbThe_(v.the).join(' '),
      gio: gio, cach: gio ? 'Người chọn' : '', lyDo: '', status: DB_LT.CHO, soan: String(v.soan || 'Người nhập').slice(0, 40), ma: '', link: '', dangLuc: '', nhatKy: '', so: '', hen: '',
      dong: JSON.stringify((Array.isArray(v.dongDau) ? v.dongDau : []).slice(0, 3).map(function (t) { return String(t).slice(0, 200); })) };
  });
}
function dbGioVao_(g) {
  g = String(g || '').trim();
  if (!g) return '';
  g = g.slice(0, 16);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(g) || isNaN(dbMs_(g)) || dbCong_(g, 0) !== g) throw apiError_('Giờ đăng không hợp lệ.', 'validation');
  return g;
}
function dbThe_(t) {
  var o = [];
  (Array.isArray(t) ? t : String(t || '').split(/[\s,]+/)).forEach(function (x) {
    x = String(x).trim().replace(/^#*/, '#'); if (x.length > 1 && o.indexOf(x) < 0) o.push(x);
  });
  return o;
}

/** Duyệt cả ba bản cùng lúc rồi xếp giờ. b: { id, rev, xacNhan: true khi bài có mục cần xác nhận } */
/** b.nhap: người duyệt cho đăng thẳng bản nháp (nhắn qua Zalo, bot đã hỏi lại). Khi đó kiểm đủ những gì dbLuu_ vẫn kiểm lúc gửi duyệt. */
function dbDuyet_(s, b) {
  var mau = dbMau_(), lock = lock_();
  try {
    var bai = dbDocBai_(), luot = dbDocLuot_(), x = dbTim_(bai, b.id);
    if (x.rev !== String(b.rev || '')) throw apiError_('Bài vừa được sửa. Xem lại bản mới rồi duyệt.', 'conflict');
    if (b.nhap && x.status === DB_ST.NHAP) { var thieu = dbNhapThieu_(x, luot); if (thieu) throw apiError_(thieu, 'validation'); }
    else if (x.status !== DB_ST.CHO) throw apiError_('Bài đang ở trạng thái "' + x.status + '", không duyệt được.', 'bad_state');
    if (x.xacNhan && b.xacNhan !== true) throw apiError_('Bài còn mục cần xác nhận: ' + x.xacNhan + '. Tick xác nhận rồi duyệt.', 'validation');
    dbDuyetVao_(x, luot, s.name, DB.CHO_PHUT, mau);
    dbGhiBai_(bai); dbGhiLuot_(luot);
    log_(s.name, 'dangbai.duyet', x.ten + (x.xacNhan ? ' (đã xác nhận: ' + x.xacNhan + ')' : ''));
    return { ok: true, luot: luot.filter(function (l) { return l.bai === x.id; }) };
  } finally { lock.releaseLock(); }
}

function dbNguoiDuyet_() { return dbProp_(DB.P_NGUOI).split(',').map(function (t) { return t.trim(); }).filter(Boolean); }

/** Vì sao bài này phải có người duyệt xem trên trang. Rỗng = người nhập tự lên lịch được (chế độ 'zalo'). */
function dbNhapThieu_(x, luot) {
  var ban = {}, co = luot.filter(function (l) { return l.bai === x.id && l.status === DB_LT.CHO; });
  if (!x.goc) return 'Bản nháp chưa có caption.';
  if (!co.length) return 'Bản nháp chưa soạn bản cho kênh nào.';
  co.forEach(function (l) { ban[l.kenh] = { dang: true, tieuDe: l.tieuDe, noiDung: l.noiDung, the: dbThe_(l.the), soan: l.soan }; });
  var kiem = dbKiemHet_(ban, x.goc, dbJson_(x.tep, [])), o = [];
  co.forEach(function (l) { (kiem[l.kenh] || []).forEach(function (y) { if (y.muc === 'chan') o.push(DB.KENH[l.kenh] + ': ' + y.chu); }); });
  return o.join(' ');
}
function dbLyDoDuyet_(x, luot) {
  var o = [], ds = dbNguoiDuyet_(), ten = String(x.nguoiDuyetGoc || '').trim(), ban = {};
  if ((dbProp_(DB.P_DUYET) || 'hai') !== 'zalo') o.push('Đang đặt mọi bài đều có người duyệt trên trang');
  if (!ten) o.push('Chưa ghi ai đã duyệt nội dung');
  else if (!ds.some(function (d) { return d.toLowerCase() === ten.toLowerCase(); })) o.push(ten + ' chưa có trong danh sách người duyệt');
  if (x.xacNhan) o.push('Cần xác nhận số liệu: ' + x.xacNhan);
  var bo = dbJson_(x.boKenh, {}); Object.keys(bo).forEach(function (k) { ban[k] = { dang: false, viBo: bo[k] }; });
  luot.forEach(function (l) { if (l.status !== DB_LT.HUY) ban[l.kenh] = { dang: true, tieuDe: l.tieuDe, noiDung: l.noiDung, the: dbThe_(l.the), soan: l.soan }; });
  return o.concat(dbLyDoBan_(ban, x.goc, dbJson_(x.tep, [])));
}
function dbLyDoBan_(ban, goc, tep) {
  var o = [], kiem = dbKiemHet_(ban, goc, tep);
  Object.keys(DB.KENH).forEach(function (k) {
    if (ban[k] && !ban[k].dang && /^AI đang bận/.test(ban[k].viBo || '')) o.push('Bài chưa được AI xét có hợp ' + DB.KENH[k] + ' không');
    if (!ban[k] || !ban[k].dang) return;
    if (k !== 'fb' && ban[k].soan === 'Mẫu tạm') o.push('Bản ' + DB.KENH[k] + ' chưa được AI viết lại');
    kiem[k].forEach(function (v) { if (v.muc !== 'tin') o.push(DB.KENH[k] + ': ' + v.chu); });
  });
  return o;
}
function dbKiemApi_(b) {
  var goc = String(b.goc || ''), tep = dbTepVao_(b.tep), ban = b.ban || {}, luot = Object.keys(DB.KENH).filter(function (k) { return ban[k] && ban[k].dang; })
    .map(function (k) { return { kenh: k, tieuDe: ban[k].tieuDe, noiDung: ban[k].noiDung, the: dbThe_(ban[k].the).join(' '), soan: ban[k].soan }; });
  return { ok: true, kiem: dbKiemHet_(ban, goc, tep), vuong: dbLyDoDuyet_({ goc: goc, tep: JSON.stringify(tep), nguoiDuyetGoc: b.nguoiDuyetGoc, xacNhan: b.xacNhan }, luot) };
}

/** Nội dung đã duyệt ngoài trang (Zalo) và máy không thấy điểm nào cần xem lại: người nhập tự lên lịch, không chờ duyệt lần hai. */
function dbLenLich_(s, b) {
  var mau = dbMau_(), lock = lock_();
  try {
    var bai = dbDocBai_(), luot = dbDocLuot_(), x = dbTim_(bai, b.id);
    if (x.rev !== String(b.rev || '')) throw apiError_('Bài vừa được sửa. Tải lại rồi lên lịch.', 'conflict');
    if (x.status !== DB_ST.CHO) throw apiError_('Bài đang ở trạng thái "' + x.status + '", không lên lịch được.', 'bad_state');
    var vuong = dbLyDoDuyet_(x, luot.filter(function (l) { return l.bai === x.id; }));
    if (vuong.length) throw apiError_('Bài này cần người duyệt xem: ' + vuong.join('; ') + '.', 'validation');
    dbDuyetVao_(x, luot, x.nguoiDuyetGoc + ' duyệt ngoài trang, ' + s.name + ' lên lịch', DB.CHO_PHUT, mau);
    dbGhiBai_(bai); dbGhiLuot_(luot);
    log_(s.name, 'dangbai.lenlich', x.ten + ' (' + x.nguoiDuyetGoc + ' duyệt ngoài trang)');
    return { ok: true, luot: luot.filter(function (l) { return l.bai === x.id; }) };
  } finally { lock.releaseLock(); }
}
/** Người trong nhóm Zalo xác nhận CBQL đã phê duyệt ở ngoài: bài sạch thì lên lịch, còn điểm phải xem thì vẫn chờ người duyệt. */
function dbLenLichCbql_(ten, b) {
  var mau = dbMau_(), lock = lock_();
  try {
    var bai = dbDocBai_(), luot = dbDocLuot_(), x = dbTim_(bai, b.id);
    if (x.rev !== String(b.rev)) throw apiError_('Bài vừa được sửa, xem lại bản mới.', 'conflict');
    if (x.status !== DB_ST.CHO) throw apiError_('Bài đang ở trạng thái "' + x.status + '".', 'bad_state');
    var ban = {}; luot.forEach(function (l) { if (l.bai === x.id && l.status !== DB_LT.HUY) ban[l.kenh] = { dang: true, tieuDe: l.tieuDe, noiDung: l.noiDung, the: dbThe_(l.the), soan: l.soan }; });
    var vuong = (x.xacNhan ? ['Cần xác nhận số liệu: ' + x.xacNhan] : []).concat(dbLyDoBan_(ban, x.goc, dbJson_(x.tep, [])));
    if (vuong.length) return { vuong: vuong };
    dbDuyetVao_(x, luot, ten + ' xác nhận ' + b.cbql + ' đã phê duyệt (qua Zalo)', DB.CHO_PHUT, mau);
    dbGhiBai_(bai); dbGhiLuot_(luot); log_(ten, 'dangbai.duyet.cbql', x.ten + ' (' + b.cbql + ' đã phê duyệt)');
    return { luot: luot.filter(function (l) { return l.bai === x.id && l.status === DB_LT.LICH; }) };
  } finally { lock.releaseLock(); }
}
function dbCachDuyet_(s, b) {
  if (['hai', 'zalo'].indexOf(b.cach) < 0) throw apiError_('Cách duyệt không hợp lệ.', 'validation');
  var ds = String(b.nguoi || '').split(',').map(function (t) { return t.trim().slice(0, 40); }).filter(Boolean);
  if (b.cach === 'zalo' && !ds.length) throw apiError_('Ghi ít nhất một người được duyệt.', 'validation');
  maXoProps_().setProperty(DB.P_DUYET, b.cach); dbGhiProp_(DB.P_NGUOI, ds.join(', '));
  log_(s.name, 'dangbai.cachduyet', b.cach + ': ' + ds.join(', '));
  return { ok: true };
}

function dbDuyetVao_(x, luot, who, choPhut, mau) {
  var now = nowIso_(), som = dbCong_(now, choPhut);
  luot.forEach(function (l) {
    if (l.bai !== x.id || l.status !== DB_LT.CHO) return;   // kênh đã đăng, đã chạy thử hay đang lỗi thì giữ nguyên, không xếp lại
    if (l.gio && l.gio < som) throw apiError_(DB.KENH[l.kenh] + ': giờ đăng phải sau lúc duyệt ít nhất ' + choPhut + ' phút.', 'validation');
    if (!l.gio) dbXepGio_(l, luot, mau, som);
    l.status = DB_LT.LICH; l.hen = dbHenDuoc_(l, dbJson_(x.tep, [])) ? 'cho' : '';
    dbNhatKy_(l, 'Duyệt: ' + who + '. Hẹn ' + dbGioChu_(l.gio) + '.');
  });
  x.status = DB_ST.OK; x.duyetBy = who; x.duyetAt = now; x.note = ''; x.van = dbVan_(x, luot);
}

function dbTraLai_(s, b) {
  return dbSua_(s, 'dangbai.tralai', b.id, function (x) {
    if (x.status !== DB_ST.CHO) throw apiError_('Bài không ở trạng thái chờ duyệt.', 'bad_state');
    if (b.rev && x.rev !== String(b.rev)) throw apiError_('Bài vừa được sửa. Xem lại bản mới.', 'conflict');
    if (dbDocLuot_().some(function (l) { return l.bai === x.id && l.status === DB_LT.HEN; })) throw apiError_('Bài còn hẹn giờ trên kênh. Hủy kênh đó trước rồi trả lại.', 'bad_state');
    x.status = DB_ST.NHAP; x.note = 'Trả lại: ' + (String(b.note || '').trim().slice(0, 500) || 'không ghi lý do') + ' (' + s.name + ')'; x.rev = String((+x.rev || 0) + 1);
  });
}

/** b.luot: hủy một kênh; b.id: hủy cả bài. Người có quyền Làm chỉ hủy bài mình nhập, kể cả bài đã lên lịch mà chưa đăng. */
function dbHuy_(s, b) {
  var lock = lock_();
  try {
    var bai = dbDocBai_(), luot = dbDocLuot_(), l0 = b.luot ? dbTim_(luot, b.luot, 'lượt đăng') : null, x = dbTim_(bai, l0 ? l0.bai : b.id);
    if (!can_(s, 'dangbai.admin') && x.by !== s.name) throw apiError_('Bài của người khác: cần quyền Quản lý để hủy.', 'forbidden');
    var n = 0, khop = x.status === DB_ST.OK && x.van === dbVan_(x, luot);
    if (l0 && l0.status === DB_LT.XEM) throw apiError_('Chưa rõ bài đã lên ' + DB.KENH[l0.kenh] + ' hay chưa. Mở kênh xem, bấm "Đã lên" hoặc "Chưa lên" trước rồi hãy hủy.', 'bad_state');
    var go = dbGoHet_(luot, function (l) { return l0 ? l.id === l0.id : l.bai === x.id; }, s.name);   // bài đã giao cho kênh: gỡ được trên kênh rồi mới hủy ở đây
    if (l0 && go.loi.length) throw apiError_(go.loi.join(' '), 'bad_state');
    luot.forEach(function (l) {   // "Cần người xem" giữ nguyên: hủy đi thì nhập lại được, dễ thành hai bài trên kênh
      if (l0 ? l.id !== l0.id : l.bai !== x.id) return;
      var daXoa = b.daXoa === true && l0 && l.status === DB_LT.XONG;   // người đã tự xóa bài trên kênh: bỏ lượt này để nhập lại không bị báo trùng, số đo cũ vẫn giữ
      if (!daXoa && [DB_LT.CHO, DB_LT.LICH, DB_LT.LOI].indexOf(l.status) < 0) return;
      l.status = DB_LT.HUY; dbNhatKy_(l, (daXoa ? 'Bài đã xóa trên kênh: ' : 'Hủy: ') + s.name); n++;
    });
    if (l0 && !n) throw apiError_(l0.status === DB_LT.DANG && l0.gio > nowIso_().slice(0, 16) ? 'Bài đang được gửi sang ' + DB.KENH[l0.kenh] + ' để hẹn giờ. Khoảng 10 phút nữa hủy lại giúp.' : 'Lượt này đang đăng hoặc đã xong, không hủy được nữa.', 'bad_state');
    var con = luot.filter(function (l) { return l.bai === x.id && l.status !== DB_LT.HUY; });
    if (!con.length) x.status = DB_ST.HUY;
    else if (khop) x.van = dbVan_(x, luot);  // bớt một kênh, nội dung các kênh còn lại không đổi; đã lệch từ trước (sửa thẳng trong Sheet) thì để nguyên cho bước đăng chặn lại
    dbGhiBai_(bai); dbGhiLuot_(luot);
    log_(s.name, 'dangbai.huy', x.ten + (l0 ? ' (' + DB.KENH[l0.kenh] + ')' : ''));
    return { ok: true, huy: n, loi: go.loi, con: con.map(function (l) { return { kenh: l.kenh, status: l.status, gio: l.gio }; }) };
  } finally { lock.releaseLock(); }
}

function dbSua_(s, viec, id, fn) {
  var lock = lock_();
  try { var bai = dbDocBai_(), x = dbTim_(bai, id); fn(x); dbGhiBai_(bai); log_(s.name, viec, x.ten); return { ok: true }; }
  finally { lock.releaseLock(); }
}
function dbSuaLuot_(s, viec, id, fn) {
  var lock = lock_();
  try { var luot = dbDocLuot_(), l = dbTim_(luot, id, 'lượt đăng'); fn(l, luot); dbGhiLuot_(luot); log_(s.name, viec, DB.KENH[l.kenh] + ' ' + (l.tieuDe || l.noiDung.slice(0, 60))); return { ok: true, luot: l }; }
  finally { lock.releaseLock(); }
}

function dbDoiGio_(s, b) {
  return dbSuaLuot_(s, 'dangbai.doigio', b.luot, function (l, luot) {
    if (l.status !== DB_LT.LICH && l.status !== DB_LT.HEN) throw apiError_('Chỉ đổi giờ được bài đang chờ đăng.', 'bad_state');
    if (!can_(s, 'dangbai.admin') && dbTim_(dbDocBai_(), l.bai).by !== s.name) throw apiError_('Bài của người khác: cần quyền Quản lý để đổi giờ.', 'forbidden');
    var g = dbGioVao_(b.gio);
    if (!g || g < dbCong_(nowIso_(), 5)) throw apiError_('Chọn giờ sau hiện tại ít nhất 5 phút.', 'validation');
    dbGoDuoc_(luot, function (x) { return x === l; });   // đã giao cho kênh thì gỡ lịch cũ, lượt quét tới giao lại với giờ mới
    dbNhatKy_(l, 'Đổi giờ ' + dbGioChu_(l.gio) + ' sang ' + dbGioChu_(g) + ': ' + s.name);
    l.gio = g; l.cach = 'Người chọn'; l.lyDo = '';
  });
}

/** Chỉ lượt "Lỗi" (chắc chắn chưa lên kênh) mới gửi lại được. "Cần người xem" phải xem trên kênh trước. */
function dbThuLai_(s, b) {
  return dbSuaLuot_(s, 'dangbai.thulai', b.luot, function (l) {
    if (l.status !== DB_LT.LOI) throw apiError_('Chỉ gửi lại được lượt đang ở trạng thái Lỗi.', 'bad_state');
    if (dbTim_(dbDocBai_(), l.bai).status !== DB_ST.OK) throw apiError_('Bài đang chờ duyệt lại. Duyệt xong rồi hãy gửi lại kênh này.', 'bad_state');
    l.status = DB_LT.LICH; l.gio = dbCong_(nowIso_(), 5); l.cach = 'Người chọn'; l.lyDo = ''; l.ma = ''; l.hen = '';
    dbNhatKy_(l, 'Cho gửi lại: ' + s.name);
  });
}

/** Người đã mở kênh xem: b.len = true (đã lên, kèm link) hoặc false (chưa lên, chuyển Lỗi để gửi lại). */
function dbDaXem_(s, b) {
  return dbSuaLuot_(s, 'dangbai.daxem', b.luot, function (l) {
    if (l.status !== DB_LT.XEM) throw apiError_('Lượt này không cần xem.', 'bad_state');
    if (b.len) {
      if (!/^https:\/\/\S+$/.test(String(b.link || ''))) throw apiError_('Dán link bài đã lên kênh.', 'validation');
      l.status = DB_LT.XONG; l.link = String(b.link).slice(0, 600); l.dangLuc = l.dangLuc || nowIso_();
    } else { dbChacChuaLen_(l); l.status = DB_LT.LOI; l.ma = ''; l.hen = ''; }
    dbNhatKy_(l, s.name + ' đã xem trên kênh: ' + (b.len ? 'bài đã lên' : 'bài chưa lên'));
  });
}

function dbDungBam_(s, b) {
  var loi = [];
  if (b.on) {
    maXoProps_().setProperty(DB.P_DUNG, JSON.stringify({ by: s.name, at: nowIso_(), lyDo: String(b.lyDo || '').trim().slice(0, 300) }));
    var lock = null;   // bài đã hẹn trên kênh thì gỡ ngay; gỡ chưa được thì lượt quét sau gỡ tiếp
    try { lock = lock_(); var luot = dbDocLuot_(), go = dbGoHet_(luot, function () { return true; }, s.name + ' dừng mọi bài'); loi = go.loi; if (go.go || loi.length) dbGhiLuot_(luot); }
    catch (e) { if (!e.code) throw e; loi = ['Chưa gỡ được bài đã hẹn trên kênh: ' + e.message]; dbGhiProp_(DB.P_KE, '0'); }
    finally { if (lock) lock.releaseLock(); }
  } else { maXoProps_().deleteProperty(DB.P_DUNG); dbGhiProp_(DB.P_KE, '0'); }
  log_(s.name, b.on ? 'dangbai.dung' : 'dangbai.chaylai', String(b.lyDo || ''));
  return { ok: true, dung: dbJson_(dbProp_(DB.P_DUNG), null), loi: loi };
}
function dbCheDoBestCut_(s, b) {
  if (['duyet', 'tudong'].indexOf(b.cheDo) < 0) throw apiError_('Chế độ không hợp lệ.', 'validation');
  maXoProps_().setProperty(DB.P_BC, b.cheDo); log_(s.name, 'dangbai.bestcut', b.cheDo);
  return { ok: true, bestcut: b.cheDo };
}
function dbKenhThat_(s, b) {
  var k = (Array.isArray(b.kenh) ? b.kenh : []).filter(function (x) { return DB.KENH[x]; });
  k.forEach(function (x) { if (!dbLaThat_(x)) dbSanSang_(x); });   // thiếu chìa thì báo ngay, không đợi tới giờ đăng
  // Bài đã duyệt lúc chạy thử không được tự lên thật: đưa về chờ duyệt.
  var lock = lock_();
  try {
    var moi = k.filter(function (x) { return !dbLaThat_(x); }), bai = dbDocBai_(), luot = dbDocLuot_(), n = 0;
    var canLai = function (x) { return x.status === DB_ST.OK && luot.some(function (l) { return l.bai === x.id && l.status === DB_LT.LICH && moi.indexOf(l.kenh) >= 0; }); }, lai = bai.filter(canLai).map(function (x) { return x.id; });
    dbGoDuoc_(luot, function (l) { return k.indexOf(l.kenh) < 0 || lai.indexOf(l.bai) >= 0; }, true);   // kênh sắp tắt, và bài sắp phải duyệt lại
    bai.forEach(function (x) {
      if (lai.indexOf(x.id) < 0) return;
      x.status = DB_ST.CHO; x.van = ''; x.note = 'Kênh chuyển sang đăng thật, cần duyệt lại.'; n++;
      luot.forEach(function (l) { if (l.bai === x.id && l.status === DB_LT.LICH) { l.status = DB_LT.CHO; l.gio = ''; l.cach = ''; l.lyDo = ''; } });
    });
    if (n) dbGhiBai_(bai);
    dbGhiProp_(DB.P_THAT, k.join(','));
    dbGhiLuot_(luot);
  } finally { lock.releaseLock(); }
  log_(s.name, 'dangbai.kenhthat', k.join(', ') || 'không kênh nào');
  return { ok: true, that: k, duyetLai: n };
}

/* ---------------- Chọn giờ ---------------- */

function dbMs_(iso) { return Date.parse(String(iso).slice(0, 16) + ':00Z'); }   // giờ VN coi như UTC, chỉ để cộng trừ
function dbCong_(iso, phut) { return new Date(dbMs_(iso) + phut * 60000).toISOString().slice(0, 16); }
function dbThu_(iso) { return new Date(String(iso).slice(0, 10) + 'T00:00Z').getUTCDay() || 7; }
function dbGioChu_(iso) { return iso ? iso.slice(11, 16) + ' ' + iso.slice(8, 10) + '/' + iso.slice(5, 7) : ''; }
function dbKhung_(k) { var o = dbJson_(dbProp_(DB.P_KHUNG), {}); return o[k] && o[k].length ? o[k] : DB.KHUNG[k]; }

/** Bài đã đăng của trang SHS kèm giờ và lượt xem: { fb: [{gio, xem, loai}], yt, li }. Bỏ bài dưới 3 ngày vì số chưa ổn. */
function dbMau_() {
  var o = { fb: [], yt: [], li: [] }, han = dbCong_(nowIso_(), -3 * 1440);
  var gio = function (v) { return (v instanceof Date ? toIsoStr_(v) : String(v || '')).replace(' ', 'T').slice(0, 16); };
  var them = function (k, g, xem, loai, tt, ten) { if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(g) && g < han && xem > 0) o[k].push({ gio: g, xem: xem, loai: loai, tt: tt === '' || tt === undefined || tt === null ? null : autoNum_(tt), ten: String(ten || '') }); };
  ttThu_(function () {
    var ss = SpreadsheetApp.openById(AUTO.SRC_ID);
    autoRows_(ss, AUTO.SRC_FB).forEach(function (r) { them('fb', gio(r['Ngày đăng']), autoNum_(r['Lượt xem']), /\/(reel|videos?)\//.test(String(r['Link'])) ? 'video' : 'anh'); });
    autoRows_(ss, AUTO.SRC_YT).forEach(function (r) { them('yt', gio(r['Ngày đăng']), autoNum_(r['Lượt xem']), 'video', null, r['Tiêu đề']); });
  });
  ttThu_(function () {
    var sh = ss_().getSheetByName(DB.SHEET_LI);
    if (sh) autoRows_(ss_(), DB.SHEET_LI).forEach(function (r) { them('li', gio(r['Giờ đăng']), autoNum_(r['Hiển thị']), String(r['Loại'] || 'anh'), r['Tương tác']); });
    var tep = {}; dbDocBai_().forEach(function (b) { var t = dbJson_(b.tep, []); tep[b.id] = !t.length ? 'link' : t[0].loai === 'video' ? 'video' : t.length > 1 ? 'nhieuanh' : 'anh'; });
    dbDocLuot_().forEach(function (l) { var so = dbJson_(l.so, {}); if (l.kenh === 'li' && l.status === DB_LT.XONG && so.d7) them('li', l.dangLuc.slice(0, 16), so.d7.xem, tep[l.bai] || 'anh', so.d7.tt); });
  });
  return o;
}

function dbGiua_(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; }

/** Mỗi khung (giờ ±1 tiếng, cùng loại ngày): số bài và mức chênh so với bài cùng loại. Ít bài thì kéo về 0. */
function dbKhungSo_(mau, khung, cuoiTuan) {
  var giua = {}, theo = {};
  mau.forEach(function (m) { (theo[m.loai] = theo[m.loai] || []).push(m.xem); });
  Object.keys(theo).forEach(function (l) { giua[l] = dbGiua_(theo[l]); });
  var p = function (h) { return +h.slice(0, 2) * 60 + +h.slice(3, 5); }, tong = 0, n = 0;
  mau.forEach(function (m) {
    if ((dbThu_(m.gio) > 5) !== cuoiTuan || Math.abs(p(m.gio.slice(11, 16)) - p(khung)) > 60 || !giua[m.loai]) return;
    n++; tong += Math.log(m.xem / giua[m.loai]) / Math.LN2;
  });
  return { n: n, lech: n ? tong / n : 0, diem: n ? tong / (n + 5) : 0 };
}

/** Chọn giờ cho một lượt: điểm khung + phần thưởng cho khung còn ít số − phạt chờ lâu. Hàm thuần, thử được. */
function dbChonGio_(kenh, mau, som, daHen, khungs) {
  var tot = null, N = mau.length;
  for (var d = 0; d < 10; d++) {
    var ngay = dbCong_(som, d * 1440).slice(0, 10), thu = dbThu_(ngay), ct = thu > 5;
    if (kenh === 'li' && ct) continue;
    if (daHen.filter(function (g) { return g.slice(0, 10) === ngay; }).length >= DB.NGAY_TOI_DA[kenh]) continue;
    khungs.forEach(function (h) {
      var g = ngay + 'T' + h;
      if (g < som) return;
      if (DB.TRANH.some(function (t) { return t.thu === thu && h >= t.tu && h < t.den; })) return;
      if (daHen.some(function (x) { return Math.abs(dbMs_(x) - dbMs_(g)) < DB.CACH_PHUT * 60000; })) return;
      var so = dbKhungSo_(mau, h, ct), diem = so.diem + 0.2 * Math.sqrt(Math.log(N + 1) / (so.n + 1)) - 0.1 * (dbMs_(g) - dbMs_(som)) / 86400000;
      if (!tot || diem > tot.diem) tot = { gio: g, diem: diem, so: so, ct: ct };
    });
  }
  if (!tot) return { gio: dbCong_(som, 60), lyDo: 'Lịch 10 ngày tới đã kín, tạm xếp sau 1 giờ. Nên chọn lại giờ.' };
  var pc = Math.round((Math.pow(2, tot.so.lech) - 1) * 100), nhan = tot.gio.slice(11, 16) + (tot.ct ? ' cuối tuần' : ' ngày thường');
  return { gio: tot.gio, lyDo: tot.so.n >= 8 ? 'Khung ' + nhan + ': ' + tot.so.n + ' bài trước đây, lượt xem ' + (Math.abs(pc) < 5 ? 'ngang mức chung.' : (pc > 0 ? 'cao' : 'thấp') + ' hơn mức chung ' + Math.abs(pc) + '%.')
    : 'Khung ' + nhan + (tot.so.n ? ' mới có ' + tot.so.n + ' bài' : ' chưa có bài nào') + ', chưa đủ để kết luận. Đăng để lấy thêm số.' };
}

function dbXepGio_(l, luot, mau, som) {
  var hen = luot.filter(function (x) { return x !== l && x.kenh === l.kenh && [DB_LT.LICH, DB_LT.HEN, DB_LT.DANG, DB_LT.XONG, DB_LT.THU].indexOf(x.status) >= 0; })
    .map(function (x) { return (x.dangLuc || x.gio).slice(0, 16); }).filter(Boolean);
  var c = dbChonGio_(l.kenh, mau[l.kenh], som, hen, dbKhung_(l.kenh));
  l.gio = c.gio; l.lyDo = c.lyDo; l.cach = 'Máy chọn';
}

/* ---------------- Hẹn giờ trên chính kênh ----------------
 * Duyệt xong, lượt quét tới giao bài kèm giờ đăng cho Facebook, Buffer (LinkedIn); tới giờ kênh tự đăng, mình chỉ kiểm và gửi link.
 * hen: 'cho', 'cho1', 'cho2' = sẽ giao, đã hỏng mấy lần; '' = đăng theo lượt quét như trước (video Facebook, YouTube, hỏng ba lần, bài duyệt trước bản này).
 * Bài đã giao thì sửa, hủy, đổi giờ, dừng đều phải gỡ được trên kênh trước. Gỡ không được thì báo, giữ nguyên trạng thái. */

/** Facebook: chỉ bài chữ, ảnh. Tài liệu Meta không nói rõ cách xem lại và gỡ video đã hẹn, nên video vẫn đăng theo lượt quét. */
function dbHenDuoc_(l, tep) { return DB.HEN.indexOf(l.kenh) >= 0 && !(l.kenh === 'fb' && tep.some(function (t) { return t.loai === 'video'; })); }
function dbCanHen_(l, now) { return l.status === DB_LT.LICH && /^cho/.test(l.hen) && dbLaThat_(l.kenh) && l.gio >= dbCong_(now, DB.HEN_SOM) && l.gio <= dbCong_(now, DB.HEN_XA); }
function dbNenGo_(l) { return !!dbProp_(DB.P_DUNG) || !dbLaThat_(l.kenh) || l.hen === 'go'; }
/** Gỡ mọi bài không được để kênh tự đăng nữa: đang dừng, kênh tắt đăng thật, bài phải duyệt lại trong lúc đang giao. */
function dbGoNen_(luot, bai, chon, ai) {
  var ok = {}; bai.forEach(function (b) { if (b.status === DB_ST.OK) ok[b.id] = 1; });
  luot.forEach(function (l) { if (l.status === DB_LT.HEN && chon(l)) l.hen = ok[l.bai] ? (l.hen === 'go' ? 'cho' : l.hen) : 'go'; });
  var o = dbGoHet_(luot, function (l) { return chon(l) && dbNenGo_(l); }, ai);
  luot.forEach(function (l) { if (l.status === DB_LT.LICH && !ok[l.bai] && chon(l)) { l.status = DB_LT.CHO; l.gio = ''; } });
  return o;
}
/** Gỡ trên kênh các bài đã hẹn thỏa chon, đưa về "Đã lên lịch". Chưa ghi bảng. Trả { go, loi: [câu cho người đọc] }. */
function dbGoHet_(luot, chon, ai) {
  var o = { go: 0, loi: [], len: 0 };
  luot.forEach(function (l) {
    if (l.status !== DB_LT.HEN || !chon(l)) return;
    try {
      if (dbGoHen_(l) === 'len') { o.len++; l.hen = 'go'; if (l.gio > nowIso_().slice(0, 16)) l.gio = nowIso_().slice(0, 16); o.loi.push(DB.KENH[l.kenh] + ': bài đã lên kênh, không gỡ ở đây được.'); return; }
      l.status = DB_LT.LICH; l.ma = ''; l.hen = 'cho'; o.go++; dbNhatKy_(l, 'Gỡ lịch hẹn trên ' + DB.KENH[l.kenh] + (ai ? ': ' + ai : '') + '.');
    } catch (e) { var c = dbSach_(e && e.message || e); o.loi.push(DB.KENH[l.kenh] + ': bài vẫn đang hẹn ' + dbGioChu_(l.gio) + ' trên kênh, chưa gỡ được. ' + c); dbNhatKy_(l, 'Chưa gỡ được lịch hẹn. ' + c); }
  });
  return o;
}
/** Như trên, nhưng còn bài chưa gỡ được thì dừng cả thao tác. Bài nào gỡ rồi vẫn ghi lại đúng trạng thái. */
function dbGoDuoc_(luot, chon, keLen) {   // keLen: bài vừa lên kênh thì không vướng gì, lượt quét tới tự ghi "Đã đăng"
  var o = dbGoHet_(luot, chon, '');
  if (o.loi.length <= (keLen ? o.len : 0)) return;
  dbGhiLuot_(luot);
  throw apiError_(o.loi.join(' '), 'bad_state');
}
/** Người xem nói bài chưa lên: nếu từng giao hẹn giờ thì phải chắc kênh không còn giữ, kẻo gửi lại thành hai bài. */
function dbChacChuaLen_(l) {
  if (!l.hen) return;
  try { if (!l.ma) l.ma = dbHenTim_(l); if (l.ma && dbGoHen_(l) === 'len') throw dbLoi_('kênh báo bài đã lên, mở kênh lấy link.', true); }
  catch (e) { throw apiError_(DB.KENH[l.kenh] + ': ' + dbSach_(e && e.message || e), 'bad_state'); }
}

/* ---------------- Lịch quét 10 phút: giao bài, kiểm bài, đăng phần không hẹn được ---------------- */

function dbQuet() {
  var now = nowIso_(), h = +now.slice(11, 13);
  maXoProps_().setProperty(DB.P_NHIP, now);   // đèn trạng thái xem lịch còn chạy không
  ttThu_(dbDoiNhip_);
  if (h >= DB.FROM_HOUR && h <= DB.TO_HOUR) ttThu_(dbBestCut_);   // bài người hẹn ngoài khung này (VD 23h) vẫn đăng đúng giờ
  ttThu_(dbZalo);
  var ke = dbProp_(DB.P_KE);
  if (!ke || ke > now.slice(0, 16)) return;
  var t0 = Date.now();
  for (var i = 0; i < 6 && Date.now() - t0 < 200000; i++) if (!dbMotLuot_()) break;
}

/** Xử lý một việc tới lượt. Trả false khi hết việc.
 *  kieu: 'dang' đăng ngay (cách cũ) | 'hen' giao cho kênh kèm giờ | 'hoi' hỏi kết quả bài đã gửi hoặc đã hẹn | 'tim' giao mà mất trả lời, dò xem kênh đã nhận chưa */
function dbMotLuot_() {
  var lock = lock_(), viec = null, bai, x, that = false, kieu = 'dang';
  try {
    var luot = dbDocLuot_(), now = nowIso_(), doi = false, dangGiao = function (l) { return l.status === DB_LT.DANG && !l.ma && /^cho/.test(l.hen); };
    bai = dbDocBai_();
    // Lượt trước bị ngắt giữa chừng: không biết bài đã lên chưa, để người xem. Lượt chờ nền tảng xử lý (có mã) thì hỏi lại.
    luot.forEach(function (l) {
      if (l.status !== DB_LT.DANG || dbMs_(now) - dbMs_(l.dangLuc) < 20 * 60000) return;
      if (l.ma && dbMs_(now) - dbMs_(l.dangLuc) < 180 * 60000) return;
      if (dangGiao(l) && l.gio > dbCong_(now, -20)) return;   // giao hẹn giờ mà chưa rõ kênh nhận chưa: còn dò được
      l.status = DB_LT.XEM; dbNhatKy_(l, 'Không nhận được kết quả. Mở kênh xem bài đã lên chưa.'); doi = true; dbBaoLoi_(l, bai);
    });
    // Đang dừng mọi bài, hoặc kênh vừa tắt đăng thật, mà kênh còn giữ bài hẹn: gỡ tiếp.
    var conHen = {}; luot.forEach(function (l) { if (l.status === DB_LT.HEN && l.gio > dbCong_(now, 2) && dbNenGo_(l) && !dbDaHoi_(l)) conHen[l.id] = 1; });
    var go = Object.keys(conHen).length ? dbGoNen_(luot, bai, function (l) { return conHen[l.id]; }, '') : { go: 0, loi: [] };
    if (go.go || go.loi.length) doi = true;
    var cho = null;
    luot.some(function (l) { if ((l.status === DB_LT.DANG && l.ma || l.status === DB_LT.HEN && l.gio < now.slice(0, 16)) && !dbDaHoi_(l)) cho = l; return !!cho; });
    if (cho) { viec = cho; kieu = 'hoi'; }
    else if ((viec = luot.filter(function (l) { return dangGiao(l) && dbMs_(now) - dbMs_(l.dangLuc) >= 8 * 60000 && !dbDaHoi_(l); })[0])) kieu = 'tim';
    else if (!dbProp_(DB.P_DUNG)) {
      var som = function (a, b) { return a.gio < b.gio ? -1 : 1; };
      viec = luot.filter(function (l) { return l.status === DB_LT.LICH && l.gio <= now.slice(0, 16); }).sort(som)[0];
      if (!viec && (viec = luot.filter(function (l) { return dbCanHen_(l, now); }).sort(som)[0])) kieu = 'hen';
      if (viec) {
        x = bai.filter(function (b) { return b.id === viec.bai; })[0]; doi = true;
        if (!x || x.status !== DB_ST.OK || !x.van || x.van !== dbVan_(x, luot)) {
          viec.status = DB_LT.XEM; dbNhatKy_(viec, 'Nội dung khác bản đã duyệt, không đăng. Mở bài, xem lại và duyệt lại.');
          if (x && x.status === DB_ST.OK) { x.status = DB_ST.CHO; x.van = ''; x.note = 'Nội dung đổi sau khi duyệt, cần duyệt lại.'; x.rev = String((+x.rev || 0) + 1);
            dbGoNen_(luot, bai, function (l) { return l.bai === x.id; }, 'bài phải duyệt lại');
            luot.forEach(function (l) { if (l.bai === x.id && (l.status === DB_LT.LICH || l === viec)) { l.status = DB_LT.CHO; l.gio = ''; } }); dbGhiBai_(bai); }
          dbBaoLoi_(viec, bai); dbGhiLuot_(luot); return true;
        }
        if (kieu === 'dang' && dbMs_(now) - dbMs_(viec.gio) > DB.TRE_PHUT * 60000) {
          var cu = viec.gio; dbXepGio_(viec, luot, dbMau_(), dbCong_(now, 15));
          dbNhatKy_(viec, 'Lỡ giờ ' + dbGioChu_(cu) + ', chuyển sang ' + dbGioChu_(viec.gio) + '.'); dbGhiLuot_(luot); return true;
        }
        viec.status = DB_LT.DANG; viec.dangLuc = now; viec.ma = ''; if (kieu === 'dang') viec.hen = '';
      }
    }
    if (doi) dbGhiLuot_(luot);
    if (!viec) { if (!doi) dbGhiProp_(DB.P_KE, dbKe_(luot)); return false; }
    that = kieu !== 'dang' || dbLaThat_(viec.kenh);   // đã gửi hoặc đã giao nghĩa là thật, dù kênh vừa bị tắt đăng thật
    SpreadsheetApp.flush();   // dấu "Đang đăng" phải nằm trong Sheet trước khi gọi nền tảng
  } finally { lock.releaseLock(); }

  x = x || bai.filter(function (b) { return b.id === viec.bai; })[0];
  var kq, ghi = [], hoi = kieu === 'hoi' || kieu === 'tim', truoc = viec.status, ma = viec.ma;
  try { kq = kieu === 'tim' ? dbHenDo_(viec) : kieu === 'hoi' ? (viec.status === DB_LT.HEN ? dbHenHoi_(viec) : dbHoi_(viec)) : dbDang_(viec, dbJson_(x.tep, []), that, ghi, kieu === 'hen'); }
  catch (e) { kq = hoi ? { cho: true, hut: dbSach_(e && e.message || e) } : { loi: dbSach_(e && e.message || e), chacChan: !!(e && e.chacChan) }; }

  if (that && viec.kenh === 'fb' && kq.link && !kq.loi && !kq.cho) kq.an = dbFbAn_(kq.link);
  var bao = null, xem = ''; lock = lock_();
  try {
    var ds = dbDocLuot_(), l = ds.filter(function (y) { return y.id === viec.id; })[0], tre = dbMs_(nowIso_()) - dbMs_(viec.gio);
    if (!l || l.status !== truoc || l.ma !== ma) return true;   // trong lúc hỏi, bài đã được gỡ, sửa hoặc hủy
    if (truoc === DB_LT.HEN && kq.cho) {   // tới giờ mà kênh chưa báo đã đăng: đợi thêm, quá lâu thì nhờ người xem
      if (tre < (kq.hut ? 180 : 60) * 60000) return true;
      l.status = DB_LT.XEM; dbNhatKy_(l, 'Quá giờ hẹn ' + Math.round(tre / 60000) + ' phút mà chưa thấy ' + DB.KENH[l.kenh] + ' báo đã đăng. Mở kênh xem.' + (kq.hut ? ' ' + kq.hut : '')); dbBaoLoi_(l, bai);
    }
    else if (kq.hut) { dbNhatKy_(l, 'Chưa hỏi được kết quả: ' + kq.hut); dbGhiLuot_(ds); return true; }
    else if (kq.hen) {
      l.status = DB_LT.HEN; l.ma = kq.ma; l.dangLuc = ''; xem = kq.ghiChu || '';
      dbNhatKy_(l, 'Đã giao cho ' + DB.KENH[l.kenh] + ', hẹn ' + dbGioChu_(l.gio) + '.' + (xem ? ' ' + xem : ''));
      dbGoNen_(ds, dbDocBai_(), function (y) { return y === l; }, 'vừa có lệnh mới');   // người bấm dừng, tắt kênh hoặc bắt duyệt lại đúng lúc đang giao
    }
    else if (kq.loi && (kieu === 'hen' || kieu === 'tim')) {
      if (!kq.chacChan) dbNhatKy_(l, 'Chưa rõ ' + DB.KENH[l.kenh] + ' đã nhận lịch chưa, lượt quét sau dò lại. ' + kq.loi);
      else { l.hen = { cho: 'cho1', cho1: 'cho2' }[l.hen] || ''; l.status = DB_LT.LICH; l.dangLuc = ''; dbNhatKy_(l, 'Chưa hẹn được trên ' + DB.KENH[l.kenh] + '. ' + kq.loi + (l.hen ? ' Lượt quét sau thử lại.' : ' Tới giờ sẽ đăng thẳng.')); dbGoNen_(ds, dbDocBai_(), function (y) { return y === l; }, ''); }
    }
    else if (kq.loi) { l.status = kq.chacChan ? DB_LT.LOI : DB_LT.XEM; dbNhatKy_(l, (kq.chacChan ? 'Chưa lên kênh. ' : 'Không chắc bài đã lên chưa, mở kênh xem. ') + kq.loi); dbBaoLoi_(l, bai); }
    else if (kq.cho) { if (hoi) return true; l.ma = kq.ma; dbNhatKy_(l, 'Đã gửi, chờ nền tảng xử lý.'); }
    else {
      l.status = that ? DB_LT.XONG : DB_LT.THU; l.ma = kq.ma || l.ma; l.link = kq.link || ''; l.dangLuc = truoc === DB_LT.HEN ? l.gio : nowIso_();
      dbNhatKy_(l, that ? 'Đã đăng.' + (kq.ghiChu ? ' ' + kq.ghiChu : '') + (kq.an ? ' ' + DBK.AN : '') : 'CHẠY THỬ, không gửi gì lên kênh. Gói tin sẽ gửi:\n' + ghi.join('\n'));
    }
    if (kq.an && l.status === DB_LT.XONG) dbBaoLoi_(l, bai);
    dbGhiLuot_(ds); bao = l;
    log_('Ma Loa', 'dangbai.dang', DB.KENH[l.kenh] + ': ' + l.status + ' – ' + (x ? x.ten : ''));
  } finally { lock.releaseLock(); }
  if (bao) ttThu_(function () { if (bao.status === DB_LT.HEN && xem) dbzBaoHen_(bao, x, xem); else dbzBaoDang_(bao, x); });
  return true;
}
/** Mỗi lượt quét chỉ hỏi lại một bài một lần. */
function dbDaHoi_(l) { var c = CacheService.getScriptCache(), k = 'db_hoi_' + l.id; if (c.get(k)) return true; c.put(k, '1', 240); return false; }

function dbBatLich() {
  dbTatLich();
  dbLichQuet_();
  ScriptApp.newTrigger('dbSang').timeBased().everyDays(1).atHour(9).inTimezone(TZ).create();
  return 'Đã bật lịch Ma Loa. Kênh đăng thật: ' + (dbProp_(DB.P_THAT) || 'không kênh nào, đang chạy thử') + '.';
}
/** Luôn chỉ còn đúng một lịch quét. */
function dbLichQuet_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dbQuet') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dbQuet').timeBased().everyMinutes(DB.QUET_PHUT).create();
  maXoProps_().setProperty(DB.P_QUET, String(DB.QUET_PHUT));
}
/** Lịch cũ đang chạy thì lượt quét đầu tiên sau khi đưa mã mới lên tự đổi nhịp, không ai phải bấm. Đã tắt lịch thì hàm này không chạy. */
function dbDoiNhip_() {
  if (dbProp_(DB.P_QUET) === String(DB.QUET_PHUT)) return;
  var lock = lock_();
  try { if (dbProp_(DB.P_QUET) !== String(DB.QUET_PHUT)) dbLichQuet_(); } finally { lock.releaseLock(); }
}
function dbTatLich() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['dbQuet', 'dbSang'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
}

/* ---------------- Mail ---------------- */

/** Người nhận ở Script property DB_MAIL_TO; bỏ trống thì không gửi. Mail hỏng không được làm hỏng việc đăng. */
function dbMail_(tieuDe, dong) {
  MAXO.MAIL.maloa = MAXO.MAIL.maloa || { name: 'Ma Loa', to: 'DB_MAIL_TO', count: 'DB_MAIL_', perDay: 6, noiBo: true };
  if (!dbProp_('DB_MAIL_TO')) return;
  try { maXoGuiMail_('maloa', '[Ma Loa] ' + tieuDe, dong.map(function (d) { return '<p>' + macatEsc_(d) + '</p>'; }).join('') + '<p>Xem và xử lý ở trang Ma Loa trên dashboard.</p>'); }
  catch (e) { console.warn('Ma Loa không gửi được mail: ' + (e && e.message || e)); }
}
function dbBaoLoi_(l, bai) {
  var x = bai.filter(function (b) { return b.id === l.bai; })[0], ten = x ? x.ten : '';
  dbMail_(DB.KENH[l.kenh] + ' ' + l.status.toLowerCase() + ': ' + ten, [l.nhatKy.split('\n').pop()]);
}

/* ---------------- Best cut của Ma Cắt ---------------- */

/** Đọc Mail_Ma_Cat.json của số trong 3 ngày gần nhất. Mỗi reel thành một bài; không nhập trùng theo mã tệp. */
function dbBestCut_() {
  var c = CacheService.getScriptCache();
  if (c.get('db_bc')) return; c.put('db_bc', '1', 3000);   // khoảng 50 phút xem Drive một lần
  var from = dbCong_(nowIso_(), -3 * 1440).slice(0, 10);
  macatSo_().filter(function (f) { return f.ngay >= from; }).forEach(function (f) {
    var hit = macatList_(f.id).filter(function (x) { return x.name === MACAT.FILE; })[0];
    if (hit) dbNhapBestCut_(JSON.parse(macatGet_('https://drive.google.com/uc?export=download&id=' + hit.id).replace(/^\uFEFF/, '')));
  });
}

function dbNhapBestCut_(d) {
  var chung = Array.isArray(d.canXacNhan) ? d.canXacNhan : [], them = [];
  (d.reels || []).slice(0, DB.BC_TOI_DA).forEach(function (r) {
    var tep = dbTepVao_([{ id: r.id, loai: 'video', ten: r.ten, giay: dbGiay_(r.dai) }]);
    if (dbDocBai_().some(function (b) { return dbJson_(b.tep, []).some(function (t) { return t.id === tep[0].id; }); })) return;
    var goc = String(r.caption || '').trim();
    // Bản cũ của Ma Cắt để chung một danh sách cho mọi reel: không tách được thì gắn cho tất cả.
    var xn = (Array.isArray(r.canXacNhan) ? r.canXacNhan : chung).join('; ');
    var soan = goc ? dbSoan_(goc, tep) : null, x = { id: newId_(), nguon: 'Ma Cắt', ten: String(r.ten).slice(0, 150), goc: goc, tep: JSON.stringify(tep), nguoiDuyetGoc: '',
      xacNhan: xn, status: goc ? DB_ST.CHO : DB_ST.NHAP, by: 'Ma Cắt', at: nowIso_(), duyetBy: '', duyetAt: '', van: '', note: goc ? '' : 'Thiếu caption, cần bổ sung.', rev: '1', boKenh: soan ? JSON.stringify(dbViBo_(soan.ban)) : '' };
    var vuong = soan ? dbVuong_(x, soan) : ['thiếu caption'], tuDong = dbProp_(DB.P_BC) === 'tudong' && !vuong.length, mau = tuDong ? dbMau_() : null, lock = lock_();
    try {
      var bai = dbDocBai_(), luot = dbDocLuot_();
      bai.push(x); if (soan) luot = luot.concat(dbTaoLuot_(x, soan.ban));
      if (tuDong) dbDuyetVao_(x, luot, 'Tự động (best cut)', DB.CHO_PHUT_TU_DONG, mau);
      else if (dbProp_(DB.P_BC) === 'tudong') x.note = 'Không tự đăng vì: ' + vuong.join('; ') + '.';
      dbGhiBai_(bai); dbGhiLuot_(luot);
      them.push(x.ten + ': ' + (tuDong ? 'tự đăng, ' + luot.filter(function (l) { return l.bai === x.id; }).map(function (l) { return DB.KENH[l.kenh] + ' ' + dbGioChu_(l.gio); }).join(', ') + '. Bấm dừng hoặc hủy trước giờ đó nếu không dùng.'
        : (goc ? 'chờ duyệt' : 'thiếu caption') + (xn ? '. Cần xác nhận: ' + xn : '')));
    } finally { lock.releaseLock(); }
  });
  if (them.length) { log_('Ma Loa', 'dangbai.bestcut.nhap', them.length + ' reel số ' + d.ngay); dbMail_(them.length + ' best cut số ' + String(d.ngay || '').split('-').reverse().join('/'), them); }
  return them;
}

/** Vì sao một best cut chưa được tự đăng. Rỗng = đủ điều kiện. */
function dbVuong_(x, soan) {
  return (x.xacNhan ? ['Có số cần TT Phân tích xác nhận'] : []).concat(dbLyDoBan_(soan.ban, x.goc, dbJson_(x.tep, []))).map(function (t) { return t.replace(/\.$/, ''); });
}
function dbGiay_(t) { var p = String(t || '').split(':').map(Number); return p.length === 2 && !p.some(isNaN) ? p[0] * 60 + p[1] : 0; }

/* ---------------- Đo và đề xuất ---------------- */

function dbSang() { ttThu_(dbDo_); if (dbThu_(nowIso_()) === 1) ttThu_(dbDeXuat_); }

/** Chụp số sau 1, 3, 7 ngày. Facebook, YouTube lấy từ Sheet Số liệu kênh (đã cập nhật 7h sáng); LinkedIn hỏi Buffer. */
function dbDo_() {
  var now = nowIso_(), can = dbDocLuot_().filter(function (l) { return l.status === DB_LT.XONG && dbMoc_(l, now); });
  if (!can.length) return 0;
  var src = ttThu_(autoReadSource_), kq = {};
  can.forEach(function (l) {
    var m = l.kenh === 'li' ? ttThu_(function () { return dbSoLi_(l.ma); }) : (src.hong ? null : (src.metrics[DB.KENH[l.kenh] + '|' + l.ma] || autoMetricFor_(src, l.link)));
    if (m && !m.hong && (m.views !== null || m.eng !== null)) kq[l.id] = { xem: m.views, tt: m.eng, luc: now.slice(0, 16) };
  });
  var lock = lock_(), n = 0;
  try {
    var ds = dbDocLuot_();
    ds.forEach(function (l) { if (!kq[l.id]) return; var so = dbJson_(l.so, {}); so['d' + dbMoc_(l, now)] = kq[l.id]; l.so = JSON.stringify(so); n++; });
    if (n) dbGhiLuot_(ds);
  } finally { lock.releaseLock(); }
  return n;
}
function dbMoc_(l, now) {
  var tuoi = Math.floor((dbMs_(now) - dbMs_(l.dangLuc)) / 86400000), so = dbJson_(l.so, {});
  var m = DB.DO_NGAY.filter(function (d) { return tuoi >= d; }).pop();
  return m && !so['d' + m] && tuoi <= m + 3 ? m : 0;
}

/** Thứ Hai: so các nhóm có từ 5 bài trở lên, chênh từ 25%. Chỉ đề xuất, người có quyền Quản lý bấm mới áp dụng. */
function dbDeXuat_() {
  var mau = dbMau_(), moi = [];
  Object.keys(DB.KENH).forEach(function (k) {
    var kh = dbKhung_(k), so = kh.map(function (h) { var x = dbKhungSo_(mau[k], h, false); x.h = h; return x; }).filter(function (x) { return x.n >= 10; });
    so.sort(function (a, b) { return b.lech - a.lech; });
    var ph = function (l) { return Math.round((Math.pow(2, l) - 1) * 100); };
    if (so.length >= 2 && kh.length > 3 && ph(so[0].lech - so[so.length - 1].lech) >= 25) {
      var kem = so[so.length - 1];
      moi.push({ kenh: k, loai: 'Khung giờ', noi: 'Bỏ khung ' + kem.h + ' trên ' + DB.KENH[k], canCu: 'Khung ' + kem.h + ': ' + kem.n + ' bài; khung ' + so[0].h + ': ' + so[0].n + ' bài, lượt xem cao hơn ' + ph(so[0].lech - kem.lech) + '%. Hai nhóm có thể khác nhau về chủ đề.',
        giaTri: JSON.stringify(kh.filter(function (h) { return h !== kem.h; })) });
    }
    // Có số tương tác thì so tương tác (chênh rõ hơn lượt xem), không thì so lượt xem.
    var ten = { anh: 'một ảnh', nhieuanh: 'nhiều ảnh', video: 'video', link: 'dẫn link' }, coTt = mau[k].length > 0 && mau[k].every(function (m) { return m.tt !== null; }), theo = {};
    mau[k].forEach(function (m) { (theo[m.loai] = theo[m.loai] || []).push(coTt ? m.tt : m.xem); });
    var nhom = Object.keys(theo).filter(function (l) { return theo[l].length >= 5; }).map(function (l) { return { l: ten[l] || l, n: theo[l].length, g: dbGiua_(theo[l]) }; }).sort(function (a, b) { return b.g - a.g; });
    var a = nhom[0], z = nhom[nhom.length - 1], dv = coTt ? ' tương tác' : ' lượt xem';
    if (nhom.length >= 2 && a.g >= z.g * (coTt ? 1.5 : 1.25)) moi.push({ kenh: k, loai: 'Cách viết', noi: DB.KENH[k] + ': ưu tiên bài ' + a.l + ' hơn bài ' + z.l,
      canCu: 'Bài ' + a.l + ' (' + a.n + ' bài): thường được ' + Math.round(a.g) + dv + '. Bài ' + z.l + ' (' + z.n + ' bài): ' + Math.round(z.g) + '. Chủ đề khác nhau cũng có thể là lý do.', giaTri: 'Khi có đủ hình, ưu tiên bài ' + a.l + '.' });
  });
  var th = dbTieuDeHoa_(mau.yt);
  if (th) moi.push(th);
  var lock = lock_();
  try {
    var ds = dbDocDx_(), tu = dbCong_(nowIso_(), -30 * 1440);
    moi = moi.filter(function (m) { return !ds.some(function (d) { return d.kenh === m.kenh && d.noi === m.noi && (d.status === DB_ST.CHO || d.at > tu); }); });
    moi.forEach(function (m) { m.id = newId_(); m.at = nowIso_(); m.status = DB_ST.CHO; m.by = ''; m.xuLyLuc = ''; ds.push(m); });
    if (moi.length) writeTable_(sheet_(DB.SHEET_DX, DB_DX_COLS), DB_DX_COLS, ds);
  } finally { lock.releaseLock(); }
  if (moi.length) dbMail_(moi.length + ' đề xuất cải tiến', moi.map(function (m) { return m.noi + '. ' + m.canCu; }));
  return moi;
}

/** Tiêu đề YouTube viết hoa hết hay viết thường thì hơn: để số của chính kênh trả lời (anh Hiệp 29/12/2026: "tuỳ thuật toán").
 *  Mặc định viết thường. Chỉ khi nhóm viết hoa có số cao hơn rõ mới đề xuất đổi. */
function dbTieuDeHoa_(yt) {
  var hoa = [], thuong = [];
  yt.forEach(function (m) {
    var chu = m.ten.replace(/[^A-Za-zÀ-ỹ]/g, ''), n = chu.split('').filter(function (c) { return c === c.toUpperCase(); }).length;
    if (chu.length >= 8) (n / chu.length >= 0.7 ? hoa : thuong).push(m.xem);
  });
  if (hoa.length < 8 || thuong.length < 8) return null;
  var h = dbGiua_(hoa), t = dbGiua_(thuong);
  if (h < t * 1.25) return null;
  return { kenh: 'yt', loai: 'Cách viết', noi: 'YouTube: viết hoa hết tiêu đề video', giaTri: 'Tiêu đề YouTube viết hoa cả câu (thay cho quy tắc không viết hoa cả câu).',
    canCu: 'Tiêu đề viết hoa (' + hoa.length + ' video): thường được ' + Math.round(h) + ' lượt xem. Tiêu đề viết thường (' + thuong.length + ' video): ' + Math.round(t) + '. Chủ đề, độ dài video khác nhau cũng có thể là lý do. YouTube khuyên hạn chế viết hoa cả câu.' };
}

function dbDeXuatXuLy_(s, b) {
  var lock = lock_();
  try {
    var ds = dbDocDx_(), d = dbTim_(ds, b.id, 'đề xuất');
    if (d.status !== DB_ST.CHO) throw apiError_('Đề xuất này đã xử lý.', 'bad_state');
    d.status = b.ap ? 'Đã áp dụng' : 'Bỏ qua'; d.by = s.name; d.xuLyLuc = nowIso_();
    if (b.ap && d.loai === 'Khung giờ') { var o = dbJson_(dbProp_(DB.P_KHUNG), {}); o[d.kenh] = JSON.parse(d.giaTri); maXoProps_().setProperty(DB.P_KHUNG, JSON.stringify(o)); }
    if (b.ap && d.loai === 'Cách viết') { var g = dbJson_(dbProp_(DB.P_GHICHU), {}); g[d.kenh] = (g[d.kenh] || []).concat(d.giaTri).slice(-8); maXoProps_().setProperty(DB.P_GHICHU, JSON.stringify(g)); }
    writeTable_(sheet_(DB.SHEET_DX, DB_DX_COLS), DB_DX_COLS, ds);
    log_(s.name, 'dangbai.dexuat', d.status + ': ' + d.noi);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
