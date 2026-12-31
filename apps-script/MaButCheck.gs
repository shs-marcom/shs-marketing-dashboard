/**
 * SHS Marketing Dashboard — Ma Bút: checklist tiêu chí, lỗi cơ bản, chuẩn từng kênh, SEO và AI search
 * TT.Marcom SHS
 *
 * Thang đánh giá (anh Hiệp chốt 16/12/2026):
 *  - Không đạt (đỏ): CHỈ lỗi cơ bản: chính tả, typo, số liệu / ngày giờ sai hoặc sai định dạng, tên riêng sai.
 *  - Lưu ý (vàng): tuân thủ, thương hiệu, giọng văn, mục đích. Người duyệt cân nhắc, không tự động chặn.
 *  - Gợi ý (xanh): tối ưu theo kênh, SEO, AI search. Làm thì tốt hơn, không làm vẫn phát hành được.
 * Kết luận: có "Không đạt" → Không đạt; có "Lưu ý" → Đạt, có lưu ý; còn lại → Đạt.
 *
 * Chuẩn kênh dưới đây tổng hợp từ hướng dẫn công khai (Google Search Central, LinkedIn qua Buffer, YouTube SEO
 * của vidIQ, Facebook qua Buffer, Search Engine Land về tối ưu cho công cụ tìm kiếm AI) và kinh nghiệm chung.
 * Ghi chú nguồn: project-files/He thong AI/Ma_But_chuan_kenh_SEO_AI_search.md. Rà lại mỗi 6 tháng.
 */

var MB_LV = { NO: 'Không đạt', WARN: 'Lưu ý', TIP: 'Gợi ý', OK: 'Đạt', NA: 'Không áp dụng', TODO: 'Chưa rà' };
var MB_VERDICT = ['Đạt', 'Đạt, có lưu ý', 'Không đạt'];

/* Nhóm tiêu chí và mức tối đa khi không đạt. */
var MB_GROUPS = {
  'Cơ bản': MB_LV.NO,
  'Tuân thủ': MB_LV.WARN,
  'Thương hiệu & giọng văn': MB_LV.WARN,
  'Mục đích': MB_LV.WARN,
  'Kênh, SEO & AI search': MB_LV.TIP
};

/* Tiêu chí cố định. auto = bộ lọc tự kết luận "Đạt" khi không bắt được gì; claude = cần Claude mới kết luận. */
var MB_CK = [
  ['cb_chinh_ta', 'Cơ bản', 'Chính tả, lỗi gõ, lặp từ', 'claude'],
  ['cb_so_lieu', 'Cơ bản', 'Số liệu, ngày giờ khớp nhau và đúng định dạng Việt Nam (28,04%; 01/01/2027)', 'claude'],
  ['cb_ten_rieng', 'Cơ bản', 'Tên riêng đúng: sản phẩm (sMargin, sBond, SH Smart), tagline, tên đơn vị, tên và chức danh lãnh đạo', 'claude'],
  ['cb_dau_cau', 'Cơ bản', 'Dấu câu, khoảng trắng, ngoặc, viết hoa đầu câu', 'claude'],
  ['tt_tuyet_doi', 'Tuân thủ', 'Không dùng tính từ tuyệt đối khi thiếu nguồn (Thông tư 12/2026)', 'auto'],
  ['tt_khuyen_nghi', 'Tuân thủ', 'Không có ngôn ngữ khuyến nghị đầu tư', 'auto'],
  ['tt_loi_nhuan', 'Tuân thủ', 'Không cam kết, dự báo lợi nhuận; không phủ nhận rủi ro', 'auto'],
  ['tt_canh_bao', 'Tuân thủ', 'Có cảnh báo rủi ro khi nhắc margin; disclaimer khi nhắc trái phiếu doanh nghiệp riêng lẻ', 'auto'],
  ['tt_nguon', 'Tuân thủ', 'Số liệu, xếp hạng có nguồn và mốc thời gian; không đặt kết quả quá khứ như cam kết', 'claude'],
  ['tt_fomo', 'Tuân thủ', 'Không FOMO, giật gân, câu kéo tương tác', 'auto'],
  ['th_nen_tang', 'Thương hiệu & giọng văn', 'Đúng nền tảng SHS: tagline, SHSERS 6 giá trị, kiến trúc thương hiệu, không "SHSer"', 'auto'],
  ['th_giong', 'Thương hiệu & giọng văn', 'Giọng văn hợp kênh và đối tượng; điềm đạm, tận tâm, chuyên sâu', 'claude']
];

/* ------------------------------------------------------------------ */
/* Lỗi cơ bản bằng quy tắc: lặp từ, dấu câu, ngoặc, số, ngày          */
/* ------------------------------------------------------------------ */

/* Từ láy / lặp có nghĩa, không bắt. */
var MB_REDUP = ['từ', 'dần', 'ngày', 'người', 'nhà', 'đâu', 'ai', 'gì', 'năm', 'tháng', 'xa', 'mãi', 'lâu', 'đời', 'chầm', 'nhiều', 'ít', 'cao', 'thấp', 'đều', 'lần', 'đâu', 'nơi', 'khắp', 'bao', 'mỗi', 'ha', 'hi', 'he'];

function mbBasicHits_(text) {
  var raw = String(text || '').normalize('NFC'), out = [];
  var L = MB_L, up = 'A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ';
  var add = function (tu, ck, lv, van_de, de_xuat, n, trich) {
    out.push({ tu: tu, nhom: 'Cơ bản', muc_do: lv, van_de: van_de, de_xuat: de_xuat, so_lan: n || 1, trich: trich || tu, ck: ck });
  };
  // Lặp từ liền nhau: "của của"
  var re = new RegExp('(^|[^' + L + '])([' + L + ']{2,})\\s+\\2(?=$|[^' + L + '])', 'gi'), m, seen = {};
  while ((m = re.exec(raw.toLowerCase())) !== null) {
    var w = m[2];
    if (MB_REDUP.indexOf(w) >= 0 || /^\d+$/.test(w) || seen[w]) continue;
    seen[w] = 1;
    add(w + ' ' + w, 'cb_chinh_ta', MB_LV.NO, 'Lặp từ liền nhau', 'Bỏ một chữ "' + w + '"', 1, mbSnippet_(raw, m.index + m[1].length, w.length * 2 + 1));
  }
  // Khoảng trắng trước dấu câu: "SHS , ngày"
  var sp = raw.match(/[^\s]{1,12}\s+[,.;:!?](?=\s|$)/g);
  if (sp) add(sp[0].trim(), 'cb_dau_cau', MB_LV.NO, 'Có khoảng trắng trước dấu câu', 'Bỏ khoảng trắng trước dấu câu', sp.length, sp.slice(0, 3).join(' | '));
  // Thiếu khoảng trắng sau dấu phẩy, chấm phẩy giữa hai chữ: "SHS,ngày"
  var LL = L.replace('0-9', '');   // chữ, không gồm số (28,04 là số thập phân hợp lệ)
  var ns = raw.match(new RegExp('[' + LL + up + '][,;][' + LL + up + ']|[0-9][,;][' + LL + up + ']|[' + LL + up + '][,;][0-9]', 'g'));
  if (ns) add(ns[0], 'cb_dau_cau', MB_LV.NO, 'Thiếu khoảng trắng sau dấu phẩy / chấm phẩy', 'Thêm khoảng trắng sau dấu câu', ns.length, ns.slice(0, 3).join(' | '));
  // Đầu câu viết thường sau dấu chấm: ". và" (bỏ qua v.v., tên miền)
  var lc = raw.match(new RegExp('[' + L + up + ')"”][.!?]\\s+[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]', 'g'));
  if (lc) {
    lc = lc.filter(function (x) { return !/v\.v\.|tr\.|tp\.|q\.|p\./i.test(x); });
    if (lc.length) add(lc[0], 'cb_dau_cau', MB_LV.NO, 'Đầu câu chưa viết hoa', 'Viết hoa chữ đầu câu', lc.length, lc.slice(0, 3).join(' | '));
  }
  // Ngoặc, ngoặc kép không đóng
  var cnt = function (ch) { return raw.split(ch).length - 1; };
  if (cnt('(') !== cnt(')')) add('( )', 'cb_dau_cau', MB_LV.NO, 'Ngoặc đơn mở và đóng không khớp', 'Kiểm tra lại các cặp ngoặc');
  if (cnt('“') !== cnt('”') || cnt('"') % 2) add('" "', 'cb_dau_cau', MB_LV.NO, 'Ngoặc kép mở và đóng không khớp', 'Kiểm tra lại các cặp ngoặc kép');
  // Hai khoảng trắng liền nhau, dấu chấm than / hỏi lặp
  if (/[^\s] {2,}[^\s]/.test(raw)) add('2 khoảng trắng', 'cb_dau_cau', MB_LV.TIP, 'Có chỗ hai khoảng trắng liền nhau', 'Thay bằng một khoảng trắng', (raw.match(/[^\s] {2,}[^\s]/g) || []).length);
  var ex = raw.match(/[!?]{2,}/g);
  if (ex) add(ex[0], 'cb_dau_cau', MB_LV.TIP, 'Dấu chấm than / hỏi lặp lại', 'Dùng một dấu', ex.length);
  // Số: thập phân kiểu Anh, phân cách nghìn kiểu Anh
  var dec = raw.match(/\b\d{1,3}\.\d{1,2}\s?%/g);
  if (dec) add(dec[0], 'cb_so_lieu', MB_LV.NO, 'Số thập phân chưa theo chuẩn Việt Nam', 'Dùng dấu phẩy: ' + dec[0].replace('.', ','), dec.length, dec.slice(0, 3).join(', '));
  var th = raw.match(/\b\d{1,3}(,\d{3}){2,}\b/g);
  if (th) add(th[0], 'cb_so_lieu', MB_LV.NO, 'Phân cách hàng nghìn kiểu Anh', 'Dùng dấu chấm: ' + th[0].replace(/,/g, '.'), th.length, th.slice(0, 3).join(', '));
  // Ngày không tồn tại: 31/02, 15/13
  var dre = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g, d;
  while ((d = dre.exec(raw)) !== null) {
    var dd = +d[1], mm = +d[2], yy = d[3] ? +d[3] : 2028; // năm nhuận mặc định khi không ghi năm
    if (mm < 1 || mm > 12 || dd < 1) { add(d[0], 'cb_so_lieu', MB_LV.NO, 'Ngày tháng không hợp lệ', 'Kiểm tra lại ngày tháng'); break; }
    var dim = new Date(yy, mm, 0).getDate();
    if (dd > dim) { add(d[0], 'cb_so_lieu', MB_LV.NO, 'Ngày không tồn tại (tháng ' + mm + ' chỉ có ' + dim + ' ngày)', 'Kiểm tra lại ngày tháng'); break; }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Kênh: nhận diện, chuẩn viết, kiểm tra nhanh                         */
/* ------------------------------------------------------------------ */

var MB_CHANNELS = ['Fanpage Facebook', 'YouTube', 'TikTok', 'LinkedIn', 'Zalo OA', 'Website', 'Email khách hàng', 'Thông báo app SH Smart / SMS', 'Zalo TTNB', 'Nội bộ (Teams, Workplace)'];

/** Khóa kênh từ ô Kênh phát hành và loại nội dung. */
function mbChannelKey_(kind, channel) {
  var t = mbNorm_(channel);
  if (/youtube|\byt\b|shorts/.test(t)) return 'yt';
  if (/tiktok/.test(t)) return 'tiktok';
  if (/linkedin/.test(t)) return 'linkedin';
  if (/zalo oa|zalo official/.test(t)) return 'zalo';
  if (/zalo ttnb|zalo nội bộ|zalo nhóm/.test(t) || kind === 'Tin Zalo TTNB') return 'zalotn';
  if (/noti|thông báo app|push|\bsms\b|tin nhắn/.test(t) || kind === 'Noti gửi khách hàng') return 'noti';
  if (/nội bộ|ttnb|teams|workplace|cbnv/.test(t) || kind === 'Post truyền thông nội bộ') return 'noibo';
  if (/facebook|fanpage|\bfb\b|reel/.test(t)) return 'fb';
  if (/website|\bweb\b|seo|blog|shs\.com\.vn/.test(t)) return 'web';
  if (/báo|thông cáo|press|\bpr\b/.test(t)) return 'press';
  if (/email|e-mail|\bmail\b|thư/.test(t) || kind === 'Email gửi khách hàng') return 'email';
  if (/zalo/.test(t)) return 'zalo';
  if (!t && kind === 'Post mạng xã hội') return 'fb';
  return '';
}

/* Chuẩn viết từng kênh: ten, nguyen_tac (đưa cho Claude và hiện khi chỉ chạy bộ lọc). */
var MB_KENH = {
  fb: { ten: 'Fanpage Facebook', nguyen_tac: [
    'Người đọc là nhà đầu tư cá nhân, đang lướt nhanh: giải thích thuật ngữ bằng một vế ngắn, mỗi bài một ý.',
    'Dòng đầu viết hoa hết, dưới 100 ký tự, nói thẳng kết quả hoặc con số. Câu hỏi chỉ nên dùng cho video. Không mở bằng "SHS Research |", tên chương trình, lời chào hay khẩu hiệu.',
    'Độ dài theo nội dung: đủ ý thì dừng, mỗi đoạn 1–2 câu, ý chính nằm trong ba dòng đầu. Reel nên viết ngắn hơn bài ảnh vì người xem đang xem video.',
    'Có từ ba ảnh thật thì đăng album, ưu tiên hơn một ảnh thiết kế. Link chỉ là đường đi tiếp, đặt cuối bài. Reel dưới 90 giây.',
    'Một lời kêu gọi, nói rõ bấm vào được gì. Câu hỏi cuối bài phải là câu hỏi thật; không "like nếu", "share ngay", "tag bạn bè" (Facebook giảm hiển thị).',
    '2–4 hashtag ở cuối: một thương hiệu, một chương trình hoặc chủ đề. Hashtag để phân loại, không phải để tăng tiếp cận.',
    'Chữ trên ảnh tối đa khoảng 8 chữ, bổ sung chứ không chép lại dòng đầu. Trích video thì phải thêm phần giải thích của SHS, không đăng lại nguyên của người khác.'] },
  yt: { ten: 'YouTube', nguyen_tac: [
    'Phần lớn người xem chưa đăng ký kênh, đến từ tìm kiếm và đề xuất: viết cho người chưa biết chương trình.',
    'Tiêu đề: chủ đề đứng đầu, tên chương trình và ngày xuống cuối. Dưới 70 ký tự, Shorts dưới 50. Dùng câu người ta gõ để tìm hoặc một điều gây tò mò nhưng đúng với video. Không viết hoa cả câu, không "[LIVESTREAM]", không emoji đầu câu.',
    'Hai dòng đầu mô tả trả lời ngay câu hỏi ở tiêu đề, nêu ai nói và chức danh. Sau đó 2–4 ý chính, rồi mới tới link.',
    'Nội dung đã duyệt trên Facebook thì mô tả giữ nguyên ý, thứ tự và câu chữ, chỉ bỏ emoji, link Facebook và vế thừa; tiêu đề viết lại được nhưng chỉ dùng dữ kiện có trong caption.',
    'Video dài: thêm mốc chương bắt đầu từ 0:00, tên chương là câu hỏi hoặc ý chính.',
    '2–3 hashtag (YouTube chỉ hiện 3 cạnh tiêu đề). Ô thẻ từ khóa gần như không giúp xếp hạng, đừng tốn công.',
    'Ảnh bìa: mặt người nói rõ nét, nền tương phản, tối đa 5 chữ, không chép lại tiêu đề. Video ngang dùng ảnh 16:9, Shorts dùng ảnh 9:16.',
    'Một lời kêu gọi: xem tiếp video nào. Shorts dẫn sang bản đầy đủ.',
    'Shorts là video dọc hoặc vuông tối đa 3 phút. Best cut nên một ý, 45–90 giây, câu đầu nói luôn điều người xem muốn biết.'] },
  tiktok: { ten: 'TikTok', nguyen_tac: [
    'Móc câu trong 1–2 giây đầu bằng câu hỏi hoặc con số cụ thể.',
    'Phụ đề trên màn hình vì đa số xem không bật tiếng; một ý mỗi video.',
    'Mô tả ngắn có từ khóa người dùng hay tìm; 3–5 hashtag liên quan.'] },
  linkedin: { ten: 'LinkedIn', nguyen_tac: [
    'Hơn nửa người đọc làm tài chính, ngân hàng, đầu tư: họ biết thuật ngữ, cần góc nhìn và bằng chứng, không cần quảng cáo.',
    'Bài đáng đăng: thương vụ hoặc hợp tác có con số, chuyên gia và lãnh đạo SHS nói một ý có tên có chức danh, phân tích có luận điểm. Lời chúc, tường thuật hội thảo chung chung, khuyến mãi thì bỏ hoặc viết lại quanh một phát hiện.',
    'Dòng đầu viết hoa hết, dưới 90 ký tự, là kết luận, con số hoặc câu hỏi trong nghề. Không gọi tên chủ đề.',
    'Nội dung đã duyệt trên Facebook thì giữ nguyên ý, thứ tự và câu chữ, chỉ bỏ emoji, khối địa chỉ, link và vế thừa; không thêm câu mở, câu kết hay lời bình (anh Hiệp 30/12/2026).',
    'Bài viết riêng cho LinkedIn: 800–1.500 ký tự, đoạn 1–3 câu, hết ý thì dừng.',
    'Bài có người nói thì nêu tên và chức danh ngay trong ba câu đầu.',
    'Ưu tiên 3–6 ảnh thật có người, hoặc PDF 5–8 trang mỗi trang một biểu đồ, hơn một ảnh thiết kế đơn.',
    'Kết bằng câu hỏi trong nghề nếu có thật; không xin like, xin bình luận. Link chỉ khi người đọc cần tài liệu gốc, một link ở cuối.',
    '3–4 hashtag: một thương hiệu, còn lại đúng chủ đề.'] },
  zalo: { ten: 'Zalo OA', nguyen_tac: [
    'Tiêu đề tin ngắn, nói rõ người nhận được gì; nội dung chính đọc hết trên một màn hình điện thoại.',
    'Một nút hoặc một lời kêu gọi chính; link đích mở tốt trên điện thoại.',
    'Không gửi dồn dập; giọng thân thiện nhưng vẫn chuẩn tuân thủ như kênh khác.'] },
  web: { ten: 'Website / bài SEO', nguyen_tac: [
    'Viết cho người đọc trước: thông tin gốc, phân tích riêng của SHS, không chép lại nguồn khác (Google ưu tiên nội dung hữu ích, đáng tin).',
    'Tiêu đề mô tả đúng nội dung, không giật gân, khoảng 30–65 ký tự, có từ khóa chính; từ khóa xuất hiện trong đoạn đầu.',
    'Có sapo tóm tắt, tiêu đề phụ dạng câu hỏi, đoạn ngắn, bảng hoặc danh sách khi so sánh.',
    'Ghi rõ người viết hoặc đơn vị (SHS Research, TT.Marcom), ngày đăng, ngày cập nhật và nguồn số liệu: đây là tín hiệu tin cậy, quan trọng với nội dung tài chính.'] },
  press: { ten: 'Báo chí / thông cáo', nguyen_tac: [
    'Tiêu đề là tin, không phải khẩu hiệu; sapo trả lời ai, làm gì, khi nào, ở đâu, vì sao trong 2–3 câu.',
    'Có dữ kiện, số liệu kèm nguồn và trích lời lãnh đạo đã xác nhận; không giống quảng cáo.',
    'Cuối bài có đoạn giới thiệu SHS và đầu mối liên hệ báo chí.',
    'Tên đầy đủ lần đầu: Công ty CP Chứng khoán Sài Gòn – Hà Nội (SHS).'] },
  email: { ten: 'Email khách hàng', nguyen_tac: [
    'Tiêu đề email dưới 60 ký tự, nói rõ lợi ích hoặc việc cần làm; dòng xem trước bổ sung chứ không lặp tiêu đề.',
    'Một mục đích, một lời kêu gọi chính; thông tin quan trọng nằm trên màn hình đầu.',
    'Có chữ ký, hotline 1900 638 588, website; không chứa link rút gọn lạ dễ bị coi là lừa đảo.'] },
  noti: { ten: 'Thông báo gửi khách hàng (app, SMS)', nguyen_tac: [
    'Đọc được trong một lần lướt trên màn hình khóa: tiêu đề ngắn, nội dung một hai câu, ý chính nằm đầu câu.',
    'Một thông điệp, một việc khách cần làm; nói rõ bấm vào sẽ mở tới đâu.',
    'Có tên SHS; không dùng link rút gọn lạ; ưu đãi có điều kiện thì ghi "áp dụng điều kiện" và dẫn tới thể lệ.'] },
  zalotn: { ten: 'Tin Zalo TTNB', nguyen_tac: [
    'Chữ thường, không định dạng phức tạp: link dán trực tiếp (không dạng [chữ](link)), gạch đầu dòng một cấp, tiêu đề mục in đậm bằng dấu *.',
    'Nói ngay CBNV cần biết gì, cần làm gì, hạn khi nào; ấm, gắn kết, không hô hào rỗng.',
    'Gọn trong một màn hình điện thoại; chi tiết dài thì dẫn link.'] },
  noibo: { ten: 'Truyền thông nội bộ', nguyen_tac: [
    'Ấm, gắn kết, nói rõ CBNV cần biết gì và làm gì; tránh hô hào rỗng.',
    'Gắn với giá trị SHSERS bằng câu chuyện thật của người SHS khi phù hợp.'] }
};

/* Nguyên tắc AI search, áp dụng cho Website, Báo chí, YouTube (nơi công cụ AI hay trích dẫn). */
var MB_AI_SEARCH = [
  'Trả lời trực tiếp ngay đầu bài (1–3 câu tóm tắt), sau đó mới diễn giải.',
  'Viết các ý tự đứng được: mỗi đoạn một ý, có chủ ngữ rõ (nêu "SHS" thay vì "chúng tôi" ở câu quan trọng), dễ trích nguyên câu.',
  'Số liệu kèm nguồn gốc và mốc thời gian; định nghĩa thuật ngữ ngắn ở lần đầu xuất hiện.',
  'Tiêu đề phụ dạng câu hỏi người đọc hay hỏi, có phần hỏi đáp ngắn ở cuối nếu phù hợp.',
  'Ghi rõ tác giả, đơn vị, ngày cập nhật; cập nhật khi thông tin thay đổi chứ không chỉ đổi ngày.'
];

/** Dòng đầu mở bằng tên chương trình, nhãn hoặc khuôn gọi tên chủ đề. */
function mbMoDauKem_(d) { return /^[^A-Za-zÀ-ỹ0-9]*(\[|\(?livestream|market navigator|stock story|shs research|điểm tin|cập nhật|bức tranh|toàn cảnh|góc nhìn từ|những điều cần biết)/i.test(String(d || '')) || /bức tranh .* qua góc nhìn/i.test(d); }
/** Số tiếng của phần chữ, không tính link và hashtag. */
function mbSoTieng_(t) { return (String(t).replace(/https?:\/\/\S+|#\S+/g, ' ').match(/[A-Za-zÀ-ỹ0-9][^\s]*/g) || []).length; }
function mbFirstLine_(text) { var l = String(text).split(/\n/).filter(function (x) { return x.trim(); }); return l.length ? l[0].trim() : ''; }

/** Kiểm tra nhanh theo kênh, SEO, AI search. Trả về [{tieu_chi, ok, ghi_chu}] (không đạt = Gợi ý). */
function mbChannelChecks_(text, key, kw) {
  var raw = String(text || ''), t = mbNorm_(raw), f = mbhFeat_(raw), first = mbFirstLine_(raw), out = [];
  var add = function (ok, tc, note) { out.push({ ok: !!ok, tieu_chi: tc, ghi_chu: ok ? '' : note }); };
  var k = mbNorm_(kw).trim();
  var head = t.slice(0, 600);
  var bait = /(like nếu|like và share|share ngay|chia sẻ ngay|tag (ngay )?\d* ?(người )?bạn|bình luận "|comment "|thả tim nếu)/.test(t);
  if (key === 'fb') {
    add(first.length <= 100, 'Dòng mở đầu ngắn, nêu ý chính (≤ 100 ký tự)', 'Dòng đầu ' + first.length + ' ký tự: tách ý chính thành câu mở ngắn');
    add(!mbMoDauKem_(first), 'Dòng đầu nói ý chính, không phải tên chương trình', 'Đưa ý chính lên đầu, tên chương trình và ngày xuống sau');
    add(mbSoTieng_(raw) <= 400, 'Caption không quá dài (≤ 400 tiếng)', 'Đang khoảng ' + mbSoTieng_(raw) + ' tiếng: chuyển bớt phần giải thích sang album ảnh hoặc video');
    add(f.tags <= 4, 'Không quá 4 hashtag', 'Đang có ' + f.tags + ' hashtag: giữ 2–4 hashtag đúng chủ đề');
    add(!bait, 'Không có câu kéo tương tác (like nếu, share ngay, tag bạn bè)', 'Thay bằng một câu hỏi thật để mời bình luận');
    add(!/https?:\/\//.test(raw) || f.len < 200, 'Link không chiếm vai trò chính', 'Bài chèn link thường ít hiển thị: cân nhắc để link ở bình luận đầu hoặc dùng ảnh có QR');
  } else if (key === 'yt') {
    add(first.length <= 70, 'Tiêu đề (dòng đầu) dưới 70 ký tự', 'Tiêu đề ' + first.length + ' ký tự sẽ bị cắt trên kết quả tìm kiếm');
    add(!mbMoDauKem_(first), 'Tiêu đề mở bằng chủ đề, tên chương trình xuống cuối', 'Đổi thành: chủ đề trước, tên chương trình và ngày sau');
    add(first.length < 12 || first !== first.toUpperCase(), 'Tiêu đề không viết hoa cả câu', 'YouTube khuyên hạn chế viết hoa cả câu');
    if (k) add(mbNorm_(first).indexOf(k) >= 0, 'Từ khóa chính có trong tiêu đề', 'Đưa "' + kw + '" vào tiêu đề một lần, tự nhiên');
    if (k) add(head.indexOf(k) >= 0, 'Từ khóa chính có ở đầu mô tả', 'Nhắc "' + kw + '" trong câu đầu mô tả');
    add(/\b0:00\b/.test(raw) || f.len < 600, 'Có mốc chương (0:00 …) cho video dài', 'Thêm mốc chương bắt đầu từ 0:00');
    add(f.tags >= 1 && f.tags <= 3, '2–3 hashtag ở mô tả', f.tags ? 'Đang có ' + f.tags + ' hashtag: giữ 2–3' : 'Thêm 2–3 hashtag (một rộng, một ngách)');
  } else if (key === 'linkedin') {
    add(first.length <= 90, 'Dòng mở đầu là điểm đáng chú ý nhất (≤ 90 ký tự)', 'Rút gọn dòng đầu thành một kết luận hoặc con số');
    add(!mbMoDauKem_(first), 'Dòng đầu nói luận điểm, không gọi tên chủ đề', 'Đổi thành câu nói ra kết luận hoặc con số');
    add(f.len >= 500 && f.len <= 2000, 'Độ dài vừa đủ một luận điểm (khoảng 800–1.500 ký tự)', 'Bài ' + f.len + ' ký tự');
    add(/(ông|bà|chuyên gia|giám đốc|chủ tịch|trưởng)\s/.test(t), 'Có người nói với tên và chức danh', 'Bài gắn với một người có tên đáng tin hơn');
    add(f.tags >= 1 && f.tags <= 4, '3–4 hashtag đúng chủ đề', 'Đang có ' + f.tags + ' hashtag');
    add((raw.replace(/https?:\/\/(www\.)?shs\.com\.vn\/?(?=\s|$)/g, '').match(/https?:\/\//g) || []).length <= 1, 'Tối đa một link, ở cuối bài', 'Giữ một link tới tài liệu gốc, bỏ các link còn lại');
    add(!bait, 'Không xin like, xin bình luận', 'Bỏ câu xin tương tác');
  } else if (key === 'tiktok') {
    add(first.length <= 80, 'Câu móc đầu ngắn (đọc trong 1–2 giây)', 'Rút câu đầu dưới 80 ký tự');
    add(f.tags <= 5, 'Tối đa 5 hashtag', 'Đang có ' + f.tags + ' hashtag');
  } else if (key === 'zalo') {
    add(f.len <= 1200, 'Đọc hết trên một màn hình điện thoại', 'Bài ' + f.len + ' ký tự: rút gọn hoặc dẫn link xem chi tiết');
    add(f.ctaKinds <= 1, 'Một lời kêu gọi chính', 'Đang có ' + f.ctaKinds + ' lời kêu gọi khác nhau');
  } else if (key === 'noti') {
    add(f.len <= 250, 'Ngắn, đọc hết trong một lần lướt (đề xuất ≤ 250 ký tự)', 'Thông báo ' + f.len + ' ký tự: rút còn một hai câu');
    add(f.ctaKinds <= 1, 'Một việc khách cần làm', 'Đang có ' + f.ctaKinds + ' lời kêu gọi khác nhau');
    add(!/bit\.ly|tinyurl|cutt\.ly|rb\.gy/.test(t), 'Không dùng link rút gọn lạ', 'Dùng link tên miền SHS để khách tin tưởng');
  } else if (key === 'zalotn') {
    add(!/\[[^\]]+\]\(https?:/.test(raw), 'Link dán trực tiếp, không dạng [chữ](link)', 'Zalo không hiện được link dạng này: dán thẳng địa chỉ');
    add(!/^\s{2,}[-•*]/m.test(raw), 'Gạch đầu dòng một cấp', 'Bỏ gạch đầu dòng thụt cấp hai');
    add(f.len <= 1200, 'Gọn trong một màn hình điện thoại', 'Tin ' + f.len + ' ký tự: rút gọn hoặc dẫn link');
  } else if (key === 'email') {
    var subj = /^(tiêu đề|subject)\s*:/i.test(first) ? first.replace(/^(tiêu đề|subject)\s*:\s*/i, '') : '';
    if (subj) add(subj.length <= 60, 'Tiêu đề email dưới 60 ký tự', 'Tiêu đề ' + subj.length + ' ký tự');
    add(f.ctaKinds <= 1, 'Một lời kêu gọi chính', 'Đang có ' + f.ctaKinds + ' lời kêu gọi khác nhau');
    add(/1900\s?638\s?588|shs\.com\.vn|hotline/.test(t), 'Có hotline hoặc website để khách kiểm chứng', 'Thêm hotline 1900 638 588 và website shs.com.vn');
    add(!/bit\.ly|tinyurl|cutt\.ly|rb\.gy/.test(t), 'Không dùng link rút gọn lạ', 'Dùng link tên miền SHS để khách tin tưởng');
  } else if (key === 'web' || key === 'press') {
    if (key === 'web') add(first.length >= 30 && first.length <= 65, 'Tiêu đề 30–65 ký tự, mô tả đúng nội dung', 'Tiêu đề ' + first.length + ' ký tự');
    else add(first.length <= 110, 'Tiêu đề là tin, gọn (≤ 110 ký tự)', 'Tiêu đề ' + first.length + ' ký tự: rút gọn');
    if (k) add(mbNorm_(first).indexOf(k) >= 0, 'Từ khóa chính có trong tiêu đề', 'Đưa "' + kw + '" vào tiêu đề');
    if (k) add(head.indexOf(k) >= 0, 'Từ khóa chính có trong đoạn đầu', 'Nhắc "' + kw + '" trong 100 chữ đầu');
    var paras = raw.split(/\n+/).filter(function (x) { return x.trim(); });
    var longP = paras.filter(function (p) { return p.length > 700; }).length;
    add(!longP, 'Đoạn văn ngắn, dễ đọc lướt', longP + ' đoạn dài hơn 700 ký tự: tách đoạn');
    if (f.len > 1500) add(paras.filter(function (p) { return p.length < 90 && !/[.!…]$/.test(p.trim()); }).length >= 3, 'Có tiêu đề phụ chia ý', 'Thêm tiêu đề phụ, nên dạng câu hỏi người đọc hay hỏi');
    if (key === 'press') {
      add(/(cho biết|chia sẻ|nhấn mạnh|khẳng định|nhận định|phát biểu)/.test(t) && /["“]/.test(raw), 'Có trích lời người phát ngôn', 'Thêm trích lời lãnh đạo đã xác nhận');
      add(/về shs|giới thiệu về|liên hệ báo chí|đầu mối liên hệ/.test(t), 'Có đoạn giới thiệu SHS / đầu mối liên hệ', 'Thêm đoạn "Về SHS" và đầu mối liên hệ ở cuối');
    }
    // AI search
    add(/(chứng khoán sài gòn\s*[–-]\s*hà nội)/.test(t), 'AI search: có tên đầy đủ "Chứng khoán Sài Gòn – Hà Nội (SHS)"', 'Ghi tên đầy đủ ở lần đầu để công cụ AI nhận đúng thực thể');
    add(/(theo |nguồn|số liệu (của|từ)|tính đến|cập nhật)/.test(t), 'AI search: số liệu có nguồn, mốc thời gian', 'Thêm "theo …", "tính đến ngày …" cạnh số liệu');
    add(paras.length && paras[1] && paras[1].length <= 400 || paras.length < 3, 'AI search: đoạn đầu tóm tắt ngắn, trả lời thẳng', 'Thêm 1–3 câu tóm tắt ngay sau tiêu đề');
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Dựng checklist                                                      */
/* ------------------------------------------------------------------ */

function mbWorse_(a, b) {
  var r = {}; r[MB_LV.NO] = 4; r[MB_LV.WARN] = 3; r[MB_LV.TIP] = 2; r[MB_LV.TODO] = 1; r[MB_LV.OK] = 0; r[MB_LV.NA] = -1;
  return (r[a] || 0) >= (r[b] || 0) ? a : b;
}

/** Checklist từ bộ lọc: [{id, nhom, tieu_chi, trang_thai, ghi_chu, nguon}] */
function mbRuleChecklist_(hits, purposeChecks, chChecks, hasAi, aiName) {
  var list = MB_CK.map(function (c) {
    var hs = hits.filter(function (h) { return h.ck === c[0]; });
    var st = c[3] === 'auto' ? MB_LV.OK : (hasAi ? MB_LV.OK : MB_LV.TODO), note = '';
    if (hs.length) {
      st = MB_LV.OK;
      hs.forEach(function (h) { st = mbWorse_(h.muc_do, st); });
      note = hs.map(function (h) { return '"' + h.tu + '": ' + h.van_de; }).slice(0, 3).join('; ');
    } else if (st === MB_LV.TODO) note = 'Bộ lọc chỉ bắt được một phần; chạy rà đủ với ' + (aiName || 'AI') + ' để kết luận.';
    return { id: c[0], nhom: c[1], tieu_chi: c[2], trang_thai: st, ghi_chu: note, nguon: hs.length ? 'Bộ lọc' : '' };
  });
  (purposeChecks || []).forEach(function (p, i) {
    var lenItem = /độ dài|dòng mở đầu|nền tảng SHS/i.test(p.tieu_chi);   // tiêu chí mềm: chỉ là Gợi ý
    list.push({ id: 'md_' + (i + 1), nhom: 'Mục đích', tieu_chi: p.tieu_chi, trang_thai: p.ok ? MB_LV.OK : (lenItem ? MB_LV.TIP : MB_LV.WARN), ghi_chu: p.ghi_chu, nguon: 'Bộ lọc' });
  });
  (chChecks || []).forEach(function (p, i) {
    list.push({ id: 'kn_' + (i + 1), nhom: 'Kênh, SEO & AI search', tieu_chi: p.tieu_chi, trang_thai: p.ok ? MB_LV.OK : MB_LV.TIP, ghi_chu: p.ghi_chu, nguon: 'Bộ lọc' });
  });
  return list;
}

/** Ghép kết quả Claude vào checklist; giữ đúng trần mức của từng nhóm. */
function mbMergeChecklist_(list, aiList, aiName) {
  var by = {};
  (aiList || []).forEach(function (x) { if (x && x.id) by[x.id] = x; });
  return list.map(function (c) {
    var a = by[c.id];
    var o = { id: c.id, nhom: c.nhom, tieu_chi: c.tieu_chi, trang_thai: c.trang_thai, ghi_chu: c.ghi_chu, nguon: c.nguon };
    if (a && a.trang_thai) {
      o.trang_thai = a.trang_thai; o.ghi_chu = a.ghi_chu || ''; o.nguon = aiName || 'AI';
    } else if (aiList) {
      // AI chỉ trả các tiêu chí chưa đạt (cho nhanh): tiêu chí không có trong danh sách là Đạt.
      o.trang_thai = MB_LV.OK; o.ghi_chu = ''; o.nguon = aiName || 'AI';
      if (c.nguon === 'Bộ lọc' && c.trang_thai === MB_LV.NO && c.nhom === 'Cơ bản') { o.trang_thai = MB_LV.NO; o.ghi_chu = c.ghi_chu; o.nguon = 'Bộ lọc'; }
      // Lỗi cơ bản bộ lọc đã bắt chắc chắn (lặp từ, số, ngày) thì Claude không được hạ
      if (c.nguon === 'Bộ lọc' && c.trang_thai === MB_LV.NO && c.nhom === 'Cơ bản' && a.trang_thai === MB_LV.OK) { o.trang_thai = MB_LV.NO; o.ghi_chu = c.ghi_chu; o.nguon = 'Bộ lọc'; }
    }
    o.trang_thai = mbCap_(o.nhom, o.trang_thai);
    return o;
  });
}

/* Trần mức theo nhóm: chỉ nhóm Cơ bản được "Không đạt"; nhóm Kênh tối đa "Gợi ý". */
function mbCap_(nhom, st) {
  var cap = MB_GROUPS[nhom] || MB_LV.WARN;
  if (st === MB_LV.NO && cap !== MB_LV.NO) return cap;
  if (st === MB_LV.WARN && cap === MB_LV.TIP) return MB_LV.TIP;
  return st;
}

function mbVerdict_(list, findings) {
  var all = list.map(function (c) { return c.trang_thai; }).concat((findings || []).map(function (f) { return f.muc_do; }));
  if (all.indexOf(MB_LV.NO) >= 0) return MB_VERDICT[2];
  if (all.indexOf(MB_LV.WARN) >= 0) return MB_VERDICT[1];
  return MB_VERDICT[0];
}

/** Gợi ý nâng cao khi chưa có Claude: nguyên tắc chuẩn của kênh (+ AI search). */
function mbStaticAdvanced_(key) {
  var out = [];
  var k = MB_KENH[key];
  if (k) k.nguyen_tac.forEach(function (x) { out.push({ nhom: 'Theo kênh: ' + k.ten, goi_y: x, vi_du: '' }); });
  if (key === 'web' || key === 'press' || key === 'yt') MB_AI_SEARCH.slice(0, 3).forEach(function (x) { out.push({ nhom: 'AI search', goi_y: x, vi_du: '' }); });
  return out;
}

/** Khối chuẩn kênh đưa cho Claude. */
function mbChannelPrompt_(key) {
  var k = MB_KENH[key], L = [];
  if (k) { L.push('Chuẩn viết kênh ' + k.ten + ':'); k.nguyen_tac.forEach(function (x) { L.push('- ' + x); }); }
  else L.push('Kênh chưa xác định: góp ý theo chuẩn chung, không áp chuẩn riêng của kênh nào.');
  if (key === 'web' || key === 'press' || key === 'yt') { L.push('Nguyên tắc AI search:'); MB_AI_SEARCH.forEach(function (x) { L.push('- ' + x); }); }
  return L.join('\n');
}
