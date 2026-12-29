/* Bài thử Ma Loa (apps-script/DangBai.gs, DangBaiKenh.gs) trên dịch vụ Google giả lập. Không gọi mạng, không đăng gì.
 * Chạy: node tools/thu-dang-bai.js        thêm --xem để in gói tin của một bài chạy thử */
const fs = require('fs'), path = require('path');
const giaLap = require('./gia-lap-google.js'), DIR = path.join(__dirname, '../apps-script');
const FILES = ['Code', 'TuDong', 'MaBut', 'MaButAI', 'MaButHoc', 'MaButCheck', 'MaXo', 'MaCat', 'TrangThai', 'DangBai', 'DangBaiKenh', 'DangBaiZalo', 'DangBaiNhom'];
const MA = "var CLAUDE = { MODEL: 'x' };\n" + FILES.map(f => fs.readFileSync(path.join(DIR, f + '.gs'), 'utf8')).join('\n');
const XUAT = 'doPost route_ dbQuet dbSang dbDo_ dbDeXuat_ dbNhapBestCut_ dbChonGio_ dbKiem_ dbSoan_ dbChuanBi dbMau_ dbDocLuot_ dbDocBai_ dbGhiLuot_ DB DBK permsOf_ hashKey_ dbHoa_ dbTieuDeHoa_ dbSoiFacebook dbThuViet dbGiuDau_ dbBoMoc_ dbBoLink_ dbTheSach_ dbZalo dbzRoDuyet_ dbzBoTag_ dbzCaption_ dbzLaBai_'.split(' ');

const CAP = `NĂM 2027 CÓ THIẾU ĐIỆN KHÔNG?

⚡ Cả năm về cơ bản đủ điện, nhưng một số giờ cao điểm có thể thiếu khoảng 4.300 MW. Hai con số này không mâu thuẫn với nhau.

Ông Phạm Hồng Sơn – Phó Giám đốc Trung tâm Phân tích SHS phân tích bức tranh nguồn cung điện 2027:
🔹 Tính cả năm, mức thiếu nếu có chỉ khoảng 0,7%
🔹 Áp lực dồn vào buổi tối mùa khô, chủ yếu ở miền Bắc từ tháng 5 đến tháng 8
🔹 Hai nguyên nhân: El Nino và tiến độ nguồn điện mới còn chậm. Trong 116 GW cần thêm giai đoạn 2025–2030, mới 4% đi vào vận hành
🔹 Năm 2028 dự kiến còn căng thẳng hơn trong kịch bản bất lợi

🎙️ Trích Market Navigator số 28/12/2026: "Điện năng – Quyền năng mới trong thời đại AI".

📺 Xem lại livestream đầy đủ tại:
▶️ YouTube: https://www.youtube.com/@ChungKhoanSHSOfficial/
▶️ Facebook: https://www.facebook.com/ChungKhoanSHSOfficial/
📊 Báo cáo phân tích mới nhất: https://www.shs.com.vn/trung-tam-phan-tich/
☕️ MARKET NAVIGATOR phát sóng 08h10 sáng Thứ Hai hằng tuần trên YouTube và Facebook Chứng khoán SHS.
#SHS #ChungKhoanSHS #MarketNavigator #SHSResearch #ChienLuocThiTruong`;
const VID = { id: 'A'.repeat(33), loai: 'video', ten: 'reel.mp4', giay: 117 }, ANH = i => ({ id: 'B'.repeat(32) + i, loai: 'anh', ten: 'a' + i + '.jpg', mb: 1 });
const AI_TOT = { youtube: { nen_dang: true, ly_do: 'Câu hỏi nhiều người tìm.', tieu_de: 'Năm 2027 có thiếu điện không?', noi_dung: 'Cả năm về cơ bản đủ điện, nhưng một số giờ cao điểm có thể thiếu khoảng 4.300 MW. Mức thiếu cả năm nếu có chỉ khoảng 0,7%.', hashtag: ['SHS', '#MarketNavigator'] },
  linkedin: { nen_dang: true, ly_do: 'Hợp người đọc trong ngành.', noi_dung: 'Trong giờ cao điểm mùa khô, miền Bắc có thể thiếu điện\n\nCả năm 2027 về cơ bản đủ điện, nhưng một số giờ cao điểm có thể thiếu khoảng 4.300 MW. Năm 2028 dự kiến còn căng thẳng hơn trong kịch bản bất lợi.', hashtag: ['#SHS'] } };
const AI_XAU = JSON.parse(JSON.stringify(AI_TOT)); AI_XAU.linkedin.noi_dung += ' Nhu cầu tăng 12,5% mỗi năm. Cổ phiếu POW đáng chú ý.';

function may(o) {
  o = o || {};
  const fb = [['Post ID', 'Ngày đăng', 'Link', 'Lượt xem', 'Cảm xúc', 'Bình luận', 'Chia sẻ']].concat(o.fb || []);
  let lanAI = 0;
  const g = giaLap({ diaChi: o.diaChi, dongBang: true, bayGio: o.bayGio || '2026-12-29T09:00', props: Object.assign({ GEMINI_API_KEY: o.ai ? 'k' : '', DB_MAIL_TO: 'a@b.vn' }, o.props),
    sheetNgoai: { '1lIYlT_HAJ428XF5wWet0xfj9L8pcKrBu8T655acQE6I': { FB_Bai_viet: fb, YT_Video: [['Video ID', 'Ngày đăng', 'Link', 'Lượt xem', 'Lượt thích', 'Bình luận']], Phan_loai_noi_dung: [['Kênh', 'ID']] } },
    mang(url, opt) {
      if (/generativelanguage/.test(url)) { if (o.model && o.model.test(url)) return { code: 429, text: '{"error":{"message":"quota"}}' }; const r = o.aiFn && o.aiFn(opt.payload) || o.ai[Math.min(lanAI++, o.ai.length - 1)]; return r ? { code: 200, text: JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(r) }] } }] }) } : { code: 400, text: '{}' }; }
      if (/drive/.test(url) && !/upload\/drive/.test(url)) { const m = /bytes=(\d+)-(\d+)/.exec(opt.headers.Range), n = o.byte || 7057162; return { code: 206, head: { 'Content-Range': 'bytes ' + m[1] + '-' + m[2] + '/' + n }, bytes: o.byteThat ? Array.from({ length: Math.min(+m[2], n - 1) - +m[1] + 1 }, (_, i) => (+m[1] + i) % 251) : { length: Math.min(+m[2], n - 1) - +m[1] + 1, forEach() { } } }; }
      return (o.mang || (() => ({ nem: 'KHÔNG ĐƯỢC GỌI MẠNG' })))(url, opt, g);
    } });
  const ten = Object.keys(g.dich), m = new Function(...ten, 'console', MA + '\nreturn {' + XUAT.join(',') + '};')(...ten.map(k => g.dich[k]), { log() { }, warn(t) { if (process.env.SOI) process.stderr.write(t + '\n'); } });
  // key thật đi qua route_: tạo 3 người với 3 mức quyền
  const sh = g.sheet.insertSheet('Key'); sh.o = [['ID', 'Tên', 'Loại', 'Chủ hệ thống', 'Salt', 'Hash', 'Trạng thái', 'Tạo lúc', 'Tạo bởi', 'Dùng lần cuối', 'Ghi chú', 'Quyền', 'Thành viên'],
    ['k1', 'Hiệp', 'super', '', 's', m.hashKey_('s', 'sep')], ['k2', 'Huệ', 'member', '', 's', m.hashKey_('s', 'ql'), '', '', '', '', '', 'dangbai:quanly'], ['k3', 'Phương', 'member', '', 's', m.hashKey_('s', 'lam'), '', '', '', '', '', 'dangbai:lam'], ['k4', 'Khách', 'guest', '', 's', m.hashKey_('s', 'kh'), '', '', '', '', '', 'hub:xem']];
  // Phiên thật hết hạn sau 6 giờ, mà bài thử cho đồng hồ chạy nhiều ngày: mỗi lần gọi thì đăng nhập lại.
  const api = (ai, viec, b) => m.route_(Object.assign({ action: 'dangbai.' + viec, token: m.route_({ action: 'login', key: ai }).token }, b));
  const ngoai = () => g.goi.filter(c => /facebook|buffer|chu-kenh/.test(c.url));
  const bai = id => api('sep', 'state').bai.find(b => b.id === id);
  const nhap = (o2) => { const s = o2 && o2.ban ? { ban: o2.ban } : api('lam', 'soan', { goc: CAP, tep: [VID] }); return api((o2 || {}).ai || 'lam', 'luu', Object.assign({ goc: CAP, tep: [VID], nguoiDuyetGoc: 'Hiệp', ban: s.ban, gui: true }, o2 && o2.them)); };
  const chay = phut => { for (let i = 0; i < phut; i += 15) { g.tua(15); m.dbQuet(); } };
  return { g, m, api, ngoai, bai, nhap, chay };
}
const loi = fn => { try { fn(); return ''; } catch (e) { return e.message; } };
const luot = (x, k) => x.luot.find(l => l.kenh === k);
/* Nền tảng giả trả lời đúng, để thử đường đăng thật */
const that = { DB_KENH_THAT: 'fb,yt,li', DB_FB_TOKEN: 'T'.repeat(60), DB_FB_PAGE: '100', DB_BUFFER_KEY: 'k', DB_BUFFER_ORG: 'o', DB_BUFFER_LI: 'c', DB_YT_URL: 'https://chu-kenh/exec' };
function nenTang(sua) {
  const dem = {};
  return (url, opt, g) => {
    const p = opt.payload || {}, dau = (k, r) => { dem[k] = (dem[k] || 0) + 1; return sua && sua(k, dem[k], g) || r; };
    if (/graph-video/.test(url)) {
      const n = 7057162;
      if (p.upload_phase === 'start') return dau('fb-mo', { text: JSON.stringify({ upload_session_id: 'u', video_id: '999', start_offset: '0', end_offset: '4000000' }) });
      if (p.upload_phase === 'transfer') { const tu = +p.start_offset, den = Math.min(tu + 4000000, n); return { text: JSON.stringify({ start_offset: String(den), end_offset: String(Math.min(den + 4000000, n)) }) }; }
      return dau('fb-dang', { text: '{"success":true}' });
    }
    if (/permalink_url/.test(url)) return { text: '{"permalink_url":"/reel/999/"}' };
    if (/chu-kenh/.test(url)) {
      const y = JSON.parse(p);
      if (y.viec === 'gui') return dau('yt-dang', { text: '{"ok":true,"id":"yt1","cheDo":"public"}' });
      return dau('yt-' + y.viec, { text: '{"ok":true,"phien":"p","ten":"Chứng khoán SHS"}' });
    }
    if (/uploads\.buffer/.test(url)) return { code: 201, text: '{"id":"as1"}' };
    if (/api\.buffer/.test(url)) return /createPost/.test(p) ? dau('li-dang', { text: '{"data":{"createPost":{"post":{"id":"b1","status":"sending"}}}}' }) : dau('li-hoi', { text: '{"data":{"post":{"status":"sent","externalLink":"https://www.linkedin.com/feed/update/1"}}}' });
    return { nem: 'lạ ' + url };
  };
}

let hong = 0, dem = 0;
const ca = (ten, fn) => { dem++; let r; try { r = fn(); } catch (e) { r = e.stack; } if (r !== true) hong++; console.log((r === true ? 'ĐẠT   ' : 'HỎNG  ') + ten + (r === true ? '' : '\n       → ' + (typeof r === 'string' ? r.split('\n').slice(0, 3).join(' ') : JSON.stringify(r)))); };

console.log('— Luồng duyệt');
const ZALO = { DB_DUYET: 'zalo', DB_NGUOI_DUYET: 'Hiệp, Huệ' };
ca('Mặc định: người nhập không tự lên lịch được', () => { const x = may({ ai: [AI_TOT] }), r = x.nhap(); return /mọi bài đều có người duyệt/.test(loi(() => x.api('lam', 'lenlich', r))) && x.bai(r.id).status === 'Chờ duyệt'; });
ca('Đã duyệt qua Zalo, bài sạch: người nhập tự lên lịch, ghi rõ ai duyệt ai bấm', () => { const x = may({ ai: [AI_TOT], props: ZALO }), r = x.nhap(); x.api('lam', 'lenlich', r); const b = x.bai(r.id); return b.status === 'Đã duyệt' && b.duyetBy === 'Hiệp duyệt ngoài trang, Phương lên lịch' && b.luot.every(l => l.status === 'Đã lên lịch') || b; });
ca('Người duyệt không có trong danh sách: phải chờ duyệt', () => { const x = may({ ai: [AI_TOT], props: ZALO }), r = x.nhap({ them: { nguoiDuyetGoc: 'Người lạ' } }); return /chưa có trong danh sách/.test(loi(() => x.api('lam', 'lenlich', r))); });
ca('Bản viết lại có số lạ: phải chờ duyệt, nêu đúng lý do', () => { const x = may({ ai: [AI_XAU, AI_XAU], props: ZALO }), r = x.nhap(), v = x.bai(r.id).vuong; return v.some(t => /12,5/.test(t)) && !!loi(() => x.api('lam', 'lenlich', r)) || v; });
ca('Chưa có AI viết lại: phải chờ duyệt', () => { const x = may({ props: ZALO }), r = x.nhap(); return x.bai(r.id).vuong.some(t => /chưa được AI/.test(t)); });
ca('Người chỉ xem không lên lịch được; chỉ Super đổi cách duyệt', () => { const x = may({ ai: [AI_TOT], props: ZALO }), r = x.nhap(); return !!loi(() => x.api('kh', 'lenlich', r)) && !!loi(() => x.api('ql', 'cachduyet', { cach: 'hai', nguoi: 'A' })) && x.api('sep', 'cachduyet', { cach: 'hai', nguoi: 'A' }).ok && x.api('sep', 'state').cachDuyet === 'hai'; });
ca('Người nhập đổi giờ, hủy được bài mình đã lên lịch; không đụng bài người khác', () => { const x = may({ ai: [AI_TOT], props: ZALO }), r = x.nhap(); x.api('lam', 'lenlich', r); const l = x.bai(r.id).luot[0]; x.api('lam', 'doigio', { luot: l.id, gio: '2026-12-31T10:00' }); x.api('lam', 'huy', { luot: l.id }); const y = may({ ai: [AI_TOT] }), q = y.nhap({ ai: 'ql' }); y.api('ql', 'duyet', q); const m = y.bai(q.id).luot[0].id; return x.bai(r.id).luot[0].status === 'Đã hủy' && /người khác/.test(loi(() => y.api('lam', 'doigio', { luot: m, gio: '2026-12-31T10:00' }))) && /người khác/.test(loi(() => y.api('lam', 'huy', { luot: m }))); });
ca('Người nhập bấm dừng được, chỉ người duyệt cho chạy lại', () => { const x = may(); x.api('lam', 'dung', { on: true }); return !!x.api('sep', 'state').dung && !!loi(() => x.api('lam', 'dung', { on: false })) && x.api('ql', 'dung', { on: false }).ok; });
console.log('— Soạn bản từng kênh');
ca('Dòng đầu Facebook, LinkedIn viết hoa hết, phần còn lại giữ nguyên; YouTube viết thường', () => { const c = CAP.replace('NĂM 2027 CÓ THIẾU ĐIỆN KHÔNG?', 'Năm 2027 có thiếu điện không? #SHS https://a.vn/Ab'), r = may({ ai: [AI_TOT] }).api('lam', 'soan', { goc: c, tep: [VID] }).ban; const t = r.li.noiDung.split('\n'); return r.fb.noiDung === c.replace('Năm 2027 có thiếu điện không?', 'NĂM 2027 CÓ THIẾU ĐIỆN KHÔNG?') && t[0] === 'TRONG GIỜ CAO ĐIỂM MÙA KHÔ, MIỀN BẮC CÓ THỂ THIẾU ĐIỆN' && /^Cả năm 2027/.test(t[2]) && r.yt.tieuDe === 'Năm 2027 có thiếu điện không?' || r; });
ca('Lưu bản Facebook viết thường: máy chủ vẫn viết hoa dòng đầu', () => { const x = may(), c = 'Tin mới về thị trường điện\n\nThân bài giữ nguyên.', r = x.nhap({ ban: { fb: { dang: true, noiDung: c, the: [] } }, them: { goc: c, tep: [] } }); return x.bai(r.id).luot[0].noiDung === 'TIN MỚI VỀ THỊ TRƯỜNG ĐIỆN\n\nThân bài giữ nguyên.'; });
ca('AI trả 3 phương án dòng đầu: ghép phương án đầu vào LinkedIn, giữ đủ để đổi', () => { const a = JSON.parse(JSON.stringify(AI_TOT)); a.linkedin.tieu_de = ['Đủ điện cả năm, vẫn thiếu giờ cao điểm', 'B', 'C']; a.linkedin.noi_dung = 'hai điều này không mâu thuẫn. mức thiếu chỉ khoảng 0,7%.\n\n• el Nino\nxem shs.com.vn. https://www.shs.com.vn/'; a.youtube.tieu_de = ['Năm 2027 có thiếu điện không?', 'Khác']; const r = may({ ai: [a] }).api('lam', 'soan', { goc: CAP, tep: [VID] }).ban; return r.li.noiDung === 'ĐỦ ĐIỆN CẢ NĂM, VẪN THIẾU GIỜ CAO ĐIỂM\n\nHai điều này không mâu thuẫn. Mức thiếu chỉ khoảng 0,7%.\n\n• El Nino' && r.li.dongDau.length === 3 && r.yt.tieuDe === 'Năm 2027 có thiếu điện không?' && r.yt.dongDau.length === 2 || r.li; });
ca('Số lạ nằm trong phương án dòng đầu cũng bị bắt viết lại', () => { const a = JSON.parse(JSON.stringify(AI_TOT)); a.linkedin.tieu_de = ['Tăng 99% trong 2027']; const x = may({ ai: [a, AI_TOT] }), r = x.api('lam', 'soan', { goc: CAP, tep: [VID] }); return !/99/.test(r.ban.li.noiDung); });
ca('Dòng đầu là cả đoạn dài: để nguyên và nhắc tách dòng', () => { const c = 'Câu này dài '.repeat(15), m = may().m, k = m.dbKiem_('fb', { noiDung: c }, c, []); return m.dbHoa_(c) === c && k.some(x => /Tách một dòng/.test(x.chu)); });
ca('Dòng đầu viết hoa: mã cổ phiếu lạ vẫn bị bắt, chữ thường thì không', () => { const m = may().m, k = t => m.dbKiem_('li', { noiDung: t }, 'Ngành điện khởi sắc.', []).filter(x => /chữ viết tắt/.test(x.chu)).map(x => x.chu).join(); return !k('TRONG KHI NHANH TAY\n\nThân.') && /HPG/.test(k('NGÀNH ĐIỆN VÀ HPG KHỞI SẮC\n\nThân.')) || k('TRONG KHI NHANH TAY\n\nThân.'); });
ca('Tiêu đề YouTube: chỉ đề xuất viết hoa khi kênh có số cao hơn rõ', () => { const m = may().m, l = (t, x, n) => Array.from({ length: n }, () => ({ ten: t, xem: x })); return m.dbTieuDeHoa_(l('BẢN TIN THỊ TRƯỜNG', 200, 9).concat(l('Bản tin thị trường', 100, 9))) !== null && m.dbTieuDeHoa_(l('BẢN TIN THỊ TRƯỜNG', 110, 9).concat(l('Bản tin thị trường', 100, 9))) === null && m.dbTieuDeHoa_(l('BẢN TIN THỊ TRƯỜNG', 900, 4).concat(l('Bản tin thị trường', 100, 9))) === null; });
ca('Facebook giữ nguyên từng chữ bản đã duyệt', () => may({ ai: [AI_TOT] }).api('lam', 'soan', { goc: CAP, tep: [VID] }).ban.fb.noiDung === CAP);
ca('AI viết lại: có tiêu đề, hashtag riêng, không lưu ý', () => { const r = may({ ai: [AI_TOT] }).api('lam', 'soan', { goc: CAP, tep: [VID] }); return r.ai && r.ban.yt.tieuDe === 'Năm 2027 có thiếu điện không?' && r.ban.yt.the.join() === '#SHS,#MarketNavigator' && !r.kiem.li.some(x => x.muc !== 'tin') || r; });
ca('AI thêm số lạ lần đầu: tự bắt viết lại', () => { const x = may({ ai: [AI_XAU, AI_TOT] }), r = x.api('lam', 'soan', { goc: CAP, tep: [VID] }); return !/12,5/.test(r.ban.li.noiDung) && x.g.goi.length >= 2; });
ca('AI vẫn thêm số và mã lạ: cảnh báo đúng số, đúng mã', () => { const k = may({ ai: [AI_XAU] }).api('lam', 'soan', { goc: CAP, tep: [VID] }).kiem.li.map(x => x.chu).join(); return /12,5/.test(k) && /POW/.test(k) || k; });
ca('Bỏ hết chữ dè dặt: cảnh báo', () => { const k = may().m.dbKiem_('li', { noiDung: 'Năm 2027 thiếu 4.300 MW, năm 2028 căng thẳng hơn.' }, CAP, []); return k.some(x => /có thể, khoảng/.test(x.chu)) || k; });
ca('Không có AI: mẫu tạm, bỏ link Facebook, hạ chữ hoa, ghi rõ cần người sửa', () => { const r = may().api('lam', 'soan', { goc: CAP, tep: [VID] }); return r.ban.yt.tieuDe === 'Năm 2027 có thiếu điện không?' && !/facebook\.com/.test(r.ban.yt.noiDung) && !/https?:|🔹/u.test(r.ban.li.noiDung) && /Cần người sửa/.test(r.ban.li.lyDo) || r.ban; });
ca('Bài chỉ có ảnh: YouTube tự tắt', () => may({ ai: [AI_TOT] }).api('lam', 'soan', { goc: CAP, tep: [ANH(1)] }).ban.yt.dang === false);
ca('Caption thật 28/12 không bị chặn nhầm', () => { const k = may().m.dbKiem_('fb', { noiDung: CAP }, CAP, [VID]); return !k.some(x => x.muc === 'chan') || k; });
ca('Khuyến nghị mua bán: có lưu ý', () => may().m.dbKiem_('fb', { noiDung: 'Nhà đầu tư nên mua ngay.' }, 'x', []).some(x => /khuyến nghị/i.test(x.chu)));

console.log('— Quyền và duyệt');
ca('Khách không vào được', () => /chưa được cấp quyền/.test(loi(() => may().api('kh', 'state'))));
ca('Mức Làm không duyệt được', () => { const x = may(), r = x.nhap(); return /chưa được cấp quyền/.test(loi(() => x.api('lam', 'duyet', r))); });
ca('Mức Quản lý không tự bật đăng thật', () => /Super Admin/.test(loi(() => may().api('ql', 'kenhthat', { kenh: ['fb'] }))));
ca('Bật đăng thật khi thiếu khóa: báo ngay', () => /DB_FB_TOKEN/.test(loi(() => may().api('sep', 'kenhthat', { kenh: ['fb'] }))));
ca('Gửi duyệt mà không ghi ai duyệt nội dung gốc: chặn', () => /ai đã duyệt/.test(loi(() => may().nhap({ them: { nguoiDuyetGoc: '' } }))));
ca('Chưa duyệt thì tới giờ cũng không đăng', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.chay(1440); return x.ngoai().length === 0 && x.bai(r.id).status === 'Chờ duyệt'; });
ca('Nhập trùng caption hoặc trùng tệp: chặn', () => { const x = may(); x.nhap(); return /Trùng với bài/.test(loi(() => x.nhap())) && /Trùng với bài/.test(loi(() => x.nhap({ them: { goc: CAP + ' khác hẳn' } }))); });
ca('Sửa sau khi duyệt: quay về chờ duyệt, lượt cũ không chạy', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.api('ql', 'duyet', r); const b = x.bai(r.id); x.nhap({ them: { id: r.id, rev: b.rev, goc: CAP + '\nThêm câu.' } }); x.chay(2880); return x.bai(r.id).status === 'Chờ duyệt' && x.ngoai().length === 0; });
ca('Hai người cùng sửa: người sau bị báo', () => { const x = may(), r = x.nhap(); x.nhap({ them: { id: r.id, rev: r.rev } }); return /vừa sửa/.test(loi(() => x.nhap({ them: { id: r.id, rev: r.rev } }))); });
ca('Sửa thẳng trong Sheet sau khi duyệt: không đăng, bắt duyệt lại', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.api('ql', 'duyet', r); const ds = x.m.dbDocLuot_(); ds[0].noiDung += ' lén sửa'; x.m.dbGhiLuot_(ds); x.chay(2880); return x.ngoai().length === 0 && x.bai(r.id).status === 'Chờ duyệt' && x.g.mail.length > 0; });

console.log('— Chọn giờ');
const M = may().m, gio = (k, mau, som, hen) => M.dbChonGio_(k, mau, som, hen || [], M.DB.KHUNG[k]);
const rai = (h, xem, n) => Array.from({ length: n }, (_, i) => ({ gio: '2026-11-' + String(2 + i % 5 + 7 * Math.floor(i / 5)).padStart(2, '0') + 'T' + h, xem, loai: 'anh' }));
ca('Không có số: vẫn ra giờ hợp lệ, nói rõ chưa đủ mẫu', () => { const r = gio('fb', [], '2026-12-29T09:30'); return r.gio >= '2026-12-29T09:30' && /chưa đủ/.test(r.lyDo) || r; });
ca('Khung 19:30 xem gấp đôi, đủ mẫu: chọn 19:30', () => { const r = gio('fb', [].concat(rai('07:30', 900, 15), rai('11:30', 1000, 15), rai('17:00', 1000, 3), rai('19:30', 2000, 15), rai('20:45', 1000, 15)), '2026-12-29T09:30'); return r.gio === '2026-12-29T19:30' && /cao hơn/.test(r.lyDo) || r; });
ca('Vài bài đột biến không đủ kéo cả lịch', () => { const r = gio('fb', [].concat(rai('07:30', 1000, 20), rai('11:30', 1000, 20), rai('19:30', 1300, 20), rai('17:00', 1500, 1)), '2026-12-29T09:30'); return !/cao hơn/.test(r.lyDo) || r.gio.slice(11) === '19:30' || r; });
ca('LinkedIn không đăng cuối tuần', () => { const r = gio('li', [], '2027-01-01T17:00'); return r.gio.slice(0, 10) === '2027-01-04' || r; });
ca('Tránh giờ phát Market Navigator sáng thứ Hai', () => { M.DB.KHUNG.fb.push('08:30'); const r = M.dbChonGio_('fb', [], '2027-01-04T07:45', [], ['08:30', '09:15', '11:30']); M.DB.KHUNG.fb.pop(); return r.gio !== '2027-01-04T08:30' && r.gio !== '2027-01-04T09:15' || r; });
ca('Hai bài cùng kênh cách nhau từ 2,5 giờ', () => { const r = gio('fb', [], '2026-12-29T16:00', ['2026-12-29T19:00']); return Math.abs(Date.parse(r.gio) - Date.parse('2026-12-29T19:00')) >= 150 * 60000 || r; });

console.log('— Chạy thử và đăng');
ca('Mặc định: đi hết luồng, KHÔNG gọi Facebook, YouTube, Buffer', () => { const x = may(), r = x.nhap(); x.api('ql', 'duyet', r); x.chay(4320); const b = x.bai(r.id); if (process.argv.includes('--xem')) b.luot.forEach(l => console.log('\n' + l.kenh + '\n' + l.nhatKy)); return x.ngoai().length === 0 && b.luot.length === 3 && b.luot.every(l => l.status === 'Đã chạy thử') || b.luot.map(l => l.status); });
ca('Đăng thật (nền tảng giả): 3 kênh, mỗi kênh đúng một lần, có link', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.api('ql', 'duyet', r); x.chay(4320); const b = x.bai(r.id), n = x.ngoai(); const d = n.filter(c => (c.opt.payload || {}).upload_phase === 'finish').length, li = n.filter(c => /createPost/.test(c.opt.payload)).length; return d === 1 && li === 1 && b.luot.every(l => l.status === 'Đã đăng' && /^https/.test(l.link)) || b.luot.map(l => [l.kenh, l.status, l.link, l.nhatKy]); });
ca('Người hẹn 23h: đăng trong 15 phút sau 23h, đúng một lần', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.api('ql', 'duyet', r); const l = luot(x.bai(r.id), 'fb'); x.api('ql', 'doigio', { luot: l.id, gio: '2026-12-29T23:00' }); x.chay(1440); const y = luot(x.bai(r.id), 'fb'); return y.status === 'Đã đăng' && y.dangLuc >= '2026-12-29T23:00' && y.dangLuc <= '2026-12-29T23:16' || y; });
ca('Bấm dừng trước giờ: không gửi gì; chạy lại muộn thì chọn giờ mới, không đăng dồn', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.api('ql', 'duyet', r); x.api('ql', 'dung', { on: true }); x.chay(1440); if (x.ngoai().length) return 'đã gửi khi đang dừng'; x.api('ql', 'dung', { on: false }); x.g.tua(15); x.m.dbQuet(); return x.ngoai().length === 0 && /Lỡ giờ/.test(x.bai(r.id).luot.map(l => l.nhatKy).join()) || x.bai(r.id).luot; });
ca('Facebook từ chối (HTTP 400): Lỗi, báo mail, gửi lại được', () => { const x = may({ props: that, mang: nenTang((k, n) => k === 'fb-dang' && n === 1 && { code: 400, text: '{"error":{"message":"bad token ' + 'T'.repeat(60) + '"}}' }) }), r = x.nhap(); x.api('ql', 'duyet', r); x.chay(4320); let l = luot(x.bai(r.id), 'fb'); if (l.status !== 'Lỗi' || /TTTTTT/.test(l.nhatKy) || !x.g.mail.length) return l; x.api('ql', 'thulai', { luot: l.id }); x.chay(60); return luot(x.bai(r.id), 'fb').status === 'Đã đăng'; });
ca('Mất mạng đúng lúc đăng: Cần người xem, KHÔNG tự gửi lại, KHÔNG cho bấm gửi lại', () => { const x = may({ props: that, mang: nenTang(k => k === 'fb-dang' && { nem: 'timeout' }) }), r = x.nhap(); x.api('ql', 'duyet', r); x.chay(4320); const l = luot(x.bai(r.id), 'fb'), n = x.ngoai().filter(c => (c.opt.payload || {}).upload_phase === 'finish').length; return l.status === 'Cần người xem' && n === 1 && /Chỉ gửi lại được/.test(loi(() => x.api('ql', 'thulai', { luot: l.id }))) || [l.status, n]; });
ca('Script bị ngắt giữa chừng khi đang đăng: sau 20 phút thành Cần người xem', () => { const x = may({ props: that, mang: nenTang() }), r = x.nhap(); x.api('ql', 'duyet', r); const ds = x.m.dbDocLuot_(); ds[0].status = 'Đang đăng'; ds[0].dangLuc = x.g.luc() + ':00'; x.m.dbGhiLuot_(ds); x.chay(45); return x.bai(r.id).luot.find(l => l.id === ds[0].id).status === 'Cần người xem'; });
ca('Buffer báo lỗi sau khi nhận: thành Lỗi', () => { const x = may({ props: that, mang: nenTang(k => k === 'li-hoi' && { text: '{"data":{"post":{"status":"error","error":{"message":"channel disconnected"}}}}' }) }), r = x.nhap(); x.api('ql', 'duyet', r); x.chay(4320); return luot(x.bai(r.id), 'li').status === 'Lỗi'; });
ca('Bật đăng thật không làm bài duyệt lúc chạy thử tự lên thật', () => { const x = may({ mang: nenTang(), props: { DB_FB_TOKEN: 't', DB_FB_PAGE: '1' } }), r = x.nhap(); x.api('ql', 'duyet', r); x.api('sep', 'kenhthat', { kenh: ['fb'] }); x.chay(4320); return x.ngoai().length === 0 && x.bai(r.id).status === 'Chờ duyệt'; });
ca('Hủy một kênh: các kênh khác vẫn đăng', () => { const x = may(), r = x.nhap(); x.api('ql', 'duyet', r); x.api('ql', 'huy', { luot: luot(x.bai(r.id), 'li').id }); x.chay(4320); const b = x.bai(r.id); return luot(b, 'li').status === 'Đã hủy' && luot(b, 'fb').status === 'Đã chạy thử' || b.luot.map(l => l.status); });
ca('3 ảnh: Facebook tải ẩn từng ảnh rồi đăng một bài', () => { const x = may(), s = x.api('lam', 'soan', { goc: CAP, tep: [ANH(1), ANH(2), ANH(3)] }), r = x.nhap({ ban: s.ban, them: { tep: [ANH(1), ANH(2), ANH(3)] } }); x.api('ql', 'duyet', r); x.chay(4320); return (luot(x.bai(r.id), 'fb').nhatKy.match(/tải ảnh/g) || []).length === 3; });

console.log('— Dự án chủ kênh YouTube (chạy mã thật của youtube-chu-kenh/ trên Google giả)');
/* Dashboard giả gọi thẳng vào doPost của dự án chủ kênh giả; YouTube giả ghép lại các phần nhận được. */
function haiDuAn(sua) {
  sua = sua || {};
  const nhan = { byte: [], phan: 0, meta: null, dang: 0 }, ck = giaLap({ bayGio: '2026-12-29T09:00', props: { MLY_CHO: 'Marcom@x.vn' },
    mang(url, opt) {
      if (/tokeninfo/.test(url)) return { text: JSON.stringify(Object.assign({ iss: 'https://accounts.google.com', email: 'marcom@x.vn', email_verified: 'true', aud: 'du-an-1', exp: String(Date.parse('2027-12-29') / 1000) }, sua.the)) };
      if (/channels\?/.test(url)) return { text: JSON.stringify({ items: [{ id: sua.kenh || 'UCP77GJg6ESxst6GZBdOuM_w', snippet: { title: 'Chứng khoán SHS' } }] }) };
      if (/uploadType=resumable/.test(url)) { nhan.meta = JSON.parse(opt.payload); return { head: { Location: 'https://tai/1' }, text: '{}' }; }
      const c = /bytes (\d+)-(\d+)\/(\d+)/.exec(opt.headers['Content-Range']); nhan.phan++; nhan.byte = nhan.byte.concat(opt.payload);
      if (+c[2] + 1 < +c[3]) return { code: 308 };
      nhan.dang++; return sua.cuoi || { text: '{"id":"yt9","status":{"privacyStatus":"public"}}' };
    } });
  ck.dich.ContentService.createTextOutput = t => ({ setMimeType: () => t });
  const ten = Object.keys(ck.dich), M2 = new Function(...ten, fs.readFileSync(path.join(__dirname, '../youtube-chu-kenh/MaLoaYouTube.gs'), 'utf8') + '\nMLY.KHOI = 1000; return { doPost, MLY };')(...ten.map(k => ck.dich[k]));
  const nen = nenTang(), x = may({ byte: 2500, byteThat: true, props: that, mang: (u, o, g) => /chu-kenh/.test(u) ? (sua.dut && sua.dut(JSON.parse(o.payload)) ? { nem: 'timeout' } : { text: M2.doPost({ postData: { contents: sua.doi ? sua.doi(o.payload) : o.payload } }) }) : nen(u, o, g) });
  x.m.DBK.KHOI = 1000;
  return { x, nhan, ck, M2 };
}
const quaYt = h => { const r = h.x.nhap(); h.x.api('ql', 'duyet', r); h.x.chay(4320); return luot(h.x.bai(r.id), 'yt'); };
ca('Video đi qua 3 phần, tới YouTube đủ từng byte, công khai, đúng tiêu đề', () => { const h = haiDuAn(), l = quaYt(h); return l.status === 'Đã đăng' && /watch\?v=yt9$/.test(l.link) && h.nhan.phan === 3 && h.nhan.byte.length === 2500 && h.nhan.byte.every((b, i) => (b & 255) === i % 251) && h.nhan.meta.status.privacyStatus === 'public' && h.nhan.meta.snippet.title.length > 5 || [l, h.nhan.phan, h.nhan.byte.length]; });
ca('Người khác gọi (sai email): không làm gì', () => { const h = haiDuAn({ the: { email: 'la@x.vn' } }), l = quaYt(h); return l.status === 'Lỗi' && !h.nhan.meta && /Không có quyền/.test(l.nhatKy) || l; });
ca('Thẻ hết hạn, thẻ của dự án khác, thiếu thẻ: đều chặn', () => {
  const goi = (h, the) => JSON.parse(h.M2.doPost({ postData: { contents: JSON.stringify({ viec: 'xem', the }) } }));
  const a = goi(haiDuAn({ the: { exp: '1000' } }), 'a.b.c'), h = haiDuAn(); goi(h, 'a.b.c'); h.ck.props.MLY_AUD = 'du-an-khac'; const b = goi(h, 'a.b.c'), c = goi(haiDuAn(), ''), d = goi(haiDuAn(), 'a.b.c');
  return [a, b, c].every(k => /Không có quyền/.test(k.hong)) && d.ten === 'Chứng khoán SHS' || [a, b, c, d];
});
ca('Tài khoản không phải chủ kênh SHS: không mở phiên tải', () => { const h = haiDuAn({ kenh: 'UCkhac' }), l = quaYt(h); return l.status === 'Lỗi' && !h.nhan.meta || l; });
ca('Đứt mạng ở phần cuối: Cần người xem, không gửi lại', () => { const h = haiDuAn({ dut: y => y.viec === 'gui' && y.tu === 2000 }), l = quaYt(h); return l.status === 'Cần người xem' && h.nhan.phan === 2 || [l, h.nhan.phan]; });
ca('YouTube từ chối phần cuối (HTTP 400): Lỗi, biết chắc chưa lên', () => { const l = quaYt(haiDuAn({ cuoi: { code: 400, text: '{"error":{"message":"invalidTitle"}}' } })); return l.status === 'Lỗi' && /invalidTitle/.test(l.nhatKy) || l; });
ca('YouTube để video riêng tư: vẫn ghi đã đăng nhưng nhắc xem', () => { const l = quaYt(haiDuAn({ cuoi: { text: '{"id":"yt9","status":{"privacyStatus":"private"}}' } })); return l.status === 'Đã đăng' && /private/.test(l.nhatKy) || l; });

console.log('— Chuẩn bị khóa');
const cb = (kenhLi, fbSua) => may({ props: { DB_FB_TOKEN: 'he-thong', DB_BUFFER_KEY: 'k', DB_YT_URL: 'https://chu-kenh/exec' }, mang: (u, o) => {
  const H = (o.headers || {}).Authorization;
  if (/me\?fields/.test(u)) return { text: JSON.stringify(H === 'Bearer trang' ? { id: '100641540024606', name: 'Chứng khoán SHS' } : { id: '5', name: 'may' }) };
  if (/access_token/.test(u) && !/debug/.test(u)) return { text: JSON.stringify(fbSua || { access_token: 'trang' }) };
  if (/debug_token/.test(u)) return { text: '{"data":{"scopes":["pages_manage_posts"]}}' };
  if (/organizations/.test(o.payload)) return { text: '{"data":{"account":{"organizations":[{"id":"o1"}]}}}' };
  if (/channels\(/.test(o.payload)) return { text: JSON.stringify({ data: { channels: kenhLi } }) };
  if (/chu-kenh/.test(u)) return { text: '{"ok":true,"ten":"Chứng khoán SHS"}' };
  return { nem: 'lạ ' + u }; } });
ca('Dán token người dùng hệ thống: tự đổi sang token của trang, nối đúng trang công ty, bật lịch, chưa đăng thật kênh nào', () => { const x = cb([{ id: 'p', name: 'hiep', service: 'linkedin', type: 'profile' }, { id: 't', name: 'shs', service: 'linkedin', type: 'page' }]), k = x.m.dbChuanBi(); return (k.match(/^ĐẠT/gm) || []).length === 3 && x.g.props.DB_FB_TOKEN === 'trang' && x.g.props.DB_BUFFER_LI === 't' && x.g.trig.length === 2 && !x.g.props.DB_KENH_THAT || k; });
ca('Buffer nối nhầm trang cá nhân: báo rõ, không lưu', () => { const x = cb([{ id: 'p', name: 'hiep', service: 'linkedin', type: 'profile' }]), k = x.m.dbChuanBi(); return /CHƯA ĐẠT {2}LinkedIn: .*trang cá nhân/.test(k) && !x.g.props.DB_BUFFER_LI || k; });

console.log('— Best cut của Ma Cắt');
const BC = (them) => ({ ngay: '2026-12-28', reels: [{ ten: 'Năm 2027 có thiếu điện không?', dai: '1:57', id: 'C'.repeat(33), caption: CAP, canXacNhan: [] }, Object.assign({ ten: 'REE', dai: '2:08', id: 'D'.repeat(33), caption: CAP.replace('2027', '2027 (REE)'), canXacNhan: ['gần 43% Thác Mơ'] }, them), { ten: 'Thứ ba', dai: '2:37', id: 'E'.repeat(33), caption: CAP }] });
ca('Chế độ duyệt: 2 reel vào chờ duyệt, reel thứ ba bỏ, quét lại không trùng', () => { const x = may({ ai: [AI_TOT] }); x.m.dbNhapBestCut_(BC()); x.m.dbNhapBestCut_(BC()); const b = x.api('sep', 'state').bai; return b.length === 2 && b.every(y => y.status === 'Chờ duyệt') || b.map(y => [y.ten, y.status]); });
ca('Chế độ tự động: reel sạch tự lên lịch sau ít nhất 3 giờ, reel còn số cần xác nhận thì chờ', () => { const x = may({ ai: [AI_TOT], props: { DB_BESTCUT: 'tudong' } }); x.m.dbNhapBestCut_(BC()); const b = x.api('sep', 'state').bai, a = b.find(y => /thiếu điện/.test(y.ten)), c = b.find(y => y.ten === 'REE'); return a.status === 'Đã duyệt' && a.duyetBy === 'Tự động (best cut)' && a.luot.every(l => l.gio >= '2026-12-29T12:00') && c.status === 'Chờ duyệt' || b.map(y => [y.ten, y.status, y.note]); });
ca('Chế độ tự động nhưng chưa có AI: không tự đăng', () => { const x = may({ props: { DB_BESTCUT: 'tudong' } }); x.m.dbNhapBestCut_(BC()); return x.api('sep', 'state').bai.every(y => y.status === 'Chờ duyệt'); });
ca('Bài có mục cần xác nhận: phải tick mới duyệt được', () => { const x = may({ ai: [AI_TOT] }); x.m.dbNhapBestCut_(BC()); const c = x.api('sep', 'state').bai.find(y => y.ten === 'REE'); return /cần xác nhận/.test(loi(() => x.api('ql', 'duyet', { id: c.id, rev: c.rev }))) && x.api('ql', 'duyet', { id: c.id, rev: c.rev, xacNhan: true }).ok; });
ca('File Ma Cắt bản cũ (chưa có caption): vào nháp, ghi thiếu caption', () => { const x = may(); x.m.dbNhapBestCut_({ ngay: '2026-12-28', reels: [{ ten: 'A', dai: '1:57', id: 'C'.repeat(33) }], canXacNhan: ['Reel REE: 27.400 tỷ'] }); const b = x.api('sep', 'state').bai[0]; return b.status === 'Nháp' && /caption/.test(b.note) && /27\.400/.test(b.xacNhan); });

ca('Không để lại Script property trống (trang Cài đặt dự án sẽ không cho lưu)', () => { const x = may({ ai: [AI_TOT] }), r = x.nhap(); x.api('sep', 'kenhthat', { kenh: [] }); x.api('sep', 'cachduyet', { cach: 'hai', nguoi: '' }); x.api('sep', 'huy', { id: r.id }); const t = Object.keys(x.g.props).filter(k => /^DB_/.test(k) && x.g.props[k] === ''); return !t.length || t; });
console.log('— Duyệt qua bot Zalo');
/* Zalo giả: hop = tin người duyệt nhắn, chưa đọc; gui = tin bot đã gửi. Token giả để kiểm không bị lộ. */
const TK = '123456:' + 'Z'.repeat(40);
function zalo(o) {
  o = o || {}; const gui = [], dat = []; let n = 0, tepSo = 0;
  const x = may({ ai: o.khongAI ? undefined : [AI_TOT], aiFn: o.aiFn, diaChi: o.diaChi, props: Object.assign({ DB_ZALO_TOKEN: TK }, o.props), mang(url, opt) {
    if (/zdn\.vn/.test(url)) return { code: 200, bytes: /png/.test(url) ? [0x89, 0x50, 1, 2] : /la/.test(url) ? [1, 2, 3] : [-1, -40, 1, 2, 3] };
    if (/upload\/drive/.test(url)) return { code: 200, head: { Location: 'https://www.googleapis.com/len/1' } }; if (/googleapis\.com\/len/.test(url)) return { code: 200, text: '{"id":"' + 'Z'.repeat(30) + (++tepSo) + '"}' };
    const v = /zaloplatforms\.com\/bot(.+)\/(\w+)$/.exec(url), p = JSON.parse(opt.payload || '{}'); if (!v) return { nem: 'lạ ' + url };
    if (o.hong) return o.hong(v[2]);
    if (v[1] !== TK) return { text: '{"ok":false,"error_code":401,"description":"Unauthorized"}' };
    if (v[2] === 'getMe') return { text: '{"ok":true,"result":{"id":"1","account_name":"bot.x","display_name":"Bot Ma Loa SHS"}}' };
    if (v[2] === 'setWebhook') { dat.push(p); return { text: '{"ok":true,"result":{"url":"u","verification":{"ok":false,"status_code":302,"outcome":"webhook.http.other"}}}' }; }
    if (v[2] === 'sendChatAction') return { text: '{"ok":true}' };
    if (v[2] === 'sendMessage' && o.nhomHong && p.chat_id === 'nh') return { text: '{"ok":false,"error_code":403,"description":"not in group"}' };
    if (v[2] === 'sendMessage') { if (p.text.length > 2000) return { nem: 'dài quá' }; gui.push(p); return { text: '{"ok":true,"result":{"message_id":"m"}}' }; }
    return { nem: 'lạ' };
  } });
  // Zalo gọi doPost ngay khi có tin; khoa: đổi khóa để thử người ngoài giả làm Zalo.
  const nhan = (ai, chu, loai, khoa, ma) => JSON.parse(x.m.doPost({ parameter: { zalo: khoa || (dat.length ? new URL(dat[dat.length - 1].url).searchParams.get('zalo') : '') }, postData: { contents: JSON.stringify({ ok: true, result: { message: { from: { id: ai, display_name: 'A', is_bot: false }, chat: { id: ai, chat_type: loai || 'PRIVATE' }, text: chu, message_id: ma || 'm' + n++, date: 1 }, event_name: 'message.text.received' } }) } }));
  const phut = (k) => { for (let i = 0; i < (k || 1); i++) { x.g.tua(1); x.m.dbZalo(); } };
  const noi = (vai, id) => { const r = x.api(vai, 'zalo.ma'); nhan(id, r.ma); return r; };
  const cuoi = () => gui.length ? gui[gui.length - 1].text : '', lich = () => x.g.trig.filter(t => t.getHandlerFunction() === 'dbZalo').length;
  const ma = () => { const h = gui.map(t => /^\[(\d{4})\] (?:CHỜ DUYỆT|BẢN SỬA)/.exec(t.text)).filter(Boolean); return h.length ? h[h.length - 1][1] : ''; };
  const hoi = (ai, chu) => { const k = gui.length; nhan(ai, chu); phut(); return gui.slice(k).map(t => t.text).join('\n---\n'); };
  // Tin trong nhóm "nh": text có tag bot, hoặc ảnh kèm caption như Zalo gửi thật.
  const nhom = (ai, chu, them, khongTag, noi) => { const k = gui.length, c = (khongTag ? '' : '@Bot Ma Loa SHS ') + chu; x.m.doPost({ parameter: { zalo: x.g.props.DB_ZALO_KHOA }, postData: { contents: JSON.stringify({ ok: true, result: { message: Object.assign({ from: { id: ai, display_name: ai === 'z1' ? 'Huệ' : 'Diễm', is_bot: false }, chat: { id: noi || 'nh', chat_type: 'GROUP' }, message_id: 'g' + n++, date: 1 }, them ? Object.assign({ caption: c }, them) : { text: c }), event_name: them ? 'message.image.received' : 'message.text.received' } }) } }); return gui.slice(k).map(t => t.chat_id + '> ' + t.text).join('\n---\n'); };
  return Object.assign(x, { dat, gui, nhom, nhan, phut, noi, cuoi, lich, ma, hoi });
}
ca('Chưa có token: mọi thứ chạy như cũ, không gọi Zalo, không tạo lịch', () => { const x = may({ ai: [AI_TOT] }), r = x.nhap(); x.chay(30); return !x.g.goi.some(c => /zalo/.test(c.url)) && !x.g.trig.length && x.api('sep', 'state').zalo.co === false && !!loi(() => x.api('sep', 'zalo.ma')) && !!r.id; });
ca('Nối tài khoản bằng mã 6 số, mã chỉ dùng một lần', () => { const x = zalo(), r = x.noi('ql', 'z1'); const a = /Đã nối Zalo này với Huệ/.test(x.cuoi()), b = /không đúng/.test(x.hoi('z2', r.ma)); return r.bot === 'Bot Ma Loa SHS' && a && b && x.api('sep', 'state').zalo.nguoi.map(n => n.ten).join() === 'Huệ'; });
ca('Mã nối quá 10 phút thì hết hạn; người có quyền Làm không lấy được mã', () => { const x = zalo(), r = x.api('ql', 'zalo.ma'); x.g.tua(10.5); return /quá 10 phút/.test(x.hoi('z1', r.ma)) && !!loi(() => x.api('lam', 'zalo.ma')) && !!loi(() => x.api('kh', 'zalo.ma')) && x.api('lam', 'state').zalo === null; });
ca('Dò mã nối: sau 5 lần sai thì im lặng', () => { const x = zalo(); x.api('ql', 'zalo.ma'); let n = 0; for (let i = 0; i < 8; i++) if (x.hoi('la', String(100000 + i))) n++; return n === 5 || n; });
ca('Bài chờ duyệt: bot nhắn đủ ba kênh nguyên văn, kèm mã và cách trả lời, chỉ một lần', () => { const x = zalo(); x.noi('ql', 'z1'); const k = x.gui.length; x.nhap(); x.phut(3); const t = x.gui.slice(k).map(y => y.text), b = t.join('\n');
  return t.length === 5 && /Kênh: Facebook, YouTube, LinkedIn/.test(t[0]) && /1 video/.test(t[0]) && b.includes(CAP) && /YOUTUBE\n\nNăm 2027 có thiếu điện không\?/.test(b) && /LINKEDIN/.test(b) && b.includes('ok ' + x.ma()) || t; });
ca('"ok" kèm mã: duyệt, xếp giờ, ghi rõ ai duyệt qua Zalo, báo đang chạy thử', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); const t = x.hoi('z1', 'Ok ' + x.ma()), b = x.bai(r.id); return b.status === 'Đã duyệt' && b.duyetBy === 'Huệ (qua Zalo)' && b.luot.every(l => l.status === 'Đã lên lịch' && l.gio) && /Facebook: \d\d:\d\d/.test(t) && /Chạy thử/.test(t) || [t, b.status]; });
ca('Đang có đúng một bài: "duyệt nhé" không cần mã; hai bài thì đòi mã', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); x.hoi('z1', 'Duyệt nhé'); const a = x.bai(r.id).status; const y = zalo(); y.noi('ql', 'z1'); const r1 = y.nhap(); y.nhap({ them: { goc: 'BÀI KHÁC HẲN\n\nNội dung khác.', tep: [ANH(1)] }, ban: { fb: { dang: true, noiDung: 'BÀI KHÁC HẲN\n\nNội dung khác.' } } }); y.phut(); const t = y.hoi('z1', 'ok'); return a === 'Đã duyệt' && /2 bài chờ/.test(t) && y.bai(r1.id).status === 'Chờ duyệt' || [a, t]; });
ca('"ok nhưng sửa..." không được tính là duyệt', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); return ['ok ' + x.ma() + ' nhưng sửa dòng đầu', 'ok nhưng đổi ảnh', 'duyệt không?', 'không duyệt', 'okela', 'ok ' + x.ma() + '5'].every(c => { x.hoi('z1', c); return x.bai(r.id).status === 'Chờ duyệt'; }); });
ca('"trả" kèm lý do: bài về Bản nháp, giữ nguyên dấu của lý do', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); x.hoi('z1', 'Trả ' + x.ma() + ': Kiểm lại số 4.300 MW'); const b = x.bai(r.id); return b.status === 'Nháp' && b.note === 'Trả lại: Kiểm lại số 4.300 MW (Huệ (qua Zalo))' || b.note; });
ca('Bài sửa sau khi gửi: mã cũ không duyệt được, bot gửi bản mới với mã mới', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); const cu = x.ma(); x.nhap({ them: { id: r.id, rev: r.rev } }); const t = x.hoi('z1', 'ok ' + cu), moi = x.ma(); if (x.bai(r.id).status !== 'Chờ duyệt' || moi === cu || !/đã được sửa/.test(t)) return [t, cu, moi]; x.hoi('z1', 'ok ' + moi); return x.bai(r.id).status === 'Đã duyệt'; });
ca('Bài đã duyệt trên trang: trả lời sau được báo ai đã duyệt, không duyệt lại', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); const m = x.ma(); x.api('sep', 'duyet', r); x.g.tua(4); return /Hiệp đã duyệt/.test(x.hoi('z1', 'ok ' + m) || (x.chay(15), x.cuoi())) || x.cuoi(); });
ca('Mất quyền Quản lý hoặc bị khóa key: tin Zalo hết hiệu lực ngay', () => ['Quyền', 'Trạng thái'].every(c => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); const o = x.g.sheet.getSheetByName('Key').o; o[2][o[0].indexOf(c)] = c === 'Quyền' ? 'dangbai:lam' : 'Khóa'; const t = x.hoi('z1', 'ok ' + x.ma()); return x.bai(r.id).status === 'Chờ duyệt' && /không còn quyền/.test(t) && !x.api('sep', 'state').zalo.nguoi.length; }));
ca('Người lạ nhắn "ok": không duyệt, trả lời một lần; tin trong nhóm bị bỏ qua', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); const a = x.hoi('la', 'ok ' + x.ma()), b = x.hoi('la', 'ok ' + x.ma()); x.nhan('z1', 'ok ' + x.ma(), 'GROUP'); x.phut(); return /chưa nối/.test(a) && !b && x.bai(r.id).status === 'Chờ duyệt'; });
ca('Zalo gửi lại cùng một tin (vì nhận 302): chỉ xử lý một lần', () => { const x = zalo(), r = x.api('ql', 'zalo.ma'); for (let i = 0; i < 3; i++) x.nhan('z1', r.ma, 'PRIVATE', '', 'cung-ma'); return x.gui.length === 1 || x.gui.length; });
ca('Đăng ký địa chỉ nhận tin: đúng /exec, khóa dài, không đổi khóa khi bấm lại', () => { const x = zalo(); x.api('ql', 'zalo.ma'); x.api('ql', 'zalo.ma'); const a = x.dat.map(d => d.url); return a.length === 2 && a[0] === a[1] && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?zalo=[0-9a-f]{64}$/.test(a[0]) || a; });
ca('Sai khóa, thiếu khóa, gói tin lạ: không xử lý, không lộ gì', () => { const x = zalo(); x.noi('ql', 'z1'); const r = x.nhap(); x.phut(); const k = x.gui.length, a = x.nhan('z1', 'ok ' + x.ma(), 'PRIVATE', 'sai'), y = zalo(), b = JSON.parse(y.m.doPost({ parameter: { zalo: 'undefined' }, postData: { contents: '{}' } })), c = JSON.parse(x.m.doPost({ parameter: { zalo: x.g.props.DB_ZALO_KHOA }, postData: { contents: '{"ok":true}' } })); return JSON.stringify([a, b, c]) === '[{"ok":false},{"ok":false},{"ok":true}]' && x.bai(r.id).status === 'Chờ duyệt' && x.gui.length === k || [a, b, c]; });
ca('Địa chỉ dashboard không phải /exec: báo lỗi, không đăng ký', () => { const x = zalo({ diaChi: 'https://script.google.com/macros/s/x/dev' }); return /Không lấy được địa chỉ/.test(loi(() => x.api('ql', 'zalo.ma'))) && !x.dat.length; });
ca('Bài cần xác nhận số: "ok" thường chưa duyệt, phải ghi xác nhận', () => { const x = zalo(); x.noi('ql', 'z1'); x.m.dbNhapBestCut_(BC()); x.phut(); const c = x.api('sep', 'state').bai.find(b => b.xacNhan), m = JSON.parse(x.g.props.DB_ZALO_BAI).find(d => d.id === c.id).ma; const t = x.hoi('z1', 'ok ' + m); if (x.bai(c.id).status !== 'Chờ duyệt' || !/cần xác nhận/.test(t)) return t; x.hoi('z1', 'ok ' + m + ' xác nhận'); return x.bai(c.id).status === 'Đã duyệt'; });
ca('Zalo hỏng: vẫn lưu, vẫn duyệt được trên trang; không lộ token ở lỗi hay nhật ký', () => { let hong = false; const x = zalo({ hong: null }); x.noi('ql', 'z1'); const y = zalo({ props: { DB_ZALO_NGUOI: '{"z1":{"kid":"k2","ten":"Huệ"}}' }, hong: () => ({ nem: 'Address unavailable: https://bot-api.zaloplatforms.com/bot' + TK + '/x' }) }), r = y.nhap(); y.phut(5); const e = loi(() => y.api('ql', 'zalo.ma')); y.api('sep', 'duyet', r); return y.bai(r.id).status === 'Đã duyệt' && /mất kết nối/.test(e) && !/ZZZ/.test(e + JSON.stringify(y.g.sheet)) || e; });
ca('Token sai: báo rõ khi bấm nối', () => /token không đúng/.test(loi(() => zalo({ props: { DB_ZALO_TOKEN: 'sai' } }).api('ql', 'zalo.ma'))));
ca('Lịch mỗi phút chỉ bật khi có bài chờ, hết bài thì tự tắt', () => { const x = zalo(); x.noi('ql', 'z1'); const a = x.lich(); const r = x.nhap(), b = x.lich(); x.phut(); return a === 0 && b === 1 && x.lich() === 0 && !!r.id || [a, b, x.lich()]; });
ca('Chế độ duyệt ngoài trang, bài sạch lên lịch ngay: bot không nhắn thừa', () => { const x = zalo({ props: ZALO }); x.noi('ql', 'z1'); const k = x.gui.length, r = x.nhap(); x.api('lam', 'lenlich', r); x.phut(2); return x.gui.length === k; });
ca('Nối lại bằng Zalo khác thì Zalo cũ mất quyền; gỡ của người khác cần Super', () => { const x = zalo(); x.noi('ql', 'z1'); x.noi('ql', 'z2'); const n = x.api('sep', 'state').zalo.nguoi.length; x.noi('sep', 'z3'); return n === 1 && !!loi(() => x.api('ql', 'zalo.go', { kid: 'k1' })) && !!x.api('sep', 'zalo.go', { kid: 'k2' }).ok && x.api('sep', 'state').zalo.nguoi.map(y => y.ten).join() === 'Hiệp'; });

/* ---------- Nhóm Zalo và câu nói thường ---------- */
// AI giả: đoán ý theo hàm y(tin nhắn); sửa bài theo hàm s(bài, yêu cầu); còn lại là soạn bài.
const doan = (y, s) => p => {
  const b = JSON.parse(p), h = JSON.stringify(b.systemInstruction || b.system_instruction || ''), t = b.contents.map(c => c.parts.map(q => q.text).join('')).join('\n');
  const lay = k => (new RegExp('<' + k + '>\\n([\\s\\S]*?)\\n</' + k + '>').exec(t) || [])[1];
  if (/trợ lý đăng bài/.test(h + t)) return Object.assign({ viec: 'khac', ma: '', chac: true, traLoi: '' }, y(lay('tin_nhan'), lay('bai'), t));
  if (/Bạn sửa bài mạng xã hội/.test(h + t)) return Object.assign({ lam: true, viDo: '', facebook: '', youtube_tieu_de: '', youtube_mo_ta: '', linkedin: '' }, s(JSON.parse(lay('bai')), lay('yeu_cau')));
  return null;
};
const vaoNhom = o => { const x = zalo(o); x.noi('ql', 'z1'); x.nhom('z1', 'nối nhóm'); return x; };
const BAI_KHAC = { them: { goc: 'BÀI KHÁC HẲN\n\nNội dung khác.', tep: [ANH(1)] }, ban: { fb: { dang: true, noiDung: 'BÀI KHÁC HẲN\n\nNội dung khác.' } } };
const st = x => x.api('sep', 'state').bai;

ca('Nối nhóm: chỉ người đã nối Zalo; bài chờ duyệt vào nhóm, không nhắn riêng nữa', () => { const x = zalo(); x.noi('ql', 'z1'); const a = x.nhom('la', 'nối nhóm'), b = x.nhom('z1', 'nối nhóm'); const k = x.gui.length; x.nhap(); x.phut(); const t = x.gui.slice(k); return a === '' && /nối nhóm này rồi/.test(b) && t.length === 5 && t.every(y => y.chat_id === 'nh') && x.api('sep', 'state').zalo.nhom.by === 'Huệ' || [a, b, t.length]; });
ca('Nhóm lạ: không nhận bài, không lộ gì, người đã nối chỉ được nhắc một lần', () => { const x = zalo(); x.noi('ql', 'z1'); x.nhap(); x.phut(); const a = x.nhom('la', 'có bài nào không', null, false, 'nh2'), b = x.nhom('z1', 'ds', null, false, 'nh2'), c = x.nhom('z1', 'ds', null, false, 'nh2'); return a === '' && /chưa nối với nhóm này/.test(b) && c === '' || [a, b, c]; });
ca('Trong nhóm: người duyệt nhắn ok thì duyệt, người khác nhắn ok thì không', () => { const x = vaoNhom(), r = x.nhap(); x.phut(); const m = x.ma(), a = x.nhom('la', 'ok ' + m), s1 = x.bai(r.id).status, b = x.nhom('z1', 'ok'); return /chờ Huệ/.test(a) && s1 === 'Chờ duyệt' && /Đã duyệt/.test(b) && /theo lời Huệ/.test(b) && x.bai(r.id).duyetBy === 'Huệ (qua Zalo)' || [a, s1, b]; });
ca('Mã nối 6 số lỡ nhắn trong nhóm: hủy mã, không ai dùng được', () => { const x = vaoNhom(), r = x.api('sep', 'zalo.ma'); const a = x.nhom('la', r.ma), b = x.hoi('la', r.ma); return /em hủy rồi/.test(a) && /không đúng/.test(b) && x.api('sep', 'state').zalo.nguoi.length === 1 || [a, b]; });
ca('Bot bị đưa ra khỏi nhóm: bài quay về nhắn riêng', () => { const x = zalo({ nhomHong: true, props: { DB_ZALO_NHOM: '{"id":"nh","by":"Huệ"}' } }); x.noi('ql', 'z1'); const k = x.gui.length; x.nhap(); x.phut(); return x.gui.slice(k).filter(t => t.chat_id === 'z1').length === 5; });
ca('Gỡ nhóm: nhắn riêng cho bot cũng gỡ được', () => { const x = vaoNhom(); const a = x.hoi('z1', 'gỡ nhóm'); return /gỡ nhóm rồi/.test(a) && x.api('sep', 'state').zalo.nhom === null; });

ca('Gửi bài trong nhóm: caption và ảnh, bot gom ảnh, soạn ba bản, gửi lại; duyệt xong lên lịch', () => { const x = vaoNhom(), a = x.nhom('la', CAP, { photo_url: 'https://photo.zdn.vn/1.jpg' }), b = x.nhom('la', '', { photo_url: 'https://photo.zdn.vn/2.png' }, true); const truoc = st(x).length; x.phut(2); const y = st(x)[0], k = x.nhom('z1', 'ok');
  return /nhận bài rồi/.test(a) && b === '' && truoc === 0 && st(x).length === 1 && y.nguon === 'Nhóm Zalo' && y.by === 'Diễm (Zalo)' && y.goc === CAP && y.tep.length === 2 && y.tep.every(t => t.rieng && t.loai === 'anh') && /Đã duyệt/.test(k) && !/chưa có trong danh sách/.test(x.gui.map(t => t.text).join()) && !Object.keys(x.g.props).some(p => /GOM_/.test(p)) || [a, b, truoc, y, k]; });
ca('Gửi bài kèm link Drive của video: bỏ link khỏi caption, nhận ra video, có bản YouTube', () => { const x = vaoNhom(); x.nhom('la', 'Gửi bài:\n' + CAP + '\nhttps://drive.google.com/file/d/' + 'V'.repeat(33) + '/view?usp=sharing'); const o = x.g.dich.UrlFetchApp.fetch; x.g.dich.UrlFetchApp.fetch = (u, p) => { const r = o(u, p); if (!/usercontent/.test(u)) return r; const h = r.getAllHeaders; r.getAllHeaders = () => Object.assign({ 'Content-Type': 'video/mp4', 'Content-Disposition': 'attachment; filename="reel.mp4"' }, h()); return r; }; x.phut(2); const y = st(x)[0]; return y && y.goc === CAP && y.tep[0].loai === 'video' && y.tep[0].ten === 'reel.mp4' && y.luot.map(l => l.kenh).sort().join() === 'fb,li,yt' || [y, x.cuoi()]; });
ca('Ảnh không caption: hỏi caption, quá 10 phút thì bỏ và báo', () => { const x = vaoNhom(), a = x.nhom('la', '', { photo_url: 'https://photo.zdn.vn/1.jpg' }); x.phut(5); const s = st(x).length; x.phut(7); return /kèm caption/.test(a) && s === 0 && st(x).length === 0 && /chưa thấy caption/.test(x.cuoi()) || [a, x.cuoi()]; });
ca('Ảnh ngoài máy chủ Zalo hoặc không phải ảnh: không tải, không tạo bài', () => { const x = vaoNhom(); x.nhom('la', CAP, { photo_url: 'https://evil.vn/zdn.vn/1.jpg' }); x.nhom('la2', CAP, { photo_url: 'https://photo.zdn.vn/la.jpg' }); x.phut(2); return !x.g.goi.some(c => /evil/.test(c.url)) && /chỉ nhận ảnh JPG/.test(x.gui.map(t => t.text).join()) && st(x).every(b => !b.tep.length); });
ca('Gửi trùng bài: báo trùng, không tạo bài hai lần', () => { const x = vaoNhom(); x.nhom('la', CAP); x.phut(2); x.nhom('la', CAP); x.phut(2); return st(x).length === 1 && /Trùng với bài/.test(x.gui.map(t => t.text).join()); });
ca('Trả lại rồi "sửa mã" kèm caption mới: thành bản mới của đúng bài đó, giữ ảnh cũ', () => { const x = vaoNhom(); x.nhom('la', CAP, { photo_url: 'https://photo.zdn.vn/1.jpg' }); x.phut(2); const m = x.ma(), a = x.nhom('z1', 'trả ' + m + ' viết ngắn lại'); x.nhom('la', 'sửa ' + m + ':\n' + CAP.replace('Hai con số này không mâu thuẫn với nhau.', '')); x.phut(2); const y = st(x); return /nhắn "sửa \d{4}"/.test(a) && y.length === 1 && y[0].status === 'Chờ duyệt' && y[0].tep.length === 1 && !/mâu thuẫn/.test(y[0].goc) && x.ma() !== m || [a, y.length, x.cuoi()]; });
ca('Người ngoài nhóm nhắn riêng caption: không tạo bài', () => { const x = vaoNhom(); x.hoi('la', CAP); x.phut(3); return st(x).length === 0; });

ca('Câu duyệt nói thường, chỉ một bài: duyệt luôn', () => ['bài thiếu điện được rồi, đăng đi em', 'Oke chốt nhé', 'Anh đồng ý, đăng luôn đi', 'duyệt bài này nha em'].every(c => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'duyet' })) }), r = x.nhap(); x.phut(); x.nhom('z1', c); return x.bai(r.id).status === 'Đã duyệt' || c; }) === true);
ca('Câu lấp lửng: AI có nói "duyệt" thì máy vẫn hỏi lại', () => { const ds = ['đăng được chưa em', 'ok nhưng đợi anh xem lại', 'khoan hãy đăng', 'đừng đăng bài này', 'được thì mai đăng', 'không duyệt đâu', 'nếu Huệ ok thì đăng', 'chưa được', 'cũng hay đấy', 'chờ chút rồi đăng', 'đăng lúc 20h nhé', 'dang bai nay cham thoi', 'duyệt?'];
  const sai = ds.filter(c => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'duyet' })) }), r = x.nhap(); x.phut(); const t = x.nhom('z1', c); return x.bai(r.id).status !== 'Chờ duyệt' || !/đúng không ạ/.test(t); }); return !sai.length || sai; });
ca('Hỏi lại: "đúng" thì làm, "đừng" và "dung" không dấu thì không', () => { const thu = c => { const x = vaoNhom({ aiFn: doan(t => /cũng hay/.test(t) ? { viec: 'duyet' } : { viec: 'khac', traLoi: 'Dạ.' }) }), r = x.nhap(); x.phut(); x.nhom('z1', 'cũng hay đấy'); x.nhom('z1', c); return x.bai(r.id).status; }; const a = ['đúng', 'Đúng rồi em', 'ừ'].map(thu), b = ['đừng', 'dung', 'thôi', 'không'].map(thu); return a.every(s => s === 'Đã duyệt') && b.every(s => s === 'Chờ duyệt') || [a, b]; });
ca('Người khác trả lời "đúng" thay: không tính', () => { const x = vaoNhom({ aiFn: doan(t => /cũng hay/.test(t) ? { viec: 'duyet' } : {}) }), r = x.nhap(); x.phut(); x.nhom('z1', 'cũng hay đấy'); x.nhom('la', 'đúng'); return x.bai(r.id).status === 'Chờ duyệt'; });
ca('Bài sửa trong lúc bot đang hỏi lại: "đúng" không duyệt bản mới', () => { const x = vaoNhom({ aiFn: doan(t => /cũng hay/.test(t) ? { viec: 'duyet' } : {}) }), r = x.nhap(); x.phut(); x.nhom('z1', 'cũng hay đấy'); x.nhap({ them: { id: r.id, rev: r.rev } }); x.phut(); const t = x.nhom('z1', 'đúng'); return x.bai(r.id).status === 'Chờ duyệt' && /đã được sửa/.test(t) || t; });
ca('Hai bài chờ, nói tên bài: hỏi lại đúng bài rồi mới duyệt', () => { const x = vaoNhom({ aiFn: doan((t, b) => ({ viec: 'duyet', ma: JSON.parse(b.split('\n').find(d => /THIẾU ĐIỆN/i.test(d))).ma })) }), r = x.nhap(), r2 = x.nhap(BAI_KHAC); x.phut(); const t = x.nhom('z1', 'bài thiếu điện đăng đi'), s = x.bai(r.id).status; x.nhom('z1', 'đúng'); return /đúng không ạ/.test(t) && s === 'Chờ duyệt' && x.bai(r.id).status === 'Đã duyệt' && x.bai(r2.id).status === 'Chờ duyệt' || [t, s]; });
ca('AI bịa mã bài: không làm gì trên bài khác khi có nhiều bài', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'duyet', ma: '0000' })) }), r = x.nhap(), r2 = x.nhap(BAI_KHAC); x.phut(); const t = x.nhom('z1', 'đăng đi em'); return /bài nào ạ/.test(t) && [r, r2].every(b => x.bai(b.id).status === 'Chờ duyệt') || t; });
ca('Bài cần xác nhận số, nói "đăng đi": hỏi lại kèm mục cần xác nhận', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'duyet' })) }); x.m.dbNhapBestCut_(BC()); x.phut(); const c = st(x).find(b => b.xacNhan), m = JSON.parse(x.g.props.DB_ZALO_BAI).find(d => d.id === c.id).ma, t = x.nhom('z1', 'bài ' + m + ' đăng đi'); return /cần xác nhận/.test(t) && x.bai(c.id).status === 'Chờ duyệt' || t; });
ca('Người không có quyền nói "đăng đi", "dừng": không làm', () => ['duyet', 'tra', 'dung'].every(v => { const x = vaoNhom({ aiFn: doan(() => ({ viec: v })) }), r = x.nhap(); x.phut(); const t = x.nhom('la', 'bài này xử lý luôn em ơi'); return /chờ Huệ/.test(t) && x.bai(r.id).status === 'Chờ duyệt'; }));
ca('Hỏi thông tin: trả lời theo AI, bỏ link lạ; AI không trả gì thì hướng dẫn', () => { const x = vaoNhom({ aiFn: doan(t => /giờ nào/.test(t) ? { viec: 'hoi', traLoi: 'Bài lên lúc 20:00 ạ. https://evil.vn/x' } : {}) }); return x.nhom('la', 'bài lên giờ nào em') === 'nh> Bài lên lúc 20:00 ạ.' && /Cách dùng/.test(x.nhom('la', 'alo')); });
ca('Không có AI hoặc AI lỗi: mẫu lệnh vẫn chạy, câu lạ thì hướng dẫn', () => { const x = vaoNhom({ khongAI: true, aiFn: null }), r = x.nhap({ ban: { fb: { dang: true, noiDung: CAP } } }); x.phut(); const a = x.nhom('z1', 'bài hay đấy'), b = x.nhom('z1', 'ok ' + x.ma() + ' nhưng sửa dòng đầu'), s = x.bai(r.id).status; x.nhom('z1', 'ok ' + x.ma()); return /Cách dùng/.test(a) && /chưa chắc ý/.test(b) && s === 'Chờ duyệt' && x.bai(r.id).status === 'Đã duyệt' || [a, b, s]; });

ca('Nhờ sửa chữ: chỉ kênh được nhờ đổi, ra bản mới với mã mới, phải duyệt lại', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'sua' }), b => Object.assign({}, b, { linkedin: 'DÒNG ĐẦU MỚI\n\n' + b.linkedin.split('\n').slice(2).join('\n') })) }), r = x.nhap(); x.phut(); const m = x.ma(), f = luot(x.bai(r.id), 'fb').noiDung, a = x.nhom('la', 'bản LinkedIn đổi câu đầu ngắn lại giúp mình'); x.phut(); const y = x.bai(r.id); return /Em sửa bài/.test(a) && /^DÒNG ĐẦU MỚI/.test(luot(y, 'li').noiDung) && luot(y, 'fb').noiDung === f && y.status === 'Chờ duyệt' && x.ma() !== m && /sửa theo Zalo/.test(luot(y, 'li').soan) && !/sửa theo Zalo/.test(luot(y, 'fb').soan) || [a, y.luot, x.cuoi()]; });
ca('Bản sửa theo lời nhắn: chỉ gửi lại kênh vừa đổi, vẫn duyệt được bằng mã mới', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'sua' }), b => Object.assign({}, b, { linkedin: 'DÒNG ĐẦU MỚI\n\nNội dung.' })) }), r = x.nhap(); x.phut(); const m = x.ma(), k = x.gui.length; x.nhom('z1', 'bản LinkedIn đổi câu đầu'); x.phut(); const t = x.gui.slice(k + 1).map(y => y.text); x.nhom('z1', 'ok ' + x.ma()); return t.length === 2 && /BẢN SỬA của bài/.test(t[0]) && t[0].includes(m) && /LINKEDIN/.test(t[0]) && !/FACEBOOK/.test(t.join()) && x.bai(r.id).status === 'Đã duyệt' || t; });
ca('Nhờ sửa mà AI thêm số lạ: bỏ bản sửa, báo rõ, bài giữ nguyên', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'sua' }), b => Object.assign({}, b, { facebook: b.facebook + '\nLợi nhuận tăng 35%.' })) }), r = x.nhap(); x.phut(); const v = x.bai(r.id).rev; x.nhom('z1', 'viết thêm về lợi nhuận'); x.phut(); return /số không nằm trong bài/.test(x.cuoi()) && x.bai(r.id).rev === v && x.bai(r.id).status === 'Chờ duyệt' || x.cuoi(); });
ca('Nhờ sửa rồi duyệt ngay bản cũ: bản đã duyệt không bị sửa đè', () => { const x = vaoNhom({ aiFn: doan(t => /đổi/.test(t) ? { viec: 'sua' } : {}, b => Object.assign({}, b, { facebook: 'KHÁC HẲN' })) }), r = x.nhap(); x.phut(); x.nhom('z1', 'đổi câu đầu đi em'); x.nhom('z1', 'ok ' + x.ma()); x.phut(); return x.bai(r.id).status === 'Đã duyệt' && !/KHÁC HẲN/.test(luot(x.bai(r.id), 'fb').noiDung) && /chưa sửa được/.test(x.cuoi()) || x.cuoi(); });

ca('Dừng bài đã lên lịch: "dừng mã" làm ngay; nói thường thì hỏi lại', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'dung' })) }), r = x.nhap(); x.phut(); const m = x.ma(); x.nhom('z1', 'ok ' + m); const a = x.nhom('z1', 'thôi bài đó không đăng nữa'), s = x.bai(r.id).luot.every(l => l.status === 'Đã lên lịch'); x.nhom('z1', 'đúng'); const b = x.bai(r.id).status; const y = vaoNhom(), q = y.nhap(); y.phut(); const m2 = y.ma(); y.nhom('z1', 'ok'); y.nhom('la', 'dừng ' + m2); const c = y.bai(q.id).status; y.nhom('z1', 'Dừng ' + m2); return /muốn dừng/i.test(a) && s && b === 'Đã hủy' && c === 'Đã duyệt' && y.bai(q.id).status === 'Đã hủy' || [a, s, b, c, y.bai(q.id).status]; });
ca('"Dừng hết": dừng mọi bài; "đúng hết" thì không', () => { const x = vaoNhom(); x.nhom('z1', 'đúng hết'); const a = x.api('sep', 'state').dung; x.nhom('z1', 'Dừng hết'); return !a && x.api('sep', 'state').dung.by === 'Huệ (qua Zalo)'; });
ca('Tới giờ đăng: báo kết quả về nhóm, nói rõ đang chạy thử', () => { const x = vaoNhom(); x.nhap(); x.phut(); x.nhom('z1', 'ok'); const k = x.gui.length; x.chay(60 * 48); const t = x.gui.slice(k).map(y => y.text); return t.length === 3 && t.every(y => /đang chạy thử/.test(y)) && !x.ngoai().length || t; });
ca('Bài gửi duyệt và bài đã duyệt đều kèm giờ dự kiến từng kênh và link Tàu Marcom; giờ dự kiến khớp giờ lên lịch', () => { const x = vaoNhom(), r = x.nhap(); const truoc = JSON.stringify(x.bai(r.id).luot); x.phut(); const a = x.cuoi(), khong = JSON.stringify(x.bai(r.id).luot) === truoc, b = x.nhom('z1', 'ok'), gio = t => (t.match(/• (Facebook|YouTube|LinkedIn): \d\d:\d\d \d\d\/\d\d/g) || []).join(); return khong && gio(a).split(',').length === 3 && gio(a) === gio(b) && [a, b].every(t => t.includes('dangbai.html#bai=' + r.id)) || [khong, a, b]; });
ca('Người gửi tự xác nhận "ok mã - CBQL đã phê duyệt": lên lịch, ghi tên người xác nhận, chờ ít nhất 30 phút', () => { const x = vaoNhom(), r = x.nhap(); x.phut(); const t = x.nhom('la', 'OK ' + x.ma() + ' - CBQL đã phê duyệt'), b = x.bai(r.id); return b.status === 'Đã duyệt' && b.duyetBy === 'Diễm xác nhận CBQL đã phê duyệt (qua Zalo)' && b.luot.every(l => l.gio >= '2026-12-29T09:30') && /Huệ nhắn: dừng/.test(t) || [t, b.status, b.duyetBy]; });
ca('Cú pháp CBQL: nhận đúng, câu phủ định hoặc lấp lửng thì không', () => { const thu = c => { const x = vaoNhom(), r = x.nhap(); x.phut(); x.nhom('la', c.replace('#', x.ma())); return x.bai(r.id).status === 'Đã duyệt'; }; const a = ['ok # CBQL đã phê duyệt', 'OK- CBQL đã phê duyệt', 'ok # - CBQL Huệ đã duyệt nhé', 'Oke # cán bộ quản lý đã phê duyệt'].filter(c => !thu(c)), b = ['ok # CBQL chưa phê duyệt', 'CBQL đã phê duyệt', 'ok # - CBQL sẽ duyệt', 'ok # đã duyệt', 'ok # - CBQL đã phê duyệt nhưng sửa ảnh', 'ok # CBQL hình như đã duyệt', 'ok 0000 - CBQL đã phê duyệt'].filter(thu); return !a.length && !b.length || [a, b]; });
ca('Tự xác nhận CBQL: bài còn số cần xác nhận hoặc điểm máy cảnh báo thì vẫn chờ', () => { const x = vaoNhom(); x.m.dbNhapBestCut_(BC()); x.phut(); const c = st(x).find(b => b.xacNhan), m = JSON.parse(x.g.props.DB_ZALO_BAI).find(d => d.id === c.id).ma, t = x.nhom('la', 'ok ' + m + ' - CBQL đã phê duyệt'); return /còn điểm phải xem/.test(t) && x.bai(c.id).status === 'Chờ duyệt' || t; });
ca('Tự xác nhận CBQL ngoài nhóm duyệt: không tính', () => { const x = vaoNhom(), r = x.nhap(); x.phut(); x.hoi('la', 'ok ' + x.ma() + ' - CBQL đã phê duyệt'); x.nhom('la', 'ok ' + x.ma() + ' - CBQL đã phê duyệt', null, false, 'nh2'); return x.bai(r.id).status === 'Chờ duyệt'; });
ca('Người gửi mở link sửa trên dashboard rồi gửi lại: bot đưa bản mới vào nhóm', () => { const x = vaoNhom(); x.nhom('la', CAP); x.phut(2); const y = st(x)[0], m = x.ma(), co = x.gui.some(t => t.text.includes('#bai=' + y.id)); x.nhap({ them: { id: y.id, rev: y.rev } }); x.phut(); return co && x.ma() !== m && x.gui[x.gui.length - 1].chat_id === 'nh' && st(x).length === 1 || [co, m, x.ma()]; });
ca('Xưng hô: "gọi tôi là anh Hiệp" thì nhớ và dùng', () => { const x = vaoNhom({ aiFn: doan(() => ({ viec: 'duyet', chac: false })) }); const a = x.nhom('z1', 'gọi tôi là anh Hiệp nhé'); x.nhap(); x.phut(); const b = x.nhom('z1', 'hay đấy'); return /nhớ rồi anh Hiệp/.test(a) && /Anh Hiệp muốn duyệt/.test(b) || [a, b]; });
ca('Trích tag và caption: bỏ tag giữa câu, giữ nguyên xuống dòng, không nuốt chữ', () => { const x = vaoNhom(), g = x.m; return g.dbzBoTag_('ok 4821 @Bot Ma Loa SHS nhé') === 'ok 4821 nhé' && g.dbzCaption_('Gửi bài: A\n\nB https://drive.google.com/file/d/x/view\nhttps://drive.google.com/open?id=y\nC #SHS') === 'A\n\nB\nC #SHS' && !g.dbzLaBai_('bài này ổn đấy em, lên giờ nào thì hợp', []) || [g.dbzBoTag_('ok 4821 @Bot Ma Loa SHS nhé'), g.dbzCaption_('Gửi bài: A\n\nB https://drive.google.com/file/d/x/view\nhttps://drive.google.com/open?id=y\nC #SHS')]; });

console.log('— Đo và cải tiến');
ca('Đo sau 1, 3, 7 ngày từ Sheet Số liệu kênh, khớp theo link', () => { const x = may({ props: that, mang: nenTang(), fb: [['100_5', '2026-12-29 19:30', 'https://www.facebook.com/reel/999/', 1234, 10, 2, 3]] }), r = x.nhap(); x.api('ql', 'duyet', r); x.chay(4320); for (let i = 0; i < 9; i++) { x.g.tua(1440); x.m.dbDo_(); } const so = luot(x.bai(r.id), 'fb').so; return so.d7 && so.d7.xem === 1234 && so.d7.tt === 15 || so; });
const LI = [['Giờ đăng', 'Loại', 'Hiển thị']].concat(Array.from({ length: 8 }, (_, i) => ['2026-10-' + (10 + i) + ' 10:00', 'nhieuanh', 700]), Array.from({ length: 20 }, (_, i) => ['2026-09-' + String(1 + i).padStart(2, '0') + ' 14:30', 'anh', 350]));
ca('Sửa lỗi máy hay mắc: lệch dấu, mốc chương bịa, link trong bài LinkedIn', () => { const m = may({}).m, g = 'Dự báo lợi nhuận ròng tăng 20%. Ông Hiển nói về lợi suất. 0:45 Mở đầu';
  const a = m.dbGiuDau_(g, 'Lợi nhuận rồng tăng 20%, LỢI NHUẬN RỒNG. Con rồng bay.'), b = m.dbBoMoc_(g, 'Mở\n0:00 Đầu\n0:45 Mở đầu\n1:00 Hai'), c = m.dbBoLink_('Ý một.\n\nXem: https://a.vn/x\n\nÝ hai.');
  const d = m.dbTheSach_(CAP, ['SHS', '#ThiuDien2027', '#NangLuong', '#MarketNavigator', '#ThiutruongNangluong', '#MuaKho']), e = m.dbGiuDau_(g, 'CỤC BỘ KHỎANG 0,7%, khỏang');
  if (d.join() !== '#SHS,#NangLuong,#MarketNavigator,#MuaKho' || e !== 'CỤC BỘ KHOẢNG 0,7%, khoảng') return [d, e];
  return a === 'Lợi nhuận ròng tăng 20%, LỢI NHUẬN RÒNG. Con rồng bay.' && b === 'Mở\n0:45 Mở đầu' && c === 'Ý một.\n\nÝ hai.' || [a, b, c]; });
ca('Hết lượt một model thì sang model kế tiếp, ghi rõ bản nào viết', () => { const x = may({ ai: [AI_TOT], model: /3\.[86]-flash:/ }), r = x.api('lam', 'soan', { goc: CAP, tep: [VID] }), n = x.g.goi.length; x.api('lam', 'soan', { goc: CAP, tep: [VID] });
  return r.ban.yt.soan === 'Gemini 3.5 Flash Lite' && n === 3 && x.g.goi.length === 4 || [r.ban.yt.soan, n, x.g.goi.map(c => c.url)]; });
ca('Soi bài cũ và thử viết: chỉ gọi GET, không đăng, không lộ khóa', () => {
  const ds = Array.from({ length: 24 }, (_, i) => ({ id: '100_' + i, created_time: '2026-11-' + String(i + 1).padStart(2, '0') + 'T03:00:00+0000', message: i % 2 ? CAP : 'Bài ảnh ngắn số ' + i + '\nNội dung #SHS', attachments: { data: [{ media_type: i % 2 ? 'video' : 'photo' }] }, reactions: { summary: { total_count: i } } }));
  const x = may({ ai: [AI_TOT], props: that, fb: ds.map((d, i) => [d.id, '2026-11-01 10:00', 'l', 100 + i, 1, 0, 0]), mang: () => ({ code: 200, text: JSON.stringify({ data: ds }) }) });
  const L = x.m.dbSoiFacebook(), v = x.m.dbThuViet(), goi = x.ngoai();
  return goi.length === 2 && goi.every(c => /published_posts/.test(c.url) && !/TTTT/.test(c.url) && !(c.opt || {}).method && !(c.opt || {}).payload) && /24 bài/.test(L[0]) && L.some(l => /một ảnh, dòng đầu viết hoa hết/.test(l)) && /== li/.test(v) && !/TTTT/.test(L.join() + v) || [goi, L[0], v.slice(0, 200)]; });
ca('Đề xuất chỉ nằm chờ; áp dụng rồi mới vào chỉ dẫn viết', () => { const x = may({ ai: [AI_TOT] }); x.g.sheet.insertSheet('Ma Loa – LinkedIn cũ').o = LI; const d = x.m.dbDeXuat_().find(y => y.loai === 'Cách viết'); if (!d || x.g.props.DB_GHICHU) return d || 'không có đề xuất'; x.api('ql', 'dexuat', { id: x.api('sep', 'state').deXuat.find(y => y.loai === 'Cách viết').id, ap: true }); x.api('lam', 'soan', { goc: CAP, tep: [VID] }); return /nhiều ảnh/.test(x.g.goi.find(c => /generativelanguage/.test(c.url)).opt.payload); });
ca('Có số tương tác: so tương tác; khung giờ dưới 10 bài thì không đề xuất', () => { const x = may(); x.g.sheet.insertSheet('Ma Loa – LinkedIn cũ').o = [['Giờ đăng', 'Loại', 'Hiển thị', 'Tương tác']].concat(Array.from({ length: 7 }, (_, i) => ['2026-10-' + (12 + i) + ' 10:00', 'nhieuanh', 500, 90]), Array.from({ length: 20 }, (_, i) => ['2026-09-' + String(1 + i).padStart(2, '0') + ' 14:30', 'anh', 400, 20])); const d = x.m.dbDeXuat_(); return d.length === 1 && /90 tương tác/.test(d[0].canCu) || d; });
ca('Đề xuất đã nêu trong 30 ngày thì không nhắc lại', () => { const x = may(); x.g.sheet.insertSheet('Ma Loa – LinkedIn cũ').o = LI; x.m.dbDeXuat_(); return x.m.dbDeXuat_().length === 0; });

console.log(hong ? hong + '/' + dem + ' ca HỎNG' : 'Tất cả ' + dem + ' ca đạt');
process.exit(hong ? 1 : 0);
