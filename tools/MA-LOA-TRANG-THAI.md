# Ma Loa: trạng thái và những điều luôn phải đúng

Viết ngày 29/12/2026, theo mã API 2.22.0. `tools/thu-ngau-nhien.js` kiểm đúng những gì ghi ở đây sau mỗi bước.

## Một bài

| Từ | Sang | Khi nào |
|---|---|---|
| (chưa có) | Nháp, Chờ duyệt | Nhập trên trang, gửi trong nhóm Zalo, Ma Cắt đưa reel |
| Nháp | Chờ duyệt | Người nhập bấm gửi |
| Chờ duyệt | Đã duyệt | Người duyệt đồng ý; hoặc đã duyệt ngoài trang và bài không còn điểm phải xem |
| Nháp | Đã duyệt | Người duyệt nhắn ok kèm mã qua Zalo, bot hỏi lại, nhắn "đúng"; bài đủ nội dung như lúc gửi duyệt |
| Chờ duyệt | Nháp | Trả lại |
| Đã duyệt | Chờ duyệt | Sửa nội dung; kênh chuyển từ chạy thử sang đăng thật; nội dung trong Sheet khác lúc duyệt |
| Bất kỳ | Đã hủy | Mọi kênh của bài đều đã hủy |

## Một lượt đăng (một bài trên một kênh)

| Từ | Sang được | Ghi chú |
|---|---|---|
| Chờ duyệt | Đã lên lịch, Đã hủy | |
| Đã lên lịch | Đang đăng, Chờ duyệt, Cần người xem, Đã hủy | |
| Đang đăng | Đã đăng, Đã chạy thử, Lỗi, Cần người xem, Đã hẹn giờ, Đã lên lịch, Chờ duyệt | Không ai hủy hay sửa được lúc này. Ba trạng thái cuối chỉ khi đang giao hẹn giờ |
| Đã hẹn giờ | Đã đăng, Đã lên lịch, Chờ duyệt, Lỗi, Cần người xem, Đã hủy | Kênh đang giữ bài và tự đăng. Muốn đổi gì cũng phải gỡ được trên kênh trước |
| Lỗi | Đã lên lịch, Đã hủy | Chắc chắn chưa lên kênh. Chỉ gửi lại khi bài đang "Đã duyệt" |
| Cần người xem | Đã đăng, Lỗi | Phải có người mở kênh xem. Không hủy thẳng được |
| Đã đăng | (hết) | |
| Đã chạy thử, Đã hủy | (hết) | Người nhập lưu bản mới thì lượt cũ được thay |

## Luôn phải đúng

1. Chỉ nội dung có người duyệt, đúng từng chữ, mới được lên kênh.
2. Một bài không lên cùng một kênh hai lần, kể cả khi mất mạng, script bị ngắt, hay hủy rồi nhập lại.
3. Kênh đang chạy thử thì không gửi gì ra ngoài. Đã gửi thật thì không ghi là chạy thử.
4. Ghi "Lỗi" nghĩa là chắc chắn chưa lên. Không chắc thì "Cần người xem".
5. AI chỉ đoán ý. AI đoán sai thì vẫn không bài nào được duyệt.
6. Bài nào đang chờ cũng có đường đi tiếp: duyệt được, sửa được, hoặc hủy rồi nhập lại được.
7. Hai bài gửi liền nhau vẫn là hai bài.
8. Khóa không xuất hiện trong tin Zalo, mail hay nhật ký.
9. Kênh tự đăng bài hẹn thì dashboard phải đang ghi "Đã hẹn giờ", đúng chữ đã duyệt, đúng giờ. Hủy hay sửa rồi mà bài vẫn lên là lỗi.
10. Không bao giờ xóa bài đã lên kênh.
11. Tin Zalo không dài quá 2.000 ký tự, không trống, không có chữ "undefined".

## Lỗi tìm được và đã sửa ở 2.20.0

| Lỗi ở 2.19.0 | Sửa |
|---|---|
| Mất mạng đúng lúc Facebook nhận bài, người nhập hủy rồi nhập lại: bài lên Fanpage hai lần | "Cần người xem" không hủy thẳng được |
| AI đoán nhầm thì "sếp sẽ duyệt", "chiều anh duyệt" vẫn thành lệnh duyệt | Chỉ duyệt ngay khi mọi chữ trong câu đều quen, có chữ lạ thì hỏi lại |
| Một người gửi hai bài trong một phút: ghép thành một bài | Bài sau có caption riêng thì tách |
| Gửi bài mới rồi nhắn "sửa mã" ngay: bài mới mất | Bài đang gom dở được giữ riêng |
| Sửa thẳng trong Sheet rồi hủy một kênh khác: bản chưa duyệt lọt qua | Vân tay đã lệch thì không tính lại |
| Một kênh đã xong mà bài phải duyệt lại: không duyệt được, cũng không sửa được | Chỉ xếp lịch kênh đang chờ |
| LinkedIn lỗi, hủy rồi nhập lại theo lời hướng dẫn: báo trùng | So trùng theo từng kênh |
| Tắt đăng thật lúc LinkedIn đang chờ kết quả: ghi "chạy thử" dù bài đã lên | Có mã chờ nghĩa là đã gửi thật |
| Gửi lại kênh lỗi khi bài đang chờ duyệt lại: kẹt | Báo rõ, duyệt xong mới gửi lại |
| Script bị ngắt đúng lúc lưu lịch: lịch quét không biết có bài | Đặt mốc trước khi ghi bảng |
| Nhận giờ không có thật (30/2, 25:61) | Báo lỗi |
| "Dừng" khi bài đã lên hết vẫn trả lời là đã dừng | Nói đúng tình trạng |
| Lời báo lỗi của nền tảng ghi nguyên vào nhật ký chạy | Che chuỗi giống khóa |

## Giới hạn

Chạy trên Google, Zalo và ba nền tảng giả lập. Không thay được một bài thử thật trong nhóm Zalo.
