/**
 * SHS Marketing Dashboard — MAIL CHÀO MỪNG lên Tàu Marcom (Ma Lôm Côm gửi)
 * TT.Marcom SHS
 *
 * Anh Hiệp yêu cầu 15/12/2026: gửi mail cho mọi người thông báo hệ thống, các chức năng, kèm key đăng nhập,
 * dùng nhận diện Ma Lôm Côm.
 *
 * Key chỉ lưu dạng băm (salt + hash) nên không đọc lại được. Khi gửi thật, mỗi người nhận được tạo KEY MỚI
 * và key đó chỉ nằm trong mail của chính họ; key cũ của người đó hết hiệu lực.
 * Không đổi: key Chủ hệ thống, key của người đang bấm gửi, key đang khóa.
 * Gửi thử: mọi mail về hộp thư Mr Hiệp, chỗ key ghi chữ mẫu, không đổi key của ai.
 * Gọi qua API: welcome.list, welcome.send (chỉ Super Admin), từ tab "Người dùng & quyền" của trang Quản trị dữ liệu.
 */

var CM = {
  HUB_URL: 'https://shs-marcom.github.io/shs-marketing-dashboard/',
  MOOD: 'Ăn mừng',
  SAMPLE_KEY: 'SHS-XXXX-XXXX-XXXX-XXXX'
};

/* Mô tả từng khoang theo mức quyền. */
var CM_DESC = {
  hub: { 1: 'xem ai đang làm gì ở từng khoang của tàu.' },
  marcom: { 1: 'số liệu các kênh, phễu khách hàng, nhận định của Ma Số.',
    3: 'số liệu các kênh, phễu khách hàng, nhận định của Ma Số; được sửa và tạo nhận định.' },
  kanban: { 1: 'xem việc của team.', 2: 'tạo, sửa, giao việc, bình luận.',
    3: 'tạo, sửa, giao việc, bình luận; được lưu trữ, khôi phục và xóa thẻ.' },
  listening: { 1: 'tin tức và bài viết nhắc tới SHS do Ma Tai nghe ngóng.' },
  product: { 1: 'báo cáo các chương trình sản phẩm.', 2: 'báo cáo các chương trình sản phẩm; được nhập liệu và duyệt bài.' }
};
var CM_NAME = { hub: 'Trang chủ Tàu Marcom', marcom: 'Marcom Overview', kanban: 'Bảng việc', listening: 'Trạm lắng nghe', product: 'Product marketing' };

/** Danh sách người nhận: mỗi key đang dùng, kèm người trên Bảng việc, email và các khoang được vào. */
function cmRows_(s, keys, members) {
  return keys.map(function (k) {
    var mb = isOwner_(k) ? null : memberOfKey_(k, members);
    var m = mb && !mb.missing ? members.filter(function (x) { return x.name === mb.name; })[0] : null;
    var lv = levelsOf_(k), why = '';
    if (isOwner_(k)) why = 'Key Chủ hệ thống, không gửi';
    else if (k.id === s.id) why = 'Key anh đang dùng, không gửi';
    else if (!isActive_(k)) why = 'Key đang khóa';
    else if (!m) why = 'Chưa gắn người trên Bảng việc';
    else if (!m.notify) why = 'Người này chưa có email';
    else if (!MODULES.some(function (x) { return lv[x.id] > 0; })) why = 'Chưa được vào phân hệ nào';
    return { k: k, member: m, auto: !!(mb && mb.auto), levels: lv, why: why };
  });
}

function cmModulesHtml_(lv) {
  return MODULES.filter(function (m) { return lv[m.id] > 0; }).map(function (m) {
    var d = CM_DESC[m.id] || {}, v = lv[m.id], txt = d[v] || d[3] || d[2] || d[1] || '';
    if (m.id === 'kanban') txt += ' Bảng việc cũ sẽ tắt, từ hôm nay mọi việc làm ở đây.';
    return '<li style="margin:0 0 6px"><b>' + mlcEsc_(CM_NAME[m.id] || m.name) + '</b> (' + LEVEL_NAME[v] + '): ' + mlcEsc_(txt) + '</li>';
  }).join('');
}

function cmMail_(row, key, test) {
  var name = row.member.name, lv = row.levels, sup = normRole_(row.k.role) === 'super';
  var subject = 'Tàu Marcom cất cánh. Vé lên tàu của ' + name + ' nằm trong thư này';
  var mas = ['Ma Số đọc số liệu và viết nhận định.'];
  if (lv.listening > 0) mas.push('Ma Tai nghe ngóng tin về SHS.');
  if (lv.kanban > 0) mas.push('Còn tôi sẽ ghé hộp thư của ' + name + ' khi việc trễ hạn hay nằm im quá lâu, và cả khi ' + name + ' làm tốt, vì tôi cũng biết khen.');
  var keyBox = '<div style="' + MLC_F + 'font-size:18px;font-weight:bold;letter-spacing:1px;color:#0b3d1d;background:#eef8f1;border:1px dashed #3fcf6a;border-radius:10px;padding:12px 16px;margin:0 0 10px;font-family:Consolas,Menlo,monospace">' +
    mlcEsc_(key) + '</div>' + (test ? mlcP_('<i>(Bản gửi thử: key thật được tạo mới khi gửi thật.)</i>') : '');
  var body =
    mlcP_('Chào ' + mlcEsc_(name) + ',') +
    mlcP_('Ma Lôm Côm đây. Từ hôm nay team Marcom có chung một con tàu: <b>Tàu Marcom SHS</b>. Số liệu các kênh, bảng việc và tin tức về SHS giờ nằm chung một chỗ.') +
    mlcP_('<b>Vé lên tàu (key đăng nhập) của ' + mlcEsc_(name) + ':</b>') + keyBox +
    mlcP_('Key là của riêng ' + mlcEsc_(name) + '. Đừng chuyển tiếp, đừng dán vào nhóm chat nhé, lộ key là Ma Lôm Côm khóc một dòng sông.') +
    mlcP_('<b>Lên tàu:</b> <a href="' + CM.HUB_URL + '" style="color:#1e9e5a">' + CM.HUB_URL + '</a> rồi dán key vào ô đăng nhập.') +
    mlcP_('<b>Các khoang ' + mlcEsc_(name) + ' vào được:</b>') +
    '<ul style="' + MLC_F + 'font-size:14px;line-height:1.6;color:#22304a;margin:0 0 12px;padding-left:20px">' + cmModulesHtml_(lv) + '</ul>' +
    (sup ? mlcP_(mlcEsc_(name) + ' là <b>Super Admin</b>: thêm, sửa người và quyền ở trang Quản trị dữ liệu, tab Người dùng & quyền.') : '') +
    mlcP_('Trên tàu có vài đồng nghiệp không phải người. ' + mas.join(' ')) +
    mlcP_('Cần thêm quyền hoặc quên key thì nhắn anh Hiệp.') +
    '<p style="' + MLC_F + 'margin:20px 0 6px"><a href="' + CM.HUB_URL + '" style="' + MLC_F + 'background:#1e9e5a;color:#fff;padding:10px 20px;text-decoration:none;border-radius:20px;font-size:14px;font-weight:bold;display:inline-block">Lên tàu</a></p>' +
    mlcP_('Hẹn gặp trên tàu,<br><b>Ma Lôm Côm</b>');
  var html = '<div style="background:#eef8f1;padding:18px 0"><div style="max-width:580px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #cfe9d8">' +
    (test ? '<div style="' + MLC_F + 'background:#fff3cd;color:#7a5a00;font-size:12.5px;padding:8px 18px">[THỬ] Khi gửi thật, mail này gửi riêng cho <b>' + mlcEsc_(name) + '</b> kèm key mới.</div>' : '') +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#3fcf6a"><tr>' +
    '<td width="110" style="padding:12px 4px 6px 18px;vertical-align:bottom">' + mlcImg_(CM.MOOD, 92) + '</td>' +
    '<td style="' + MLC_F + 'padding:14px 18px 14px 6px;color:#0b3d1d;font-size:17px;font-weight:bold;line-height:1.35">' + mlcEsc_(subject) + '</td></tr></table>' +
    '<div style="padding:18px 22px 8px">' + body + '</div>' +
    '<div style="' + MLC_F + 'border-top:1px solid #e3e8f0;padding:12px 22px 16px;font-size:11.5px;color:#8a94a6;line-height:1.6">Mail tự động từ Tàu Marcom SHS. Key chỉ gửi trong thư này, hệ thống không lưu bản đọc được.</div></div></div>';
  return { subject: test ? '[THỬ → ' + name + '] ' + subject : subject, html: html };
}

function cmSend_(to, mail) {
  var inl = mlcInline_(mail.html);
  MailApp.sendEmail({ to: to, subject: mail.subject, htmlBody: inl.html, inlineImages: inl.images, name: MLC.NAME });
}

/** welcome.list */
function welcomeList_(s) {
  var members = membersSafe_(), keys = readTable_(sheet_(SHEETS.keys, KEY_COLS), KEY_COLS);
  return { ok: true, rows: cmRows_(s, keys, members).map(function (r) {
    return { id: r.k.id, key: r.k.name, member: r.member ? r.member.name : '', auto: r.auto, email: r.member ? r.member.notify : '',
      access: levelsText_(r.levels), ready: !r.why, why: r.why };
  }) };
}

/** welcome.send: b.mode = 'test' (về hộp thư Mr Hiệp, không đổi key) | 'live' (đặt lại key, gửi đúng người); b.ids = các key được chọn. */
function welcomeSend_(s, b) {
  var mode = b.mode === 'live' ? 'live' : 'test', ids = (b.ids || []).map(String);
  if (!ids.length) throw apiError_('Chưa chọn người nhận.', 'validation');
  var members = membersSafe_();
  if (mode === 'test') {
    var boss = mlcBossEmail_(kbMembers_());
    if (!boss) throw apiError_('Chưa có email của Mr Hiệp trong danh sách Bảng việc.', 'validation');
    var rowsT = cmRows_(s, readTable_(sheet_(SHEETS.keys, KEY_COLS), KEY_COLS), members)
      .filter(function (r) { return !r.why && ids.indexOf(String(r.k.id)) >= 0; });
    rowsT.forEach(function (r) { cmSend_(boss, cmMail_(r, CM.SAMPLE_KEY, true)); });
    log_(s.name, 'Gửi thử mail chào mừng', rowsT.length + ' mail tới Mr Hiệp');
    return { ok: true, mode: mode, sent: rowsT.map(function (r) { return r.member.name; }), failed: [] };
  }
  var lock = lock_();
  try {
    var sh = sheet_(SHEETS.keys, KEY_COLS), keys = readTable_(sh, KEY_COLS);
    var rows = cmRows_(s, keys, members).filter(function (r) { return !r.why && ids.indexOf(String(r.k.id)) >= 0; });
    var sent = [], failed = [];
    rows.forEach(function (r) {
      var plain = generateKey_(), n = 0;
      while (keyInUse_(keys, plain, r.k.id) && n++ < 5) plain = generateKey_();
      try {
        cmSend_(r.member.notify, cmMail_(r, plain, false));
      } catch (e) { failed.push(r.member.name + ': ' + e.message); return; }
      // chỉ đổi key khi mail đã gửi đi được
      r.k.salt = Utilities.getUuid();
      r.k.hash = hashKey_(r.k.salt, plain);
      forgetKeyRow_(r.k.id);
      sent.push(r.member.name);
    });
    if (sent.length) writeTable_(sh, KEY_COLS, keys);
    log_(s.name, 'Gửi mail chào mừng (đặt lại key)', sent.length + ' người: ' + sent.join(', ') + (failed.length ? '. Lỗi: ' + failed.join('; ') : ''));
    return { ok: true, mode: mode, sent: sent, failed: failed };
  } finally { lock.releaseLock(); }
}
