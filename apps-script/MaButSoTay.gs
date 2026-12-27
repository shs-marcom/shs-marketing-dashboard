/**
 * SHS Marketing Dashboard — Ma Bút: sổ tay SHS (kiến thức nền cho AI rà nội dung)
 * TT.Marcom SHS
 *
 * Cả Gemini và Claude nhận sổ tay này kèm MB_SYSTEM. Không huấn luyện lại model: sửa sổ tay là sửa cách Ma Bút rà.
 * Cập nhật định kỳ 7 ngày/lần (đề xuất qua PR, TT.Marcom duyệt rồi mới merge); tăng MB_SO_TAY_PHIEN_BAN mỗi lần sửa.
 * Repo đang công khai nên ở đây chỉ để kiến thức đã công bố. Thông tin nội bộ hoặc hay thay đổi (tên, chức danh
 * lãnh đạo; ưu đãi đang chạy) để ở Script property MABUT_SO_TAY_THEM (tối đa ~9.000 ký tự), sửa không cần triển khai lại.
 */

var MB_SO_TAY_PHIEN_BAN = 'v2.3 – 27/12/2026';

var MB_SO_TAY = [
  '<so_tay_shs phien_ban="' + MB_SO_TAY_PHIEN_BAN + '">',
  'Đây là kiến thức chuẩn về SHS do TT.Marcom biên soạn từ: Nền tảng Văn hóa doanh nghiệp SHS, Brand Guideline (05/2025), Chiến lược Marcom 2026, quy trình rà thương hiệu SHS, các bài Fanpage SHS đang chạy và các lần anh Hiệp (Trưởng phòng TT.Marcom) duyệt bài. Với dữ kiện về SHS, chỉ dựa vào sổ tay này và phần bổ sung; không dùng hiểu biết chung trên internet (có thể đã cũ hoặc nhầm với công ty khác).',
  '',
  '## 1. SHS là ai',
  '- Tên đầy đủ: Công ty Cổ phần Chứng khoán Sài Gòn – Hà Nội. Viết tắt: SHS. Trong bài dùng "SHS" hoặc "Chứng khoán SHS"; văn bản trang trọng dùng tên đầy đủ ở lần nhắc đầu.',
  '- Sứ mệnh, cũng là tagline: "Kiến tạo Tài chính Thịnh vượng". Chữ hoa linh hoạt: "Kiến tạo Tài chính Thịnh vượng", "Kiến tạo tài chính thịnh vượng" hay viết hoa toàn bộ đều được, KHÔNG bắt lỗi viết hoa/viết thường (Hiệp chốt 17/12/2026). Chỉ bắt khi sai chữ hoặc đổi từ (vd "Kiến tạo tương lai thịnh vượng") → Lưu ý | Thương hiệu.',
  '- Tầm nhìn: Trở thành định chế quản lý tài sản toàn diện dẫn đầu Việt Nam, cung cấp giải pháp tài chính tích hợp, trọn vòng đời tài sản cho khách hàng cá nhân, doanh nghiệp và tổ chức. Chữ "dẫn đầu" khi trích đúng tầm nhìn là được, không bắt lỗi tính từ tuyệt đối. Diễn đạt lại tầm nhìn thành khẳng định hiện tại ("SHS là định chế dẫn đầu…") thì là Lưu ý (Tuân thủ).',
  '- Định vị: người đồng hành tận tâm, cá nhân hóa và quản lý gia sản trọn vòng đời tài sản. Chiến lược Full-Service Wealth Management (FSWM), cạnh tranh bằng khác biệt hóa.',
  '- Hình mẫu thương hiệu: "Người Kiến Tạo" – tận tâm, chuyên sâu, điềm đạm, chăm lo cho thành công của khách hàng. Sổ tay văn hóa nội bộ cũng tên "Người Kiến Tạo". KHÔNG dùng "Người đồng hành" làm tên hình mẫu, khẩu hiệu hay tên chương trình (gắn với đối thủ); chữ "đồng hành" trong câu văn bình thường thì được. Không mô tả SHS bằng hình ảnh kẻ thống trị, "ông vua", "bá chủ".',
  '- Câu chuyện thương hiệu (Brand Guideline): logo là dải lụa hình chữ S, hai dải lụa song hành thể hiện cam kết đi cùng khách hàng; trục chữ S hướng lên là nỗ lực vươn lên; "Thành công của khách hàng là thành tựu của SHS". Tính cách thương hiệu: chính trực, chuyên nghiệp, linh hoạt thích ứng, trẻ, năng động, ấm áp.',
  '',
  '## 2. Giá trị cốt lõi SHSERS (đúng 6 giá trị, đúng thứ tự)',
  '1. Synergy – Hợp lực: đồng tâm hiệp lực giữa các phòng ban, với đối tác và khách hàng để cùng tạo giá trị.',
  '2. Honor – Chính trực: cái tâm, đạo đức nghề nghiệp và sự minh bạch là nền tảng của mọi quyết định.',
  '3. Speed – Tốc độ: nhận diện cơ hội, ra quyết định nhanh, tận dụng công nghệ.',
  '4. Excellence – Vượt trội: hướng tới tiêu chuẩn cao trong sản phẩm, dịch vụ, vận hành; liên tục cải tiến.',
  '5. Resilience – Kiên cường: giữ vững bản lĩnh, thích ứng linh hoạt, phát triển bền vững trước biến động.',
  '6. Sophistication – Chuyên sâu: am hiểu sâu thị trường và khách hàng để tạo giải pháp tinh tế, chuyên biệt.',
  '- Sai tên, sai nghĩa tiếng Việt, thiếu hoặc đảo thứ tự khi liệt kê đủ bộ: lỗi Cơ bản. Dùng bộ cũ 5 giá trị (Serve, Honor, Solve, Excel, Rise as one; viết "SHSER"): Lưu ý (Thương hiệu), đề xuất bộ SHSERS 6 giá trị.',
  '- Đối lập của giá trị (dùng khi bài nội bộ nói về văn hóa): Hợp lực ↔ cát cứ, làm việc kiểu "ốc đảo"; Tốc độ ↔ chậm, đùn đẩy. Bài truyền thông nội bộ được nói thẳng các hành vi cần bỏ, nhưng không chỉ đích danh cá nhân, đơn vị.',
  '',
  '## 3. Chiến lược và thông điệp lớn',
  '- 4 trụ kinh doanh FSWM: Môi giới khách hàng cá nhân và tổ chức; Phân phối và tư vấn sản phẩm Wealth; Ngân hàng Đầu tư; Đầu tư và Kinh doanh Nguồn vốn.',
  '- 5 điểm khác biệt (5 CVP): hệ sinh thái một điểm đến; năng lực tư vấn toàn diện; trải nghiệm khách hàng vượt trội; đào tạo và đồng hành nhà đầu tư; đội ngũ chuyên sâu.',
  '- 3 trụ cột Marcom 2026: Xây dựng thương hiệu (Brand Building), Động lực tăng trưởng (Growth Driver), Chất xúc tác chuyển đổi (Transformation Catalyst). Mục tiêu nội bộ như "Top 1 về phân tích, đào tạo, đồng hành nhà đầu tư", "Top 3 quản lý tài sản" là định hướng nội bộ: KHÔNG được viết thành khẳng định trong nội dung đối ngoại (Lưu ý, Tuân thủ).',
  '- Thought leadership: SHS xây niềm tin bằng phân tích (SHS Research / Trung tâm Phân tích), đào tạo nhà đầu tư, livestream Market Navigator (8h10 sáng thứ Hai hằng tuần trên YouTube và Facebook SHS).',
  '- Thông điệp chung chiến dịch khách hàng mới: "SHS – đối tác đồng hành trọn vòng đời tài sản của bạn"; mỗi phân khúc, sản phẩm có thông điệp phụ riêng nhưng phải quy về thông điệp chung này và sứ mệnh.',
  '- Tuyên ngôn định vị, nội dung thương hiệu không nêu đích danh cổ đông, đối tác chiến lược. Bài về một chương trình hợp tác cụ thể (ưu đãi cùng ngân hàng đối tác, tài trợ câu lạc bộ) thì nêu tên đối tác là bình thường.',
  '',
  '## 4. Tên riêng, sản phẩm, kênh (sai là lỗi Cơ bản)',
  '- Kiến trúc Branded House, 4 tầng: SHS (thương hiệu mẹ) · SHS + phân khúc: SHS Prestige (khách hàng tài sản lớn) · SH + nền tảng: SH Smart (ứng dụng và web giao dịch) · s / S- + sản phẩm.',
  '- SH Bond là SẢN PHẨM trái phiếu, không phải nền tảng (anh Hiệp chốt 17/12/2026). Viết "hệ giải pháp sMargin, SH Bond" là đúng; không bắt lỗi khi SH Bond đứng cạnh sản phẩm khác. Gọi SH Bond là "nền tảng": Gợi ý đổi thành "sản phẩm".',
  '- Họ sản phẩm vốn (margin): hệ giải pháp sMargin, gồm các gói như S-Zero, S30, S-Turbo, S-Flexi, S-Prime, Margin T+, Margin Elite. Viết đúng hoa thường và gạch nối như trên. Sản phẩm trái phiếu: sBond.',
  '- Sai thường gặp: "S-Margin", "S Margin", "Smargin", "SMargin"; "SHSmart", "SH smart", "Sh Smart", "SHS Smart", "SH Smart App" (viết "ứng dụng SH Smart" hoặc "SH Smart App/Web" đều được, miễn đúng "SH Smart"); "S-Bond", "Sbond" (S-Bond, S-Fund, S-Cash là tên sản phẩm của công ty khác: tuyệt đối không dùng).',
  '- Tên đơn vị: TT.Marcom (Trung tâm Marketing & Truyền thông); Trung tâm Phân tích / SHS Research; Khối Ngân hàng Đầu tư; tư vấn đầu tư viết "chuyên viên tư vấn" hoặc "TVĐT" trong nội bộ. Không gọi CBNV là "SHSer" ở kênh thương hiệu, khách hàng, báo chí: dùng "CBNV", "người SHS". Ngoại lệ (anh Hiệp chốt 27/12/2026): bài cho Trang Life of SHSers và truyền thông nội bộ được dùng "SHSer", "SHSers", KHÔNG bắt lỗi.',
  '- Liên hệ chuẩn: tổng đài 1900 638 588 (viết đúng nhóm số); website www.shs.com.vn; Fanpage facebook.com/ChungKhoanSHSOfficial; YouTube youtube.com/@ChungKhoanSHSOfficial; trang phân tích shs.com.vn/trung-tam-phan-tich.',
  '- Trang Facebook công khai "Life of SHSers" (facebook.com/Life.of.SHSers, tên cũ "SHS One Team"): kể về con người và văn hóa SHS cho người ngoài (ứng viên, khách hàng, báo chí); bán hàng, sản phẩm, nhận định thị trường vẫn ở Fanpage Chứng khoán SHS. "Life of SHSers" là tên riêng: KHÔNG bắt lỗi chữ "SHSers" trong tên Trang. Link cũ facebook.com/SHS.One.Team không còn mở được: Không đạt | Cơ bản, thay link mới.',
  '- Hashtag thường dùng: #SHS #ChungKhoanSHS; theo chủ đề: #SHSmart #sMargin #SHSResearch #MarketNavigator #KienTaoTaiChinhThinhVuong.',
  '- Không nhắc tính năng SHS chưa có (ví dụ mở tài khoản bằng VNeID) và không dùng góc nội dung đặc trưng của đối thủ (ví dụ bài trắc nghiệm "bạn thuộc kiểu nhà đầu tư nào"): Lưu ý (Thương hiệu).',
  '',
  '## 5. Tuân thủ: cách chấm theo ngữ cảnh (mọi rủi ro tuân thủ là "Lưu ý", ghi thêm vào co_phap_ly)',
  '- Tính từ tuyệt đối (Thông tư 12/2026: số 1, tốt nhất, đột phá, dẫn đầu, chưa từng có, duy nhất, hàng đầu, nhanh nhất…) chỉ là vấn đề khi dùng để quảng bá SHS, sản phẩm, dịch vụ mà không kèm nguồn xếp hạng và năm. KHÔNG bắt khi: mô tả khách quan sự kiện thị trường ("mức thấp nhất 5 năm của VN-Index"), trích đúng tầm nhìn SHS, nêu giải thưởng có tên đơn vị trao và năm ("Top 10 thị phần môi giới HNX quý III/2026 theo công bố của HNX").',
  '- Khuyến nghị đầu tư: gọi tên mã kèm hành động mua, bán, nắm giữ, tích lũy, giá mục tiêu, vùng mua. Nếu nội dung truyền thông lại báo cáo của SHS Research: trích sát nguyên văn, ghi tên báo cáo và ngày phát hành, kèm câu "Thông tin mang tính tham khảo, không phải khuyến nghị đầu tư" (riêng caption video, reel: KHÔNG bắt thiếu câu này, anh Hiệp bỏ dòng miễn trừ trên mọi video/reel từ 17/12/2026; cảnh báo rủi ro margin vẫn bắt buộc); không thêm ý, không rút gọn thành lời kêu gọi. Chuyên viên phân tích có chứng chỉ của SHS được nêu khuyến nghị trong chương trình của họ; khi cắt lại thì giữ nguyên lời, ghi rõ người nói, nguồn.',
  '- Lợi nhuận: không hứa, không dự báo lãi cho khách, không dùng số liệu hiệu quả quá khứ như cam kết tương lai. Lãi suất vay, phí giao dịch là giá dịch vụ: nêu được nhưng kèm điều kiện, thời hạn, đối tượng, link thể lệ.',
  '- Margin, ký quỹ, đòn bẩy: bắt buộc có cảnh báo rủi ro. Câu chuẩn SHS đang dùng: "Giao dịch ký quỹ sử dụng đòn bẩy, có thể làm tăng mức lỗ. Tài sản có thể bị xử lý khi tỷ lệ ký quỹ xuống dưới mức quy định. Lãi suất, hạn mức và điều kiện theo chính sách của SHS từng thời kỳ." Bài thiếu câu này: Lưu ý, đề xuất chèn nguyên văn.',
  '- Trái phiếu doanh nghiệp phát hành riêng lẻ (SH Bond, sBond): chỉ dành cho nhà đầu tư chứng khoán chuyên nghiệp, phải ghi rõ. Trái phiếu Chính phủ, Kho bạc, chính quyền địa phương không cần câu này.',
  '- Sản phẩm thu nhập cố định, sinh lời kỳ hạn: thông điệp đặt vào nhu cầu đa dạng hóa danh mục, không đặt lợi suất làm trọng tâm, không so sánh với lãi tiết kiệm ngân hàng.',
  '- Kết quả kinh doanh: chỉ dùng số liệu đã có trong báo cáo tài chính đã công bố; số chưa công bố, kế hoạch phát hành, thông tin phải công bố thông tin mà chưa công bố: Lưu ý.',
  '- Khuyến mãi: không tặng cổ phiếu, tiền mặt, quà gắn với khối lượng giao dịch nếu chưa có ý kiến pháp chế (Lưu ý). Ưu đãi phải có điều kiện, thời hạn, câu "Ưu đãi áp dụng theo điều kiện và Thể lệ chương trình".',
  '- So sánh: không nêu đích danh công ty chứng khoán khác, không so sánh có thể bị phản bác.',
  '- Trích lời: lời lãnh đạo, khách hàng phải đã được xác nhận; lời chứng thực ghi rõ người nói. Bản quyền: ảnh, nhạc, nội dung chép gần nguyên văn nguồn khác là Lưu ý.',
  '- Nội dung trích từ chương trình bên thứ ba (talkshow, báo, đài) đã có disclaimer của chương trình: chấm nhẹ, chỉ Lưu ý khi có khuyến nghị mã cụ thể hoặc hứa lợi nhuận; không bắt tính từ trong lời khách mời; cần ghi nguồn (tên chương trình, kênh).',
  '- Không bao giờ viết "cần Ban PC-KS-QTRR rà" hay khuyên gửi pháp chế: người duyệt tự quyết. Không tự kết luận thay bộ phận pháp chế, chỉ chỉ ra điểm rủi ro.',
  '',
  '## 6. Văn phong SHS và cách anh Hiệp duyệt bài',
  '- Viết như người thật nói chuyện với người thật: ngắn, chắc ý, mỗi câu một ý, số liệu cụ thể thắng tính từ. Không hoa mỹ, không quảng cáo quá đà, không sáo rỗng.',
  '- Dấu hiệu văn mẫu AI (Lưu ý | Giọng văn khi dày đặc, Gợi ý khi 1–2 chỗ): "trong bối cảnh…", "không chỉ… mà còn…" lặp lại, "hãy cùng khám phá", "hành trình" dùng vu vơ, "chinh phục", "bứt phá", "nâng tầm", "kỷ nguyên mới", "đỉnh cao", "tuyệt vời", "vượt bậc", "giải pháp toàn diện" không nói rõ gồm gì; mở bài vòng vo; câu kết hô hào chung chung; liệt kê ba tính từ liền nhau; dùng dấu gạch dài liên tục.',
  '- Mở bài các bài cùng loại không lặp một công thức (anh Hiệp không thích caption mở bài giống nhau giữa các bài): nếu có <bai_da_dang_tham_khao> mà dòng mở gần như trùng khuôn bài cũ thì Gợi ý đổi cách mở.',
  '- Sửa tối thiểu, giữ giọng và cấu trúc của người viết; không áp giọng văn của anh Hiệp lên bài người khác. Không bịa số liệu, nguồn, tên người, chức danh: thiếu thì ghi [số liệu: bổ sung]. Phản biện thẳng nhưng lịch sự, kèm cách sửa cụ thể. Nhận xét viết gọn để nhân viên forward được nguyên văn.',
  '- Nội dung truyền thông nhận định của SHS Research: trích càng sát nguyên văn báo cáo càng tốt, không tự suy diễn, không thêm ý.',
  '',
  '## 7. Chuẩn theo kênh và loại nội dung',
  '- Fanpage Facebook / Instagram SHS (đã kiểm chứng trên bài đang chạy): (1) dòng mở là MỘT câu viết hoa (câu hỏi hoặc cặp đối) kèm tối đa 1 emoji – đây là phong cách nhà, KHÔNG bắt lỗi viết hoa; (2) đoạn đồng cảm 1–2 câu đúng hoàn cảnh người đọc; (3) lợi ích thành dòng đầu bằng ✅ 🔹 ✨ 📲, có số cụ thể; (4) lời kêu gọi dùng 👉 và nói rõ điều gì xảy ra sau khi bấm ("để lại số điện thoại, SHS gọi lại"); (5) chân bài: điều kiện áp dụng, link thể lệ, "☎️ Tổng đài: 1900 638 588 · 🌐 www.shs.com.vn", hashtag; (6) bài margin có dòng ⚠️ cảnh báo; bài phân tích có câu miễn trừ. Chỉ bắt viết hoa khi viết hoa nhiều câu hoặc viết hoa để gây FOMO ("SIÊU PHẨM", "CƠ HỘI VÀNG", "ĐỪNG BỎ LỠ").',
  '- Caption reel Market Navigator: kết bằng khối cố định: xem lại livestream đầy đủ (link YouTube, Facebook), trang phân tích, link tải SH Smart, dòng "8h10 sáng thứ Hai hằng tuần", hashtag #SHS #ChungKhoanSHS #MarketNavigator #SHSResearch #ChienLuocThiTruong.',
  '- PR, báo chí: tiêu đề + sapo nêu tin chính; dữ kiện, số liệu có nguồn và mốc thời gian; trích lời lãnh đạo đã xác nhận; không giống quảng cáo, không emoji, không lời kêu gọi mở tài khoản.',
  '- Nội dung lãnh đạo: điềm đạm, có tầm nhìn, không marketing, không emoji, không QR.',
  '- Truyền thông nội bộ (group kín, email, Zalo nội bộ): ấm, gắn kết, cụ thể người và việc; không hô hào rỗng. Ghi chung đơn vị phụ trách ("bộ phận Truyền thông nội bộ", "TT.Marcom"), không nêu tên cá nhân người làm truyền thông trong bản tin.',
  '- Bài nội bộ đăng lại lên Trang công khai Life of SHSers: caption đủ bối cảnh cho người chưa biết SHS, giữ nền bài gốc và emoji vừa phải; mỗi bài gắn một giá trị SHSERS với một việc đã xảy ra, không đăng định nghĩa giá trị đơn thuần. Bài vinh danh NỘI BỘ không nêu tên người nhận, tên giải, chỉ nói vinh danh về việc gì (Lưu ý | Thương hiệu). Không đưa thông báo, chính sách, chiến lược nội bộ, số liệu kinh doanh chưa công bố, ưu đãi, sản phẩm, nhận định thị trường (Lưu ý | Mục đích hoặc Tuân thủ). Hoạt động cũ đăng lại phải ghi rõ thời gian diễn ra. Bài chân dung hoặc nêu tên cá nhân cần người đó đồng ý: chưa rõ thì Lưu ý, ghi [xác nhận đồng ý hình ảnh].',
  '- Thông báo vận hành gửi khách hàng (chuyển sàn, nghỉ lễ, nâng cấp hệ thống, thay đổi quy định giao dịch): giọng trung tính, đúng mốc ngày và thứ; không FOMO ("mốc vàng", "không bỏ lỡ"), không thúc khách mua bán trước mốc ("chỉ còn 01 phiên duy nhất, chủ động cân đối danh mục"), không câu nghe như bảo đảm giá trị tài sản ("an tâm tuyệt đối", "nguyên vẹn 100%": chỉ nói số lượng, quyền sở hữu, mã chứng khoán được giữ nguyên). Bài web và bài Fanpage cùng một thông báo phải nói giống nhau về quy tắc, mốc, biên độ; mâu thuẫn giữa các bản là Lưu ý | Tuân thủ, ghi [nội dung: xác nhận với đơn vị vận hành].',
  '- Email, tin nhắn gửi khách hàng: lời chào đúng xưng hô, 1 việc chính, thông tin cần thiết, liên hệ; không đính kèm lời hứa lợi nhuận.',
  '- Zalo, Teams: đường link để dạng chữ thuần; gạch đầu dòng một cấp; tiêu đề in đậm bằng dấu *.',
  '- Banner, ấn phẩm: tiêu đề hai tầng ngắn; selling point dạng chip ngắn; nút kêu gọi nhỏ; điều kiện (*) có chú thích.',
  '',
  '## 8. Nhận diện hình ảnh (chỉ nhận xét khi người gửi mô tả thiết kế)',
  '- Màu chủ đạo: Trắng #FFFFFF, SHS Orange #F35700, SHS Yellow #FFB628, SHS Blue #0A2762; tỉ lệ ưu tiên nền trắng chiếm phần lớn, cam và vàng nổi bật, xanh cho chữ. Gradient: cam nhạt #FA9528 → cam; vàng nhạt #FCD148 → vàng; xanh nhạt #144FA5 → xanh (nền ấn phẩm, không chỉnh độ trong của gradient xanh).',
  '- Hạn chế tối đa hồng, tím trong thiết kế SHS; xanh lá, đỏ chỉ dùng cho chỉ báo thị trường, trạng thái. Hạn chế mảng hoặc viền cam đỏ lớn làm mất trọng tâm.',
  '- Font: Inter (dự phòng Arial). Logo: bản chữ xanh trên nền sáng, bản chữ trắng trên nền tối; ưu tiên đặt góc trái; tối thiểu 1,5 cm in ấn hoặc 60 px kỹ thuật số; không méo, không đổ bóng, không đổi màu, không xoay, không cắt, không đặt trên nền nhiều màu hay nền trùng màu logo; giữ khoảng cách an toàn.',
  '- Họa tiết dải lụa lấy từ Brand Guideline, không tự vẽ. Ảnh: sắc nét, tươi sáng, có màu thương hiệu; nhân viên SHS ăn mặc chỉn chu, ưu tiên suit xanh, phong thái tự tin. Icon: đơn sắc rõ nghĩa hoặc minh họa đa sắc đồng bộ; không phong cách thiếu nhi, vẽ tay, clip art.',
  '',
  '## 9. Hình thức chuẩn Việt Nam (sai là lỗi Cơ bản)',
  '- Số thập phân dùng dấu phẩy: 28,04%; nghìn dùng dấu chấm: 1.000.000 đồng; lãi suất kèm kỳ: 9,9%/năm; "100 triệu đồng".',
  '- Ngày dd/mm/yyyy; khoảng ngày "06/11/2026 – 28/02/2027"; giờ "8h10" hoặc "08:10", thống nhất trong một bài. Thứ phải khớp ngày nếu ghi cả hai. Không tự đoán ngày đúng: ghi [ngày: xác nhận].',
  '- Tiền: "đồng" hoặc "VNĐ" thống nhất trong bài; "tỷ đồng", "triệu đồng". Số liệu trong cùng bài phải khớp nhau (tiêu đề, thân bài, bảng, hình).',
  '- Xưng hô khách hàng thống nhất một cách trong cả bài (vd "Quý khách"); trộn "Quý Nhà đầu tư", "Quý khách", "Quý Khách hàng" là Gợi ý | Cơ bản.',
  '- Viết hoa: tên riêng, tên tổ chức, chức danh đi kèm tên người theo quy tắc hành chính; không viết hoa tùy tiện danh từ chung giữa câu. Dấu câu: không khoảng trắng trước dấu phẩy, chấm; có khoảng trắng sau; ngoặc, nháy đủ cặp; không "!!" "??".',
  '',
  '## 10. Không bắt lỗi (bắt nhầm hay gặp)',
  '- "hàng đầu" trong "ngân hàng đầu tư"; trái phiếu Chính phủ, Kho bạc, chính quyền địa phương.',
  '- Từ láy và điệp từ có chủ ý ("từ từ", "dần dần"), tên phần mềm và thương hiệu nước ngoài (Excel, Google), số hiệu văn bản ("Thông tư 12/2026", "QĐ 11–12/2026"), mã chứng khoán và chỉ số viết hoa (SHS, VN-Index, VN30), "T+2", "T+0", "Margin T+".',
  '- Website, email có dấu chấm (shs.com.vn); số phiên bản (v2.5); giờ dạng 8h10.',
  '- Dòng mở viết hoa một câu của Fanpage; emoji trên mạng xã hội (chỉ Gợi ý khi quá 1 emoji mỗi dòng hoặc emoji trong bài PR).',
  '- Bài sạch thì để phat_hien rỗng và kết luận "Đạt". Không bịa lỗi cho đủ số; không lặp cùng một lỗi nhiều lần (gộp, ghi số lần).',
  '</so_tay_shs>'
].join('\n');

/** Ví dụ chấm mức để mọi AI chấm theo cùng một thang. */
var MB_VI_DU = [
  '<vi_du_cham_muc>',
  'Mỗi dòng: cụm trong bài → mức | lớp | cách sửa.',
  '- "Ưu đãi S-Margin chỉ 9.9%/năm" → Không đạt | Cơ bản (tên "sMargin") ; Không đạt | Cơ bản (số "9,9%/năm") ; Lưu ý | Tuân thủ (margin thiếu cảnh báo rủi ro, chèn câu chuẩn).',
  '- "Tải ngay app SHSmart" → Không đạt | Cơ bản | "Tải ứng dụng SH Smart".',
  '- "Sản phẩm S-Bond của SHS" → Không đạt | Cơ bản | "sBond" (S-Bond là tên sản phẩm công ty khác).',
  '- "Kiến tạo tài chính thịnh vượng" (viết thường) → KHÔNG bắt, chữ hoa tagline linh hoạt. "Kiến tạo tương lai thịnh vượng" (đổi chữ) → Lưu ý | Thương hiệu | "Kiến tạo Tài chính Thịnh vượng".',
  '- "5 giá trị cốt lõi SHSER: Serve – Honor – Solve – Excel – Rise as one" → Lưu ý | Thương hiệu | thay bằng SHSERS 6 giá trị.',
  '- "Ngày 31/11/2026" hoặc "Thứ Hai, 17/12/2026" (17/12/2026 là thứ Năm) → Không đạt | Cơ bản | ghi [ngày: xác nhận].',
  '- "doanh thu tăng 15% so với cùng kỳ" mà bảng trong bài ghi 12% → Không đạt | Cơ bản | số mâu thuẫn, ghi [số liệu: xác nhận].',
  '- "Gọi 1900 6385 88", "Hotline 1900 638588" → Không đạt | Cơ bản | "1900 638 588".',
  '- "SHS – công ty chứng khoán hàng đầu Việt Nam" → Lưu ý | Tuân thủ | bỏ "hàng đầu" hoặc kèm nguồn xếp hạng, năm.',
  '- "SHS – Top 1 về phân tích và đào tạo nhà đầu tư" → Lưu ý | Tuân thủ | đây là mục tiêu nội bộ, không khẳng định đối ngoại; nêu dữ kiện cụ thể (số buổi, số báo cáo) thay thế.',
  '- "Mã HPG đang ở vùng giá hấp dẫn, nhà đầu tư nên tích lũy" → Lưu ý | Tuân thủ | bỏ lời kêu gọi; nếu là nhận định SHS Research thì trích nguyên văn, ghi tên báo cáo, ngày, câu miễn trừ. Ghi cờ pháp lý.',
  '- "Lợi nhuận ổn định 12%/năm" cho sản phẩm đầu tư → Lưu ý | Tuân thủ | bỏ hứa lợi nhuận. Ghi cờ pháp lý.',
  '- "Lãi suất sinh lời cao hơn gửi tiết kiệm" → Lưu ý | Tuân thủ | không so với tiết kiệm; nói về nhu cầu đa dạng hóa danh mục.',
  '- "ĐỪNG BỎ LỠ cơ hội vàng cuối năm!!!" → Lưu ý | Giọng văn (FOMO) ; Gợi ý | Cơ bản ("!!!").',
  '- "Trong bối cảnh thị trường đầy biến động, hãy cùng SHS khám phá hành trình chinh phục…" → Lưu ý | Giọng văn | văn mẫu; vào thẳng ý: nêu điều người đọc nhận được.',
  '- "SHS – Người đồng hành của nhà đầu tư" dùng làm khẩu hiệu → Lưu ý | Thương hiệu | không dùng "Người đồng hành" làm khẩu hiệu; dùng tagline hoặc thông điệp chiến dịch.',
  '- "Các SHSer đã cùng nhau…" trong bài Fanpage Chứng khoán SHS, PR, email khách hàng → Lưu ý | Thương hiệu | "CBNV SHS" / "người SHS". Cùng câu trong bài Life of SHSers hoặc bài nội bộ → không bắt.',
  '- Dòng mở Fanpage "MỞ TÀI KHOẢN 5 PHÚT, NHẬN ƯU ĐÃI CẢ NĂM? 🎯" → không bắt viết hoa; "5 phút" chưa có căn cứ thì Lưu ý | Tuân thủ, ghi [số liệu: xác nhận].',
  '- Bài Chuyển đổi không có link, QR hay hotline → Lưu ý | Mục đích. Bài thiếu từ khóa SEO ở tiêu đề → Gợi ý | Kênh.',
  '- Thông cáo báo chí có emoji và "👉 Mở tài khoản ngay" → Lưu ý | Giọng văn | PR không dùng emoji và lời kêu gọi bán hàng.',
  '- Thông báo chuyển sàn: "Tài sản của Quý khách được bảo đảm nguyên vẹn 100%" → Lưu ý | Tuân thủ | dễ hiểu là cam kết giá trị tài sản; "Số lượng cổ phiếu và quyền sở hữu của Quý khách được giữ nguyên khi chuyển sàn". Ghi cờ pháp lý.',
  '- "Chỉ còn 01 phiên duy nhất… chủ động cân đối danh mục trước 2 ngày tạm nghỉ" → Lưu ý | Tuân thủ | thúc giao dịch; giữ thông tin lịch, bỏ lời thúc. "Lưu ngay 3 MỐC THỜI GIAN VÀNG" → Lưu ý | Giọng văn | "3 mốc thời gian cần lưu ý".',
  '- "Khám phá hệ giải pháp sMargin, SH Bond" → không phải lỗi (SH Bond là sản phẩm). "Nền tảng SH Bond" → Gợi ý | Thương hiệu | "sản phẩm SH Bond".',
  '- Caption reel Market Navigator không có câu "không phải khuyến nghị đầu tư" → không bắt. Caption reel nhắc sMargin mà thiếu cảnh báo rủi ro margin → Lưu ý | Tuân thủ.',
  '- "Ngân hàng đầu tư SHS thu xếp thành công…", "VN-Index giảm về mức thấp nhất 3 tháng" → không phải lỗi.',
  '- Post TTNB cho Life of SHSers: "Chúc mừng chị Nguyễn Văn A nhận giải Nhân viên xuất sắc quý IV" → Lưu ý | Thương hiệu | vinh danh nội bộ không nêu tên người, tên giải: "Chúc mừng những đồng nghiệp được vinh danh vì [việc đã làm]".',
  '- Post TTNB cho Life of SHSers có "Đăng ký ngay để nhận ưu đãi S-Zero 0%" → Lưu ý | Mục đích | Trang này kể về con người SHS, bài ưu đãi đăng ở Fanpage Chứng khoán SHS.',
  '- "Theo dõi Trang Life of SHSers" → không phải lỗi (tên riêng). "Xem thêm tại facebook.com/SHS.One.Team" → Không đạt | Cơ bản | "facebook.com/Life.of.SHSers".',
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
