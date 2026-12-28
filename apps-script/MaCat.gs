/* =========================================================================
 * Ma Cắt – tự gửi mail best cut Market Navigator theo lịch của Google (28/12/2026)
 *
 * Ma Cắt đưa video, phụ đề, caption lên folder con theo ngày trong Drive Marcom, sau cùng đưa file
 * "Mail_Ma_Cat.json". Lịch macatQuet chạy mỗi 15 phút: thấy file này ở folder mới thì gửi đúng một mail.
 * Không cần mở máy hay Chrome. Người nhận ở Script property MACAT_MAIL_TO.
 *
 * Folder Drive để "ai có link đều xem" nên đọc qua trang công khai của Drive, không xin thêm quyền Google.
 * Nội dung mail dựng từ mẫu dưới đây; chữ trong file được escape, link chỉ dựng từ mã file Drive.
 *
 * Bật: chạy macatBatLich một lần. Tắt: macatTatLich. Gửi thử số mới nhất cho người nhận đầu tiên: macatThu.
 * File mẫu: {"ngay":"2026-12-28","chuDe":"...","reels":[{"ten":"...","dai":"1:57","id":"mã file Drive"}],"canXacNhan":["..."]}
 * ========================================================================= */

var MACAT = {
  FOLDER: '16o-uw5vRkd1xGUfKxhHGToxFbRl4k4Tq', // 1.1. KÊNH PHÂN TÍCH
  FILE: 'Mail_Ma_Cat.json',
  P_SENT: 'MACAT_SENT',   // mã các folder đã gửi, mới nhất trước
  DAYS: 3,                // chỉ gửi số trong 3 ngày gần nhất
  FROM_HOUR: 9, TO_HOUR: 21
};

/** Lịch 15 phút một lần. */
function macatQuet() {
  var h = +Utilities.formatDate(new Date(), TZ, 'H');
  if (h < MACAT.FROM_HOUR || h > MACAT.TO_HOUR) return;
  var from = Utilities.formatDate(new Date(Date.now() - MACAT.DAYS * 86400000), TZ, 'yyyy-MM-dd');
  var today = nowIso_().slice(0, 10);
  macatSo_().forEach(function (f) {
    if (f.ngay < from || f.ngay > today || macatDaGui_().indexOf(f.id) >= 0) return;
    var m = macatDocMail_(f);
    if (!m) return; // Ma Cắt chưa đưa xong file
    var lock = lock_();
    try {
      var sent = macatDaGui_();
      if (sent.indexOf(f.id) >= 0) return;
      // Ghi trước khi gửi để không bao giờ gửi trùng; gửi lỗi thì bỏ ghi để lượt sau thử lại.
      macatGhi_([f.id].concat(sent));
      try { maXoGuiMail_('macat', m.subject, m.html); }
      catch (e) { macatGhi_(sent); throw e; }
    } finally { lock.releaseLock(); }
  });
}

/** Gửi thử số mới nhất có file mail, chỉ tới người nhận đầu tiên, không ghi là đã gửi. */
function macatThu() {
  var so = macatSo_();
  for (var i = 0; i < so.length; i++) {
    var m = macatDocMail_(so[i]);
    if (m) { maXoGuiMail_('macat', m.subject + ' (gửi thử)', m.html, true); return 'Đã gửi thử: ' + m.subject; }
  }
  throw new Error('Chưa có folder nào chứa ' + MACAT.FILE);
}

function macatBatLich() {
  macatTatLich();
  ScriptApp.newTrigger('macatQuet').timeBased().everyMinutes(15).create();
  return 'Đã bật lịch gửi mail Ma Cắt.';
}

function macatTatLich() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'macatQuet') ScriptApp.deleteTrigger(t); });
}

/* ---------------- Đọc Drive ---------------- */

/** Các folder số Market Navigator, mới nhất trước. */
function macatSo_() {
  var all = macatList_(MACAT.FOLDER);
  // Folder cha luôn có ít nhất một số: danh sách trống nghĩa là mất quyền xem hoặc Drive đổi trang.
  if (!all.length) throw new Error('Không đọc được folder Drive của Ma Cắt. Kiểm tra quyền "ai có link đều xem".');
  return all.map(function (f) {
    var m = /^(\d{4}-\d{2}-\d{2}) - Market Navigator/.exec(f.name);
    return m ? { id: f.id, ngay: m[1] } : null;
  }).filter(Boolean).sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; });
}

function macatList_(id) {
  var t = macatGet_('https://drive.google.com/embeddedfolderview?id=' + id), out = [], m;
  var re = /id="entry-([\w-]+)"[\s\S]*?class="flip-entry-title">([^<]*)</g;
  while ((m = re.exec(t))) out.push({ id: m[1], name: macatUnesc_(m[2]) });
  return out;
}

function macatGet_(url) {
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Drive trả lỗi ' + r.getResponseCode() + ' khi đọc folder của Ma Cắt.');
  return r.getContentText('UTF-8');
}

/** Trả { subject, html } hoặc null khi folder chưa có file mail. */
function macatDocMail_(f) {
  var hit = macatList_(f.id).filter(function (x) { return x.name === MACAT.FILE; })[0];
  if (!hit) return null;
  var d;
  try { d = JSON.parse(macatGet_('https://drive.google.com/uc?export=download&id=' + hit.id).replace(/^\uFEFF/, '')); }
  catch (e) { throw new Error(MACAT.FILE + ' của số ' + f.ngay + ' không đọc được: ' + e.message); }
  return macatMail_(d, f);
}

/* ---------------- Dựng mail ---------------- */

function macatMail_(d, f) {
  var reels = Array.isArray(d.reels) ? d.reels : [];
  if (d.ngay !== f.ngay || !d.chuDe || !reels.length || !reels.every(function (r) { return r && r.ten && /^[\w-]{20,}$/.test(r.id); }))
    throw new Error(MACAT.FILE + ' của số ' + f.ngay + ' thiếu hoặc sai thông tin.');
  var ngay = f.ngay.split('-').reverse().join('/');
  var li = reels.map(function (r) {
    return '<li><a href="https://drive.google.com/file/d/' + r.id + '/view">' + macatEsc_(r.ten) + '</a>' + (r.dai ? ' (' + macatEsc_(r.dai) + ')' : '') + '</li>';
  }).join('');
  var xn = (Array.isArray(d.canXacNhan) ? d.canXacNhan : []).map(function (x) { return '<li>' + macatEsc_(x) + '</li>'; }).join('');
  return {
    subject: '[Ma Cắt] Best cut Market Navigator ' + ngay + ': ' + d.chuDe,
    html: '<p>Kính gửi anh Hiệp và Diễm,</p><p>Ma Cắt gửi ' + reels.length + ' best cut số ' + ngay + ':</p><ol>' + li + '</ol>' +
      '<p><b><a href="https://drive.google.com/drive/folders/' + f.id + '">Mở folder Drive (video, phụ đề, caption)</a></b></p>' +
      (xn ? '<p>Cần TT Phân tích xác nhận trước khi đăng:</p><ul>' + xn + '</ul>' : '') + '<p>Ma Cắt</p>'
  };
}

function macatEsc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function macatUnesc_(s) {
  return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

function macatDaGui_() {
  try { return JSON.parse(maXoProps_().getProperty(MACAT.P_SENT) || '[]'); } catch (e) { return []; }
}
function macatGhi_(ids) { maXoProps_().setProperty(MACAT.P_SENT, JSON.stringify(ids.slice(0, 20))); }
