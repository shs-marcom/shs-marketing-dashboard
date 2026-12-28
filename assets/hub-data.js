/* Nội dung Tàu Marcom trên Trang chủ (index.html).
 * Sửa trực tiếp file này rồi đẩy lên repo. Mỗi khoang một dòng theo id (khớp LAYOUT trong index.html).
 *  state: "Đang chạy" | "Hệ thống sẵn có" | "Đề xuất" | "Còn trống"
 *  agent: mỗi dòng "Tên | việc | chạy" hoặc "... | đề xuất"
 *  people: mỗi dòng "Tên | việc", thêm "| ảnh: A1" nếu đã có hình vẽ người
 *  sys, next: chữ tự do, xuống dòng bằng \n
 */
window.HUB_DATA = {
  at: '2026-12-29',
  rows: [
  { id: 'chihuy', name: 'Đài chỉ huy', state: 'Đang chạy', label: 'Điều phối',
    agent: 'Ma Lôm Côm | giữ Bảng việc Marcom: đi khắp tàu khen, trêu nhẹ và nhắc việc, sáng ngày làm việc gửi mail riêng | chạy\nMa Vắt | vắt hạn mức token dư: tối thứ Hai đến thứ Sáu 20h41, thứ Bảy 9h47, Chủ nhật 15h47 (Chủ nhật làm nháp checklist tuần tới). Đề xuất 2–3 việc cho anh Hiệp chọn; sau khoảng 1,5 giờ chưa có phản hồi thì tự làm bản nháp hoặc PR nháp. Không gửi, không đăng, không merge | chạy', people: 'Mr Hiệp | Trưởng TT.Marcom, duyệt cao nhất mọi nội dung | ảnh: A1',
    sys: 'Doc kiến trúc hệ thống MA\nBảng việc Marcom (Kanban) trên dashboard, dữ liệu ở Sheet MARCOM BOARD\nĐăng nhập dashboard bằng key: tạm thời ai có key đều vào được mọi khoang',
    next: 'Chia quyền theo vai trò ở từng khoang (sau)' },
  { id: 'langnghe', name: 'Trạm lắng nghe', state: 'Đang chạy', label: 'Ma Tai đang làm việc',
    agent: 'Ma Tai | thu tin báo chí, AI phân loại, gửi mail cảnh báo tin tiêu cực, tin cần chú ý và tóm tắt hằng ngày | chạy', people: '',
    sys: 'SHS Listening: theo dõi tin báo chí hằng ngày, dùng Gemini\nTrang Trạm lắng nghe trên dashboard (cần key), chỉ xem\nSố tin PR đã lên MARCOM OVERVIEW',
    next: 'Chuyển dần phần duyệt phân loại, nhập link, cảnh báo sang dashboard' },
  { id: 'phantich', name: 'Phân tích thị trường', state: 'Đề xuất', label: 'Đề xuất',
    agent: 'Ma Soi | đọc báo cáo phân tích SHS, gợi ý hướng angle nội dung | đề xuất', people: '', sys: '',
    next: 'Chờ anh chốt nguồn báo cáo và người nhận gợi ý' },
  { id: 'phongmay', name: 'Phòng máy số liệu', state: 'Đang chạy', label: 'Tự động mỗi sáng', agent: '', people: '',
    sys: '7h: lấy số GA4, YouTube, Fanpage\nTự gắn nhóm nội dung cho bài FB, YouTube\n8h: đồng bộ checklist và hàng Chờ duyệt',
    next: 'LinkedIn tạm bỏ qua, có dữ liệu sẽ nối vào' },
  { id: 'dulieu', name: 'Dữ liệu và báo cáo', state: 'Đang chạy', label: 'Ma Số đang làm việc',
    agent: 'Ma Số | đọc số liệu các kênh, viết nhận định và đề xuất tuần, tháng, quý; chạy 9h và 14h hằng ngày | chạy',
    people: 'Ms Ngọc | nhập số marketing sản phẩm, đối chiếu phân loại bài | ảnh: A6',
    sys: 'MARCOM OVERVIEW\nHàng Chờ duyệt bài đăng: quản trị viên dashboard duyệt\nSố chuyển đổi từ CSV của TT.Digital, CNTT (nhập tay)', next: 'Ma Số chạy thử từ tháng 12/2026' },
  { id: 'noidung', name: 'Nội dung', state: 'Đang chạy', label: 'Ma Bút chạy thử',
    agent: 'Ma Bút | rà thương hiệu và tuân thủ bản nháp trước khi phát hành (bộ lọc từ khóa + AI Gemini), không đăng, không lưu bài | chạy',
    people: 'Ms Huệ | duyệt bài phân tích, đăng lại báo chí | ảnh: A7\nMs Ngọc | duyệt bài sản phẩm | ảnh: A6',
    sys: 'Trang Ma Bút trên dashboard (cần quyền Ma Bút)\nBộ lọc từ khóa: TT 12/2026, khuyến nghị đầu tư, cam kết lợi nhuận, tên sản phẩm\nNhật ký chỉ ghi ai rà, loại bài, kết luận',
    next: 'Bước 2: Ma Bút soạn nháp bài PR, social theo brief (chờ anh chốt)' },
  { id: 'studio', name: 'SH Studio', state: 'Đang chạy', label: 'Ma Cắt đang làm việc',
    agent: 'Ma Cắt | cắt best cut từ livestream Market Navigator: 9h37 sáng thứ Hai hằng tuần lấy bản HD, chọn đoạn đáng giữ, dựng 1–3 reel dọc kèm phụ đề và caption. Đưa file lên Drive Marcom và gửi mail cho anh Hiệp, Ms Diễm; không đăng | chạy', people: 'Ms Diễm | duyệt livestream | ảnh: A5\nMr An | quay, chụp, dựng video, setup livestream | ảnh: A2\nMr Nam | thiết kế graphic | ảnh: A3\nMs Phương | hỗ trợ chung | ảnh: A8', sys: 'Video, graphic, livestream',
    next: 'Cập nhật người phụ trách và việc cần tự động' },
  { id: 'xuatban', name: 'Xuất bản', state: 'Đang chạy', label: 'Ma Loa đang làm việc',
    agent: 'Ma Loa | nhận nội dung đã duyệt, viết lại cho YouTube và LinkedIn, chọn giờ, đăng Facebook, YouTube, LinkedIn, đo sau 1, 3, 7 ngày và đề xuất cải tiến; chỉ đăng bài có người duyệt | chạy', people: '',
    sys: 'Trang Ma Loa trên dashboard (cần quyền Ma Loa)\nNguyên tắc: không bài nào lên kênh khi chưa có người duyệt đúng bài đó', next: 'Bật đăng thật từng kênh sau khi kiểm xong' },
  { id: 'noibo', name: 'Truyền thông nội bộ', state: 'Đang chạy', label: 'Ma Xó đang làm việc',
    agent: 'Ma Xó | tự quét bài mới ở kênh nội bộ và trang của SHS, biên tập, hẹn giờ đăng lên trang nội bộ (anh Hiệp và Ms Nhi hậu kiểm); chỉ gửi email khi có bài lên; khoảng 11h, 14h, 17h hằng ngày | chạy', people: 'Ms Nhi | VHDN & TTNB | ảnh: A4\nMs Phương | hỗ trợ chung | ảnh: A8', sys: 'Trang Ma Xó trên dashboard (cần quyền Ma Xó)\nGửi bài Ma Xó bỏ sót, yêu cầu gỡ bài hẹn: Ma Xó làm ở lượt quét kế tiếp\nTạm dừng, danh sách loại trừ, nhật ký từng lượt quét',
    next: 'Ma Xó tự đăng, anh Hiệp và Ms Nhi hậu kiểm' },
  { id: 'sukien', name: 'Sự kiện', state: 'Còn trống', label: 'Còn trống', agent: '', people: '', sys: '',
    next: 'Anh bổ sung người phụ trách và việc' },
  { id: 'ngansach', name: 'Kho ngân sách & Tờ trình', state: 'Đề xuất', label: 'Đề xuất',
    agent: 'Ma Quỹ | theo dõi % thực hiện, cảnh báo vượt, soát lỗi nhập liệu, theo dõi tờ trình | đề xuất',
    people: 'Ms Huệ | nhóm A | ảnh: A7\nMs Diễm | nhóm A4, B, D | ảnh: A5\nMs Ngọc | nhóm C | ảnh: A6\nMs Nhi | nhóm E3, F | ảnh: A4\nMs Phương | hỗ trợ chung | ảnh: A8',
    sys: '', next: 'Chờ anh chốt cách làm và phân quyền' }
]
};
