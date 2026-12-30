/* =========================================================================
 * Đèn trạng thái các Ma trên Tàu Marcom (bản nháp 28/12/2026)
 *
 * Mỗi giờ (7h–21h) lịch ttQuet xem dấu vết thật từng Ma để lại (nhật ký, giờ gửi mail, ngày mới nhất
 * của số liệu) rồi chấm đèn: xanh (đúng nhịp), vàng (cần để ý), đỏ (có lỗi), xám (tắt, tạm dừng, chưa nối).
 * Có vấn đề mới thì gửi một mail tới TT_MAIL_TO, mỗi vấn đề báo một lần cho tới khi hết.
 *
 * Chỉ ĐỌC dữ liệu của các Ma, không sửa, không chạy thay Ma nào. Ma Tai chỉ xem ngày có tin mới nhất.
 * Không đưa nguyên văn lỗi API ra trang hay mail, vì chuỗi lỗi có thể kèm mã truy cập.
 *
 * Bật: đặt Script property TT_MAIL_TO rồi chạy ttBatLich một lần. Tắt: ttTatLich. Bỏ trống TT_MAIL_TO thì chỉ có đèn, không có mail.
 * Phần chấm đèn (ttCham_) không gọi dịch vụ Google, thử được bằng tools/thu-den-trang-thai.js.
 * ========================================================================= */

var TT = {
  P_KQ: 'TT_KQ',         // kết quả lần quét gần nhất
  P_BAO: 'TT_BAO',       // các vấn đề đã báo mail
  P_MASO: 'TT_MASO',     // lần cuối Ma Số hỏi việc (MarcomTong.gs ghi)
  FROM_HOUR: 7, TO_HOUR: 21,
  // Lịch và số phút chờ trước khi coi là trễ. thu: 1 = thứ Hai … 7 = Chủ nhật.
  LICH: {
    maxo: { gio: ['10:52', '13:52', '16:52'], cho: 90, thu: [1, 2, 3, 4, 5, 6, 7] },
    macat: { gio: ['09:37'], cho: 270, thu: [1] },
    maloa: { cho: 60 },    // lịch 10 phút, quá 60 phút không chạy là trễ
    maso: { gio: ['14:00'], cho: 120, thu: [1, 2, 3, 4, 5] },
    mlc: { gio: ['08:30'], cho: 60, thu: [1, 2, 3, 4, 5] },
    kenh: { gio: ['07:00'], cho: 120, thu: [1, 2, 3, 4, 5, 6, 7] },
    dongbo: { gio: ['08:00'], cho: 120, thu: [1, 2, 3, 4, 5, 6, 7] }
  },
  // Số ngày số liệu được phép chậm. YouTube Analytics thường trả số chậm hơn các kênh khác.
  CHAM: { fb: 2, web: 2, yt: 4 },
  TIN: 2,                // Ma Tai: quá số ngày này không có tin mới thì vàng
  PHIEN: 7               // phiên Ma Xó còn từng này ngày thì nhắc cấp lại
};
var TT_BAC = { xam: 0, xanh: 1, vang: 2, do: 3 };

/* ---------------- Lịch, API ---------------- */

function ttQuet() {
  var h = +Utilities.formatDate(new Date(), TZ, 'H');
  if (h < TT.FROM_HOUR || h > TT.TO_HOUR) return;
  ttBao_(ttCapNhat_());
}

function ttBatLich() {
  ttTatLich();
  ScriptApp.newTrigger('ttQuet').timeBased().everyHours(1).create();
  ttCapNhat_();
  return 'Đã bật đèn trạng thái.';
}

function ttTatLich() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'ttQuet') ScriptApp.deleteTrigger(t); });
}

/** hub.status: trả kết quả lần quét gần nhất. Trang tự ghi "chưa cập nhật" khi lần quét đã cũ. */
function hubStatus_() {
  var kq = null;
  try { kq = JSON.parse(maXoProps_().getProperty(TT.P_KQ) || 'null'); } catch (e) { kq = null; }
  return { ok: true, at: kq ? kq.at : '', now: nowIso_(), items: kq ? kq.items : [] };
}

function ttCapNhat_() {
  var src = ttDoc_(), kq = { at: src.now, items: ttCham_(src) };
  // Trang chỉ cần câu gộp; bỏ danh sách chi tiết cho gọn (mỗi Script property tối đa 9KB).
  maXoProps_().setProperty(TT.P_KQ, JSON.stringify({ at: kq.at, items: kq.items.map(function (x) {
    return { id: x.id, ten: x.ten, khoang: x.khoang, luc: x.luc, mau: x.mau, chu: x.chu };
  }) }));
  return kq;
}

/* ---------------- Đọc dấu vết ---------------- */

function ttThu_(fn) { try { return fn(); } catch (e) { console.warn('Đèn trạng thái: ' + (e && e.message || e)); return { hong: true }; } }

function ttDoc_() {
  var props = maXoProps_(), now = nowIso_();
  var nk = ttThu_(function () {
    var o = { mlc: '', macat: '', mabut: '' };
    readTable_(sheet_(SHEETS.log, LOG_COLS), LOG_COLS).forEach(function (r) {
      var a = String(r.action), w = String(r.who), t = toIsoStr_(r.time);
      if (w === MLC.NAME && a === 'Gửi mail hằng ngày') o.mlc = t;
      else if (w === MAXO.MAIL.macat.name && a === 'maxo.bot.mail' && !/\(gửi thử\)$/.test(String(r.detail))) o.macat = t;
      else if (a === 'Ma Bút rà nội dung') o.mabut = t;
    });
    return o;
  });
  var danhBa = ttThu_(function () { return kbMembers_().map(function (m) { return m.notify.toLowerCase(); }).filter(Boolean); });
  // Số địa chỉ nhận mail không có trong danh bạ Bảng việc (gõ sai thì mail bị trả lại mà không ai biết).
  var la = function (p) {
    if (danhBa.hong || !danhBa.length) return 0;
    return String(props.getProperty(p) || '').split(',').map(function (x) { return x.trim().toLowerCase(); })
      .filter(function (x) { return x && danhBa.indexOf(x) < 0; }).length;
  };
  return {
    now: now,
    maxo: ttThu_(function () {
      var bot = maXoBotInfo_(), sh = sheet_(MAXO.SHEET_LOG, MAXO_LOG_COLS), last = null;
      readTable_(sh, MAXO_LOG_COLS).forEach(function (r) {
        var t = toIsoStr_(r.at);
        if (!last || t >= last.at) last = { at: t, kq: String(r.result || '') };
      });
      return { bot: bot ? { exp: bot.exp || '' } : null, pause: maXoPauseInfo_().on, log: last, la: la(MAXO.MAIL.maxo.to) };
    }),
    macat: nk.hong ? nk : { mail: nk.macat, la: la(MAXO.MAIL.macat.to) },
    mabut: ttThu_(function () { return { ai: !!mbAIConf_().ok, dung: nk.mabut || '' }; }),
    maloa: ttThu_(function () {
      var ds = dbDocLuot_(), dem = function (t) { return ds.filter(function (l) { return l.status === t; }).length; };
      return { nhip: dbProp_(DB.P_NHIP), dung: !!dbProp_(DB.P_DUNG), that: Object.keys(DB.KENH).filter(dbLaThat_).map(function (k) { return DB.KENH[k]; }), loi: dem(DB_LT.LOI), xem: dem(DB_LT.XEM), cho: dem(DB_LT.LICH) + dem(DB_LT.HEN) };
    }),
    mlc: nk.hong ? nk : ttThu_(function () { return { bat: mlcHasTrigger_(), mode: mlcMode_(), mail: nk.mlc }; }),
    maso: { hoi: String(props.getProperty(TT.P_MASO) || '') },
    kenh: ttThu_(function () {
      var ss = SpreadsheetApp.openById(AUTO.SRC_ID);
      var o = mtCacheGet_() || {}; // mtDocSan đã đọc sẵn mỗi giờ
      var moi = function (x) { return x && x.days && x.days.length ? x.days[x.days.length - 1][0] : ''; };
      var log = autoRows_(ss, 'Nhat_ky_API').slice(-200).map(function (r) {
        var t = r['Thời gian'];
        return { at: (t instanceof Date ? toIsoStr_(t) : String(t).replace(' ', 'T')), job: String(r['Tác vụ']), kq: String(r['Kết quả']),
          token: /\b401\b|\b190\b|access token|session has expired|TOKEN FB/i.test(String(r['Ghi chú'])) };
      });
      return { log: log, ngay: { fb: moi(o.fb), web: moi(o.web), yt: moi(o.yt) }, dongbo: readMeta_().auto_sync_at || '' };
    }),
    matai: ttThu_(function () {
      var c = mtPrCols_().col['Phát hiện lúc'] || [], max = '';
      for (var i = 0; i < c.length; i++) { var d = mtPrDay_(c[i]); if (d > max) max = d; }
      return { tin: max };
    })
  };
}

/* ---------------- Chấm đèn (thuần, không gọi dịch vụ Google) ---------------- */

function ttMs_(iso) { return Date.parse(String(iso).slice(0, 16) + ':00Z'); }          // giờ VN coi như UTC, chỉ để cộng trừ
function ttIso_(ms) { return new Date(ms).toISOString().slice(0, 16); }
function ttNgay_(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
function ttLuc_(iso) { return iso.slice(11, 16) + ' ' + ttNgay_(iso); }
function ttCach_(a, b) { return Math.round((ttMs_(b.slice(0, 10) + 'T00:00') - ttMs_(a.slice(0, 10) + 'T00:00')) / 86400000); }

/** n lượt gần nhất đáng lẽ đã xong (đã cộng thời gian chờ), mới nhất trước. */
function ttLuot_(now, l, n) {
  var out = [], t = ttMs_(now);
  for (var i = 0; i < 21 && out.length < n; i++) {
    var ngay = ttIso_(t - i * 86400000).slice(0, 10), thu = new Date(ngay + 'T00:00Z').getUTCDay() || 7;
    if (l.thu.indexOf(thu) < 0) continue;
    for (var j = l.gio.length - 1; j >= 0 && out.length < n; j--) {
      var g = ngay + 'T' + l.gio[j];
      if (ttMs_(g) + l.cho * 60000 <= t) out.push(g);
    }
  }
  return out;
}

function ttCham_(src) {
  var now = src.now, out = [];
  // van: [{ma, mau, chu}] là các vấn đề; không có thì dùng câu bình thường.
  var them = function (id, ten, khoang, luc, van, mau, chu) {
    van.sort(function (a, b) { return TT_BAC[b.mau] - TT_BAC[a.mau]; });
    out.push({ id: id, ten: ten, khoang: khoang, luc: luc || '', mau: van.length ? van[0].mau : mau,
      chu: van.length ? van.map(function (v) { return v.chu; }).join(' ') : chu, van: van.map(function (v) { return { ma: id + ':' + v.ma, mau: v.mau, chu: v.chu }; }) });
  };
  var hong = function (id, ten, khoang) { them(id, ten, khoang, '', [{ ma: 'doc', mau: 'vang', chu: 'Đèn không đọc được dữ liệu để kiểm tra.' }]); };
  var tre = function (last, luot, chu) {   // sót 1 lượt: vàng; từ 2 lượt liền: đỏ
    if (!luot.length || (last && last >= luot[0])) return [];
    return [{ ma: 'tre', mau: luot[1] && (!last || last < luot[1]) ? 'do' : 'vang', chu: chu }];
  };
  var nguoiNhan = function (n) { return n ? [{ ma: 'nguoinhan', mau: 'vang', chu: n + ' địa chỉ nhận mail không có trong danh bạ Bảng việc, có thể gõ sai.' }] : []; };
  var L = TT.LICH, v, s, l;

  /* Ma Xó */
  s = src.maxo;
  if (s.hong) hong('maxo', 'Ma Xó', 'noibo');
  else if (s.pause) them('maxo', 'Ma Xó', 'noibo', s.log && s.log.at, [], 'xam', 'Đang tạm dừng theo cài đặt trên trang Ma Xó.');
  else {
    l = ttLuot_(now, L.maxo, 2); v = nguoiNhan(s.la);
    var conLai = s.bot && s.bot.exp ? ttCach_(now, s.bot.exp) : null;
    if (!s.bot || (conLai !== null && conLai < 0)) v.push({ ma: 'phien', mau: 'do', chu: 'Phiên làm việc đã hết hạn hoặc chưa cấp.' });
    else if (conLai !== null && conLai <= TT.PHIEN) v.push({ ma: 'phiensap', mau: 'vang', chu: 'Phiên làm việc hết hạn ngày ' + ttNgay_(s.bot.exp) + ', cần cấp lại.' });
    v = v.concat(tre(s.log && s.log.at, l, 'Chưa thấy nhật ký của lượt ' + (l[0] ? ttLuc_(l[0]) : '') + '. Kiểm tra máy có bật và Chrome có mở không.'));
    if (s.log && s.log.kq === 'Lỗi') v.push({ ma: 'loi', mau: 'do', chu: 'Lượt gần nhất báo lỗi, xem nhật ký trên trang Ma Xó.' });
    them('maxo', 'Ma Xó', 'noibo', s.log && s.log.at, v, 'xanh', 'Lượt gần nhất ' + (s.log ? ttLuc_(s.log.at) + ': ' + s.log.kq.toLowerCase() : '') + '.');
  }

  /* Ma Cắt */
  s = src.macat;
  if (s.hong) hong('macat', 'Ma Cắt', 'studio');
  else {
    l = ttLuot_(now, L.macat, 2);
    v = nguoiNhan(s.la).concat(tre(s.mail, l, 'Chưa thấy mail best cut của thứ Hai ' + (l[0] ? ttNgay_(l[0]) : '') + '. Tuần không có livestream thì bỏ qua.'));
    them('macat', 'Ma Cắt', 'studio', s.mail, v, 'xanh', 'Đã gửi mail best cut lúc ' + (s.mail ? ttLuc_(s.mail) : '') + '.');
  }

  /* Ma Loa */
  s = src.maloa;
  if (!s || s.hong) hong('maloa', 'Ma Loa', 'xuatban');
  else if (!s.nhip) them('maloa', 'Ma Loa', 'xuatban', '', [], 'xam', 'Chưa bật lịch đăng.');
  else {
    v = [];
    if (ttMs_(now) - ttMs_(s.nhip) > L.maloa.cho * 60000) v.push({ ma: 'tre', mau: 'do', chu: 'Lịch đăng không chạy từ ' + ttLuc_(s.nhip) + '.' });
    if (s.xem) v.push({ ma: 'xem', mau: 'do', chu: s.xem + ' lượt đăng không rõ kết quả, mở kênh xem rồi xác nhận trên trang Ma Loa.' });
    if (s.loi) v.push({ ma: 'loi', mau: 'vang', chu: s.loi + ' lượt đăng bị lỗi, chưa lên kênh.' });
    var tt = s.that.length ? 'Đăng thật: ' + s.that.join(', ') + '.' : 'Đang chạy thử, chưa đăng thật kênh nào.';
    if (s.dung) them('maloa', 'Ma Loa', 'xuatban', s.nhip, v, 'xam', 'Đang tạm dừng theo cài đặt trên trang Ma Loa.');
    else them('maloa', 'Ma Loa', 'xuatban', s.nhip, v, 'xanh', tt + (s.cho ? ' ' + s.cho + ' lượt chờ tới giờ.' : ' Không có bài chờ.'));
  }

  /* Ma Bút: chạy khi có người bấm, chỉ xem AI đã sẵn sàng chưa */
  s = src.mabut;
  if (s.hong) hong('mabut', 'Ma Bút', 'noidung');
  else them('mabut', 'Ma Bút', 'noidung', s.dung, s.ai ? [] : [{ ma: 'ai', mau: 'vang', chu: 'Chưa có key AI, chỉ chạy được bộ lọc từ khóa.' }],
    'xanh', 'Sẵn sàng, chạy khi có người gửi bài.' + (s.dung ? ' Lần rà gần nhất ' + ttLuc_(s.dung) + '.' : ''));

  /* Ma Lôm Côm */
  s = src.mlc;
  if (s.hong) hong('mlc', 'Ma Lôm Côm', 'chihuy');
  else if (!s.bat) them('mlc', 'Ma Lôm Côm', 'chihuy', s.mail, [], 'xam', 'Lịch gửi mail hằng ngày đang tắt.');
  else {
    l = ttLuot_(now, L.mlc, 2);
    them('mlc', 'Ma Lôm Côm', 'chihuy', s.mail, tre(s.mail, l, 'Chưa thấy lượt gửi mail sáng ' + (l[0] ? ttNgay_(l[0]) : '') + '.'),
      'xanh', 'Đã gửi mail sáng lúc ' + (s.mail ? ttLuc_(s.mail) : '') + (s.mode === 'live' ? '.' : ' (chế độ thử).'));
  }

  /* Ma Số: máy tắt thì chạy bù khi bật máy, nên chỉ xét theo ngày */
  s = src.maso;
  if (!s.hoi) them('maso', 'Ma Số', 'dulieu', '', [], 'xam', 'Chưa ghi nhận lượt nào từ khi bật đèn.');
  else {
    l = ttLuot_(now, L.maso, 2).map(function (x) { return x.slice(0, 10) + 'T00:00'; });
    them('maso', 'Ma Số', 'dulieu', s.hoi, tre(s.hoi, l, 'Ngày ' + (l[0] ? ttNgay_(l[0]) : '') + ' chưa chạy lượt nào. Kiểm tra máy có bật không.'),
      'xanh', 'Lượt gần nhất ' + ttLuc_(s.hoi) + '.');
  }

  /* Ma Tai: chỉ xem ngày có tin mới nhất */
  s = src.matai;
  if (s.hong) hong('matai', 'Ma Tai', 'langnghe');
  else them('matai', 'Ma Tai', 'langnghe', s.tin, !s.tin || ttCach_(s.tin, now) > TT.TIN ?
    [{ ma: 'tin', mau: 'vang', chu: s.tin ? 'Không có tin mới từ ' + ttNgay_(s.tin) + '.' : 'Không thấy tin nào.' }] : [], 'xanh', 'Có tin mới ngày ' + (s.tin ? ttNgay_(s.tin) : '') + '.');

  /* Phòng máy số liệu */
  s = src.kenh;
  if (s.hong) hong('kenh', 'Số liệu kênh', 'phongmay');
  else {
    v = [];
    // Kết quả cuối cùng của từng tác vụ trong ngày chạy gần nhất; chạy lại mà được thì hết lỗi.
    var cuoi = {}, ngayLog = '', lucLog = '';
    // Bỏ dòng chạy thử, cài lịch và lỗi của riêng một chuyên mục website (chuyên mục Tiền tệ & Trái phiếu trả 404 mỗi ngày, các mục khác vẫn đủ số).
    var log = s.log.filter(function (r) { return /^(GA4|YouTube|Facebook|Website)/.test(r.job) && !/trigger|: thử|: đọc/.test(r.job); });
    log.forEach(function (r) { if (r.at > lucLog) lucLog = r.at; });
    ngayLog = lucLog.slice(0, 10);
    log.forEach(function (r) { if (r.at.slice(0, 10) === ngayLog && r.kq !== 'CẢNH BÁO') cuoi[r.job] = r; });
    var loi = {}, token = false;
    Object.keys(cuoi).forEach(function (j) {
      var r = cuoi[j], k = /^Facebook/.test(j) ? 'Facebook' : /^YouTube/.test(j) ? 'YouTube' : /^(GA4|Website)/.test(j) ? 'Website' : '';
      if (k && (r.kq === 'LỖI' || (k === 'Facebook' && r.kq === 'BỎ QUA'))) { loi[k] = 1; if (k === 'Facebook' && (r.token || r.kq === 'BỎ QUA')) token = true; }
    });
    if (token) { v.push({ ma: 'token', mau: 'do', chu: 'Token Facebook hết hạn hoặc thiếu, số Fanpage đang đứng yên. Cần tạo token mới.' }); delete loi.Facebook; }
    if (Object.keys(loi).length) v.push({ ma: 'loi', mau: 'do', chu: 'Lấy số bị lỗi: ' + Object.keys(loi).join(', ') + '. Xem tab Nhat_ky_API.' });
    l = ttLuot_(now, L.kenh, 2);
    v = v.concat(tre(lucLog && ngayLog + 'T23:59', l, 'Sáng ' + (l[0] ? ttNgay_(l[0]) : '') + ' chưa chạy lấy số.'));
    var cu = [['fb', 'Fanpage'], ['web', 'Website'], ['yt', 'YouTube']].filter(function (k) { return s.ngay[k[0]] && ttCach_(s.ngay[k[0]], now) > TT.CHAM[k[0]]; });
    if (cu.length) v.push({ ma: 'cu', mau: 'vang', chu: 'Số đã cũ: ' + cu.map(function (k) { return k[1] + ' tới ' + ttNgay_(s.ngay[k[0]]); }).join(', ') + '.' });
    l = ttLuot_(now, L.dongbo, 2);
    if (tre(s.dongbo, l, '').length) v.push({ ma: 'dongbo', mau: 'vang', chu: 'Dashboard chưa đồng bộ sáng ' + ttNgay_(l[0]) + '.' });
    them('kenh', 'Số liệu kênh', 'phongmay', lucLog, v, 'xanh', 'Lấy số xong lúc ' + (lucLog ? ttLuc_(lucLog) : '') + '.');
  }

  /* Ma Vắt chạy ở project khác, chưa có cách tự báo về */
  them('mavat', 'Ma Vắt', 'chihuy', '', [], 'xam', 'Chưa nối đèn, Ma Vắt chạy ngoài dashboard.');
  return out;
}

/* ---------------- Mail cảnh báo ---------------- */

/** Vấn đề mới, hoặc vàng chuyển đỏ. Trả { moi: [...], nho: {ma: mau} }. Vấn đề đã hết thì quên đi để lần sau báo lại. */
function ttLoc_(items, cu) {
  var moi = [], nho = {};
  items.forEach(function (x) {
    x.van.forEach(function (v) {
      if (!cu[v.ma] || TT_BAC[v.mau] > TT_BAC[cu[v.ma]]) moi.push({ ten: x.ten, mau: v.mau, chu: v.chu });
      nho[v.ma] = v.mau;
    });
  });
  moi.sort(function (a, b) { return TT_BAC[b.mau] - TT_BAC[a.mau]; });
  return { moi: moi, nho: nho };
}

function ttBao_(kq) {
  var props = maXoProps_(), cu = {};
  if (!String(props.getProperty(MAXO.MAIL.tau.to) || '').trim()) return;
  try { cu = JSON.parse(props.getProperty(TT.P_BAO) || '{}'); } catch (e) { cu = {}; }
  var r = ttLoc_(kq.items, cu);
  if (r.moi.length) {
    var lock = lock_();
    try { maXoGuiMail_('tau', '[Tàu Marcom] ' + r.moi[0].ten + ': ' + r.moi[0].chu + (r.moi.length > 1 ? ' (và ' + (r.moi.length - 1) + ' việc khác)' : ''), ttMail_(r.moi, kq.at)); }
    finally { lock.releaseLock(); }   // gửi lỗi thì chưa ghi nhớ, lượt sau thử lại
  }
  props.setProperty(TT.P_BAO, JSON.stringify(r.nho));
}

function ttMail_(moi, at) {
  return '<p>Đèn trạng thái vừa ghi nhận lúc ' + ttLuc_(at) + ':</p><ul>' + moi.map(function (m) {
    return '<li><b style="color:' + (m.mau === 'do' ? '#C62828' : '#B26A00') + '">' + macatEsc_(m.ten) + ' (' + (m.mau === 'do' ? 'đỏ' : 'vàng') + '):</b> ' + macatEsc_(m.chu) + '</li>';
  }).join('') + '</ul><p>Mỗi vấn đề chỉ báo một lần. Xem đèn trên trang chủ Tàu Marcom.</p>';
}
