/* Thử phần chấm đèn của apps-script/TrangThai.gs bằng dữ liệu giả lập, gồm các lỗi thật từng gặp tháng 12/2026.
 * Chạy: node tools/thu-den-trang-thai.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/TrangThai.gs'), 'utf8'), ctx);

const jobs = ['GA4 theo ngày', 'YouTube kênh theo ngày', 'Facebook tổng quan', 'Facebook bài viết'];
const logNgay = (d, sua) => jobs.map(j => Object.assign({ at: d + 'T07:12', job: j, kq: 'OK', token: false }, (sua || {})[j]));
/* Thứ Hai 28/12/2026, 15:40, mọi thứ đúng nhịp */
const chuan = () => ({
  now: '2026-12-28T15:40:00',
  maxo: { bot: { exp: '2027-02-21' }, pause: false, log: { at: '2026-12-28T14:05:00', kq: 'Không có bài mới' }, la: 0 },
  macat: { mail: '2026-12-28T11:20:00', la: 0 },
  maloa: { nhip: '2026-12-28T15:30:00', dung: false, that: ['Facebook'], loi: 0, xem: 0, cho: 1 },
  mabut: { ai: true, dung: '2026-12-28T09:10:00' },
  mlc: { bat: true, mode: 'test', mail: '2026-12-28T08:33:00' },
  maso: { hoi: '2026-12-28T14:00:20' },
  matai: { tin: '2026-12-28' },
  kenh: { log: logNgay('2026-12-28'), ngay: { fb: '2026-12-27', web: '2026-12-27', yt: '2026-12-25' }, dongbo: '2026-12-28T08:21:00' }
});
const cham = f => { const s = chuan(); if (f) f(s); return Object.fromEntries(ctx.ttCham_(s).map(x => [x.id, x])); };

const CA = [
  ['Ngày bình thường: không đèn vàng, đỏ', null, r => Object.values(r).every(x => x.mau === 'xanh' || x.id === 'mavat')],
  ['26/12: máy tắt, sót lượt 11h', s => { s.now = '2026-12-26T12:30:00'; s.maxo.log.at = '2026-12-25T17:05:00'; }, r => r.maxo.mau === 'vang' && /10:52 26\/12/.test(r.maxo.chu)],
  ['Sót từ 2 lượt liền: đỏ', s => { s.now = '2026-12-26T15:40:00'; s.maxo.log.at = '2026-12-25T17:05:00'; }, r => r.maxo.mau === 'do'],
  ['Lượt vừa bắt đầu, chưa quá giờ chờ: vẫn xanh', s => { s.now = '2026-12-28T14:30:00'; s.maxo.log.at = '2026-12-28T11:04:00'; }, r => r.maxo.mau === 'xanh'],
  ['23/12, 25/12: địa chỉ nhận mail gõ sai', s => { s.maxo.la = 1; }, r => r.maxo.mau === 'vang' && /danh bạ/.test(r.maxo.chu)],
  ['Phiên Ma Xó còn 3 ngày', s => { s.maxo.bot.exp = '2026-12-31'; }, r => r.maxo.mau === 'vang' && /31\/12/.test(r.maxo.chu)],
  ['Phiên Ma Xó hết hạn', s => { s.maxo.bot.exp = '2026-12-27'; }, r => r.maxo.mau === 'do'],
  ['Ma Xó báo lỗi ở lượt cuối', s => { s.maxo.log.kq = 'Lỗi'; }, r => r.maxo.mau === 'do'],
  ['Ma Xó tạm dừng: xám, không báo lỗi', s => { s.maxo.pause = true; s.maxo.log.at = '2026-12-20T14:00:00'; }, r => r.maxo.mau === 'xam' && !r.maxo.van.length],
  ['14/12: token Facebook hết hạn', s => { s.kenh.log = logNgay('2026-12-28', { 'Facebook tổng quan': { kq: 'LỖI', token: true }, 'Facebook bài viết': { kq: 'LỖI', token: true } }); }, r => r.kenh.mau === 'do' && /Token Facebook/.test(r.kenh.chu)],
  ['Token lỗi buổi sáng, chạy lại buổi trưa được', s => { s.kenh.log = logNgay('2026-12-28', { 'Facebook tổng quan': { kq: 'LỖI', token: true } }).concat([{ at: '2026-12-28T12:00', job: 'Facebook tổng quan', kq: 'OK', token: false }]); }, r => r.kenh.mau === 'xanh'],
  ['Một chuyên mục website 404 mỗi ngày: không báo đỏ', s => { s.kenh.log.push({ at: '2026-12-28T07:42', job: 'Website: đọc Báo cáo Tiền tệ & Trái phiếu', kq: 'LỖI', token: false }); }, r => r.kenh.mau === 'xanh'],
  ['Số Fanpage cũ quá ngưỡng', s => { s.kenh.ngay.fb = '2026-12-24'; }, r => r.kenh.mau === 'vang' && /Fanpage tới 24\/12/.test(r.kenh.chu)],
  ['Sáng nay chưa lấy số', s => { s.kenh.log = logNgay('2026-12-27'); }, r => r.kenh.mau === 'vang' && /28\/12/.test(r.kenh.chu)],
  ['Ma Cắt: thứ Hai chưa có mail', s => { s.macat.mail = '2026-12-21T11:00:00'; }, r => r.macat.mau === 'vang'],
  ['Ma Cắt: giữa tuần không báo trễ', s => { s.now = '2026-12-31T10:00:00'; }, r => r.macat.mau === 'xanh'],
  ['Ma Cắt: trưa thứ Hai còn đang dựng, chưa báo trễ', s => { s.now = '2026-12-28T12:30:00'; s.macat.mail = '2026-12-21T11:00:00'; }, r => r.macat.mau === 'xanh'],
  ['Ma Số: cuối tuần tắt máy không báo', s => { s.now = '2026-12-27T20:00:00'; s.maso.hoi = '2026-12-25T14:00:00'; }, r => r.maso.mau === 'xanh'],
  ['Ma Số: cả ngày làm việc không chạy', s => { s.maso.hoi = '2026-12-25T14:00:00'; s.now = '2026-12-28T16:30:00'; }, r => r.maso.mau === 'vang'],
  ['Ma Loa: lịch đứng quá 60 phút: đỏ', s => { s.maloa.nhip = '2026-12-28T14:00:00'; }, r => r.maloa.mau === 'do'],
  ['Ma Loa: có lượt không rõ kết quả: đỏ', s => { s.maloa.xem = 1; }, r => r.maloa.mau === 'do' && /không rõ/.test(r.maloa.chu)],
  ['Ma Loa: chưa bật lịch: xám', s => { s.maloa.nhip = ''; }, r => r.maloa.mau === 'xam' && !r.maloa.van.length],
  ['Ma Lôm Côm tắt lịch: xám', s => { s.mlc.bat = false; }, r => r.mlc.mau === 'xam'],
  ['Không đọc được dữ liệu: vàng, không đứng cả bảng', s => { s.matai = { hong: true }; s.kenh = { hong: true }; }, r => r.matai.mau === 'vang' && r.kenh.mau === 'vang' && r.maxo.mau === 'xanh'],
];
let hong = 0;
CA.forEach(([ten, sua, dung]) => { const r = cham(sua), ok = dung(r); if (!ok) { hong++; console.log(JSON.stringify(r, null, 1)); } console.log((ok ? 'ĐẠT   ' : 'HỎNG  ') + ten); });

/* Mail: mỗi vấn đề một lần, vàng chuyển đỏ thì báo lại, hết rồi tái diễn thì báo lại */
const items = f => { const s = chuan(); if (f) f(s); return ctx.ttCham_(s); };
const xau = s => { s.maxo.la = 1; };
const b1 = ctx.ttLoc_(items(xau), {}), b2 = ctx.ttLoc_(items(xau), b1.nho), b3 = ctx.ttLoc_(items(), b2.nho), b4 = ctx.ttLoc_(items(xau), b3.nho);
const b5 = ctx.ttLoc_([{ ten: 'X', van: [{ ma: 'x', mau: 'do', chu: '' }] }], { x: 'vang' });
[['Mail: báo lần đầu', b1.moi.length === 1], ['Mail: không báo lặp', b2.moi.length === 0], ['Mail: tái diễn thì báo lại', b3.moi.length === 0 && b4.moi.length === 1], ['Mail: vàng chuyển đỏ báo lại', b5.moi.length === 1]]
  .forEach(([t, ok]) => { if (!ok) hong++; console.log((ok ? 'ĐẠT   ' : 'HỎNG  ') + t); });
console.log(hong ? hong + ' ca hỏng' : 'Tất cả ' + (CA.length + 4) + ' ca đạt');
process.exit(hong ? 1 : 0);
