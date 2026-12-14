/* Nội dung Tổ Kiến trên Trang chủ (index.html).
 * Sửa trực tiếp file này rồi đẩy lên repo. Mỗi khoang một dòng theo id (khớp LAYOUT trong index.html).
 *  state: "Đang chạy" | "Hệ thống sẵn có" | "Đề xuất" | "Còn trống"
 *  agent: mỗi dòng "Tên | việc | chạy" hoặc "... | đề xuất"
 *  people: mỗi dòng "Tên | việc", thêm "| ảnh: A1" nếu đã có hình vẽ người
 *  sys, next: chữ tự do, xuống dòng bằng \n
 */
window.TO_KIEN = {
  at: '2026-12-14',
  rows: [
  { id: 'chihuy', name: 'Đài chỉ huy', state: 'Đang chạy', label: 'Điều phối',
    agent: '', people: 'Mr Hiệp | Trưởng TT.Marcom, duyệt cao nhất mọi nội dung | ảnh: A1',
    sys: 'Doc kiến trúc hệ thống KIẾN', next: 'Chọn mảng làm tiếp sau dashboard' },
  { id: 'dulieu', name: 'Dữ liệu và báo cáo', state: 'Đang chạy', label: 'Kiến Số đang làm việc',
    agent: 'Kiến Số | đọc số liệu các kênh, viết nhận định và đề xuất tuần, tháng, quý; chạy 9h và 14h hằng ngày | chạy',
    people: 'Ms Ngọc | nhập số marketing sản phẩm, đối chiếu phân loại bài',
    sys: 'MARCOM OVERVIEW\nHàng Chờ duyệt bài đăng: quản trị viên dashboard duyệt\nSố chuyển đổi từ CSV của TT.Digital, CNTT (nhập tay)', next: 'Kiến Số chạy thử từ tháng 12/2026' },
  { id: 'phongmay', name: 'Phòng máy số liệu', state: 'Đang chạy', label: 'Tự động mỗi sáng', agent: '', people: '',
    sys: '7h: lấy số GA4, YouTube, Fanpage\nTự gắn nhóm nội dung cho bài FB, YouTube\n8h: đồng bộ checklist và hàng Chờ duyệt',
    next: 'LinkedIn tạm bỏ qua, có dữ liệu sẽ nối vào' },
  { id: 'langnghe', name: 'Trạm lắng nghe', state: 'Hệ thống sẵn có', label: 'SHS Listening đang chạy',
    agent: 'Kiến Tai | tóm tắt và cảnh báo tin xấu | đề xuất', people: '',
    sys: 'SHS Listening: theo dõi tin báo chí hằng ngày, dùng Gemini\nSố tin PR đã lên MARCOM OVERVIEW', next: 'Cập nhật người phụ trách' },
  { id: 'noidung', name: 'Xưởng nội dung', state: 'Đề xuất', label: 'Đề xuất',
    agent: 'Kiến Bút | soạn caption theo kênh, rà thương hiệu và tuân thủ | đề xuất',
    people: 'Ms Huệ | duyệt bài phân tích, đăng lại báo chí\nMs Diễm | duyệt livestream\nMs Ngọc | duyệt bài sản phẩm',
    sys: '', next: 'Chờ chốt luồng soạn và rà' },
  { id: 'bephong', name: 'Bệ phóng kênh', state: 'Đề xuất', label: 'Đề xuất, nên làm tiếp',
    agent: 'Kiến Lịch | lịch nội dung, hẹn giờ đăng Fanpage, YouTube sau khi duyệt | đề xuất', people: '',
    sys: 'Nguyên tắc: không bài nào lên kênh khi chưa có người duyệt đúng bài đó', next: 'Anh chọn có làm mảng này trước không' },
  { id: 'ngansach', name: 'Kho ngân sách', state: 'Đề xuất', label: 'Đề xuất',
    agent: 'Kiến Quỹ | theo dõi % thực hiện, cảnh báo vượt, soát lỗi nhập liệu | đề xuất',
    people: 'Ms Huệ | nhóm A\nMs Diễm | nhóm A4, B, D\nMs Ngọc | nhóm C\nMs Nhi | nhóm E3, F',
    sys: '', next: 'Chờ anh chốt cách làm và phân quyền' },
  { id: 'noibo', name: 'Truyền tin nội bộ', state: 'Đề xuất', label: 'Đề xuất',
    agent: 'Kiến Loa | soạn sẵn tin chia sẻ bài mới cho Zalo, Teams | đề xuất', people: '', sys: '',
    next: 'Chờ anh chốt kênh và cách làm' },
  { id: 'sukien', name: 'Khoang chờ quy hoạch', state: 'Còn trống', label: 'Còn trống', agent: '', people: '', sys: '',
    next: 'Ví dụ: sự kiện, thương hiệu. Anh bổ sung' }
]
};
