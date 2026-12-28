/* =========================================================================
 * Ma Loa – phần YouTube, chạy ở dự án Apps Script RIÊNG của tài khoản chủ kênh Chứng khoán SHS (29/12/2026)
 *
 * Vì sao tách riêng: YouTube không cho người quản lý kênh dùng API, chỉ tài khoản chủ kênh.
 * Dashboard (tài khoản Marcom) đọc video, gửi từng phần sang đây; dự án này chuyển tiếp lên đúng một kênh.
 * Chỉ làm hai việc: xem tên kênh và tải video mới. Không sửa, không xóa, không đọc bình luận.
 *
 * Ai gọi được: chỉ dashboard của Marcom. Mỗi lời gọi kèm thẻ danh tính do Google ký; ở đây hỏi lại Google, đúng email
 * trong Script property MLY_CHO thì mới làm, và chỉ nhận từ dự án đầu tiên đã gọi (MLY_AUD).
 *
 * Cài: 1) dán tệp này và appsscript.json; 2) Script property MLY_CHO = email tài khoản chạy dashboard;
 *      3) triển khai web app: chạy bằng tài khoản chủ kênh, ai cũng gọi được; 4) đưa địa chỉ /exec vào DB_YT_URL của dashboard.
 * ========================================================================= */

var MLY = {
  KENH: 'UCP77GJg6ESxst6GZBdOuM_w', CAT: '27', KHOI: 8 * 1048576, TOI_DA: 300 * 1048576,
  API: 'https://www.googleapis.com/youtube/v3/', TAI: 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status'
};

function doGet() { return mlyTra_({ ok: true, dichVu: 'Ma Loa YouTube' }); }
function doPost(e) {
  try {
    var b = JSON.parse(e && e.postData && e.postData.contents || '{}');
    mlyCuaVao_(b.the);
    if (b.viec === 'xem') return mlyTra_({ ok: true, ten: mlyKenh_() });
    if (b.viec === 'mo') return mlyTra_(mlyMo_(b));
    if (b.viec === 'gui') return mlyTra_(mlyGui_(b));
    throw mlyLoi_('Việc không được hỗ trợ.', true);
  } catch (err) { return mlyTra_({ hong: String(err && err.message || err).slice(0, 300), chac: !!(err && err.chac) }); }
}
function mlyTra_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function mlyLoi_(chu, chac) { var e = new Error(chu); e.chac = !!chac; return e; }

/** Thẻ danh tính phải do Google ký, còn hạn, đúng email được phép, đúng dự án đã gọi lần đầu. */
function mlyCuaVao_(the) {
  var p = PropertiesService.getScriptProperties(), cho = String(p.getProperty('MLY_CHO') || '').trim().toLowerCase(), t = {};
  if (!cho) throw mlyLoi_('Dự án chủ kênh chưa đặt MLY_CHO.', true);
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(String(the || ''))) throw mlyLoi_('Không có quyền.', true);
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', { method: 'post', payload: { id_token: the }, muteHttpExceptions: true });
  try { t = JSON.parse(r.getContentText()); } catch (e) { t = {}; }
  var dung = r.getResponseCode() === 200 && /^(https:\/\/)?accounts\.google\.com$/.test(t.iss) && String(t.email_verified) === 'true' && +t.exp * 1000 > Date.now()
    && String(t.email || '').toLowerCase() === cho && t.aud;
  if (!dung) throw mlyLoi_('Không có quyền.', true);
  var aud = p.getProperty('MLY_AUD');
  if (!aud) p.setProperty('MLY_AUD', t.aud);
  else if (aud !== t.aud) throw mlyLoi_('Không có quyền.', true);
}

function mlyGoogle_(url, o) {
  o.muteHttpExceptions = true; o.followRedirects = false;
  o.headers = o.headers || {}; o.headers.Authorization = 'Bearer ' + ScriptApp.getOAuthToken();
  var r = UrlFetchApp.fetch(url, o), j = {};
  try { j = JSON.parse(r.getContentText()); } catch (e) { j = {}; }
  return { ma: r.getResponseCode(), json: j, dau: r.getAllHeaders(), loi: j.error && (j.error.message || '') || '' };
}
function mlyKenh_() {
  var r = mlyGoogle_(MLY.API + 'channels?part=id,snippet&mine=true', {}), k = (r.json.items || [])[0];
  if (r.ma !== 200) throw mlyLoi_('Không đọc được kênh (HTTP ' + r.ma + '). ' + r.loi, true);
  if (!k || k.id !== MLY.KENH) throw mlyLoi_('Tài khoản này không phải chủ kênh Chứng khoán SHS.', true);
  return k.snippet.title;
}

/** b: { byte, tieuDe, moTa, the_: [] }. Trả phiên tải, sống 6 giờ. */
function mlyMo_(b) {
  var byte = Math.floor(+b.byte || 0), tieuDe = String(b.tieuDe || '').trim();
  if (!tieuDe || tieuDe.length > 100) throw mlyLoi_('Tiêu đề trống hoặc quá 100 ký tự.', true);
  if (byte < 1 || byte > MLY.TOI_DA) throw mlyLoi_('Dung lượng video không hợp lệ.', true);
  mlyKenh_();
  var r = mlyGoogle_(MLY.TAI, { method: 'post', contentType: 'application/json; charset=UTF-8', headers: { 'X-Upload-Content-Length': String(byte), 'X-Upload-Content-Type': 'video/*' },
    payload: JSON.stringify({ snippet: { title: tieuDe, description: String(b.moTa || '').slice(0, 5000), tags: (Array.isArray(b.the_) ? b.the_ : []).slice(0, 15).map(String), categoryId: MLY.CAT, defaultLanguage: 'vi' },
      status: { privacyStatus: 'public', selfDeclaredMadeForKids: false } }) });
  var url = r.dau.Location || r.dau.location;
  if (r.ma !== 200 || !url) throw mlyLoi_('YouTube không mở phiên tải (HTTP ' + r.ma + '). ' + r.loi, true);
  var phien = Utilities.getUuid();
  CacheService.getScriptCache().put('mly_' + phien, JSON.stringify({ url: url, byte: byte, toi: 0 }), 21600);
  return { ok: true, phien: phien };
}
/** Từng phần phải đúng thứ tự, mỗi phần gửi một lần. Phần cuối xong là video lên kênh. */
function mlyGui_(b) {
  var c = CacheService.getScriptCache(), khoa = 'mly_' + String(b.phien || ''), p = JSON.parse(c.get(khoa) || 'null');
  if (!p) throw mlyLoi_('Phiên tải đã hết hoặc đã dùng.', true);
  var d = Utilities.base64Decode(String(b.duLieu || '')), tu = +b.tu, den = tu + d.length - 1, cuoi = den === p.byte - 1;
  if (tu !== p.toi || !d.length || den >= p.byte || (!cuoi && d.length !== MLY.KHOI)) throw mlyLoi_('Phần video gửi sang không khớp.', true);
  if (cuoi) c.remove(khoa);   // phần cuối chỉ gửi một lần, đứt giữa chừng cũng không gửi lại
  var r = mlyGoogle_(p.url, { method: 'put', contentType: 'video/*', headers: { 'Content-Range': 'bytes ' + tu + '-' + den + '/' + p.byte }, payload: d });
  if (cuoi) {
    if ((r.ma !== 200 && r.ma !== 201) || !r.json.id) throw mlyLoi_('YouTube chưa nhận video (HTTP ' + r.ma + '). ' + r.loi, r.ma >= 400 && r.ma < 500);
    return { ok: true, id: r.json.id, cheDo: r.json.status && r.json.status.privacyStatus || '' };
  }
  if (r.ma !== 308) throw mlyLoi_('YouTube ngắt khi đang tải (HTTP ' + r.ma + '). ' + r.loi, true);
  p.toi = den + 1; c.put(khoa, JSON.stringify(p), 21600);
  return { ok: true };
}
