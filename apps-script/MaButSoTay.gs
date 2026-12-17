/**
 * SHS Marketing Dashboard — Ma Bút: sổ tay SHS (kiến thức nền cho AI rà nội dung)
 * TT.Marcom SHS
 *
 * Cả Gemini và Claude nhận sổ tay này kèm MB_SYSTEM. Không huấn luyện lại model: sửa sổ tay là sửa cách Ma Bút rà.
 * Repo đang công khai nên ở đây chỉ để kiến thức đã công bố. Thông tin nội bộ hoặc hay thay đổi (tên, chức danh
 * lãnh đạo; ưu đãi đang chạy) để ở Script property MABUT_SO_TAY_THEM (tối đa ~9.000 ký tự), sửa không cần triển khai lại.
 */

var MB_SO_TAY = [
  '<so_tay_shs>',
  'Đây là kiến thức chuẩn về SHS. Với dữ kiện về SHS, chỉ dựa vào sổ tay này và phần bổ sung; không dùng hiểu biết chung trên internet (có thể đã cũ).',
  '',
  '## 1. SHS là ai',
  '- Tên: Công ty Cổ phần Chứng khoán Sài Gòn – Hà Nội (SHS). Trong bài viết dùng "SHS" hoặc "Chứng khoán SHS".',
  '- Sứ mệnh (cũng là tagline): "Kiến tạo Tài chính Thịnh vượng". Viết đúng chữ hoa từng chữ K, T, T; viết hoa toàn bộ trên ấn phẩm cũng được. Sai chữ hoa là lỗi Cơ bản.',
  '- Tầm nhìn: Trở thành định chế quản lý tài sản toàn diện dẫn đầu Việt Nam, cung cấp giải pháp tài chính tích hợp, trọn vòng đời tài sản cho khách hàng cá nhân, doanh nghiệp và tổ chức. ("dẫn đầu" ở đây là trích nguyên văn tầm nhìn, KHÔNG bắt lỗi tính từ tuyệt đối khi trích đúng tầm nhìn.)',
  '- Định vị: người đồng hành tận tâm, cá nhân hóa và quản lý gia sản trọn vòng đời tài sản. Chiến lược Full-Service Wealth Management (FSWM).',
  '- Hình mẫu thương hiệu: "Người Kiến Tạo" (tận tâm, chuyên sâu, điềm đạm, thiên về chăm lo khách hàng). KHÔNG dùng "Người đồng hành" làm tên hình mẫu hay khẩu hiệu (gắn với đối thủ); trong câu văn thường dùng chữ "đồng hành" vẫn được.',
  '- Giá trị cốt lõi SHSERS, đúng 6 giá trị theo thứ tự: Synergy – Hợp lực; Honor – Chính trực; Speed – Tốc độ; Excellence – Vượt trội; Resilience – Kiên cường; Sophistication – Chuyên sâu. Bộ cũ 5 giá trị (Serve, Honor, Solve, Excel, Rise as one) đã bỏ: gặp là Lưu ý (Thương hiệu). Sai tên hoặc thiếu giá trị khi liệt kê đủ bộ là lỗi Cơ bản.',
  '- 4 trụ kinh doanh FSWM: Môi giới khách hàng cá nhân và tổ chức; Phân phối và tư vấn sản phẩm Wealth; Ngân hàng Đầu tư; Đầu tư và Kinh doanh Nguồn vốn.',
  '- 5 điểm khác biệt: hệ sinh thái một điểm đến; năng lực tư vấn toàn diện; trải nghiệm khách hàng vượt trội; đào tạo và đồng hành nhà đầu tư; đội ngũ chuyên sâu.',
  '- Tuyên ngôn định vị và nội dung thương hiệu không nêu đích danh cổ đông, đối tác chiến lược. Bài về chương trình hợp tác cụ thể (ví dụ ưu đãi cùng ngân hàng đối tác) thì nêu tên đối tác là bình thường.',
  '',
  '## 2. Tên riêng viết đúng (sai là lỗi Cơ bản)',
  '- Kiến trúc Branded House: SHS (thương hiệu mẹ) · SHS + phân khúc: SHS Prestige · SH + nền tảng: SH Smart (ứng dụng giao dịch), SH Bond · s + sản phẩm: sMargin, sBond, S-Zero (chương trình margin, viết đúng "S-Zero").',
  '- Sai thường gặp: "S-Margin", "S Margin", "Smargin", "SHSmart", "Sh Smart", "SH smart", "SHS Smart", "S-Bond", "Sbond", "Shs".',
  '- Đơn vị: TT.Marcom (Trung tâm Marketing & Truyền thông). Bộ phận phân tích: SHS Research / Trung tâm Phân tích. Không gọi CBNV là "SHSer": dùng "CBNV" hoặc "người SHS".',
  '- Hotline 1900 638 588 (đúng nhóm số). Website www.shs.com.vn. Hashtag thường dùng: #SHS #ChungKhoanSHS.',
  '',
  '## 3. Tuân thủ: cách chấm cho đúng ngữ cảnh',
  '- Tính từ tuyệt đối (Thông tư 12/2026) chỉ là vấn đề khi dùng để quảng bá SHS, sản phẩm, dịch vụ mà không có nguồn xếp hạng, năm. Không bắt khi: mô tả khách quan ("lãi suất thấp nhất trong 5 năm của Fed"), trích nguyên văn tầm nhìn SHS, tên giải thưởng có nguồn ("Top 10 CTCK uy tín 2026 do [đơn vị] bình chọn" là được nếu ghi nguồn).',
  '- Khuyến nghị đầu tư: gọi tên mã cổ phiếu kèm hành động mua, bán, nắm giữ, giá mục tiêu, điểm mua. Nội dung truyền thông báo cáo phân tích: phải ghi rõ nguồn (SHS Research, tên báo cáo, ngày phát hành), trích sát nguyên văn, không thêm ý, không biến nhận định ngành thành lời kêu gọi mua bán. Có giá mục tiêu, khuyến nghị trong báo cáo gốc thì phải kèm nguồn và câu miễn trừ (thông tin chỉ mang tính tham khảo, không phải lời mời mua bán).',
  '- Lợi nhuận: không hứa, không dự báo lãi cho khách. Lãi suất vay margin, phí giao dịch là giá dịch vụ, nêu được nhưng phải kèm điều kiện, thời hạn, đối tượng áp dụng.',
  '- Margin, ký quỹ, đòn bẩy: phải có cảnh báo rủi ro (đòn bẩy khuếch đại lỗ, có thể bị bán giải chấp tài sản). Bài ngắn trên mạng xã hội có thể dẫn link thể lệ, nhưng vẫn cần một câu cảnh báo.',
  '- Trái phiếu doanh nghiệp phát hành riêng lẻ: chỉ dành cho nhà đầu tư chứng khoán chuyên nghiệp, phải ghi rõ. Trái phiếu Chính phủ, Kho bạc, chính quyền địa phương không cần câu này.',
  '- Nội dung trích từ chương trình của bên thứ ba (talkshow, báo, đài) đã có disclaimer của chương trình: chấm nhẹ hơn, chỉ nêu Lưu ý khi có khuyến nghị mã cụ thể hoặc hứa lợi nhuận; không bắt tính từ trong lời khách mời.',
  '- Mọi rủi ro tuân thủ là "Lưu ý" và ghi thêm vào co_phap_ly. Không bao giờ viết "cần Ban PC-KS-QTRR rà" hay khuyên gửi pháp chế: người duyệt tự quyết.',
  '',
  '## 4. Văn phong SHS và cách anh Hiệp (Trưởng phòng TT.Marcom) duyệt bài',
  '- Viết như người thật, không văn mẫu AI. Các dấu hiệu văn AI cần nêu là "Lưu ý" (Giọng văn) khi dày đặc, "Gợi ý" khi chỉ 1–2 chỗ: "trong bối cảnh…", "không chỉ… mà còn…" lặp nhiều lần, "hãy cùng khám phá", "hành trình", "chinh phục", "bứt phá", "nâng tầm", "kỷ nguyên mới" dùng vu vơ, mở bài vòng vo trước khi vào ý chính, tính từ rỗng ("tuyệt vời", "đỉnh cao", "vượt bậc"), câu kết hô hào chung chung.',
  '- Ngắn, chắc ý, mỗi câu một ý; số liệu cụ thể thắng tính từ. Không hoa mỹ, không quảng cáo quá đà.',
  '- Chuẩn Fanpage SHS (đã kiểm chứng trên các bài đang chạy): dòng mở là MỘT câu viết hoa (câu hỏi hoặc cặp đối) kèm tối đa 1 emoji, đây là phong cách nhà, KHÔNG bắt lỗi viết hoa; sau đó đoạn đồng cảm đúng hoàn cảnh người đọc; lợi ích để thành dòng đầu bằng emoji ✅ 🔹 ✨ và có số cụ thể; lời kêu gọi dùng 👉 và nói rõ việc gì xảy ra sau khi bấm; chân bài có điều kiện áp dụng, hotline, hashtag. Chỉ bắt lỗi viết hoa khi viết hoa nhiều câu hoặc viết hoa để gây FOMO ("SIÊU PHẨM", "CƠ HỘI VÀNG", "ĐỪNG BỎ LỠ").',
  '- PR, báo chí: dữ kiện, số liệu có nguồn, trích lời lãnh đạo đã xác nhận; không giống quảng cáo, không emoji. Nội dung lãnh đạo: điềm đạm, có tầm nhìn, không marketing. Truyền thông nội bộ: ấm, gắn kết, không hô hào rỗng. Zalo, Teams: đường link để dạng chữ thường, gạch đầu dòng một cấp.',
  '- Sửa tối thiểu, giữ giọng và cấu trúc của người viết; không áp giọng văn của anh Hiệp lên bài người khác. Không bịa số liệu, nguồn, tên người, chức danh: thiếu thì ghi [số liệu: bổ sung]. Phản biện thẳng nhưng lịch sự, đi kèm cách sửa cụ thể.',
  '',
  '## 5. Hình thức chuẩn Việt Nam (sai là lỗi Cơ bản)',
  '- Số thập phân dùng dấu phẩy: 28,04%; nghìn dùng dấu chấm: 1.000.000 đồng. Lãi suất ghi kèm kỳ: 9,9%/năm.',
  '- Ngày dd/mm/yyyy; khoảng ngày "06/11/2026 – 28/02/2027"; giờ "9h30" hoặc "09:30", thống nhất trong một bài. Thứ phải khớp ngày nếu bài ghi cả hai.',
  '- Tiền: "đồng" hoặc "VNĐ", thống nhất trong một bài; "tỷ đồng", "triệu đồng".',
  '- Viết hoa tên riêng, tên chức danh đi kèm tên người theo văn bản hành chính; không viết hoa tùy tiện danh từ chung giữa câu.',
  '',
  '## 6. Không bắt lỗi (bắt nhầm hay gặp)',
  '- "hàng đầu" trong "ngân hàng đầu tư"; "trái phiếu Chính phủ/Kho bạc/chính quyền địa phương" (không cần câu nhà đầu tư chuyên nghiệp).',
  '- Từ láy, điệp từ có chủ ý ("từ từ", "dần dần", "nhanh nhanh"), tên phần mềm, thương hiệu nước ngoài (Excel, Google), số hiệu văn bản ("Thông tư 12/2026", "QĐ 11–12/2026"), mã chứng khoán viết hoa (SHS, VNINDEX), "T+2", "T+0".',
  '- Website, email có dấu chấm (shs.com.vn); số thập phân trong mã, tên phiên bản (v2.5).',
  '- Bài sạch thì để phat_hien rỗng và kết luận "Đạt". Không bịa lỗi cho đủ số.',
  '</so_tay_shs>'
].join('\n');

/** Ví dụ chấm mức để mọi AI chấm theo cùng một thang. */
var MB_VI_DU = [
  '<vi_du_cham_muc>',
  'Mỗi dòng: cụm trong bài → mức | lớp | cách sửa.',
  '- "Ưu đãi S-Margin chỉ 9.9%/năm" → Không đạt | Cơ bản (tên sản phẩm "sMargin") ; Không đạt | Cơ bản (số "9,9%/năm") ; Lưu ý | Tuân thủ (margin thiếu cảnh báo rủi ro).',
  '- "Tải ngay app SHSmart" → Không đạt | Cơ bản | "Tải ứng dụng SH Smart".',
  '- "Kiến tạo tài chính thịnh vượng" → Không đạt | Cơ bản | "Kiến tạo Tài chính Thịnh vượng".',
  '- "Ngày 31/11/2026" hoặc "Thứ Hai, 17/12/2026" (17/12/2026 là thứ Năm) → Không đạt | Cơ bản | sửa ngày hoặc thứ cho đúng, không tự đoán: ghi [ngày: xác nhận].',
  '- "doanh thu tăng 15% so với cùng kỳ" mà bảng trong bài ghi 12% → Không đạt | Cơ bản | số mâu thuẫn, ghi [số liệu: xác nhận].',
  '- "SHS – công ty chứng khoán hàng đầu Việt Nam" → Lưu ý | Tuân thủ | bỏ "hàng đầu" hoặc kèm nguồn xếp hạng, năm.',
  '- "Mã HPG đang ở vùng giá hấp dẫn, nhà đầu tư nên tích lũy" → Lưu ý | Tuân thủ | bỏ lời kêu gọi; nếu là nhận định của SHS Research thì trích nguyên văn, ghi tên báo cáo, ngày, câu miễn trừ. Ghi thêm cờ pháp lý.',
  '- "Lợi nhuận ổn định 12%/năm" cho sản phẩm đầu tư → Lưu ý | Tuân thủ | bỏ hứa lợi nhuận; ghi cờ pháp lý.',
  '- "ĐỪNG BỎ LỠ cơ hội vàng cuối năm!!!" → Lưu ý | Giọng văn (FOMO) ; Gợi ý | Cơ bản ("!!!").',
  '- "Trong bối cảnh thị trường đầy biến động, hãy cùng SHS khám phá hành trình chinh phục…" → Lưu ý | Giọng văn | văn mẫu, vào thẳng ý: nêu điều người đọc nhận được.',
  '- Dòng mở Fanpage "MỞ TÀI KHOẢN 5 PHÚT, NHẬN ƯU ĐÃI CẢ NĂM? 🎯" → không bắt lỗi viết hoa (phong cách nhà); chỉ kiểm tra "5 phút" có căn cứ không: nếu không có thì Lưu ý | Tuân thủ, ghi [số liệu: xác nhận].',
  '- Bài Chuyển đổi không có link, QR hay hotline → Lưu ý | Mục đích. Bài thiếu từ khóa SEO ở tiêu đề → Gợi ý | Kênh.',
  '- "Ngân hàng đầu tư SHS thu xếp thành công…" → không phải lỗi.',
  '</vi_du_cham_muc>'
].join('\n');

/** Sổ tay đầy đủ: bản trong code + phần bổ sung riêng của TT.Marcom (Script property MABUT_SO_TAY_THEM). */
function mbSoTay_() {
  var them = String(PropertiesService.getScriptProperties().getProperty('MABUT_SO_TAY_THEM') || '').trim().slice(0, 9000);
  return MB_SO_TAY + '\n\n' + MB_VI_DU +
    (them ? '\n\n<so_tay_bo_sung>\nPhần bổ sung do TT.Marcom cập nhật (ưu tiên hơn sổ tay trên nếu khác nhau). Dùng để đối chiếu tên, chức danh, ưu đãi đang chạy. Bài ghi khác bổ sung thì nêu Lưu ý để người viết kiểm tra lại, không tự sửa số.\n' + them + '\n</so_tay_bo_sung>' : '');
}

/** Chỉ dẫn đầy đủ cho lượt rà: quy trình + sổ tay + yêu cầu riêng theo AI. */
function mbSystemFull_(provider) {
  var tail = provider === 'gemini'
    ? '\n\nYêu cầu đầu ra: chỉ trả đúng một object JSON theo schema, không thêm chữ ngoài JSON. Mọi chuỗi viết tiếng Việt có dấu. trich_goc phải chép nguyên văn một cụm có thật trong <ban_nhap>. Checklist trả đủ mọi id đã cho. Chấm mức đúng theo thang và ví dụ: lỗi tuân thủ không bao giờ là "Không đạt".'
    : '';
  return MB_SYSTEM + '\n\n' + mbSoTay_() + tail;
}
