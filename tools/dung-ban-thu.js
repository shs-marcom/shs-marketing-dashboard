/* Đóng gói dangbai.html + mã máy chủ + dịch vụ Google giả lập thành MỘT trang bấm thử được, không mạng, không đăng gì.
 * node tools/dung-ban-thu.js <file ra> [li.json: số bài LinkedIn cũ, để ngoài repo]
 * Tên người trong bản thử: biến môi trường TEN_NHAP, TEN_DUYET. */
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '..'), doc = f => fs.readFileSync(path.join(G, f), 'utf8');
const FILES = ['Code', 'TuDong', 'MaBut', 'MaButAI', 'MaButHoc', 'MaButCheck', 'MaXo', 'MaCat', 'TrangThai', 'DangBai', 'DangBaiKenh', 'DangBaiZalo', 'DangBaiNhom'];
const DV = ['Date', 'SpreadsheetApp', 'PropertiesService', 'CacheService', 'LockService', 'Utilities', 'UrlFetchApp', 'ScriptApp', 'MailApp', 'ContentService', 'Logger'];
const NHAP = process.env.TEN_NHAP || 'Người nhập', DUYET = process.env.TEN_DUYET || 'Người duyệt';
const li = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : null;
const an = s => s.replace(/<\/script/gi, '<\\/script'), logo = 'data:image/png;base64,' + fs.readFileSync(path.join(G, 'assets/logo.png')).toString('base64');
const CAP = /const CAP = `([\s\S]*?)`;/.exec(doc('tools/thu-dang-bai.js'))[1];
const MAU = {
  cut: { youtube: { nen_dang: true, ly_do: 'Người xem YouTube tìm bằng câu hỏi, nên câu hỏi lên tiêu đề và con số chính nằm ở dòng đầu. Bỏ link Facebook.', tieu_de: ['Năm 2027 có thiếu điện không? | Market Navigator', 'Vì sao đủ điện cả năm vẫn thiếu giờ cao điểm?', 'Thiếu điện 2027: rủi ro nằm ở buổi tối mùa khô'],
    noi_dung: 'Cả năm 2027 về cơ bản đủ điện, nhưng một số giờ cao điểm có thể thiếu khoảng 4.300 MW.\n\nÔng Phạm Hồng Sơn, Phó Giám đốc Trung tâm Phân tích SHS, giải thích vì sao hai điều này không mâu thuẫn: tính cả năm, mức thiếu nếu có chỉ khoảng 0,7%, còn áp lực dồn vào buổi tối mùa khô, chủ yếu ở miền Bắc từ tháng 5 đến tháng 8.\n\nTrích Market Navigator số 28/12/2026: "Điện năng – Quyền năng mới trong thời đại AI".\nXem bản đầy đủ: https://www.youtube.com/@ChungKhoanSHSOfficial/\nBáo cáo phân tích: https://www.shs.com.vn/trung-tam-phan-tich/', hashtag: ['#SHS', '#MarketNavigator', '#Shorts'] },
    linkedin: { nen_dang: true, ly_do: 'Chọn nghịch lý "đủ cả năm, thiếu giờ cao điểm" vì người trong ngành tài chính quan tâm rủi ro nằm ở đâu, không chỉ con số chung.',
    tieu_de: ['Đủ điện cả năm 2027, nhưng giờ cao điểm có thể thiếu khoảng 4.300 MW', 'Rủi ro thiếu điện 2027 nằm ở vài giờ buổi tối, không nằm ở cả năm', 'Mới 4% của 116 GW cần thêm đi vào vận hành'],
    noi_dung: 'Hai điều này không mâu thuẫn. Tính cả năm, mức thiếu nếu có chỉ khoảng 0,7%. Áp lực dồn vào buổi tối mùa khô, chủ yếu ở miền Bắc từ tháng 5 đến tháng 8.\n\nÔng Phạm Hồng Sơn, Phó Giám đốc Trung tâm Phân tích SHS, chỉ ra hai nguyên nhân:\n• El Nino\n• Nguồn điện mới vào chậm: trong 116 GW cần thêm giai đoạn 2025–2030, mới 4% đi vào vận hành\n\nNăm 2028 dự kiến còn căng thẳng hơn trong kịch bản bất lợi.\n\nTrích Market Navigator số 28/12/2026.', hashtag: ['#SHS', '#SHSResearch', '#NangLuong'] } },
  anh: { youtube: { nen_dang: false, ly_do: 'Bài chỉ có ảnh.', tieu_de: '', noi_dung: '', hashtag: [] }, linkedin: { nen_dang: true, ly_do: 'Bỏ emoji và lời kêu gọi bình luận, nói với người đọc là dân trong nghề.',
    tieu_de: ['Báo cáo phân tích đáng tin tới đâu? 3 câu nên hỏi trước', 'Trước khi tin một kết luận, hãy hỏi giả định đứng sau nó'], noi_dung: '• Số liệu lấy từ nguồn nào, tính đến ngày nào?\n• Giả định chính là gì, và nếu sai thì kết luận đổi ra sao?\n• Phần rủi ro nói gì?\n\nBáo cáo của SHS Research luôn ghi rõ cả ba phần này.', hashtag: ['#SHS', '#SHSResearch'] } } };
const CAP_ANH = '📖 ĐỌC BÁO CÁO PHÂN TÍCH: 3 CÂU NÊN HỎI TRƯỚC\n\n🔹 Số liệu lấy từ nguồn nào, tính đến ngày nào?\n🔹 Giả định chính là gì, và nếu sai thì kết luận đổi ra sao?\n🔹 Phần rủi ro nói gì?\n\n💬 Anh chị thường đọc phần nào trước? Bình luận cho SHS biết nhé!\n#SHS #ChungKhoanSHS #SHSResearch';

const may = `(function () {
  var g = giaLapGoogle({ bayGio: '2026-12-29T09:00', props: { GEMINI_API_KEY: 'gia', DB_DUYET: 'zalo', DB_NGUOI_DUYET: ${JSON.stringify(DUYET)} },
    sheetNgoai: { '1lIYlT_HAJ428XF5wWet0xfj9L8pcKrBu8T655acQE6I': { FB_Bai_viet: [['Post ID', 'Ngày đăng', 'Link', 'Lượt xem', 'Cảm xúc', 'Bình luận', 'Chia sẻ']], YT_Video: [['Video ID', 'Ngày đăng', 'Link', 'Lượt xem', 'Lượt thích', 'Bình luận']], Phan_loai_noi_dung: [['Kênh', 'ID']] } },
    mang: function (url, opt) {
      var p = String(opt.payload || ''), mau = /4\\.300 MW/.test(p) ? MAU.cut : /3 CÂU NÊN HỎI/.test(p) ? MAU.anh : null;
      if (/generativelanguage/.test(url)) return mau ? { text: JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(mau) }] } }] }) } : { code: 400, text: '{}' };
      if (/upload\\/drive/.test(url)) return { head: { Location: 'gia://tep' }, text: '{}' };
      if (/drive\\/v3\\/files\\?fields=id$/.test(url)) return { text: '{"id":"' + 'thumucgia'.repeat(3) + '"}' };
      if (/files\\/[^?]+\\?fields=trashed/.test(url)) return { text: '{"trashed":false}' };
      if (/files\\/[^?]+\\?fields=name/.test(url)) return { text: '{"name":"MaLoa mau.jpg","mimeType":"image/jpeg","size":"99999999"}' };   // bản thử không có ảnh thu nhỏ
      if (/drive\\/v3\\/files\\?pageSize/.test(url)) return { text: '{"files":[]}' };
      if (url === 'gia://tep') { var r = /(\\d+)\\/(\\d+)$/.exec(opt.headers['Content-Range']); return +r[1] + 1 >= +r[2] ? { text: JSON.stringify({ id: 'tepgia' + Math.random().toString(36).slice(2, 12) + 'x'.repeat(16) }) } : { code: 308 }; }
      if (/drive/.test(url)) { var m = /bytes=(\\d+)-(\\d+)/.exec(opt.headers.Range); return { code: 206, head: { 'Content-Range': 'bytes ' + m[1] + '-' + m[2] + '/7057162' }, bytes: { length: Math.min(+m[2], 7057161) - m[1] + 1 } }; }
      return { nem: 'Bản thử không gọi mạng.' };
    } });
  var MAU = ${JSON.stringify(MAU)};
  var m = (function (${DV.join(', ')}) {
${FILES.map(f => doc('apps-script/' + f + '.gs')).join('\n')}
    return { route_: route_, dbQuet: dbQuet, dbNhapBestCut_: dbNhapBestCut_, dbDeXuat_: dbDeXuat_, hashKey_: hashKey_ };
  })(${DV.map(k => 'g.dich.' + k).join(', ')});
  g.sheet.insertSheet('Key').o = [['ID', 'Tên', 'Loại', 'Chủ hệ thống', 'Salt', 'Hash'], ['k1', ${JSON.stringify(DUYET)}, 'super', '', 's', m.hashKey_('s', 'duyet')], ['k2', ${JSON.stringify(NHAP)}, 'member', '', 's', m.hashKey_('s', 'nhap'), '', '', '', '', '', 'dangbai:lam']];
  g.sheet.getSheetByName('Key').o[0] = g.sheet.getSheetByName('Key').o[0].concat(['Trạng thái', 'Tạo lúc', 'Tạo bởi', 'Dùng lần cuối', 'Ghi chú', 'Quyền', 'Thành viên']);
  var AI = 'nhap';
  ${li ? "g.sheet.insertSheet('Ma Loa – LinkedIn cũ').o = " + JSON.stringify(li) + ';' : ''}
  m.dbDeXuat_();
  m.dbNhapBestCut_({ ngay: '2026-12-28', reels: [{ ten: 'Năm 2027 có thiếu điện không?', dai: '1:57', id: 'reelmau'.repeat(5), caption: ${JSON.stringify(CAP)}, canXacNhan: [] }] });
  var gui = function (a, b) { return m.route_(Object.assign({}, b, { action: a, token: m.route_({ action: 'login', key: AI }).token })); };
  SHS.api = function (a, b) { return new Promise(function (ok, hong) { setTimeout(function () { try { ok(JSON.parse(JSON.stringify(gui(a, JSON.parse(JSON.stringify(b || {})))))); } catch (e) { hong(e); } }, /soan/.test(a) ? 700 : 60); }); };
  SHS.requireLogin = function () { return Promise.resolve({ name: ${JSON.stringify(NHAP)}, role: 'member' }); };
  SHS.guard = function () { return true; }; SHS.userChip = function () { return document.createElement('span'); };
  try { localStorage.removeItem('shs_dangbai_nhap'); } catch (e) { }
  var $ = function (i) { return document.getElementById(i); }, gioDong = function () { var t = g.luc(); $('dtGio').textContent = t.slice(11) + ' ngày ' + t.slice(8, 10) + '/' + t.slice(5, 7); };
  window.sauKhiTai = gioDong;
  $('dtTua').onclick = function () { var ke = g.props.DB_KE, i = 0; if (!ke) return SHS.toast('Chưa có bài nào lên lịch. Duyệt một bài trước.', 'err');
    while (g.props.DB_KE === ke && i++ < 700) { g.tua(15); if (g.luc() >= ke.slice(0, 16)) m.dbQuet(); } window.taiLichDang(); SHS.toast('Đã tới giờ, bài đi qua bước chạy thử.', 'ok'); };
  $('dtAi').onchange = function () { AI = $('dtAi').value; window.taiLichDang(); };
  $('dtMau').onclick = function () { var d = document.querySelector('[data-the=dang]'); if (d) d.click(); $('goc').value = ${JSON.stringify(CAP_ANH)}; $('goc').oninput(); $('nguoiDuyet').value = ${JSON.stringify(DUYET)}; $('nguoiDuyet').oninput(); $('goc').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  window.__thu = { g: g, m: m };
})();`;

let h = doc('dangbai.html');
h = h.replace(/<link rel="(icon|preconnect|stylesheet)"[^>]*>\n?/g, '').replace(/<link href="https:\/\/fonts[^>]*>\n?/, '')
  .replace('<title>', '<meta name="description" content="Bản bấm thử của Ma Loa, không đăng gì lên kênh thật.">\n<meta name="claude:search" content="Ma Loa, đăng bài, lên lịch, Facebook, YouTube, LinkedIn, SHS Marcom, bản thử">\n<title>')
  .replace(/<title>.*?<\/title>/, '<title>Ma Loa, bản bấm thử</title>')
  .replace('<style>', () => '<style>\n' + doc('assets/common.css').replace(/@import[^;]+;/g, '') + '\n</style>\n<style>')
  .replace('</style>\n</head>', '.demo{background:#FFF6E0;color:#5b3a00;border-bottom:1px solid #f0dca8;padding:10px 20px;font-size:13.5px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}.demo span{flex:1 1 340px}.demo select{font:inherit;font-weight:700;color:#5b3a00;border:1px solid #c98a00;border-radius:8px;padding:8px;min-height:40px;background:#fff}.demo button{border:1px solid #c98a00;background:#fff;color:#5b3a00;border-radius:8px;font:inherit;font-weight:700;padding:8px 13px;cursor:pointer;min-height:40px}\n</style>\n</head>')
  .replace('<body>', '<body>\n<div class="demo"><span><b>Bản bấm thử.</b> Không nối với Facebook, YouTube, LinkedIn hay Drive. Bản viết lại của hai bài mẫu là soạn sẵn, bài khác chỉ được cắt gọn. Đồng hồ thử: <b id="dtGio"></b></span><label>Xem như <select id="dtAi"><option value="nhap">' + NHAP + ' (nhập, đăng)</option><option value="duyet">' + DUYET + ' (duyệt)</option></select></label><button type="button" id="dtMau">Dán bài mẫu</button><button type="button" id="dtTua">Tua tới giờ đăng</button></div>')
  .replace('src="assets/logo.png"', () => 'src="' + logo + '"').replace("LOGO = 'assets/logo.png'", () => "LOGO = '" + logo + "'");
h = h.replace('<script src="assets/config.js"></script>\n<script src="assets/common.js"></script>\n<script src="assets/maagents.js"></script>',
  () => '<script>' + an(doc('assets/common.js').split('assets/logo.png').join(logo)) + '</script>\n<script>' + an(doc('assets/maagents.js')) + '</script>\n<script>' + an(doc('tools/gia-lap-google.js')) + '</script>\n<script>' + an(may) + '</script>');
fs.writeFileSync(process.argv[2], h); console.log(process.argv[2], Math.round(h.length / 1024) + ' KB', (h.match(/(src|href)="(?!data:|#)[^"]{0,60}/g) || []).slice(0, 8));
