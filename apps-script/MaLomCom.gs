/**
 * SHS Marketing Dashboard — MA LÔM CÔM, chú Ma giữ Bảng việc Marcom
 * TT.Marcom SHS
 *
 * Thay mail "liệt kê việc đến hạn, quá hạn" hằng ngày của board cũ (anh Hiệp thấy không hiệu quả).
 * Mỗi sáng ngày làm việc, Ma Lôm Côm đọc tab BOARD và LOG rồi:
 *  - gửi mỗi người tối đa 1 mail riêng: khen trước nếu có tiến bộ, rồi trêu những thẻ kẹt lâu, bỏ bê, lười cập nhật;
 *  - gửi anh Hiệp một bản tổng.
 * Tính cách: tinh nghịch, hay trêu, tốt bụng. Trêu việc, không trêu người. Ms Huệ (cấp phó) nhận giọng nhẹ hơn.
 *
 * Các mốc (anh Hiệp chốt Hóa đá 30 ngày; các mốc khác là đề xuất, sửa trong MLC.T):
 *  Sốt ruột: còn 0 đến 2 ngày tới hạn.  Sốc: quá hạn 1 đến 3 ngày.  Soi: quá hạn 4 đến 13 ngày hoặc Doing nằm im 7 ngày.
 *  Kịch tính: quá hạn 14 đến 29 ngày.  Hóa đá: quá hạn hoặc nằm im từ 30 ngày.  Cầm loa: ưu tiên Cao trễ từ 1 ngày.
 *  Liếc: kẹt ở Review 5 ngày.  Ngủ đông: Backlog nằm im 21 ngày.  Thám tử: 7 ngày không ghé board mà còn thẻ mở.
 *  Hờn: nhắc lần thứ hai mà thẻ chưa ai động.  Ai ghi chú hoặc sửa thẻ thì thẻ đó được yên 3 ngày (trừ Cầm loa).
 *  Thẻ hóa đá (anh Hiệp chốt 15/12): lần đầu hóa đá thì lên tiêu đề mail như thường. Những ngày sau chỉ nhắc vào sáng thứ Hai;
 *  ngày khác thẻ không lên tiêu đề, chỉ được liệt kê cuối mail nếu người đó có việc khác cần nhắc, và không tự kéo ra một mail riêng.
 *
 * CHẾ ĐỘ GỬI (tab Meta của dashboard, khóa mlc_mode; đổi trên trang Bảng việc bằng key Chủ hệ thống):
 *  test (mặc định): MỌI mail, kể cả mail sự kiện của board mới, chỉ gửi tới anh Hiệp, tiêu đề có [THỬ → tên người nhận].
 *  live: gửi đúng người. Chỉ bật khi anh Hiệp đồng ý.
 * Lịch: trigger mlcHangNgay 8h30 thứ Hai đến thứ Sáu (bật trên trang Bảng việc).
 * Lần đầu chạy, Google hỏi quyền gửi mail (MailApp): anh Hiệp tự bấm cấp quyền.
 */

var MLC = {
  NAME: 'Ma Lôm Côm',
  IMG: 'https://shs-marcom.github.io/shs-marketing-dashboard/assets/malomcom/',
  BOSS: 'Hiệp',            // nhận bản tổng; ở chế độ thử nhận mọi mail
  GENTLE: ['Huệ'],         // giọng nhẹ
  MAX_ITEMS: 3,            // mỗi mail nhắc tối đa 3 thẻ
  STONE_DAY: 1,            // thẻ đã hóa đá từ trước chỉ nhắc lại vào thứ này (1 = thứ Hai)
  T: { soon: 2, shock: 3, soi: 13, drama: 29, stone: 30, doing: 7, review: 5, backlog: 21, absent: 7, snooze: 3 },
  HOUR: 8, MINUTE: 30
};

var MLC_SLUG = {
  'Chào buổi sáng': 'chao', 'Soi': 'soi', 'Thám tử': 'thamtu', 'Sốt ruột': 'sotruot', 'Liếc': 'liec', 'Sốc': 'soc',
  'Hờn': 'hon', 'Cầu xin': 'cauxin', 'Kịch tính': 'kichtinh', 'Ngủ đông': 'ngudong', 'Hóa đá': 'hoada',
  'Cầm loa': 'camloa', 'Nháy mắt': 'nhaymat', 'Mắt tim': 'mattim', 'Khen': 'khen', 'Ăn mừng': 'anmung'
};

/* ---------------- Tín hiệu ---------------- */

function mlcToday_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function mlcDow_() { return Number(Utilities.formatDate(new Date(), TZ, 'u')); } // 1 = thứ Hai ... 7 = Chủ nhật
function mlcDays_(a, b) { // số ngày từ a tới b (yyyy-MM-dd)
  var p = String(a).split('-'), q = String(b).split('-');
  return Math.round((Date.UTC(+q[0], q[1] - 1, +q[2]) - Date.UTC(+p[0], p[1] - 1, +p[2])) / 864e5);
}
function mlcDm_(d) { // yyyy-MM-dd hoặc Date → dd/MM
  var s = d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : String(d || '');
  var p = s.split('-'); return p.length === 3 ? p[2].substring(0, 2) + '/' + p[1] : '';
}

/**
 * Tâm trạng từng thẻ đang mở và chỉ số từng người.
 * cards: thẻ chưa lưu trữ; log: LOG đã đổi tên người; nag: trạng thái nhắc lần trước (hoặc null).
 */
function mlcSignals_(cards, members, log, nag) {
  var T = MLC.T, today = mlcToday_(), now = Date.now(), stoneDay = mlcDow_() === MLC.STONE_DAY;
  var lastTouch = {}, lastSeen = {};
  log.forEach(function (x) {
    var ms = x.t.getTime();
    if (x.id && (!lastTouch[x.id] || ms > lastTouch[x.id])) lastTouch[x.id] = ms;
    if (x.who && (!lastSeen[x.who] || ms > lastSeen[x.who])) lastSeen[x.who] = ms;
  });
  var byCard = {}, byId = {};
  cards.forEach(function (c) {
    byId[c.id] = c;
    if (c.status === 'Done' || c.archived) return;
    var at = c.at ? new Date(c.at).getTime() : 0, touch = Math.max(at, lastTouch[c.id] || 0);
    var idle = touch ? Math.floor((now - touch) / 864e5) : 999;
    var late = c.dl ? mlcDays_(c.dl, today) : null, left = late === null ? null : -late;
    var m = null, score = 0, why = '';
    var whyLate = late > 0 ? 'quá hạn ' + late + ' ngày' : '';
    if ((late !== null && late >= T.stone) || idle >= T.stone) { m = 'Hóa đá'; score = 100; why = late >= T.stone ? whyLate : idle + ' ngày chưa ai chạm'; }
    else if (c.prio === 'Cao' && late >= 1) { m = 'Cầm loa'; score = 90; why = 'ưu tiên Cao, ' + whyLate; }
    else if (late > T.soi) { m = 'Kịch tính'; score = 80; why = whyLate; }
    else if (late > T.shock) { m = 'Soi'; score = 60; why = whyLate; }
    else if (late >= 1) { m = 'Sốc'; score = 50; why = whyLate; }
    else if (c.status === 'Review' && idle >= T.review) { m = 'Liếc'; score = 45; why = 'chờ ở Review ' + idle + ' ngày'; }
    else if (c.status === 'Doing' && idle >= T.doing) { m = 'Soi'; score = 40; why = 'đang làm mà ' + idle + ' ngày chưa cập nhật'; }
    else if (c.status === 'Backlog' && idle >= T.backlog) { m = 'Ngủ đông'; score = 30; why = 'nằm ở Backlog ' + idle + ' ngày'; }
    else if (left !== null && left >= 0 && left <= T.soon) { m = 'Sốt ruột'; score = 20; why = left === 0 ? 'tới hạn hôm nay' : 'còn ' + left + ' ngày tới hạn'; }
    if (!m) return;
    var o = { mood: m, slug: MLC_SLUG[m], score: score, why: why, late: late, idle: idle, left: left, touch: touch };
    o.snooze = idle < T.snooze && m !== 'Cầm loa' && m !== 'Sốt ruột';
    var prev = nag && nag[c.id];
    // thẻ đã hóa đá từ lần nhắc trước mà chưa ai động: chỉ lên tiêu đề vào thứ Hai, ngày khác chỉ liệt kê cuối mail
    if (m === 'Hóa đá' && prev && prev.stone && prev.touch === touch) { o.oldStone = true; o.quiet = !stoneDay; }
    if (prev && prev.touch === touch && score < 80 && !o.snooze) { o.repeat = (prev.n || 1) + 1; if (o.repeat === 2) { o.base = m; o.mood = 'Hờn'; o.slug = 'hon'; } }
    byCard[c.id] = o;
  });

  var people = [], d7 = now - 7 * 864e5, d14 = now - 14 * 864e5, totals = { open: 0, late: 0, stone: 0, soon: 0 };
  cards.forEach(function (c) {
    if (c.status === 'Done' || c.archived) return;
    totals.open++;
    var s = byCard[c.id];
    if (s && s.late > 0) totals.late++;
    if (s && s.mood === 'Hóa đá') totals.stone++;
    if (s && s.mood === 'Sốt ruột') totals.soon++;
  });
  members.filter(function (m) { return !m.system; }).forEach(function (mb) {
    var n = mb.name, open = 0, late = 0, worst = null;
    cards.forEach(function (c) {
      if (c.status === 'Done' || c.archived || kbPics_(c.pic).indexOf(n) < 0) return;
      open++;
      var s = byCard[c.id];
      if (s && s.late > 0) late++;
      if (s && (!worst || s.score > worst.score)) worst = s;
    });
    var done7 = 0, upd7 = 0, updPrev = 0;
    log.forEach(function (x) {
      var ms = x.t.getTime();
      if (x.who === n) { if (ms >= d7) upd7++; else if (ms >= d14) updPrev++; }
      if (ms >= d7 && x.action === 'Chuyển trạng thái' && /->\s*Done\s*$/.test(x.detail)) {
        var c = byId[x.id];
        if (x.who === n || (c && kbPics_(c.pic).indexOf(n) >= 0)) done7++;
      }
    });
    var seen = lastSeen[n] || 0, away = seen ? Math.floor((now - seen) / 864e5) : null;
    var mood = done7 >= 3 ? 'Ăn mừng' : done7 >= 1 ? 'Khen' : (open && (away === null || away >= T.absent)) ? 'Thám tử'
      : worst ? worst.mood : upd7 ? 'Mắt tim' : 'Chào buổi sáng';
    people.push({ name: n, title: kbTitle_(n), open: open, late: late, done7: done7, upd7: upd7, updPrev: updPrev,
      lastSeen: seen ? new Date(seen).toISOString() : '', away: away, mood: mood, slug: MLC_SLUG[mood] });
  });
  return { byCard: byCard, people: people, totals: totals };
}

/* ---------------- Câu chữ ---------------- */

var MLC_SUBJ = {
  'Hóa đá': ['"{t}" đã hóa đá ({why}). Tớ đang phủi bụi cho nó đây', 'Bảo tàng Marcom vừa nhận thêm hiện vật: "{t}"', '{n} ơi, "{t}" thành tượng rồi. Còn ai nhớ nó không?'],
  'Cầm loa': ['ALO ALO! Việc ưu tiên Cao "{t}" trễ {d} ngày rồi', '"{t}" là ưu tiên Cao mà sao đi chậm thế {n} ơi', 'Tớ phải cầm loa vì "{t}": ưu tiên Cao, quá hạn {d} ngày'],
  'Kịch tính': ['"{t}" quá hạn {d} ngày. Tớ khóc ướt cả tờ lịch rồi', 'Ngày thứ {d} "{t}" chờ được đóng. Phim dài tập chưa có hồi kết', '{d} ngày quá hạn, "{t}" bắt đầu viết nhật ký buồn'],
  'Soi': ['Tớ đang soi "{t}" bằng kính lúp: {why}', '"{t}" {why}. Tớ thấy hết đấy nhé', 'Ủa, "{t}" đi đâu mà {why} vậy?'],
  'Sốc': ['Ơ kìa! "{t}" vừa quá hạn {d} ngày', '"{t}" trượt deadline {d} ngày, tớ còn chưa kịp uống cà phê', '!! "{t}" quá hạn rồi {n} ơi, kéo lại vẫn kịp'],
  'Liếc': ['"{t}" ngồi ở Review {i} ngày rồi, tớ liếc mãi chưa thấy ai duyệt', 'Review gì mà lâu thế: "{t}" chờ {i} ngày'],
  'Ngủ đông': ['"{t}" ngủ đông ở Backlog {i} ngày. Đánh thức hay cho nghỉ hẳn?', 'Zzz... "{t}" ngủ {i} ngày rồi, tớ không nỡ gọi'],
  'Sốt ruột': ['Tích tắc: "{t}" {why}', '"{t}" {why}. Tớ gõ đồng hồ đây'],
  'Hờn': ['Tớ nhắc "{t}" rồi đấy. Giờ tớ dỗi', 'Lần thứ hai nhắc "{t}". Tớ khoanh tay đứng chờ'],
  'Thám tử': ['{n} ơi, board không thấy bạn {a} ngày rồi. Tớ đang lập hồ sơ tìm người', 'Thám tử Ma Lôm Côm báo cáo: {n} vắng mặt trên board {a} ngày'],
  'Cầu xin': ['{n} ơi, board mong một dòng cập nhật nhỏ thôi', 'Tớ xin {n} ghé board một chút, {k} thẻ đang đợi'],
  'Khen': ['{n} vừa kéo "{t}" sang Done. Tớ tung kim tuyến đây', 'Tin vui: "{t}" xong rồi. {n} làm tớ tự hào ghê', '{n} đóng việc rồi! Board sáng bừng hẳn lên'],
  'Ăn mừng': ['{n} đóng {k} việc trong tuần. Tớ đội nón tiệc rồi đây', 'Mở tiệc! {n} xong {k} việc trong 7 ngày'],
  'Mắt tim': ['{n} vừa ghé board. Tớ thấy tim mình đập nhanh hơn', 'Board có hơi người rồi: {n} cập nhật {u} lần']
};
var MLC_SUBJ_GENTLE = {
  late: ['Ma Lôm Côm xin phép nhắc nhẹ {n}: "{t}" {why}', '{n} ơi, "{t}" đang chờ một cập nhật nhỏ'],
  idle: ['{n} ơi, "{t}" {why}, tớ nhắc nhẹ thôi', 'Ma Lôm Côm gửi {n}: "{t}" đang chờ một dòng cập nhật']
};
/* Câu cho từng thẻ. Mỗi nhóm có nhiều câu; trong một mail không câu nào và không ảnh nào lặp lại (anh Hiệp góp ý 16/12). */
var MLC_LINE = {
  'Hóa đá': [
    'Thẻ {id} "{task}" {why}. Xong rồi thì kéo sang Done giúp tớ, còn không làm nữa thì cho nó nghỉ hưu cũng được.',
    'Thẻ {id} "{task}" {why}, rêu bắt đầu mọc rồi. Còn làm thì đặt hạn mới cho thật, hết cần thì lưu trữ cho gọn board.',
    'Thẻ {id} "{task}" {why}. Tớ đề xuất làm lễ tốt nghiệp: Done nếu đã xong, lưu trữ nếu không còn ai cần.',
    'Thẻ {id} "{task}" {why}. Board không trách đâu, chỉ cần một câu trả lời: còn làm hay thôi?'
  ],
  'Hóa đá Review': [
    'Thẻ {id} "{task}" nằm ở Review mà {why}. Chắc người duyệt quên mất nó rồi, ai cầm thẻ nhắc giúp tớ một câu nhé.',
    'Thẻ {id} "{task}" đứng chờ duyệt tới mức {why}. Duyệt rồi thì kéo Done, chưa duyệt thì ghi ai đang giữ để tớ đi gõ cửa.',
    'Thẻ {id} "{task}" vẫn ở cột Review, {why}. Nếu ngoài đời đã chạy xong thì board đang chậm hơn thực tế, kéo Done giúp tớ.'
  ],
  'Hóa đá Backlog': [
    'Thẻ {id} "{task}" còn ở Backlog mà đã {why}. Chưa bắt đầu thì đặt hạn mới cho thật, không làm nữa thì cho vào lưu trữ.',
    'Thẻ {id} "{task}" chưa từng rời Backlog, {why}. Tớ đoán kế hoạch đã đổi, nếu đúng thì lưu trữ cho board nhẹ người.',
    'Thẻ {id} "{task}" nằm Backlog, {why}. Hạn cũ có vẻ không còn đúng nữa, sửa lại giúp tớ nhé.'
  ],
  'Hóa đá Doing con': [
    'Thẻ {id} "{task}" đang làm, {why}, {subtxt}. Việc con nào xong rồi thì tick giúp tớ, board sẽ bớt u ám.',
    'Thẻ {id} "{task}" {why}, {subtxt}. Tick dần từng mục cũng được, tớ chỉ cần thấy nó nhúc nhích.'
  ],
  'Hóa đá Doing': [
    'Thẻ {id} "{task}" ở cột Doing mà {why}. Đang kẹt ở đâu thì ghi một dòng, biết đâu cả team gỡ được.',
    'Thẻ {id} "{task}" vẫn ghi là đang làm, {why}. Nếu thực tế đã dừng thì kéo về Backlog hoặc lưu trữ, tớ không giận.'
  ],
  'Hóa đá im': [
    'Thẻ {id} "{task}": {why}, bụi phủ kín rồi. Còn làm thì ghi một dòng tiến độ, hết cần thì lưu trữ.',
    'Thẻ {id} "{task}": {why}. Tớ gõ thử xem còn ai nhận nuôi thẻ này không.'
  ],
  'Cầm loa': [
    'Thẻ {id} "{task}" là việc ưu tiên Cao, quá hạn {d} ngày. Ưu tiên Cao là tớ không nhịn được.',
    'Thẻ {id} "{task}" gắn ưu tiên Cao mà trễ {d} ngày. Còn gấp thật thì cần hạn mới, hết gấp thì hạ ưu tiên cho board nói đúng.',
    'Thẻ {id} "{task}" ưu tiên Cao, trễ {d} ngày. Tớ cầm loa đứng cạnh thẻ chờ một dòng cập nhật.'
  ],
  'Kịch tính': [
    'Thẻ {id} "{task}" quá hạn {d} ngày. Một dòng ghi chú về tình hình là tớ nín khóc ngay.',
    'Thẻ {id} "{task}" trễ {d} ngày, phim sắp sang phần hai. Hạn mới hay tin xong đều làm tớ vui.',
    'Thẻ {id} "{task}" quá hạn {d} ngày. Kẹt ở bên nào thì ghi tên bên đó vào thẻ, tớ đi đòi giúp.'
  ],
  'Soi': [
    'Thẻ {id} "{task}" {why}. Vướng gì thì ghi vào thẻ để cả team cùng biết nhé.',
    'Thẻ {id} "{task}" {why}. Tớ soi kỹ rồi mà chưa thấy dòng ghi chú nào, thêm một dòng cho tớ yên tâm.',
    'Thẻ {id} "{task}" {why}. Hạn cũ không còn hợp thì sửa hạn cũng là một kiểu cập nhật đấy.'
  ],
  'Sốc': [
    'Thẻ {id} "{task}" vừa quá hạn {d} ngày. Mới trượt nên kéo lại vẫn kịp.',
    'Thẻ {id} "{task}" trượt hạn {d} ngày. Còn sớm, chạy nước rút một chút là về đích.',
    'Thẻ {id} "{task}" vừa qua hạn {d} ngày. Cần thêm thời gian thì dời hạn luôn, đừng để tớ đoán.'
  ],
  'Liếc': [
    'Thẻ {id} "{task}" chờ ở Review {i} ngày. Người duyệt ơi, liếc qua giúp tớ.',
    'Thẻ {id} "{task}" xếp hàng ở Review {i} ngày. Ai đang giữ phần duyệt thì cho tớ một cái gật đầu nhé.',
    'Thẻ {id} "{task}" chờ duyệt {i} ngày rồi. Duyệt xong thì kéo Done, cần sửa thì ghi vào thẻ.'
  ],
  'Ngủ đông': [
    'Thẻ {id} "{task}" nằm ở Backlog {i} ngày. Đánh thức, dời hạn hay lưu trữ đều được, miễn là quyết.',
    'Thẻ {id} "{task}" ngủ ở Backlog {i} ngày. Gọi dậy làm tiếp hay để ngủ hẳn trong lưu trữ?'
  ],
  'Sốt ruột': [
    'Thẻ {id} "{task}" {why}. Tớ nhắc sớm để khỏi phải nhắc muộn.',
    'Thẻ {id} "{task}" {why}. Thấy kịp thì cứ chạy, thấy không kịp thì dời hạn sớm cho đẹp.',
    'Thẻ {id} "{task}" {why}. Tớ đặt sẵn pháo hoa, chỉ chờ kéo sang Done.'
  ],
  'Hờn': [
    'Thẻ {id} "{task}" tớ nhắc rồi mà chưa ai động vào ({why}). Tớ đang phồng má đây.',
    'Thẻ {id} "{task}" là lần thứ hai tớ nhắc ({why}). Lần này một dòng ghi chú thôi là tớ hết dỗi.'
  ]
};
var MLC_LINE_GENTLE = [
  'Thẻ {id} "{task}" {why}. Nếu đã xong, {n} chỉ cần kéo sang Done; nếu đang chờ bên khác thì một dòng ghi chú là đủ.',
  'Thẻ {id} "{task}" {why}. {n} xem giúp: xong thì kéo Done, còn chờ thì ghi một dòng là được.',
  'Thẻ {id} "{task}" {why}. Nếu hạn cũ không còn phù hợp, {n} đặt hạn mới giúp Ma Lôm Côm nhé.'
];
/* Ảnh cho từng nhóm câu, theo thứ tự ưu tiên; ảnh đã dùng trong mail thì lấy ảnh kế tiếp. */
var MLC_LINE_IMG = {
  'Hóa đá': ['Hóa đá', 'Kịch tính', 'Hờn'], 'Hóa đá Review': ['Liếc', 'Hóa đá'], 'Hóa đá Backlog': ['Ngủ đông', 'Hóa đá'],
  'Hóa đá Doing con': ['Soi', 'Hóa đá'], 'Hóa đá Doing': ['Thám tử', 'Hóa đá'], 'Hóa đá im': ['Hóa đá', 'Ngủ đông'],
  'Cầm loa': ['Cầm loa', 'Sốc'], 'Kịch tính': ['Kịch tính', 'Cầu xin'], 'Soi': ['Soi', 'Thám tử'], 'Sốc': ['Sốc', 'Sốt ruột'],
  'Liếc': ['Liếc', 'Soi'], 'Ngủ đông': ['Ngủ đông', 'Hóa đá'], 'Sốt ruột': ['Sốt ruột', 'Nháy mắt'], 'Hờn': ['Hờn', 'Cầu xin']
};
var MLC_IMG_SPARE = ['Hóa đá', 'Kịch tính', 'Soi', 'Liếc', 'Hờn', 'Cầu xin', 'Thám tử', 'Ngủ đông', 'Sốc', 'Sốt ruột', 'Nháy mắt'];
var MLC_HELLO = ['Chào {n}, Ma Lôm Côm đây.', 'Chào buổi sáng {n}.', 'Hello {n}, tớ là Ma Lôm Côm.'];

function mlcPick_(arr, seed) {
  var h = 0; seed = String(seed);
  for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return arr[Math.abs(h) % arr.length];
}
/** Chọn một phần tử theo seed mà chưa có trong used (nếu được), rồi đánh dấu đã dùng. */
function mlcPickNew_(arr, seed, used) {
  var start = arr.indexOf(mlcPick_(arr, seed));
  for (var k = 0; k < arr.length; k++) {
    var x = arr[(start + k) % arr.length];
    if (!used[x]) { used[x] = 1; return x; }
  }
  return arr[start];
}
function mlcFill_(tpl, v) { return String(tpl).replace(/\{(\w+)\}/g, function (_, k) { return v[k] === undefined || v[k] === null ? '' : String(v[k]); }); }
function mlcShort_(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.substring(0, n - 1).trim() + '…' : s; }
function mlcEsc_(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/* ---------------- Khung mail ---------------- */

var MLC_F = 'font-family:Arial,Helvetica,sans-serif;';
function mlcImg_(mood, w) {
  return '<img src="' + MLC.IMG + MLC_SLUG[mood] + '.png" width="' + w + '" height="' + Math.round(w * 192 / 184) + '" alt="' + mlcEsc_(MLC.NAME + ': ' + mood) + '" style="display:block;border:0">';
}
function mlcBtn_(text) {
  return '<p style="' + MLC_F + 'margin:20px 0 6px"><a href="' + (cfg_('dashboard.url', '') ? cfgDashboardUrl_() + 'kanban.html' : KB.BOARD_URL) + '" style="' + MLC_F + 'background:#1e9e5a;color:#fff;padding:10px 20px;text-decoration:none;border-radius:20px;font-size:14px;font-weight:bold;display:inline-block">' + mlcEsc_(text || 'Mở Bảng việc Marcom') + '</a></p>';
}
function mlcP_(html) { return '<p style="' + MLC_F + 'font-size:14px;line-height:1.6;color:#22304a;margin:0 0 12px">' + html + '</p>'; }
function mlcFrame_(o) { // {mood, head, body, foot}
  return '<div style="background:#eef8f1;padding:18px 0"><div style="max-width:580px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #cfe9d8">' +
    '<!--MLC_TEST-->' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#3fcf6a"><tr>' +
    '<td width="110" style="padding:12px 4px 6px 18px;vertical-align:bottom">' + mlcImg_(o.mood, 92) + '</td>' +
    '<td style="' + MLC_F + 'padding:14px 18px 14px 6px;color:#0b3d1d;font-size:17px;font-weight:bold;line-height:1.35">' + mlcEsc_(o.head) + '</td></tr></table>' +
    '<div style="padding:18px 22px 8px">' + o.body + '</div>' +
    '<div style="' + MLC_F + 'border-top:1px solid #e3e8f0;padding:12px 22px 16px;font-size:11.5px;color:#8a94a6;line-height:1.6">' + (o.foot || '') +
    '<br>' + MLC.NAME + ' giữ Bảng việc Marcom: trêu việc, không trêu người. Ghi chú hoặc sửa thẻ là thẻ đó được yên 3 ngày.</div></div></div>';
}
function mlcFacts_(c, s, name) {
  var sub = kbSubCount_(c.sub), main = kbPics_(c.pic)[0] === name;
  var bits = [c.id, c.status, c.dl ? 'hạn ' + mlcDm_(c.dl) : 'chưa có hạn'];
  if (sub.total) bits.push(sub.done + '/' + sub.total + ' việc con');
  if (s && s.touch) bits.push('động tới lần cuối ' + mlcDm_(new Date(s.touch)));
  if (name && !main) bits.push('bạn phối hợp');
  return bits.join(' · ');
}
/** Nhóm câu cho thẻ: Hóa đá tách theo cột, việc con và kiểu kẹt; các tâm trạng khác giữ nguyên. */
function mlcLineKey_(c, s, sub) {
  if (s.mood !== 'Hóa đá') return MLC_LINE[s.mood] ? s.mood : 'Soi';
  if (!(s.late >= MLC.T.stone)) return 'Hóa đá im';
  if (c.status === 'Review') return 'Hóa đá Review';
  if (c.status === 'Backlog') return 'Hóa đá Backlog';
  if (c.status === 'Doing') return sub.total && sub.done < sub.total ? 'Hóa đá Doing con' : 'Hóa đá Doing';
  return 'Hóa đá';
}
/** ctx giữ các câu và ảnh đã dùng trong cùng một mail, để không lặp. */
function mlcItem_(c, s, name, gentle, ctx) {
  ctx = ctx || { lines: {}, imgs: {} };
  var sub = kbSubCount_(c.sub), left = sub.total - sub.done;
  var subtxt = !sub.total ? '' : sub.done ? 'mới tick ' + sub.done + '/' + sub.total + ' việc con' : 'chưa tick việc con nào trong ' + sub.total + ' việc';
  var v = { id: c.id, task: mlcEsc_(mlcShort_(c.task, 90)), why: s.why, d: s.late, i: s.idle, n: mlcEsc_(kbTitle_(name)), subtxt: subtxt, sl: left };
  var key = gentle && s.score >= 20 ? 'gentle' : mlcLineKey_(c, s, sub);
  var seed = mlcToday_() + c.id;
  var line = mlcPickNew_(key === 'gentle' ? MLC_LINE_GENTLE : MLC_LINE[key], seed, ctx.lines);
  var imgs = (MLC_LINE_IMG[key] || [s.mood]).concat(MLC_IMG_SPARE), img = null;
  for (var k = 0; k < imgs.length && !img; k++) if (!ctx.imgs[imgs[k]]) img = imgs[k];
  img = img || s.mood; ctx.imgs[img] = 1;
  return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 12px;background:#f6faf7;border-radius:10px"><tr>' +
    '<td width="52" style="padding:8px 0 8px 8px;vertical-align:top">' + mlcImg_(img, 44) + '</td>' +
    '<td style="' + MLC_F + 'padding:10px 12px;font-size:13.5px;line-height:1.55;color:#22304a">' + mlcFill_(line, v) +
    '<div style="font-size:11.5px;color:#5a6780;margin-top:4px">' + mlcEsc_(mlcFacts_(c, s, name)) + '</div></td></tr></table>';
}

/* ---------------- Dựng mail hằng ngày ---------------- */

/** Đọc dữ liệu và soạn toàn bộ mail của một lần chạy. Không gửi. */
function mlcBuild_() {
  var members = kbMembers_(), who = kbWhoResolver_(members);
  var all = kbReadCards_(who), cards = all.filter(function (c) { return !c.archived; });
  var byIdAll = {}; all.forEach(function (c) { byIdAll[c.id] = c; });
  var log = kbReadLog_(who, Date.now() - 60 * 864e5);
  var meta = readMeta_(), nag = {};
  try { nag = JSON.parse(meta.mlc_nag || '{}'); } catch (e) { nag = {}; }
  var lastRun = Number(meta.mlc_last) || 0, now = Date.now();
  var winStart = lastRun && now - lastRun < 4 * 864e5 ? lastRun : now - 864e5;
  var sig = mlcSignals_(all, members, log, nag), today = mlcToday_();
  var mails = [], newNag = {};

  members.filter(function (m) { return !m.system && m.notify; }).forEach(function (mb) {
    var name = mb.name, title = kbTitle_(name), gentle = MLC.GENTLE.indexOf(name) >= 0;
    var p = sig.people.filter(function (x) { return x.name === name; })[0];
    var mine = cards.filter(function (c) { return c.status !== 'Done' && kbPics_(c.pic).indexOf(name) >= 0; });
    var byScore = function (a, b) {
      var sa = sig.byCard[a.id], sb = sig.byCard[b.id];
      return (sb.score - sa.score) || ((kbPics_(a.pic)[0] === name ? 0 : 1) - (kbPics_(b.pic)[0] === name ? 0 : 1));
    };
    var active = mine.filter(function (c) { var s = sig.byCard[c.id]; return s && !s.snooze && !s.quiet; });
    var items = active.slice().sort(byScore).slice(0, MLC.MAX_ITEMS);
    var quiet = mine.filter(function (c) { var s = sig.byCard[c.id]; return s && !s.snooze && s.quiet; });
    var nagIt = function (c) { var s = sig.byCard[c.id]; newNag[c.id] = { n: s.repeat || 1, touch: s.touch, d: today, stone: s.mood === 'Hóa đá' ? 1 : 0 }; };
    items.forEach(nagIt); quiet.forEach(nagIt);

    // tiến bộ trong cửa sổ (từ lần chạy trước)
    var doneW = [], updW = 0, seenBefore = 0;
    log.forEach(function (x) {
      var ms = x.t.getTime();
      if (x.who === name && ms < winStart && ms > seenBefore) seenBefore = ms;
      if (ms < winStart) return;
      if (x.who === name) updW++;
      if (x.action === 'Chuyển trạng thái' && /->\s*Done\s*$/.test(x.detail)) {
        var c = byIdAll[x.id];
        if ((x.who === name || (c && kbPics_(c.pic).indexOf(name) >= 0)) && doneW.indexOf(x.id) < 0) doneW.push(x.id);
      }
    });
    var returned = updW > 0 && (!seenBefore || winStart - seenBefore >= MLC.T.absent * 864e5);
    var praise = doneW.length ? (p.done7 >= 3 ? 'Ăn mừng' : 'Khen') : (returned || updW >= 3) ? 'Mắt tim' : null;
    var absent = mine.length && !updW && (p.away === null || p.away >= MLC.T.absent);
    if (!items.length && !praise && !absent) return;

    var worst = items[0] ? sig.byCard[items[0].id] : null;
    var head = praise && (!worst || worst.score < 60) ? praise : worst ? worst.mood : (gentle ? 'Cầu xin' : 'Thám tử');
    var seed = today + name + head;
    var c0 = head === praise ? byIdAll[doneW[0]] : items[0];
    var v = { n: title, t: c0 ? mlcShort_(c0.task, 60) : '', why: worst ? worst.why : '', d: worst ? worst.late : '', i: worst ? worst.idle : '',
      a: p.away === null ? 'hơn 60' : p.away, k: head === 'Ăn mừng' ? p.done7 : mine.length, u: updW };
    var subj;
    if (gentle && worst && head === worst.mood) subj = mlcPick_(worst.late > 0 ? MLC_SUBJ_GENTLE.late : MLC_SUBJ_GENTLE.idle, seed);
    else subj = mlcPick_(MLC_SUBJ[head] || MLC_SUBJ['Soi'], seed);
    subj = mlcFill_(subj, v);

    var body = mlcP_(mlcEsc_(mlcFill_(mlcPick_(MLC_HELLO, seed), v)));
    if (praise === 'Khen' || praise === 'Ăn mừng') {
      var names = doneW.slice(0, 3).map(function (id) { var c = byIdAll[id]; return '"' + mlcEsc_(mlcShort_(c ? c.task : id, 60)) + '"'; }).join(', ');
      body += mlcP_('Từ lần trước tới giờ ' + mlcEsc_(title) + ' đã đóng ' + doneW.length + ' việc: ' + names + '.' +
        (praise === 'Ăn mừng' ? ' Tính cả tuần là ' + p.done7 + ' việc, tớ đội nón tiệc rồi đây.' : ' Tớ ghi nhận đây là tiến bộ chính thức.'));
    } else if (praise === 'Mắt tim') {
      body += mlcP_(mlcEsc_(title) + ' vừa cập nhật board ' + updW + ' lần' + (returned && seenBefore ? ' sau ' + Math.floor((winStart - seenBefore) / 864e5) + ' ngày vắng' : '') + '. Board có hơi người là tớ vui.');
    }
    if (absent) body += mlcP_('Lần cuối ' + mlcEsc_(title) + ' ghé board là ' + (p.lastSeen ? mlcDm_(new Date(p.lastSeen)) + ' (' + p.away + ' ngày trước)' : 'từ hơn 60 ngày trước') +
      ', trong khi đang giữ ' + mine.length + ' thẻ mở. ' + (gentle ? 'Một dòng cập nhật thôi là cả team yên tâm.' : 'Ghé qua kéo một thẻ thôi cũng được, tớ không đòi nhiều.'));
    if (items.length) {
      if (praise) body += mlcP_(gentle ? 'Còn mấy thẻ tớ xin phép nhắc nhẹ:' : 'Nhân tiện, mấy thẻ này đang cần ' + mlcEsc_(title) + ':');
      var ctx = { lines: {}, imgs: {} };
      items.forEach(function (c) { body += mlcItem_(c, sig.byCard[c.id], name, gentle, ctx); });
      var more = active.length - items.length;
      if (more > 0) body += mlcP_('<span style="color:#5a6780">Còn ' + more + ' thẻ khác cũng đang chờ, xem trên board.</span>');
    }
    if (quiet.length) {
      body += mlcP_('<span style="color:#5a6780">Thẻ đã hóa đá (tớ chỉ réo lại vào sáng thứ Hai): ' + quiet.map(function (c) {
        return mlcEsc_(c.id) + ' "' + mlcEsc_(mlcShort_(c.task, 50)) + '" (' + mlcEsc_(sig.byCard[c.id].why) + ')';
      }).join('; ') + '.</span>');
    }
    body += mlcBtn_();
    mails.push({ kind: 'person', toName: name, toTitle: title, toEmail: mb.notify, mood: head, slug: MLC_SLUG[head], subject: subj,
      html: mlcFrame_({ mood: head, head: subj, body: body, foot: 'Mail riêng gửi ' + mlcEsc_(title) + '.' }),
      items: items.map(function (c) { return c.id; }), praise: praise || '' });
  });

  // bản tổng cho anh Hiệp
  var boss = members.filter(function (m) { return m.name === MLC.BOSS; })[0];
  if (boss && boss.notify) mails.push(mlcSummary_(boss, cards, sig, mails));
  return { mails: mails, nag: newNag, totals: sig.totals, people: sig.people };
}

function mlcSummary_(boss, cards, sig, mails) {
  var t = sig.totals, good = sig.people.filter(function (p) { return p.done7 || p.mood === 'Mắt tim'; });
  var gone = sig.people.filter(function (p) { return p.open && (p.away === null || p.away >= MLC.T.absent); });
  var mood = !t.late ? 'Ăn mừng' : 'Thám tử';
  var subj = mlcPick_(['Board Marcom sáng nay: {l} thẻ quá hạn, {g} người đáng khen, {m} người lâu không ghé',
    'Thám tử Ma Lôm Côm báo cáo: {o} thẻ mở, {l} quá hạn, {s} đã hóa đá'], mlcToday_() + 'tong');
  subj = mlcFill_(subj, { l: t.late, g: good.length, m: gone.length, o: t.open, s: t.stone });
  var body = mlcP_('Chào Mr Hiệp, đây là bản tổng Bảng việc Marcom sáng ' + mlcDm_(mlcToday_()) + '.');
  body += mlcP_('<b>' + t.open + '</b> thẻ đang mở, <b>' + t.late + '</b> thẻ quá hạn, <b>' + t.stone + '</b> thẻ đã hóa đá (quá hạn hoặc nằm im từ 30 ngày), <b>' + t.soon + '</b> thẻ sắp tới hạn.');
  if (good.length) body += mlcP_('Đáng khen: ' + good.map(function (p) { return mlcEsc_(p.title) + ' (' + (p.done7 ? p.done7 + ' việc xong trong tuần' : p.upd7 + ' lần cập nhật') + ')'; }).join(', ') + '.');
  if (gone.length) body += mlcP_('Lâu không ghé board: ' + gone.map(function (p) { return mlcEsc_(p.title) + ' (' + (p.lastSeen ? 'từ ' + mlcDm_(new Date(p.lastSeen)) : 'hơn 60 ngày') + ')'; }).join(', ') + '.');
  var worst = cards.filter(function (c) { return sig.byCard[c.id]; }).sort(function (a, b) { return sig.byCard[b.id].score - sig.byCard[a.id].score || (sig.byCard[b.id].late || 0) - (sig.byCard[a.id].late || 0); }).slice(0, 5);
  if (worst.length) {
    body += mlcP_('<b>Kẹt nhất:</b>');
    var ctx = { lines: {}, imgs: {} };
    worst.forEach(function (c) { var s = sig.byCard[c.id]; body += mlcItem_(c, s, '', false, ctx).replace(/ · bạn phối hợp/g, ''); });
  }
  var rows = sig.people.map(function (p) {
    return '<tr><td style="padding:5px 8px;border-bottom:1px solid #eef1f8">' + mlcImg_(p.mood, 26) + '</td><td style="padding:5px 8px;border-bottom:1px solid #eef1f8">' + mlcEsc_(p.title) +
      '</td><td align="center" style="padding:5px 8px;border-bottom:1px solid #eef1f8">' + p.open + '</td><td align="center" style="padding:5px 8px;border-bottom:1px solid #eef1f8;color:' + (p.late ? '#c62a1e' : '#22304a') + '">' + p.late +
      '</td><td align="center" style="padding:5px 8px;border-bottom:1px solid #eef1f8">' + p.done7 + '</td><td style="padding:5px 8px;border-bottom:1px solid #eef1f8">' + (p.lastSeen ? mlcDm_(new Date(p.lastSeen)) : 'hơn 60 ngày') + '</td></tr>';
  }).join('');
  body += '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="' + MLC_F + 'font-size:12.5px;color:#22304a;margin:6px 0 4px;border-collapse:collapse">' +
    '<tr style="background:#eef8f1;font-weight:bold"><td></td><td style="padding:6px 8px">Người</td><td align="center" style="padding:6px 8px">Thẻ mở</td><td align="center" style="padding:6px 8px">Quá hạn</td><td align="center" style="padding:6px 8px">Xong 7 ngày</td><td style="padding:6px 8px">Ghé board</td></tr>' + rows + '</table>';
  var sent = mails.filter(function (m) { return m.kind === 'person'; });
  body += mlcP_('<span style="color:#5a6780">Sáng nay tớ soạn ' + sent.length + ' mail riêng' + (sent.length ? ': ' + sent.map(function (m) { return mlcEsc_(m.toTitle); }).join(', ') : '') + '.</span>');
  body += mlcBtn_();
  return { kind: 'summary', toName: boss.name, toTitle: kbTitle_(boss.name), toEmail: boss.notify, mood: mood, slug: MLC_SLUG[mood], subject: subj,
    html: mlcFrame_({ mood: mood, head: subj, body: body, foot: 'Bản tổng chỉ gửi Mr Hiệp.' }) };
}

/* ---------------- Gửi ---------------- */

function mlcMode_() { var m = readMeta_().mlc_mode; return m === 'live' ? 'live' : 'test'; }
function mlcBossEmail_(members) {
  var b = (members || kbMembers_()).filter(function (m) { return m.name === MLC.BOSS; })[0];
  return b ? b.notify : '';
}

/** Gửi một mail theo chế độ. testOnly: luôn gửi anh Hiệp. Ở chế độ thử, mail riêng có dải vàng ghi người nhận thật. */
function mlcDeliver_(mail, testOnly, members) {
  var test = testOnly || mlcMode_() !== 'live';
  var to = test ? mlcBossEmail_(members) : mail.toEmail;
  if (!to) return false;
  var subject = mail.subject, html = mail.html;
  if (test && mail.kind !== 'summary') {
    subject = '[THỬ → ' + mail.toTitle + '] ' + subject;
    html = html.replace('<!--MLC_TEST-->', '<div style="' + MLC_F + 'background:#fff3cd;color:#7a5a00;font-size:12.5px;padding:8px 18px">[THỬ] Ở chế độ chạy thật, mail này gửi riêng cho <b>' + mlcEsc_(mail.toTitle) + '</b>. Hiện chỉ Mr Hiệp nhận.</div>');
  }
  var inl = mlcInline_(html);
  MailApp.sendEmail({ to: to, subject: subject, htmlBody: inl.html, inlineImages: inl.images, name: MLC.NAME });
  return true;
}

/** Đổi link ảnh ngoài (GitHub Pages) thành ảnh gắn kèm cid, vì Outlook chặn hoặc không tải được ảnh link ngoài. */
function mlcInline_(html) {
  var images = {}, base = MLC.IMG.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var out = html.replace(new RegExp(base + '([a-z0-9]+)\\.png', 'g'), function (all, slug) {
    if (typeof MLC_ANH === 'undefined' || !MLC_ANH[slug]) return all;
    if (!images['mlc_' + slug]) images['mlc_' + slug] = Utilities.newBlob(Utilities.base64Decode(MLC_ANH[slug]), 'image/png', 'malomcom-' + slug + '.png');
    return 'cid:mlc_' + slug;
  });
  return { html: out, images: images };
}

/** Trigger hằng ngày (8h30, thứ Hai đến thứ Sáu). */
function mlcHangNgay() {
  var dow = Number(Utilities.formatDate(new Date(), TZ, 'u')); // 1 = thứ Hai … 7 = Chủ nhật
  if (dow > 5) return;
  var r = mlcBuild_(), members = kbMembers_(), n = 0;
  r.mails.forEach(function (m) { try { if (mlcDeliver_(m, false, members)) n++; } catch (e) { console.warn('Gửi mail lỗi (' + m.toName + '): ' + e); } });
  setMeta_('mlc_last', String(Date.now()));
  setMeta_('mlc_nag', JSON.stringify(r.nag));
  log_(MLC.NAME, 'Gửi mail hằng ngày', n + ' mail, chế độ ' + mlcMode_());
}

/** Chạy tay trong trình soạn Apps Script: gửi thử toàn bộ mail hôm nay tới anh Hiệp (lần đầu sẽ hỏi quyền gửi mail). */
function mlcChayThu() {
  var r = mlcBuild_(), members = kbMembers_();
  r.mails.forEach(function (m) { mlcDeliver_(m, true, members); });
  console.log('Đã gửi thử ' + r.mails.length + ' mail tới anh Hiệp.');
}

/* ---------------- API cho trang Bảng việc ---------------- */

function mlcPreview_(s) {
  var r = mlcBuild_();
  return { ok: true, mode: mlcMode_(), totals: r.totals,
    mails: r.mails.map(function (m) { return { kind: m.kind, to: m.toTitle, mood: m.mood, slug: m.slug, subject: m.subject, html: m.html, praise: m.praise || '' }; }) };
}

function mlcSendNow_(s) {
  var r = mlcBuild_(), members = kbMembers_(), n = 0;
  r.mails.forEach(function (m) { if (mlcDeliver_(m, true, members)) n++; });
  log_(s.name, 'Ma Lôm Côm gửi thử', n + ' mail tới Mr Hiệp');
  return { ok: true, sent: n };
}

function mlcSetMode_(s, b) {
  var mode = b.mode === 'live' ? 'live' : 'test';
  setMeta_('mlc_mode', mode);
  log_(s.name, 'Ma Lôm Côm đổi chế độ', mode === 'live' ? 'Chạy thật: gửi đúng người' : 'Thử: chỉ gửi Mr Hiệp');
  return { ok: true, mode: mode };
}

function mlcHasTrigger_() { // nhớ 10 phút để Bảng việc tải nhanh; bật hoặc tắt lịch thì xóa nhớ
  var c = CacheService.getScriptCache(), v = c.get('mlc_trig');
  if (v !== null) return v === '1';
  var on = false;
  try { on = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'mlcHangNgay'; }); } catch (e) { return false; }
  c.put('mlc_trig', on ? '1' : '0', 600);
  return on;
}

function mlcInstall_(s, b) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'mlcHangNgay') ScriptApp.deleteTrigger(t); });
  var on = b.on !== false;
  if (on) ScriptApp.newTrigger('mlcHangNgay').timeBased().everyDays(1).atHour(MLC.HOUR).nearMinute(MLC.MINUTE).inTimezone(TZ).create();
  CacheService.getScriptCache().remove('mlc_trig');
  log_(s.name, 'Ma Lôm Côm lịch hằng ngày', on ? 'Bật 8h30 thứ Hai đến thứ Sáu' : 'Tắt');
  return { ok: true, trigger: on };
}

/* ---------------- Mail sự kiện của board mới (theo chế độ gửi) ---------------- */

function mlcEventMail_(toNames, mood, subject, c, extra, actor, members) {
  var test = mlcMode_() !== 'live';
  var names = toNames.filter(function (n, i) { return n && n !== actor && toNames.indexOf(n) === i; });
  names.forEach(function (n) {
    var m = members.filter(function (x) { return x.name === n; })[0];
    if (!m || !m.notify) return;
    var sub = c.dl ? 'hạn ' + mlcDm_(c.dl) : 'chưa có hạn';
    var body = mlcP_(extra) + mlcP_('<b>' + mlcEsc_(c.id + ' · ' + c.task) + '</b><br><span style="color:#5a6780;font-size:12.5px">' +
      mlcEsc_([c.lane, c.status, 'PIC: ' + (c.pic || 'chưa giao'), sub, c.prio ? 'ưu tiên ' + c.prio : '', c.flag].filter(Boolean).join(' · ')) + '</span>') + mlcBtn_();
    mlcDeliver_({ kind: 'event', toName: n, toTitle: kbTitle_(n), toEmail: m.notify, mood: mood, subject: subject,
      html: mlcFrame_({ mood: mood, head: subject, body: body, foot: 'Mail tự động khi có thay đổi trên Bảng việc.' }) }, test, members);
  });
}
function mlcBosses_(members) { return members.filter(function (m) { return m.admin && !m.system; }).map(function (m) { return m.name; }); }

function mlcOnAssign_(c, newPics, actor, members) {
  mlcEventMail_(newPics, 'Nháy mắt', 'Có việc mới cho bạn: "' + mlcShort_(c.task, 70) + '"', c,
    mlcEsc_(kbTitle_(actor) || actor) + ' vừa giao việc này' + (kbPics_(c.pic).length > 1 ? ', PIC chính là ' + mlcEsc_(kbTitle_(kbPics_(c.pic)[0])) : '') + '. Tớ sẽ để mắt giúp bạn.', actor, members);
}
function mlcOnStatus_(c, oldStatus, actor, members) {
  if (c.status === 'Review') mlcEventMail_(mlcBosses_(members), 'Liếc', 'Chờ duyệt: "' + mlcShort_(c.task, 70) + '"', c,
    mlcEsc_(kbTitle_(actor) || actor) + ' vừa chuyển thẻ sang Review. Người duyệt ơi, liếc qua giúp tớ.', actor, members);
  if (c.status === 'Done') mlcEventMail_(kbPics_(c.pic).concat(mlcBosses_(members)), 'Khen', 'Xong rồi! "' + mlcShort_(c.task, 70) + '" đã sang Done', c,
    'Thẻ chuyển từ ' + mlcEsc_(oldStatus) + ' sang Done. Tớ tung kim tuyến đây.', actor, members);
}
function mlcOnComment_(cardId, author, text, members) {
  var c = kbReadCards_(null).filter(function (x) { return x.id === cardId; })[0];
  if (!c) return;
  mlcEventMail_(kbPics_(c.pic).concat(mlcBosses_(members)), 'Chào buổi sáng', kbTitle_(author) + ' vừa bàn về "' + mlcShort_(c.task, 60) + '"', c,
    '<i>' + mlcEsc_(mlcShort_(text, 400)) + '</i><br><span style="color:#5a6780;font-size:12.5px">' + mlcEsc_(kbTitle_(author) || author) + ' viết trên thẻ.</span>', author, members);
}
