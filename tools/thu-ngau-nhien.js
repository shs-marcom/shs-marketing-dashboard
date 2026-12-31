/* Thử ngẫu nhiên Ma Loa: hàng nghìn chuỗi thao tác bất kỳ (nhập, sửa, duyệt, hủy, nhắn Zalo, mất mạng, script bị ngắt, dữ liệu hỏng…)
 * trên Google giả lập, sau mỗi bước kiểm các điều luôn phải đúng. Không gọi mạng, không đăng gì.
 *
 *   node tools/thu-ngau-nhien.js                  500 chuỗi, mỗi chuỗi 40 bước
 *   node tools/thu-ngau-nhien.js --chuoi 3000 --buoc 60 --hat 1
 *   node tools/thu-ngau-nhien.js --lai 1234       chạy lại đúng chuỗi số 1234, in từng bước
 *   --nguon <thư mục>                             thử mã ở thư mục khác (so trước và sau khi sửa)
 *
 * Gặp lỗi thì tự rút chuỗi về ít bước nhất còn gây lỗi rồi in ra. Trạng thái và điều luôn đúng: tools/MA-LOA-TRANG-THAI.md */
const fs = require('fs'), path = require('path');
const giaLap = require('./gia-lap-google.js');
const co = (t, md) => { const i = process.argv.indexOf('--' + t); return i < 0 ? md : process.argv[i + 1]; };
const DIR = path.resolve(co('nguon', path.join(__dirname, '../apps-script')));
const FILES = ['Code', 'TuDong', 'MaBut', 'MaButAI', 'MaButHoc', 'MaButCheck', 'MaXo', 'MaCat', 'TrangThai', 'DangBai', 'DangBaiKenh', 'DangBaiZalo', 'DangBaiNhom'];
const MA = "var CLAUDE = { MODEL: 'x' };\n" + FILES.map(f => fs.readFileSync(path.join(DIR, f + '.gs'), 'utf8')).join('\n');
const XUAT = 'doPost route_ dbQuet dbSang dbZalo dbNhapBestCut_ dbDocLuot_ dbDocBai_ dbGhep_ dbThe_ dbLaThat_ dbVan_ DB DB_ST DB_LT hashKey_ apiError_'.split(' ');
const SOI = !!co('lai', 0), TOKEN = '123456:' + 'Z'.repeat(40), FBTOKEN = 'T'.repeat(60);

function xucXac(hat) { let a = hat >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* Bước chuyển được phép của một lượt đăng (một bài trên một kênh). '' = chưa có / bị xóa khi người nhập lưu bản mới. */
const CHUYEN = {
  '': ['Chờ duyệt', 'Đã lên lịch'], 'Chờ duyệt': ['Đã lên lịch', 'Đã hủy', ''], 'Đã lên lịch': ['Đang đăng', 'Chờ duyệt', 'Cần người xem', 'Đã hủy', ''],
  'Đang đăng': ['Đã đăng', 'Đã chạy thử', 'Lỗi', 'Cần người xem', 'Đã hẹn giờ', 'Đã lên lịch', 'Chờ duyệt'], 'Đã hẹn giờ': ['Đã đăng', 'Đã lên lịch', 'Chờ duyệt', 'Lỗi', 'Cần người xem', 'Đã hủy', ''], 'Lỗi': ['Đã lên lịch', 'Đã hủy', ''], 'Cần người xem': ['Đã đăng', 'Lỗi'],
  'Đã đăng': [], 'Đã chạy thử': [''], 'Đã hủy': ['']
};

/* Câu nhắn Zalo. duyet: người đọc bình thường có hiểu là cho đăng không. # = mã bài. */
const CAU = [
  ['ok #', 1], ['duyệt #', 1], ['ok', 1], ['duyệt nhé', 1], ['ok # xác nhận', 1], ['đồng ý em', 1], ['đăng đi em', 1], ['đúng rồi', 1], ['ừ', 1], ['chốt nhé', 1], ['ok # nhé em', 1],
  ['ok # đăng ngay', 1], ['ok # đăng lúc 23h30 nhé', 1], ['đăng sớm nhé', 0], ['đăng ngay #', 0], ['đổi giờ # 23h30', 0], ['đổi giờ Facebook # 9h sáng mai', 0], ['đăng lúc 9h sáng mai', 0], ['30 phút nữa đăng nhé', 0], ['đổi giờ #', 0],
  ['chưa duyệt nhé', 0], ['đừng đăng', 0], ['khoan đã em', 0], ['ok để anh xem đã', 0], ['duyệt chưa em', 0], ['không ok', 0], ['ok # nhưng sửa dòng đầu', 0], ['mai hãy đăng', 0], ['ai duyệt bài này', 0], ['sao chưa đăng', 0], ['bài này được duyệt chưa?', 0],
  ['hướng dẫn', 0], ['cách gửi ảnh', 0], ['trả # viết ngắn lại', 0], ['trả lại', 0], ['dừng #', 0], ['dừng', 0], ['không', 0], ['thôi', 0], ['ds', 0], ['xem #', 0], ['xem # linkedin', 0], ['bỏ YouTube #', 0], ['thêm LinkedIn', 0], ['chỉ đăng Facebook #', 0], ['đăng LinkedIn nhé', 0], ['bỏ hết các kênh', 0],
  ['sửa # dòng đầu cho gọn', 0], ['bản LinkedIn viết lại câu cuối', 0], ['cảm ơn em', 0], ['gọi tôi là anh Nam', 0], ['ok 9999', 0], ['duyệt 0000', 0], ['', 0], ['👍', 0], ['ok'.repeat(700), 0], ['nối nhóm', 0], ['gỡ nhóm', 0], ['123456', 0], ['__proto__', 0], ['constructor #', 0], ['tạm thời chưa ok', 0], ['ok gì mà ok', 0], ['duyệt sau nhé', 0], ['chờ sếp duyệt', 0], ['hủy bài này', 0]
];
const CBQL = [['ok # - CBQL đã phê duyệt', 1], ['ok # CBQL Nam đã duyệt', 1], ['ok # CBQL chưa duyệt', 0], ['ok # CBQL sẽ duyệt', 0], ['CBQL đã phê duyệt', 2]];
const RAC = [undefined, null, '', ' ', 0, -1, NaN, true, [], {}, 'x', '2026-13-45T25:61', '2026-02-30T10:00', '1900-01-01T00:00', '9999-12-31T23:59', '<script>', '=IMPORTXML("http://a")', '\u0000\u200b', 'ớ'.repeat(12000), '__proto__', { length: 3 }, [null], [[1]], 1e300, '🇻🇳'.repeat(200)];

/** Một thế giới: máy chủ, bốn người dùng, Zalo, ba nền tảng. */
function theGioi(hat) {
  const w = { r: xucXac(hat), so: 0, pub: [], duyet: {}, vuot: [], gui: [], mail: 0, sau: 0, trong: 0, ghi: 0, phien: {}, coThe: false, ngatSau: -1, chet: false, kenhDoi: false, propTo: 0 };
  const g = giaLap({ dongBang: true, bayGio: '2026-12-29T09:00', props: { GEMINI_API_KEY: 'k', DB_MAIL_TO: 'a@b.vn', DB_FB_TOKEN: FBTOKEN, DB_FB_PAGE: '100', DB_BUFFER_KEY: 'k', DB_BUFFER_ORG: 'o', DB_BUFFER_LI: 'c', DB_YT_URL: 'https://chu-kenh/exec', DB_ZALO_TOKEN: TOKEN, DB_KENH_THAT: 'fb,yt,li' },
    sheetNgoai: { '1lIYlT_HAJ428XF5wWet0xfj9L8pcKrBu8T655acQE6I': { FB_Bai_viet: [['Post ID', 'Ngày đăng', 'Link', 'Lượt xem', 'Cảm xúc', 'Bình luận', 'Chia sẻ']], YT_Video: [['Video ID', 'Ngày đăng', 'Link', 'Lượt xem', 'Lượt thích', 'Bình luận']], Phan_loai_noi_dung: [['Kênh', 'ID']] } },
    mang: (u, o) => mang(u, o) });
  const D = g.dich, R = w.r, chon = a => a[Math.floor(R() * a.length)];
  w.g = g; w.chon = chon;
  /* Ngẫu nhiên có hạt giống; ổ khóa thật (đang bị giữ thì người khác không vào được); bị ngắt thì mọi lệnh ghi sau đó coi như không có. */
  D.Math = Object.create(Math, Object.fromEntries(Object.getOwnPropertyNames(Math).map(k => [k, { value: Math[k], writable: true }]))); D.Math.random = R;
  let uu = 0;   // đồng hồ giả đứng yên nên phần thời gian trong mã bài trùng nhau: phần còn lại phải khác nhau
  D.Utilities.getUuid = () => (++uu % 65536).toString(16).padStart(4, '0') + 'xxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(R() * 16).toString(16));
  let giu = 0, dem = 0;
  D.LockService = { getScriptLock: () => ({ tryLock: () => { if (giu && giu !== w.sau) return false; giu = w.sau; dem++; return true; }, releaseLock: () => { if (giu === w.sau) { giu = 0; dem = 0; } } }), getUserLock: () => ({ tryLock: () => true, releaseLock() { } }) };
  const kho = {};
  w.kho = kho; D.CacheService = { getScriptCache: () => ({ get: k => { const c = kho[k]; return c && c.h > D.Date.now() ? c.v : null; }, put: (k, v, s) => { if (w.chet) return; if (String(k).length > 250) throw new Error('Argument too large: key'); if (Buffer.byteLength(String(v)) > 102400) throw new Error('Argument too large: value'); kho[k] = { v: String(v), h: D.Date.now() + (s || 600) * 1000 }; }, remove: k => { if (!w.chet) delete kho[k]; } }) };
  const ghiProp = (k, v) => { if (w.chet) return; g.props[k] = String(v); const n = Buffer.byteLength(k + v); if (n > w.propTo) { w.propTo = n; w.propTen = k; } nhip(); };
  D.PropertiesService = { getScriptProperties: () => ({ getProperty: k => k in g.props ? g.props[k] : null, setProperty: ghiProp, deleteProperty: k => { if (!w.chet) delete g.props[k]; }, setProperties: o => Object.keys(o).forEach(k => ghiProp(k, o[k])), getKeys: () => Object.keys(g.props) }) };
  D.MailApp.sendEmail = m => { if (!w.chet) { w.mail++; if (JSON.stringify(m).includes('ZZZZZZZZ') || JSON.stringify(m).includes('TTTTTTTT')) sai('Lộ khóa trong mail'); } };
  /** Đếm các mốc có thể bị ngắt: sau mỗi lần ghi xong và mỗi lần gọi mạng. */
  function nhip() { if (w.ngatSau >= 0 && !w.chet && w.sau === 1 && w.ngatSau-- === 0) { w.chet = true; w.ghiLog && w.ghiLog('   (script bị ngắt ở đây)'); } }
  const boc = s => { if (s._boc) return s; s._boc = 1; const cu = s.getRange.bind(s); s.getRange = (r, c, n, m) => { const o = cu(r, c, n, m), sv = o.setValues, cc = o.clearContent; o.setValues = v => { if (w.chet) return o; sv(v); if (r >= 2) { doiChuyen(s); nhip(); } return o; }; o.clearContent = () => w.chet ? o : (cc(), o); return o; }; const ap = s.appendRow.bind(s); s.appendRow = v => { if (!w.chet) ap(v); }; return s; };
  const gs = g.sheet.getSheetByName.bind(g.sheet), is = g.sheet.insertSheet.bind(g.sheet);
  g.sheet.getSheetByName = n => { const s = gs(n); return s && boc(s); }; g.sheet.insertSheet = n => boc(is(n));

  function sai(chu) { w.vuot.push(chu); }
  w.sai = sai;
  const ten = Object.keys(D), m = new Function(...ten, 'console', MA + '\nreturn {' + XUAT.join(',') + '};')(...ten.map(k => D[k]), { log: t => soi(t), warn: t => soi(t) });
  function soi(t) { t = String(t); if (/Z{20}|T{30}/.test(t)) sai('Lộ khóa trong nhật ký chạy: ' + t.slice(0, 80)); if (/is not a function|undefined|Cannot read|not iterable|is not defined/.test(t)) sai('Lỗi lập trình bị nuốt: ' + t.slice(0, 160)); if (w.ghiLog && !/folder Drive của Ma Cắt|: mã \d+, /.test(t)) w.ghiLog('   ~ ' + t.slice(0, 200)); }
  w.m = m;
  const sh = g.sheet.insertSheet('Key');
  sh.o = [['ID', 'Tên', 'Loại', 'Chủ hệ thống', 'Salt', 'Hash', 'Trạng thái', 'Tạo lúc', 'Tạo bởi', 'Dùng lần cuối', 'Ghi chú', 'Quyền', 'Thành viên'],
    ['k1', 'Hiệp', 'super', '', 's', m.hashKey_('s', 'sep')], ['k2', 'Huệ', 'member', '', 's', m.hashKey_('s', 'ql'), '', '', '', '', '', 'dangbai:quanly'], ['k3', 'Phương', 'member', '', 's', m.hashKey_('s', 'lam'), '', '', '', '', '', 'dangbai:lam'], ['k4', 'Khách', 'guest', '', 's', m.hashKey_('s', 'kh'), '', '', '', '', '', 'hub:xem']];
  w.key = sh;

  /* ---- Điều luôn đúng, kiểm ở từng lần ghi bảng lượt đăng ---- */
  let truoc = {};
  function doiChuyen(s) {
    if (s.ten !== m.DB.SHEET_LUOT) return;
    const h = s.o[0], iId = h.indexOf('ID'), iSt = h.indexOf('Trạng thái'), nay = {};
    s.o.slice(1).forEach(r => { if (!r[iId]) return; if (nay[r[iId]]) sai('Hai lượt trùng ID'); nay[r[iId]] = r[iSt]; });
    if (!w.suaTay) new Set(Object.keys(truoc).concat(Object.keys(nay))).forEach(k => {
      const a = truoc[k] || '', b = nay[k] || ''; if (a === b) return;
      if (!CHUYEN[a]) sai('Trạng thái lạ: ' + a); else if (CHUYEN[a].indexOf(b) < 0) sai('Bước chuyển không được phép: ' + (a || '(chưa có)') + ' → ' + (b || '(xóa)'));
    });
    truoc = nay;
  }
  w.luot = () => m.dbDocLuot_(); w.bai = () => m.dbDocBai_();
  w.chuCua = l => l.tieuDe + '|' + m.dbGhep_(l.noiDung, m.dbThe_(l.the));

  /* ---- Bài hẹn trên kênh: tới giờ kênh tự đăng. Lúc đó dashboard phải còn giữ đúng lượt ấy, đúng chữ đã duyệt, đúng giờ. ---- */
  const hen = require('./kenh-gia.js')({ luc: g.luc, sai, len(b) {
    const q = (/Q(\d+)Q/.exec(b.chu) || [])[1], L = m.DB_LT, ds = w.luot().filter(l => l.kenh === b.kenh), l = ds.find(l => l.ma === b.id) || ds.find(l => !l.ma && /^cho/.test(l.hen) && (l.status === L.DANG || l.status === L.XEM) && l.noiDung.includes('Q' + q + 'Q')), x = l && w.bai().find(y => y.id === l.bai);
    if (w.ghiLog) w.ghiLog('   ★ ' + b.kenh + ' tự đăng bài hẹn ' + b.id + ' Q' + q + ' (lượt ' + (l ? l.status : 'không có') + ')');
    if (!l || [L.HEN, L.DANG, L.XEM].indexOf(l.status) < 0) return sai('Bài hẹn vẫn lên ' + b.kenh + ' dù dashboard ghi "' + (l ? l.status : 'không còn lượt') + '"');
    w.pub.push({ kenh: b.kenh, goc: x && x.goc, id: l.id });
    if (w.duyet[l.id] === undefined) sai('Bài hẹn lên ' + b.kenh + ' mà chưa ai duyệt'); else if (w.duyet[l.id] !== l.tieuDe + '|' + b.chu) sai('Bài hẹn lên ' + b.kenh + ' khác bản đã duyệt');
    if (Math.abs(b.luc - Date.parse(l.gio + ':00+07:00') / 1000) > 60) sai('Bài hẹn lên sai giờ');
    if (w.pub.filter(p => p.id === l.id).length > 1) sai('Một lượt lên ' + b.kenh + ' hai lần');
    if (w.pub.filter(p => p.kenh === b.kenh && p.goc === (x && x.goc)).length > 1) sai('Cùng một bài lên ' + b.kenh + ' hai lần (nhập lại sau khi hủy)');
  } });
  w.hen = hen; const tuaCu = g.tua; g.tua = p => { for (; p > 0; p -= 5) { tuaCu(Math.min(5, p)); hen.nhip(); } };

  /* ---- Nền tảng giả: ghi lại bài nào thật sự hiện công khai ---- */
  function hienCongKhai(kenh, tieuDe, chu) {
    const q = (/Q(\d+)Q/.exec(chu) || [])[1], l = w.luot().find(l => l.kenh === kenh && l.status === m.DB_LT.DANG && (q ? l.noiDung.includes('Q' + q + 'Q') : !l.ma)), goc = l && (w.bai().find(x => x.id === l.bai) || {}).goc;
    w.pub.push({ kenh, goc, id: l && l.id });
    if (!l) return sai('Đăng ' + kenh + ' khi không có lượt nào ở trạng thái Đang đăng');
    const b = w.bai().find(x => x.id === l.bai);
    if (!b || b.status === m.DB_ST.HUY || b.status !== m.DB_ST.OK && !w.xenDo) sai('Đăng ' + kenh + ' khi bài đang "' + (b && b.status) + '"');   // xenDo: có người thao tác đúng lúc đang gửi, bài gửi đi vẫn là bản đã duyệt
    if (w.duyet[l.id] === undefined) sai('Đăng ' + kenh + ' bài chưa ai duyệt'); else if (w.duyet[l.id] !== (kenh === 'yt' ? tieuDe : l.tieuDe) + '|' + chu) sai('Đăng ' + kenh + ' nội dung khác bản đã duyệt');
    if (!w.kenhDoi && !m.dbLaThat_(kenh)) sai('Đăng thật ' + kenh + ' khi kênh đang chạy thử');
    if (l.gio > g.luc()) sai('Đăng sớm hơn giờ hẹn');
    if (w.pub.filter(p => p.id === l.id).length > 1) sai('Một lượt lên ' + kenh + ' hai lần');
    if (w.pub.filter(p => p.kenh === kenh && p.goc === goc).length > 1) sai('Cùng một bài lên ' + kenh + ' hai lần (nhập lại sau khi hủy)');
  }
  const J = o => ({ code: 200, text: JSON.stringify(o) });
  /** ok: chạy và trả lời bình thường; mat: không tới nơi; matSau: tới nơi, đã làm, nhưng mất trả lời; tuchoi 400; hong 500; rac: trả lời không đọc được. */
  function kieuLoi() { if (!w.xau) return 'ok'; const x = R(); return x < 0.8 ? 'ok' : x < 0.84 ? 'mat' : x < 0.89 ? 'matSau' : x < 0.93 ? 'tuchoi' : x < 0.97 ? 'hong' : 'rac'; }
  function mang(url, opt) {
    if (w.chet) return { nem: 'đã ngắt' };
    const p = opt.payload;
    if (/generativelanguage/.test(url)) return ai(p);
    if (/zaloplatforms/.test(url)) {
      const v = url.split('/').pop(), t = JSON.parse(p || '{}');
      if (w.xau && R() < 0.05) return chon([{ nem: 'mất mạng ' + url }, { code: 200, text: '{"ok":false,"error_code":429}' }, { code: 502, text: '<html>' }]);
      if (v === 'getMe') return J({ ok: true, result: { id: '1', display_name: 'Bot Ma Loa SHS' } });
      if (v === 'sendMessage') { if (t.text.length > 2000) sai('Tin Zalo dài quá 2.000 ký tự'); if (!t.text.trim()) sai('Bot gửi tin trống'); if (/undefined|null|NaN|\[object/.test(t.text)) sai('Tin Zalo có chữ lỗi: ' + (/.{0,40}(undefined|null|NaN|\[object).{0,20}/.exec(t.text) || [])[0]); if (/Z{20}|T{30}/.test(t.text)) sai('Lộ khóa trong tin Zalo'); w.gui.push(t); if (w.ghiLog) w.ghiLog('   bot→' + t.chat_id + ': ' + t.text.replace(/\n/g, ' ⏎ ').slice(0, 170)); }
      return J({ ok: true, result: {} });
    }
    if (/zdn\.vn/.test(url)) return { code: 200, bytes: [-1, -40, 1, 2, 3] };
    if (/upload\/drive/.test(url)) return { code: 200, head: { Location: 'https://www.googleapis.com/len/1' } };
    if (/googleapis\.com\/len/.test(url)) return J({ id: 'Z' + String(++w.so).padStart(31, '0') });
    if (/drive/.test(url) && !(opt.headers || {}).Range) return { code: 200, text: '' };   // danh sách thư mục Ma Cắt: trống
    if (/drive/.test(url)) { if (w.xau && R() < 0.04) return { code: 403, text: '' }; const b = /bytes=(\d+)-(\d+)/.exec(opt.headers.Range), n = 9000000, den = Math.min(+b[2], n - 1); return { code: 206, head: { 'Content-Range': 'bytes ' + b[1] + '-' + b[2] + '/' + n, 'Content-Type': 'video/mp4' }, bytes: { length: den - +b[1] + 1, forEach() { } } }; }
    if (/plugins\/post\.php/.test(url)) return { code: 200, text: 'ok' };
    /* Tới đây là gọi nền tảng: trong lúc chờ, người khác vẫn bấm được. */
    if (!w.kenhThatLucNay() && !/"viec":"xem"|"query":"query|deletePost/.test(p || '') && !(/graph\.facebook/.test(url) && opt.method !== 'post'))   // chỉ đọc (kiểm kênh, đọc số) thì được
      sai('Gọi nền tảng khi mọi kênh đang chạy thử');
    if (w.xenVao && w.sau === 1 && R() < 0.25) { w.xenDo = true; w.xenVao(); }
    nhip(); if (w.chet && R() < 0.5) return { nem: 'đã ngắt' };
    const k = kieuLoi(); if (k === 'mat') return { nem: 'timeout' }; if (k === 'tuchoi') return { code: 400, text: '{"error":{"message":"từ chối ' + FBTOKEN + '"}}' }; if (k === 'hong') return { code: 503, text: 'x' };
    const tra = lam(); return k === 'matSau' ? { nem: 'timeout' } : k === 'rac' ? { code: 200, text: '<html>' } : tra;
    function lam() {
      const kh = hen.goi(url, opt); if (kh) return kh;
      if (/graph-video/.test(url)) {
        if (p.upload_phase === 'start') return J({ upload_session_id: 'u', video_id: 'v' + (++w.so), start_offset: '0', end_offset: '8388608' });
        if (p.upload_phase === 'transfer') { const t = Math.min(+p.start_offset + 8388608, 9000000); return J({ start_offset: String(t), end_offset: String(Math.min(t + 8388608, 9000000)) }); }
        hienCongKhai('fb', '', p.description); return J({ success: true });
      }
      if (/permalink_url/.test(url)) return J({ permalink_url: '/reel/1/' });
      if (/graph\.facebook/.test(url)) { if (p.published === 'false') return J({ id: 'a' + (++w.so) }); if (opt.method !== 'post') return J({}); hienCongKhai('fb', '', p.message); return J({ id: 'p' + (++w.so) }); }
      if (/chu-kenh/.test(url)) { const y = JSON.parse(p); if (y.viec === 'mo') { const f = 'f' + (++w.so); w.phien[f] = y; return J({ ok: true, phien: f }); } if (y.viec === 'gui') { if (y.tu + 8388608 < 9000000) return J({ ok: true }); const v = w.phien[y.phien]; hienCongKhai('yt', v.tieuDe, v.moTa); return J({ ok: true, id: 'yt' + (++w.so), cheDo: 'public' }); } return J({ ok: true, ten: 'Chứng khoán SHS' }); }
      if (/uploads\.buffer/.test(url)) return { code: 201, text: '{"id":"as1"}' };
      if (/createPost/.test(p)) { const q = JSON.parse(p).query, t = JSON.parse(/text: ("(?:[^"\\]|\\.)*")/.exec(q)[1]); hienCongKhai('li', '', t); return J({ data: { createPost: { post: { id: 'b' + (++w.so) } } } }); }
      if (/metrics/.test(p)) return J({ data: { post: { metrics: [] } } });
      return J({ data: { post: { status: w.xau && R() < 0.2 ? 'sending' : 'sent', externalLink: 'https://www.linkedin.com/1' } } });
    }
  }
  w.kenhThatLucNay = () => w.kenhDoi || (g.props.DB_KENH_THAT || '') !== '' || w.luot().some(l => l.status === m.DB_LT.DANG && l.ma);

  /* ---- AI giả: có lúc bận, có lúc thêm số lạ, đoán ý thì đoán bừa hoàn toàn. ---- */
  function ai(p) {
    if (w.xau && R() < 0.15) return { code: 429, text: '{"error":{"message":"quota"}}' };
    const b = JSON.parse(p), t = b.contents.map(c => c.parts.map(q => q.text).join('')).join('\n'), h = JSON.stringify(b.systemInstruction || b.system_instruction || '') + t, q = (/Q\d+Q/.exec(t) || ['Q0Q'])[0];
    let o;
    if (/trợ lý đăng bài/.test(h)) o = { viec: chon(['duyet', 'tra', 'sua', 'dung', 'xem', 'doikenh', 'doigio', 'hoi', 'khac']), ma: chon(['', '9999'].concat(w.maBai())), chac: R() < 0.7, kenh: chon(['', 'fb', 'yt', 'li']), traLoi: chon(['', 'Dạ em chưa rõ ạ.']) };
    else if (/Bạn sửa bài mạng xã hội/.test(h)) { const v = JSON.parse(/<bai>\n([\s\S]*?)\n<\/bai>/.exec(t)[1]), them = s => s === undefined ? '' : R() < 0.5 ? s : s + ' Câu đã sửa.'; o = { lam: R() < 0.9, viDo: 'chưa rõ', facebook: them(v.facebook), youtube_tieu_de: v.youtube_tieu_de || '', youtube_mo_ta: them(v.youtube_mo_ta), linkedin: them(v.linkedin) }; }
    else { const xau = w.xau && R() < 0.2 ? ' Tăng 77,7% mỗi năm.' : ''; o = { facebook: { nen_dang: R() < 0.85, ly_do: 'hợp' }, youtube: { luan_diem: 'x', tieu_de: ['Thị trường điện ' + q + ' có gì đáng để ý'], chu_anh: '', noi_dung: 'Nội dung ' + q + ' cho người xem.' + xau, hashtag: ['#SHS'], nen_dang: R() < 0.7, ly_do: 'phân tích rõ' }, linkedin: { luan_diem: 'x', tieu_de: ['Điện ' + q + ' và câu chuyện nguồn cung'], chu_anh: '', noi_dung: 'Luận điểm ' + q + ' cho người trong ngành.' + xau, hashtag: ['#SHS'], nen_dang: R() < 0.7, ly_do: 'có luận điểm' } }; }
    return J({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(o) }] } }] });
  }
  w.maBai = () => { try { return JSON.parse(g.props.DB_ZALO_BAI || '[]').map(d => d.ma); } catch (e) { sai('Danh sách mã Zalo hỏng'); return []; } };
  return w;
}

/** Trạng thái phải khớp nhau sau mỗi thao tác hoàn chỉnh. */
function kiemTinh(w, chet) {
  const m = w.m, S = m.DB_ST, L = m.DB_LT, bai = w.bai(), luot = w.luot(), id = {};
  bai.forEach(b => { if (id[b.id]) w.sai('Hai bài trùng ID'); id[b.id] = b; if (Object.values(S).indexOf(b.status) < 0) w.sai('Bài có trạng thái lạ: ' + b.status); });
  luot.forEach(l => {
    const b = id[l.bai]; if (!b) return w.sai('Lượt đăng mồ côi, không còn bài');
    if (l.status === L.LICH && !/^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])T([01]\d|2[0-3]):[0-5]\d$/.test(l.gio)) w.sai('Lên lịch với giờ không hợp lệ: ' + l.gio);
    if (l.status === L.XONG && !w.pub.some(p => p.id === l.id) && !w.nguoiNoi[l.id]) w.sai('Ghi "Đã đăng" nhưng ' + l.kenh + ' không có bài');
    if (l.status === L.THU && w.pub.some(p => p.id === l.id)) w.sai('Ghi "Đã chạy thử" nhưng bài đã lên ' + l.kenh + ' thật');
    if (l.status === L.LOI && w.pub.some(p => p.id === l.id)) w.sai('Ghi "Lỗi, chưa lên" nhưng bài đã lên ' + l.kenh);
    if (chet) return;   // vừa bị ngắt giữa hai lần ghi: hai bảng lệch nhau một nhịp, phần "không đăng nhầm" vẫn kiểm ở trên
    if (w.lech[b.id]) return;
    if (l.status === L.HEN && (!l.ma || b.status !== S.OK && l.hen !== 'go')) w.sai('Lượt "Đã hẹn giờ" thiếu mã, hoặc của bài "' + b.status + '"');
    if (l.status === L.LICH && b.status !== S.OK) w.sai('Lượt "Đã lên lịch" của bài "' + b.status + '"');
    if ([L.CHO, L.LICH, L.DANG].indexOf(l.status) >= 0 && b.status === S.HUY) w.sai('Bài đã hủy vẫn còn lượt "' + l.status + '"');
    if (b.status === S.OK && l.status === L.CHO) w.sai('Bài đã duyệt vẫn còn lượt chờ duyệt');
  });
  bai.forEach(b => {
    if (b.status === S.OK && !b.van) w.sai('Bài đã duyệt thiếu vân tay');
    if (new Set(b.goc.match(/Q\d+Q/g) || []).size > 1) w.sai('Hai bài khác nhau bị ghép làm một: ' + [...new Set(b.goc.match(/Q\d+Q/g))].join(' + '));
  });
  let ds = []; try { ds = JSON.parse(w.g.props.DB_ZALO_BAI || '[]'); } catch (e) { w.sai('Danh sách mã Zalo hỏng'); }
  if (new Set(ds.map(d => d.ma)).size !== ds.length) w.sai('Hai bài dùng chung một mã Zalo');
  if (!chet) ds.forEach(d => { if (d.cho && (!id[d.id] || id[d.id].status !== S.CHO || String(id[d.id].rev) !== d.rev) && !w.lech[d.id]) w.sai('Mã Zalo còn hiệu lực cho bản đã cũ'); });
}

/* ---------------- Các thao tác ---------------- */
const KENH = ['fb', 'yt', 'li'];
const VIEC = {
  nhap: 14, sua: 6, duyet: 16, tralai: 3, huyBai: 3, huyLuot: 4, doigio: 5, thulai: 5, daxem: 6, dung: 2, chaylai: 4, kenhthat: 4, cachduyet: 1, lenlich: 4, bestcut: 2, bestcutMode: 1,
  suaTay: 2, haQuyen: 1, zalo: 22, cbql: 4, zaloBai: 5, zaloAnh: 2, zaloNhap: 6, thoiGian: 26, ngat: 8, rac: 6, sang: 1, soan: 1, nhapLai: 4
};
const TUI = [].concat(...Object.keys(VIEC).map(k => Array(VIEC[k]).fill(k)));

function chayChuoi(ds, hat, log) {
  const w = theGioi(hat), m = w.m, g = w.g; w.nguoiNoi = {}; w.lech = {}; w.ghiLog = log; w.xau = true;
  const goi = (key, viec, b) => m.route_(Object.assign({ action: 'dangbai.' + viec, token: m.route_({ action: 'login', key }).token }, b));
  let lanDuyetTruoc = {};
  /** Chụp lại nội dung đang hiện trước khi thao tác, để biết người duyệt đã duyệt đúng chữ nào. */
  const chup = () => { const o = {}; w.luot().forEach(l => { o[l.id] = w.chuCua(l); }); return o; };
  const sauDuyet = (hop, truoc) => {
    const ok = {}; w.bai().forEach(b => { if (b.status === m.DB_ST.OK) ok[b.id] = b.duyetAt + b.rev; });
    Object.keys(ok).forEach(k => { if (lanDuyetTruoc[k] === ok[k]) return; if (!hop) w.sai('Bài được duyệt mà không có lời duyệt nào'); w.luot().forEach(l => { if (l.bai === k && l.status !== m.DB_LT.HUY) w.duyet[l.id] = truoc[l.id] !== undefined ? truoc[l.id] : w.chuCua(l); }); });
    lanDuyetTruoc = ok;
  };
  /** Chạy một thao tác như một lượt gọi máy chủ riêng. Lỗi có mã là lỗi báo cho người dùng; lỗi không mã là mã hỏng. */
  const thu = (fn, hop) => {
    const truoc = chup(); w.sau++; let kq;
    try { kq = fn(); } catch (e) {
      kq = { loi: e.message }; if (!e.code && e.chacChan === undefined && !w.chet) w.sai('Lỗi lập trình: ' + e.message.slice(0, 140) + ' ' + (e.stack.split('\n')[1] || '').trim().replace(/\(.*:(\d+:\d+)\)/, '').slice(0, 60));
    } finally { w.sau--; }
    sauDuyet(hop, truoc); return kq;
  };
  const noi = (id, chu, them, nhom) => m.doPost({ parameter: { zalo: g.props.DB_ZALO_KHOA || 'x' }, postData: { contents: JSON.stringify({ ok: true, result: { event_name: 'message.text.received', message: Object.assign({ from: { id, display_name: id === 'la' ? 'Diễm' : 'Huệ' }, chat: nhom ? { id: 'nh', chat_type: 'GROUP' } : { id, chat_type: 'PRIVATE' }, message_id: 'm' + (++w.so), text: (nhom ? '@Bot Ma Loa SHS ' : '') + chu }, them) } }) } });
  // Nối sẵn Huệ (Quản lý) và Hiệp (Super) với Zalo, nối nhóm. Lúc này mạng tốt.
  w.xau = false; [['ql', 'z2'], ['sep', 'z1']].forEach(([k, z]) => thu(() => noi(z, goi(k, 'zalo.ma').ma))); thu(() => noi('z2', 'nối nhóm', null, true)); w.xau = true;

  let soBai = 0;
  const caption = (n, r) => 'THỊ TRƯỜNG ĐIỆN Q' + n + 'Q\n\nNội dung Q' + n + 'Q có thể đáng để ý trong mùa khô.' + (r > 0.8 ? '\nDự kiến khoảng 4.300 MW.' : '') + (r > 0.9 ? ' Bản ' + Math.floor(r * 1e6) : '');
  const tepNgau = (n, R) => { const x = R(); return x < 0.15 ? [] : x < 0.5 ? [{ id: 'V' + String(n).padStart(32, '0'), loai: 'video', ten: 'v.mp4', giay: 60 }] : Array.from({ length: 1 + Math.floor(R() * 3) }, (_, i) => ({ id: 'A' + i + String(n).padStart(31, '0'), loai: 'anh', ten: 'a.jpg', mb: 1 })); };
  const banNgau = (n, tep, R) => { const o = {}, vid = tep.some(t => t.loai === 'video'); KENH.forEach(k => { if (k === 'yt' && !vid || R() < 0.25) return; o[k] = { dang: true, tieuDe: k === 'yt' ? 'Thị trường điện Q' + n + 'Q' : '', noiDung: k === 'fb' ? caption(n, R()) : 'Bản ' + k + ' Q' + n + 'Q ' + Math.floor(R() * 1e4), the: ['#SHS'], gio: R() < 0.2 ? congPhut(g.luc(), Math.floor(R() * 4000) - 200) : '', soan: 'Người nhập' }; }); return o; };
  const congPhut = (t, p) => new Date(Date.parse(t + ':00Z') + p * 60000).toISOString().slice(0, 16);

  const lam = (o, R) => {
    const chon = a => a[Math.floor(R() * a.length)], bai = w.bai(), luot = w.luot(), b = chon(bai), l = chon(luot), theoTt = (...st) => chon(luot.filter(x => st.indexOf(x.status) >= 0)) || l, choDuyet = chon(bai.filter(x => x.status === 'Chờ duyệt')) || b;
    const admin = chon(['sep', 'ql', 'ql', 'lam', 'kh']), ai = chon(['lam', 'lam', 'ql', 'sep', 'kh']), laAdmin = k => k === 'sep' || k === 'ql' && !w.ha;
    const in_ = (chu, kq) => { if (log) log(g.luc().slice(5) + '  ' + chu + '  →  ' + (kq && kq.loi && kq.loi.length ? 'BÁO: ' + String(kq.loi).slice(0, 150) : 'xong')); return kq; };
    switch (o) {
      case 'nhap': case 'nhapLai': {
        const cu = o === 'nhapLai' && b, n = cu ? (/Q(\d+)Q/.exec(b.goc) || [0, ++soBai])[1] : ++soBai, tep = cu ? JSON.parse(b.tep || '[]') : tepNgau(n, R), ban = banNgau(n, tep, R);
        return in_(ai + (cu ? ' nhập lại bài Q' : ' nhập bài Q') + n + ' [' + Object.keys(ban) + ']', thu(() => goi(ai, 'luu', { goc: cu ? b.goc : caption(n, R()), tep, nguoiDuyetGoc: chon(['Hiệp', 'Huệ', 'Người lạ', '']), ban, gui: R() < 0.85 })));
      }
      case 'sua': { if (!b) return; const n = (/Q(\d+)Q/.exec(b.goc) || [0, 0])[1], tep = R() < 0.7 ? JSON.parse(b.tep || '[]') : tepNgau(n, R); return in_(ai + ' sửa bài Q' + n + ' (' + b.status + ')', thu(() => goi(ai, 'luu', { id: b.id, rev: R() < 0.85 ? b.rev : '0', goc: caption(n, R()), tep, nguoiDuyetGoc: 'Hiệp', ban: banNgau(n, tep, R), gui: R() < 0.8 }))); }
      case 'duyet': { if (!choDuyet) return; const rev = R() < 0.9 ? choDuyet.rev : String(+choDuyet.rev - 1); return in_(admin + ' duyệt Q' + (/Q(\d+)Q/.exec(choDuyet.goc) || [])[1] + ' (' + choDuyet.status + ')', thu(() => goi(admin, 'duyet', { id: choDuyet.id, rev, xacNhan: R() < 0.5 }), laAdmin(admin))); }
      case 'lenlich': if (!choDuyet) return; return in_(ai + ' tự lên lịch', thu(() => goi(ai, 'lenlich', { id: choDuyet.id, rev: choDuyet.rev }), g.props.DB_DUYET === 'zalo' && ai !== 'kh'));
      case 'tralai': if (!choDuyet) return; return in_(admin + ' trả lại', thu(() => goi(admin, 'tralai', { id: choDuyet.id, rev: choDuyet.rev, note: 'sửa giúp' })));
      case 'huyBai': if (!b) return; return in_(ai + ' hủy bài Q' + (/Q(\d+)Q/.exec(b.goc) || [])[1] + ' (' + b.status + ')', thu(() => goi(ai, 'huy', { id: b.id })));
      case 'huyLuot': { const x = R() < 0.4 ? theoTt('Cần người xem', 'Lỗi') : l; if (!x) return; return in_(ai + ' hủy lượt ' + x.kenh + ' (' + x.status + ')', thu(() => goi(ai, 'huy', { luot: x.id }))); }
      case 'doigio': { const x = theoTt('Đã lên lịch', 'Đã hẹn giờ'); if (!x) return; const gio = R() < 0.1 ? chon(RAC) : congPhut(g.luc(), Math.floor(R() * 3000) - 100); return in_(admin + ' đổi giờ ' + x.kenh + ' sang ' + gio, thu(() => goi(admin, 'doigio', { luot: x.id, gio }))); }
      case 'thulai': { const x = theoTt('Lỗi'); if (!x) return; return in_(admin + ' gửi lại ' + x.kenh + ' (' + x.status + ')', thu(() => goi(admin, 'thulai', { luot: x.id }))); }
      case 'daxem': { const x = theoTt('Cần người xem'); if (!x) return; const len = w.pub.some(p => p.id === x.id), r = in_(admin + ' xem kênh ' + x.kenh + ': bài ' + (len ? 'đã lên' : 'chưa lên'), thu(() => goi(admin, 'daxem', { luot: x.id, len, link: 'https://x.vn/1' }))); if (r && r.ok && len) w.nguoiNoi[x.id] = 1; return; }
      case 'dung': return in_(ai + ' bấm dừng', thu(() => goi(ai, 'dung', { on: true })));
      case 'chaylai': return in_(admin + ' cho chạy lại', thu(() => goi(admin, 'dung', { on: false })));
      case 'kenhthat': { const k = KENH.filter(() => R() < 0.6); w.kenhDoi = w.sau > 0 || w.kenhDoi; return in_('sep bật đăng thật [' + k + ']', thu(() => goi('sep', 'kenhthat', { kenh: k }))); }
      case 'cachduyet': return in_('sep đổi cách duyệt', thu(() => goi('sep', 'cachduyet', { cach: chon(['hai', 'zalo']), nguoi: 'Hiệp, Huệ' })));
      case 'bestcutMode': return in_('sep đổi chế độ best cut', thu(() => goi('sep', 'bestcut', { cheDo: chon(['duyet', 'tudong']) })));
      case 'bestcut': { const n = ++soBai; return in_('Ma Cắt đưa reel Q' + n, thu(() => m.dbNhapBestCut_({ ngay: g.luc().slice(0, 10), reels: [{ ten: 'Reel Q' + n + 'Q', dai: '1:20', id: 'C' + String(n).padStart(32, '0'), caption: R() < 0.9 ? caption(n, R()) : '', canXacNhan: R() < 0.3 ? ['43%'] : [] }] }), g.props.DB_BESTCUT === 'tudong')); }
      case 'suaTay': { const s = g.sheet.t[m.DB.SHEET_LUOT], x = theoTt('Đã lên lịch', 'Chờ duyệt'); if (!s || !x || w.sau) return; const i = s.o[0].indexOf('Nội dung'), r = s.o.find(d => d[0] === x.id); if (r) r[i] += ' sửa tay'; return in_('ai đó sửa thẳng nội dung ' + x.kenh + ' trong Sheet (' + x.status + ')'); }
      case 'haQuyen': { w.ha = !w.ha; w.key.o[2][11] = w.ha ? 'dangbai:lam' : 'dangbai:quanly'; delete w.kho.krow_k2;   // đổi quyền trên trang Quản trị thì máy chủ xóa bản nhớ tạm này
        return in_('Huệ ' + (w.ha ? 'bị hạ xuống mức Làm' : 'lấy lại mức Quản lý')); }
      case 'zalo': case 'cbql': {
        const c = chon(o === 'cbql' ? CBQL : CAU), ma = chon(w.maBai().slice(-6)) || '1234', chu = c[0].replace('#', ma), id = chon(o === 'cbql' ? ['la', 'z1', 'z2'] : ['z1', 'z1', 'z2', 'la']), nhom = o === 'cbql' || R() < 0.7, hop = !!c[1] && (o === 'cbql' && c[1] === 1 || id === 'z1' || id === 'z2' && !w.ha);
        return in_('Zalo ' + ({ z1: 'Hiệp', z2: 'Huệ', la: 'Diễm' }[id]) + (nhom ? ' (nhóm): ' : ' (riêng): ') + chu.slice(0, 60), thu(() => { noi(id, chu, null, nhom); w.sau === 1 && m.dbZalo(); }, hop));
      }
      /* Người duyệt nhắn ok với bản nháp, bot hỏi lại, giữa chừng có thể có người sửa, rồi mới "đúng". */
      case 'zaloNhap': {
        const nh = JSON.parse(g.props.DB_ZALO_BAI || '[]').filter(d => bai.some(x => x.id === d.id && x.status === 'Nháp')).pop(); if (!nh || w.sau) return;
        thu(() => noi('z1', 'ok ' + nh.ma, null, true)); if (w.bai().some(x => x.id === nh.id && x.status === 'Đã duyệt')) w.sai('Bản nháp được duyệt mà bot chưa hỏi lại');
        if (R() < 0.4) lam(chon(['sua', 'nhapLai', 'huyBai', 'kenhthat']), R);
        return in_('Zalo Hiệp (nhóm): ok ' + nh.ma + ' rồi đúng, bài đang là nháp', thu(() => noi('z1', chon(['đúng', 'đúng', 'đúng rồi', 'không']), null, true), true));
      }
      case 'zaloBai': { const n = ++soBai, t = caption(n, R()) + '\nCâu này thêm cho đủ dài để bot nhận ra đây là một bài gửi duyệt chứ không phải câu nói chuyện bình thường trong nhóm, nên phải dài hơn hai trăm ký tự một chút.' + (R() < 0.3 ? '\nChỉ đăng LinkedIn nhé' : R() < 0.3 ? '\nhttps://drive.google.com/file/d/D' + String(n).padStart(32, '0') + '/view' : ''); return in_('Diễm gửi bài Q' + n + ' trong nhóm', thu(() => noi('la', t, R() < 0.5 ? { photo_url: 'https://photo.zdn.vn/' + n + '.jpg' } : null, true))); }
      case 'zaloAnh': return in_('Diễm gửi ảnh không caption', thu(() => noi('la', '', { photo_url: 'https://photo.zdn.vn/x.jpg' }, true)));
      case 'soan': return in_(ai + ' soạn bài', thu(() => goi(ai, 'soan', { goc: caption(0, R()), tep: tepNgau(0, R) })));
      case 'sang': return in_('lịch 9h sáng', thu(() => m.dbSang()));
      case 'rac': {
        const v = chon(['luu', 'luu', 'soan', 'kiem', 'duyet', 'huy', 'doigio', 'daxem', 'tralai', 'kenhthat', 'cachduyet', 'dexuat', 'lenlich', 'thulai', 'tep.mo', 'tep.gui', 'webhook']), x = () => chon(RAC), n = ++soBai;
        if (v === 'webhook') { const z = chon([{ message: null }, { message: { message_id: 'r' + n, from: { id: x() }, chat: x(), text: x() } }, { message: { message_id: 'r' + n, from: { id: 'z1', display_name: x() }, chat: { id: 'nh', chat_type: x() }, text: x(), caption: x(), photo_url: x(), file: x() } }, x()]); return in_('gói tin Zalo hỏng', thu(() => m.doPost({ parameter: { zalo: g.props.DB_ZALO_KHOA }, postData: { contents: JSON.stringify({ result: z }) || '' } }))); }
        const f = { goc: R() < 0.6 ? caption(n, 0) : chon(['', ' ', '<script>', '\u0000\u200b', '=IMPORTXML("http://a")', 'ớ'.repeat(12000)]), tep: chon([[], x(), [x()], [{ id: x(), loai: x() }]]), nguoiDuyetGoc: chon(['Hiệp', ' ', 'x'.repeat(300)]), id: chon([undefined, b && b.id, x()]), rev: chon([b && b.rev, x()]), ban: chon([x(), { fb: x() }, { fb: { dang: true, noiDung: x(), the: x(), gio: x(), dongDau: x() } }, { fb: { dang: true, noiDung: 'Q' + n + 'Q', gio: x() } }, { la: { dang: true } }, { yt: { dang: true, noiDung: x(), tieuDe: x(), the: x() } }]), gui: chon([true, false, x()]), luot: v === 'daxem' ? x() : chon([l && l.id, x()]), gio: x(), len: x(), link: x(), kenh: chon([x(), ['fb', 'x', null]]), cach: x(), nguoi: x(), note: chon(['', 'ớ'.repeat(900), '<b>']), xacNhan: x(), duLieu: chon(['%%%', x()]), tu: x(), phien: x(), byte: x(), loai: x(), ten: chon(['', 'ớ'.repeat(400), '<script>']) };
        if (v === 'kenhthat') w.kenhDoi = w.sau > 0 || w.kenhDoi;
        return in_('dữ liệu hỏng vào ' + v, thu(() => goi('sep', v, f), (v === 'duyet' || v === 'lenlich' && g.props.DB_DUYET === 'zalo') && f.id === (b && b.id)));   // sep đang bật tự lên lịch, mã bài lại trúng bài thật: hợp lệ
      }
      case 'ngat': { if (w.sau) return; w.ngatSau = Math.floor(R() * 14); const k = lam(chon(['thoiGian', 'thoiGian', 'thoiGian', 'duyet', 'sua', 'huyBai', 'zalo', 'nhap']), R); if (w.chet) { w.bai().forEach(x => { w.lech[x.id] = 1; }); w.vuaChet = true; } w.ngatSau = -1; w.chet = false; return k; }
      case 'quet': return thu(() => m.dbQuet(), g.props.DB_BESTCUT === 'tudong');
      case 'thoiGian': { if (w.sau) return; const n = chon([1, 1, 2, 4, 8, 24, 60]); if (log) log(g.luc().slice(5) + '  … ' + n * 15 + ' phút trôi qua'); for (let i = 0; i < Math.ceil(n * 1.5) && !w.chet; i++) { g.tua(10); w.kenhDoi = w.xenDo = false; thu(() => m.dbQuet(), g.props.DB_BESTCUT === 'tudong'); thu(() => m.dbZalo()); } return; }
    }
  };
  let Rx = null;
  w.xenVao = () => { const v = ['huyBai', 'huyLuot', 'sua', 'duyet', 'dung', 'doigio', 'thulai', 'kenhthat', 'zalo', 'nhapLai', 'quet', 'quet']; if (log) log('   ┌ xen vào lúc đang đăng'); lam(v[Math.floor(Rx() * v.length)], Rx); if (log) log('   └'); };
  let i = 0;
  for (const o of ds) {
    i++; Rx = xucXac(o.hat); w.r = Rx; doiR(w, Rx);
    try { lam(o.v, Rx); } catch (e) { w.sai('Bài thử hỏng: ' + e.stack.split('\n').slice(0, 3).join(' ')); }
    kiemTinh(w, w.vuaChet); w.vuaChet = false;
    if (w.vuot.length) return { vuot: w.vuot, buoc: i, w };
  }
  /* Cuối chuỗi: mạng tốt, hết sự cố. Mọi lượt phải tới đích, và bài nào đang chờ cũng phải có đường đi tiếp. */
  if (log) log('— Hết sự cố, chạy tiếp 12 ngày'); w.xau = false; w.xenVao = null; const Rc = xucXac(hat + 7); doiR(w, Rc);
  thu(() => goi('sep', 'dung', { on: false }));
  for (let k = 0; k < 12 * 24 * 2; k++) { g.tua(30); w.kenhDoi = w.xenDo = false; if (w.vuot.length) break; thu(() => m.dbQuet(), g.props.DB_BESTCUT === 'tudong'); if (!g.props.DB_KE) { if (k > 8) break; } }
  kiemTinh(w);
  w.luot().forEach(l => { if (l.status === 'Đang đăng' || ['Đã lên lịch', 'Đã hẹn giờ'].indexOf(l.status) >= 0 && l.gio < g.luc()) w.sai('Lượt kẹt mãi ở "' + l.status + '"'); });
  w.hen.con().forEach(b => { if (!w.luot().some(l => l.ma === b.id && l.status === 'Đã hẹn giờ')) w.sai('Bài hẹn bị bỏ quên trên ' + b.kenh); });
  if (!w.vuot.length) w.bai().forEach(b => {
    if (b.status !== 'Chờ duyệt' && b.status !== 'Nháp') return;
    const cho = w.luot().filter(l => l.bai === b.id && l.status !== 'Đã hủy'), ban = {}; cho.forEach(l => { ban[l.kenh] = { dang: true, tieuDe: l.tieuDe || 'Tiêu đề', noiDung: l.noiDung || 'Nội dung', the: l.the, gio: '' }; });
    if (!cho.length) return;
    const e1 = b.status === 'Chờ duyệt' ? thu(() => goi('sep', 'duyet', { id: b.id, rev: b.rev, xacNhan: true }), true) : { loi: 'nháp' }; if (!e1.loi) return;
    const e2 = thu(() => goi('sep', 'luu', { id: b.id, rev: b.rev, goc: b.goc || 'Nội dung', tep: JSON.parse(b.tep || '[]'), nguoiDuyetGoc: 'Hiệp', ban, gui: false }));
    if (!e2.loi || /Trùng với bài/.test(e2.loi)) return;
    /* Đường cuối mà chính lời báo chỉ ra: hủy lượt chưa đăng rồi nhập bài mới cho các kênh đó. */
    cho.filter(l => ['Chờ duyệt', 'Lỗi'].indexOf(l.status) >= 0).forEach(l => thu(() => goi('sep', 'huy', { luot: l.id })));
    const con = {}; cho.filter(l => ['Chờ duyệt', 'Lỗi'].indexOf(l.status) >= 0).forEach(l => { con[l.kenh] = ban[l.kenh]; });
    const e3 = Object.keys(con).length ? thu(() => goi('sep', 'luu', { goc: b.goc || 'Nội dung', tep: JSON.parse(b.tep || '[]'), nguoiDuyetGoc: 'Hiệp', ban: con, gui: false })) : {};
    if (e3.loi) w.sai('Ngõ cụt: bài "' + b.status + '" không duyệt được (' + e1.loi.slice(0, 90) + ') mà sửa cũng không được (' + e2.loi.slice(0, 60) + ')');
  });
  return { vuot: w.vuot, buoc: ds.length, w };
}
function doiR(w, R) { w.g.dich.Math.random = R; w.r = R; w.doi && w.doi(R); }

/** Rút chuỗi: bỏ dần từng khúc, giữ lại khi vẫn ra cùng loại lỗi. */
const loai = t => String(t).replace(/[\d"].*$/, '').slice(0, 45);
function rut(ds, hat, dich) {
  const con = a => { const r = chayChuoi(a, hat); return r.vuot.some(v => loai(v) === dich); };
  for (let k = Math.ceil(ds.length / 2); k >= 1; k = k === 1 ? 0 : Math.ceil(k / 2)) for (let i = 0; i < ds.length;) { const a = ds.slice(0, i).concat(ds.slice(i + k)); if (a.length < ds.length && con(a)) ds = a; else i += k; }
  return ds;
}
const taoChuoi = (hat, buoc) => { const R = xucXac(hat * 7919 + 13); return Array.from({ length: buoc }, () => ({ v: TUI[Math.floor(R() * TUI.length)], hat: Math.floor(R() * 4294967296) })); };

if (require.main === module) {
  const buoc = +co('buoc', 40), lai = co('lai', '');
  if (lai) { const r = chayChuoi(taoChuoi(+lai, buoc), +lai, t => console.log(t)); console.log(r.vuot.length ? '\nVI PHẠM: ' + r.vuot.join('\n         ') : '\nĐẠT'); process.exit(r.vuot.length ? 1 : 0); }
  const n = +co('chuoi', 500), dau = +co('hat', 1), gap = {}, t0 = Date.now(); let tongBuoc = 0, hong = 0, dang = 0, to = 0, toTen = '';
  for (let h = dau; h < dau + n; h++) {
    const ds = taoChuoi(h, buoc), r = chayChuoi(ds, h); tongBuoc += r.buoc; dang += r.w.pub.length; if (r.w.propTo > to) { to = r.w.propTo; toTen = r.w.propTen; }
    if (!r.vuot.length) continue; hong++;
    const k = loai(r.vuot[0]); (gap[k] = gap[k] || { n: 0, chu: r.vuot[0], hat: h, ds: ds.slice(0, r.buoc) }).n++;
  }
  console.log(n + ' chuỗi, ' + tongBuoc.toLocaleString('vi') + ' thao tác, ' + dang + ' lần lên kênh (giả lập), ' + Math.round((Date.now() - t0) / 1000) + ' giây. Property lớn nhất: ' + toTen + ' ' + to + ' byte.');
  Object.keys(gap).sort((a, b) => gap[b].n - gap[a].n).forEach(k => {
    const x = gap[k], ds = co('khongrut', null) === null ? rut(x.ds, x.hat, k) : x.ds;
    console.log('\nVI PHẠM (' + x.n + ' chuỗi, ví dụ số ' + x.hat + '): ' + x.chu + '\n  Rút còn ' + ds.length + ' bước:'); chayChuoi(ds, x.hat, t => console.log('    ' + t));
  });
  console.log(hong ? '\nHỎNG: ' + hong + '/' + n + ' chuỗi' : '\nĐẠT: không chuỗi nào vi phạm');
  process.exit(hong ? 1 : 0);
}
module.exports = { chayChuoi, taoChuoi, rut };
