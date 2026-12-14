# Nhận định tự động bằng Claude Code (máy Windows của TT.Marcom)

Mỗi ngày lúc 9h và 14h (máy tắt thì chạy ngay khi bật lại), script hỏi dashboard xem Tuần / Tháng / Quý nào vừa kết thúc mà chưa có nhận định. Có thì nhờ Claude Code (gói Claude đang đăng nhập trên máy) viết, rồi lưu vào MARCOM OVERVIEW với người viết "Claude Code · <tên key>". Không có thì thoát luôn.

- `CaiDat.ps1`: cài một lần (lưu key Admin đã mã hóa, đặt lịch, chạy thử).
- `ChayNhanDinh.ps1`: phần chạy. Tham số: `-ThuKhongLuu` (chỉ in, không lưu), `-VietLai` (viết lại bản Claude của kỳ vừa xong), `-Ky Tuần` (chỉ một loại kỳ).
- `yeu-cau.txt`: yêu cầu gửi Claude. Sửa ở đây nếu muốn đổi giọng văn hoặc khung.
- `GoCai.ps1`: gỡ lịch và xóa key đã lưu.

Không ghi đè nhận định do người viết. Nhật ký: `%LOCALAPPDATA%\SHS-Marcom\nhat-ky.log`.
Hướng dẫn cài từng bước: `HUONG_DAN_CAI_DAT.md` trong thư mục bàn giao.
