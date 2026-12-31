# SHS Marketing Dashboard

Hệ thống theo dõi hoạt động truyền thông và kết quả chuyển đổi của **TT.Marcom SHS**.

| Trang | Ai dùng | Làm gì |
|---|---|---|
| `index.html` — **Trang chủ: Tàu Marcom SHS** | Viewer, Admin | Tàu dọc 11 khoang (mảng việc Marcom): ai (người, agent) đang làm gì. Nội dung ở `assets/hub-data.js`, bố cục khoang ở `LAYOUT` trong index.html |
| `kanban.html` — **Bảng việc Marcom (Kanban)** | Viewer, Admin | Bảng việc chung của TT.Marcom (chuyển từ web app Kanban cũ, đăng nhập bằng key thay Google). Kéo thả thẻ, việc con, thảo luận, lịch sử. Admin: lưu trữ, xóa, xem trước mail. Dữ liệu vẫn ở Sheet MARCOM BOARD (`apps-script/Kanban.gs`). Chú Ma xanh lá **Ma Lôm Côm** (`apps-script/MaLomCom.gs`, `assets/malomcom.js`) chấm tâm trạng từng thẻ và sáng thứ Hai đến thứ Sáu gửi mỗi người một mail riêng: khen khi có tiến bộ, trêu nhẹ thẻ trễ lâu, bỏ bê, lười cập nhật; bản tổng gửi Mr Hiệp. Mặc định ở **chế độ thử**: mọi mail chỉ tới Mr Hiệp |
| `listening.html` — **Trạm lắng nghe (SHS Listening)** | Viewer, Admin | Tin báo chí và mạng về SHS, ngành chứng khoán: lọc 7/30/90 ngày, nhóm, sắc thái, mức quan trọng, nguồn trọng điểm. Chỉ đọc Sheet SHS Listening qua action `listening.feed` (`apps-script/Langnghe.gs`), bỏ tin "Loại" |
| `product.html` — **Product Marketing** | Viewer, Admin | Xem KPI, biểu đồ, funnel, xu hướng chuyển đổi, bảng chi tiết |
| `mabut.html` — **Ma Bút: rà nội dung** | Người được cấp quyền Ma Bút | Dán bản nháp (post, bài PR, email KH, kịch bản, chữ trên ấn phẩm), chọn mục đích (nhận diện / thông báo / chuyển đổi) → kết luận phát hành được hay chưa, bảng lỗi theo mức độ, cờ pháp lý, bản sửa tối thiểu. Bộ lọc từ khóa chạy ngay; Claude rà 5 lớp theo quy trình rà thương hiệu SHS (`apps-script/MaBut.gs`). Không đăng, không gửi, không lưu nội dung bài |
| `cms.html` — **Quản trị dữ liệu** | Admin | Nhập checklist (bảng kiểu Excel), đăng 1 nội dung nhiều kênh, sửa danh mục, up CSV chuyển đổi, quản lý key |
| `marcom.html` — **MARCOM OVERVIEW** | Viewer, Admin | Toàn cảnh Marcom: Fanpage, YouTube, Website, nhóm nội dung, PR / báo chí (social listening), chuyển đổi Tổng / Online & MKT / TVĐT |

## Kiến trúc

```
Trình duyệt (GitHub Pages)  ──►  Apps Script (API + kiểm tra key)  ──►  Google Sheet (kho dữ liệu)
 index.html / cms.html            apps-script/Code.gs                    Checklist, Danh mục, Chuyển đổi, Key, Nhật ký
```

- **Repo này chỉ chứa code**, không chứa dữ liệu. Dữ liệu nằm trong Google Sheet của tài khoản TT.Marcom.
- Mọi thao tác đều phải có **key hợp lệ**. Key được kiểm tra phía máy chủ và lưu dạng mã hóa một chiều (SHA-256 + salt).
- Loại key và phân quyền (quản lý tập trung ở `cms.html` → tab **Key truy cập** → nút **Phân quyền**, chỉ key Chủ hệ thống mở được):
  - **Viewer, Admin (nhân sự):** luôn vào Trang chủ, MARCOM OVERVIEW, Bảng việc (tạo, sửa, giao việc). Phải tick mới vào: **Trạm lắng nghe**; **Product marketing** (Không / Xem / Sửa, quyền Sửa mở trang Quản trị dữ liệu). Admin còn xem trước mail Ma Lôm Côm và các công cụ quản trị.
  - **Khách:** chỉ xem, chỉ vào những phần được tick (Trang chủ, MARCOM OVERVIEW, Bảng việc, Trạm lắng nghe, Product marketing).
  - **Chủ hệ thống:** có mọi quyền; là key duy nhất tạo, sửa, khóa, phân quyền các key khác và lưu trữ, khôi phục, xóa thẻ trên Bảng việc.
  - Key tạo trước khi có phân quyền giữ quyền cũ (Viewer xem Product, Admin sửa Product; Trạm lắng nghe chỉ key tên Huệ) cho tới khi được phân quyền lại.
  - Quyền lưu ở cột **Quyền** của tab Key; kiểm tra phía máy chủ (`requirePerm_` trong `apps-script/Code.gs`).

---

## Cài đặt lần đầu (khoảng 15 phút, làm một lần)

> Dùng **tài khoản Google chung của TT.Marcom**, không dùng tài khoản cá nhân, để khi có biến động nhân sự hệ thống vẫn chạy.

### Bước 1: Tạo Google Sheet dữ liệu
1. Tải file `SHS_MKT_Data_KhoiTao.xlsx` (do TT.Marcom giữ, **không** nằm trong repo) lên Google Drive.
2. Mở file → **Tệp → Lưu dưới dạng Google Trang tính**. Sau đó xóa bản `.xlsx` gốc trên Drive để tránh nhầm.
3. Kiểm tra chia sẻ của Sheet: để **Bị hạn chế**. Không chia sẻ cho ai; mọi người truy cập qua Dashboard.

### Bước 2: Dán Apps Script
1. Trong Google Sheet vừa tạo: **Tiện ích mở rộng → Apps Script**.
2. Xóa đoạn code mẫu, dán toàn bộ nội dung file [`apps-script/Code.gs`](apps-script/Code.gs). Bấm biểu tượng **Lưu**.
3. Vào **Cài đặt dự án** (biểu tượng bánh răng) → tích **Hiển thị tệp kê khai "appsscript.json"** → quay lại trình soạn thảo, mở `appsscript.json`, thay bằng nội dung file [`apps-script/appsscript.json`](apps-script/appsscript.json) → **Lưu**.

### Bước 3: Khởi tạo và lấy key Chủ hệ thống
1. Quay lại tab **Google Sheet** → nhấn **F5** để tải lại trang. Sau vài giây, trên thanh menu xuất hiện mục **SHS Dashboard**.
2. **SHS Dashboard → Khởi tạo / Lấy key Chủ hệ thống**.
3. Lần đầu Google hỏi cấp quyền → chọn tài khoản → **Nâng cao → Đi tới … (không an toàn)** → **Cho phép**. Đây là script của chính anh/chị nên bước này an toàn. Sau khi cấp quyền, bấm lại menu ở bước 2.
4. Hộp thoại hiện key dạng `SHS-XXXX-XXXX-XXXX-XXXX` → **Sao chép** → lưu ở nơi an toàn.

> Bấm lại menu này khi đã có key: hệ thống hỏi có cấp **key mới** không (key cũ hết hiệu lực). Đây cũng là cách lấy lại key khi bị mất.

### Bước 4: Triển khai Web app
1. **Triển khai → Tùy chọn triển khai mới** → bánh răng **Chọn loại → Ứng dụng web**.
2. **Thực thi dưới dạng:** *Tôi*. **Người có quyền truy cập:** *Bất kỳ ai*.
3. **Triển khai** → sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`).
4. Kiểm tra: mở URL đó trên trình duyệt, thấy `{"ok":true,"service":"SHS Marketing Dashboard API",…}` là đúng.

> "Bất kỳ ai" chỉ có nghĩa là URL nhận được yêu cầu. Không có key hợp lệ thì không đọc hay ghi được gì.

### Bước 5: Gắn URL vào giao diện
Sửa file [`assets/config.js`](assets/config.js), điền URL vào `apiUrl`, rồi commit. Nếu chưa làm bước này, màn hình đăng nhập sẽ hỏi URL và lưu riêng trên trình duyệt của từng người.

### Bước 6: Bật GitHub Pages
Repo → **Settings → Pages → Source:** *Deploy from a branch* → **Branch:** `main` / `(root)` → **Save**.
Sau 1–2 phút, trang chạy tại `https://shs-marcom.github.io/shs-marketing-dashboard/`.

### Bước 7: Tạo key cho mọi người
Mở `…/cms.html` → đăng nhập bằng key Chủ hệ thống → tab **Key truy cập**:
- **Viewer:** đặt tên theo người hoặc đơn vị nhận (VD: *Ban TGĐ*, *Khối Nguồn*).
- **Admin:** đặt tên theo từng Marcomer (VD: tên từng người). Tên key được ghi vào mọi dòng người đó nhập.
- **Khách:** cho người ngoài TT.Marcom chỉ cần xem một vài phần. Tạo xong, bảng Phân quyền mở ra để tick phần được xem.

Key chỉ hiện một lần khi tạo. Gửi riêng cho từng người qua kênh nội bộ.

---

## Nhập liệu trực tiếp trên Google Sheet (tùy chọn)

Ngoài CMS, Marcomer có thể nhập thẳng trên tab **Checklist** của Google Sheet. Hai đường nhập dùng chung dữ liệu và không ghi đè lên nhau.

**Bật một lần:** mở Google Sheet → menu **SHS Dashboard → Thiết lập nhập liệu trên Sheet**. Lệnh này cài:
- Dropdown cho Cấp 1, Nhóm kênh, PIC, Tình trạng (lấy từ các tab danh mục).
- Dropdown phụ thuộc: **Cấp 2, Cấp 3, Kênh, Hạng mục chỉ hiện lựa chọn thuộc cột cha của từng dòng**.
- Lịch chọn ngày ở cột Ngày đăng (bấm đúp vào ô).
- Tự điền **ID, Tuần, Tháng, Người tạo/sửa, Sửa lúc** mỗi khi có người nhập hoặc dán dòng.
- Khóa cảnh báo các cột hệ thống; khóa cứng tab Key, Nhật ký, Meta.
- Chừa sẵn 500 dòng trống có dropdown.

**Chia sẻ:** chia sẻ Sheet với quyền **Người chỉnh sửa** cho tài khoản Google của từng Marcomer có key Admin. Không bật "Bất kỳ ai có đường liên kết". Người được chia sẻ sẽ thấy cả tab Chuyển đổi (NAV, dư nợ).

**Khác biệt so với nhập trên CMS:**

| | CMS | Google Sheet |
|---|---|---|
| Ô sai danh mục | Chặn, không cho lưu | Cảnh báo (tam giác đỏ), không chặn |
| Xóa dòng | Lưu vào tab **Đã xóa** | Mất luôn, không lưu vết |
| Tên người nhập | Tên key | Tên tài khoản Google nếu Google cho phép, nếu không thì ghi "Nhập trên Google Sheet" |
| Đăng 1 nội dung nhiều kênh | Có form riêng | Copy dòng thủ công |

**Lưu ý khi dùng Sheet:**
- Muốn lọc hay sắp xếp, dùng **Dữ liệu → Tạo chế độ xem bộ lọc** để không làm đảo bảng của người khác.
- Sau khi sửa danh mục trực tiếp trên Sheet, dropdown tự cập nhật. Nếu thấy chưa khớp, chạy **SHS Dashboard → Cập nhật lại dropdown theo danh mục mới**.
- Không đổi tên tab hay tên tiêu đề cột. Thêm cột mới ở cuối bảng thì không sao.

## Vận hành hằng ngày

| Việc | Ai | Ở đâu |
|---|---|---|
| Nhập / sửa checklist | Admin | `cms.html` → tab **Checklist truyền thông**: gõ hoặc dán từ Excel, rồi bấm **Lưu thay đổi** |
| Một bài đăng lên nhiều kênh | Admin | Tab **Đăng 1 nội dung nhiều kênh**: nhập 1 lần, tích các hạng mục, hệ thống tự tạo các dòng |
| Thêm chương trình / kênh / PIC | Admin | Các tab **Danh mục chương trình**, **Danh sách kênh**, **PIC** |
| Cập nhật số liệu chuyển đổi | Admin | Tab **Dữ liệu chuyển đổi**: up file CSV mới (thay toàn bộ bản cũ) |
| Cấp / khóa / đặt lại key | Chủ hệ thống | Tab **Key truy cập** |
| Xem ai đã làm gì | Chủ hệ thống | Tab **Nhật ký** |

**Hai người cùng sửa một dòng:** người lưu sau sẽ được báo xung đột và không ghi đè lên người lưu trước. Bấm **Tải lại** để lấy bản mới nhất rồi nhập lại phần của mình.

**Xóa nhầm:** dòng bị xóa được chuyển sang tab **Đã xóa** trong Google Sheet. Muốn khôi phục thì copy dòng đó về tab Checklist.

**Quên key:** Chủ hệ thống bấm **Đặt lại key** cho người đó; key cũ hết hiệu lực ngay.

**Mất key Chủ hệ thống:** mở Google Sheet → menu **SHS Dashboard → Khởi tạo / Lấy key Chủ hệ thống** → đồng ý cấp key mới.

## Cập nhật code Apps Script về sau

Khi `Code.gs` có bản mới: dán đè code → **Lưu** → **Triển khai → Quản lý các bản triển khai** → biểu tượng bút chì → **Phiên bản: Phiên bản mới** → **Triển khai**. Menu và chức năng tự điền trên Sheet nhận code mới ngay khi Lưu; riêng API (Dashboard, CMS) chỉ nhận code mới sau bước Triển khai phiên bản mới.

> ⚠ Không bấm *Tùy chọn triển khai mới*: làm vậy sẽ tạo URL mới, giao diện sẽ mất kết nối.

## Bảng việc Marcom và Ma Lôm Côm

- Thêm `Kanban.gs` và `MaLomCom.gs` vào project Apps Script của dashboard, dán đè `Code.gs` (API 1.7.0), Lưu, triển khai phiên bản mới.
- Thêm cả `MlcAnh.gs` (ảnh Ma Lôm Côm nhúng sẵn, sinh bằng `python3 tools/mlc_anh_gs.py`): mail gắn ảnh trực tiếp nên Outlook vẫn hiện, không cần tải ảnh ngoài. Đổi ảnh trong `assets/malomcom/` thì chạy lại lệnh đó và dán lại file.
- Chủ hệ thống chạy hàm `mlcChayThu` một lần trong trình soạn Apps Script: Google hỏi quyền gửi mail, tự bấm cấp quyền. Hàm gửi thử toàn bộ mail hôm nay tới Mr Hiệp.
- Trên `kanban.html` (key Chủ hệ thống): **Bật lịch 8h30** để chạy hằng ngày; **Bật gửi thật** khi đã duyệt câu chữ. Chưa bật thì mọi mail, kể cả mail giao việc, chờ duyệt, xong việc, thảo luận, chỉ tới Mr Hiệp kèm ghi chú người nhận thật.
- Các mốc nằm ở `MLC.T` đầu file `MaLomCom.gs` (Hóa đá 30 ngày). Trạng thái nhắc lần trước lưu ở tab Meta (`mlc_mode`, `mlc_last`, `mlc_nag`).
- Email người nhận đọc từ tab MEMBERS của Sheet MARCOM BOARD, không trả ra giao diện và không nằm trong repo.
- Trên Tàu Marcom, Ma Lôm Côm đi khắp các khoang, ghé từng người nói một câu khen hoặc trêu nhẹ theo số thật trên Bảng việc; bấm vào Ma để mở Bảng việc.

### Nâng cấp Bảng việc (API 2.10.0, 26/12/2026)

Dán đè `Kanban.gs` và `Code.gs`, Lưu, **Quản lý các bản triển khai → Phiên bản mới**. Trang `kanban.html` mới chạy được với cả máy chủ cũ, nên merge trước rồi dán sau vẫn an toàn; chỉ khi máy chủ mới lên thì mới có gộp thay đổi, chống tạo trùng và nhớ đệm.

- **Hiện ngay, lưu ở nền.** Tạo, sửa, chuyển cột, lưu trữ, xóa hiện lên bảng ngay, không khóa màn hình. Thẻ có nhãn *đang lưu* cho tới khi máy chủ xác nhận. Lỗi thì nhãn đỏ *CHƯA LƯU* và dải đỏ đầu trang (Thử lại / Bỏ). Thao tác chưa xác nhận cất trong trình duyệt (`shs_kanban_op_*`), tắt trang mở lại vẫn còn.
- **Nháp.** Đang nhập thì tự cất vào `shs_kanban_draft` (theo người, theo thẻ, 7 ngày). Bấm ra ngoài khung không đóng form khi đã nhập. Đăng xuất thì hỏi rồi mới xóa.
- **Nhiều người sửa.** Trang gửi kèm bản gốc (`base`, `from`): khác mục thì gộp, trùng mục thì máy chủ trả `conflict` và trang hỏi giữ bản nào.
- **Gửi lại an toàn.** Mỗi thao tác có mã `cid`, máy chủ nhớ 6 giờ nên gửi lại không tạo trùng thẻ, không gửi trùng mail.
- **Nhớ đệm.** `kanban.board` nhớ 90 giây (`KB.NHO_GIAY`), mọi lượt ghi qua dashboard đều xóa nhớ. Sửa tay trong Sheet thì bấm **Tải lại** để thấy ngay.
- **Mail Review, Done** (từ 2.11.0) chờ khoảng 1 phút (`KB.MAIL_CHO_GIAY`) rồi mới gửi; chuyển lại trong lúc chờ thì hủy, chuyển tiếp thì chỉ gửi mail của cột cuối. Hàng chờ ở Script property `KB_MAIL_CHO`, trigger một lần `kbGuiMailCho` tự tạo, tự xóa. Trigger của Google có thể chạy trễ thêm vài phút.
- **Xóa thảo luận** (từ 2.11.0): người viết trong 15 phút đầu, hoặc người có quyền Quản lý Bảng việc bất cứ lúc nào.
- **Mã thẻ** không dùng lại mã đã xóa. Số cuối lưu ở Script property `KB_MA_CUOI`, tự tạo ở lần tạo thẻ đầu tiên.

## Ma Bút (rà nội dung)

- Thêm `MaBut.gs`, `MaButHoc.gs`, `MaButCheck.gs` vào project Apps Script, dán đè `Code.gs` (API 2.6.0), `assets/common.js`, `assets/cms.js`; Lưu; **Triển khai → Quản lý các bản triển khai → Phiên bản mới**.
- Dùng chung `ANTHROPIC_API_KEY` và `CLAUDE_MODEL` với phần Nhận định. Chưa có key thì Ma Bút chỉ chạy bộ lọc từ khóa.
- Tùy chọn Script property `MABUT_EFFORT` = `low` | `medium` | `high` (mặc định `medium`; chọn `low` nếu hay quá thời gian).
- Quyền: phân hệ **Ma Bút (rà nội dung)** trong bảng Phân quyền (mức Làm). Super Admin, Chủ hệ thống có sẵn; mẫu quyền Marcomer và Trưởng nhóm đã gồm Ma Bút; Khách không dùng được.
- Giới hạn chi phí: 40 lượt rà bằng Claude mỗi key trong 6 giờ (`MB.QUOTA`). Hết lượt thì vẫn có kết quả bộ lọc.
- Chạy thử bộ lọc không cần dashboard: chạy hàm `maButChayThu` trong trình soạn Apps Script, xem Nhật ký thực thi.
- Sửa danh sách từ khóa ở `MB_RULES`, sửa quy trình rà ở `MB_SYSTEM` (đầu file `MaBut.gs`).
- **Thang đánh giá và checklist** (từ 2.6.0, `MaButCheck.gs`): mỗi bài có checklist theo 5 nhóm (Cơ bản, Tuân thủ, Thương hiệu & giọng văn, Mục đích, Kênh/SEO/AI search). **Không đạt** (đỏ) chỉ cho lỗi cơ bản: chính tả, lặp từ, dấu câu, số liệu và ngày sai định dạng hoặc không tồn tại, tên riêng sai. Tuân thủ, thương hiệu, mục đích là **Lưu ý** (vàng); tối ưu kênh, SEO, AI search là **Gợi ý**. Kết luận: Đạt / Đạt, có lưu ý / Không đạt. Cụm hợp lệ không cảnh báo (vd "ngân hàng đầu tư") khai trong `MB_EXCEPT`. Chuẩn viết từng kênh ở `MB_KENH`, nguyên tắc AI search ở `MB_AI_SEARCH`; Claude trả thêm **Gợi ý nâng cao** (khi chỉ chạy bộ lọc thì hiện chuẩn chung của kênh).
- **Nhãn mục đích** (từ 2.5.0): người viết chọn Nhận diện thương hiệu / Thông báo / Chuyển đổi (hoặc để Ma Bút đoán). Mỗi mục đích có bộ kiểm tra nhanh riêng (`mbPurposeChecks_`) và tiêu chí tối ưu riêng trong `MB_SYSTEM` (Lớp 6), cùng nền tảng thương hiệu SHS.
- **Học từ bài đã đăng** (`MaButHoc.gs`): đọc bài Fanpage / YouTube 180 ngày gần nhất từ Sheet Số liệu kênh (chỉ đọc), đoán mục đích từng bài, tính định dạng (độ dài, số dòng, hashtag, emoji, lời kêu gọi, link) và chọn bài tương tác tốt làm tham khảo. Bản nháp đăng Fanpage / YouTube được đối chiếu với bài cùng kênh, cùng mục đích. Cache 6 giờ. Xem sổ tay: chạy `maButXemSoTay`.
- **Đề xuất cải tiến định kỳ**: Claude đọc 30 ngày gần nhất so với 30 ngày trước, ghi vào tab `Ma Bút – Đề xuất`, hiện trên trang Ma Bút. Tạo ngay: nút trên trang (quyền Ma Bút mức Quản lý) hoặc hàm `maButDeXuatNgay`. Lịch đầu tháng: menu **SHS Dashboard → Bật đề xuất Ma Bút đầu mỗi tháng** (mặc định tắt). Không gửi mail.

## Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| "Máy chủ API phản hồi không đúng định dạng" | Web app chưa đặt quyền *Bất kỳ ai*, hoặc URL sai (phải kết thúc bằng `/exec`) |
| Không có lựa chọn *Bất kỳ ai* khi triển khai | Tài khoản Google Workspace bị quản trị viên giới hạn; cần dùng tài khoản được phép |
| "Phiên làm việc đã hết" | Phiên đăng nhập kéo dài tối đa 6 giờ; đăng nhập lại |
| "Hệ thống đang bận" | Có người khác đang lưu cùng lúc; đợi vài giây rồi thử lại |

## Mốc sự kiện trên biểu đồ (API 2.9.0)

Biểu đồ theo thời gian ở tab Website, Fanpage, YouTube, LinkedIn của `marcom.html` hiện dải màu cho đợt nhiều ngày và vạch đứng cho mốc một ngày, kèm danh sách tên ngay dưới biểu đồ.

- Bật lần đầu: chạy `mtTaoTabMoc` một lần trong Apps Script để tạo tab **Mốc sự kiện** trong Sheet dashboard. Tab đã có thì hàm không đụng tới.
- Nhập mỗi mốc một dòng: *Từ ngày, Đến ngày, Tên mốc, Loại (Quảng cáo / Sự kiện / Khác), Kênh, Ghi chú*. Mốc một ngày thì bỏ trống *Đến ngày*. Áp dụng cho mọi kênh thì bỏ trống *Kênh* hoặc chọn *Tất cả*; nhiều kênh thì cách nhau dấu phẩy.
- Mốc mới hiện sau lần đọc sẵn kế tiếp (mỗi giờ, 6h–22h) hoặc khi Admin bấm *Làm mới*. Dòng sai bị bỏ qua và chỉ báo cho Admin.
- Dưới danh sách mốc có bảng *So sánh trước, trong và sau mốc* (bấm để mở): trung bình mỗi ngày của chỉ số chính trong 14 ngày trước, trong mốc và 14 ngày sau. Tính trên toàn bộ số đang có, bỏ số hôm nay. Cột *sau* cần ít nhất 7 ngày số; nền dưới 30 trong 14 ngày, hoặc mốc dưới 7 ngày ở cột *trong mốc*, thì không hiện %. Bảng chỉ mô tả, không chứng minh mốc là nguyên nhân.
- Mọi key xem được Marcom Overview đều thấy tên mốc và ghi chú, nên không ghi ngân sách, tin tiêu cực hay thông tin nội bộ vào đây (mốc nhắc tin tiêu cực, khủng hoảng bị máy chủ tự bỏ).

## Cấu trúc thư mục

```
index.html            Trang chủ: Tàu Marcom SHS
product.html          Product Marketing
cms.html              Quản trị dữ liệu
marcom.html           MARCOM OVERVIEW (đọc thêm Sheet Số liệu kênh và Sheet SHS SOCIAL LISTENING)
kanban.html           Bảng việc Marcom (Kanban) + Ma Lôm Côm
mabut.html            Ma Bút: rà nội dung trước khi phát hành
assets/malomcom.js    Hình Ma Lôm Côm, 16 biểu cảm (ảnh mail ở assets/malomcom/*.png, vẽ bằng tools/malomcom_png.py)
assets/maagents.js    Các chú Ma còn lại: mỗi chú một màu, một món đồ riêng, 3 biểu cảm theo việc (Ma Số xanh dương, Ma Tai tím, Ma Soi xanh ngọc, Ma Bút hồng, Ma Lịch cam, Ma Loa đỏ, Ma Quỹ vàng, Ma Vắt vàng chanh, Ma Xó xanh xám, Ma Cắt kem). Thêm Ma mới: thêm một mục vào SPEC
assets/config.js      URL máy chủ API
assets/common.js      Đăng nhập, gọi API, đọc CSV, tiện ích dùng chung
assets/common.css     Giao diện đăng nhập, hộp thoại, thông báo
assets/cms.js         Logic trang Quản trị dữ liệu
assets/logo.png       Logo SHS (bản dùng trên nền sáng)
apps-script/          Code máy chủ (dán vào Google Apps Script)
so-lieu-kenh/         Code dán vào Apps Script của Sheet Số liệu kênh (Sukien.gs: 7 sự kiện GTM trên website, tab GA4_Su_kien_Ngay)
vendor/               Thư viện đóng gói sẵn, không phụ thuộc CDN
```

## Thư viện

Tất cả đóng gói trong `vendor/`, kèm file giấy phép:

| Thư viện | Phiên bản | Giấy phép |
|---|---|---|
| Jspreadsheet CE | 4.13.4 | MIT |
| jSuites | 4.17.7 | MIT |
| Chart.js | 4.4.1 | MIT |
| SheetJS Community | 0.18.5 | Apache-2.0 |

---
TT.Marcom — Công ty CP Chứng khoán Sài Gòn – Hà Nội (SHS)

## API 2.9.2 (sửa an toàn sau audit 26/12/2026)

Dán đè `Code.gs` (Mã.gs), `Kanban.gs`, `MaLomCom.gs`, `MaXo.gs`, `MarcomTong.gs`, Lưu, **Quản lý các bản triển khai → Phiên bản mới**. `so-lieu-kenh/Sukien.gs` dán riêng vào project Sheet Số liệu kênh.

- Chặn chèn công thức vào Sheet (`safeCell_`), sửa/xóa thảo luận Bảng việc trong khóa, escape mã thẻ trên Bảng việc, tắt chạy công thức trong lưới Quản trị dữ liệu.
- Overview: bỏ tên Ngân hàng TMCP Sài Gòn - Hà Nội (SHB) trước khi dò SHS, giống SHS Listening (25/12); chuẩn hóa tiêu đề và sắc thái trước khi lọc.
- Sukien.gs: chiều GA4 nào lỗi thì giữ số cũ của chiều đó.

## API 2.12.0 (Ma Cắt gửi mail bằng tên riêng, 28/12/2026)

1. Script properties: thêm `MACAT_MAIL_TO` (người nhận, cách nhau dấu phẩy). `MAXO_MAIL_TO` giữ nguyên.
2. Dán đè `Code.gs` (Mã.gs), `MaXo.gs`, Lưu, **Quản lý các bản triển khai → Phiên bản mới**.

Mail đi từ tài khoản triển khai Apps Script, hiện tên "Ma Cắt", tối đa 3 mail/ngày. Gọi từ `maxo.html?ma=1` trên trình duyệt đã cấp phiên Ma Xó: `await MAXO.mail(tiêu đề, html, 'macat')`.

## API 2.13.0 (lịch Google tự gửi mail Ma Cắt, 28/12/2026)

Thêm file `MaCat.gs`, dán đè `Code.gs` (Mã.gs) và `MaXo.gs`, Lưu, triển khai phiên bản mới, rồi chạy `macatBatLich` một lần. Lịch `macatQuet` 15 phút một lần (9h–21h) đọc folder Drive công khai của Ma Cắt; folder mới có `Mail_Ma_Cat.json` thì gửi một mail. Thử: chạy `macatThu` (chỉ gửi người nhận đầu tiên). Tắt: `macatTatLich`.

## API 2.14.0 (đèn trạng thái các Ma, bản nháp 28/12/2026)

Trang chủ hiện đèn xanh / vàng / đỏ / xám cho từng Ma và Phòng máy số liệu, chấm mỗi giờ từ dấu vết thật (nhật ký, giờ gửi mail, ngày mới nhất của số liệu). Vấn đề mới thì gửi một mail, mỗi vấn đề báo một lần, tối đa 3 mail/ngày.

1. Script properties: thêm `TT_MAIL_TO` (người nhận cảnh báo). Bỏ trống thì chỉ có đèn, không có mail.
2. Thêm file `TrangThai.gs`; dán đè `Code.gs` (Mã.gs), `MaXo.gs`, `MarcomTong.gs`; Lưu; **Quản lý các bản triển khai → Phiên bản mới**.
3. Chạy `ttBatLich` một lần. Tắt: `ttTatLich`.

Lịch, thời gian chờ và ngưỡng số liệu cũ nằm trong biến `TT` ở đầu `TrangThai.gs`. Sửa phần chấm đèn thì chạy `node tools/thu-den-trang-thai.js` trước. Đèn chưa đọc được mail bị trả lại (cần thêm quyền đọc Gmail); hiện chỉ so người nhận với danh bạ Bảng việc. Ma Vắt chạy ngoài dashboard nên để xám.

## API 2.25.0 (Ma Loa: đổi giờ đăng qua Zalo, 31/12/2026)

- Người duyệt nhắn "đổi giờ 4821 14h30", "đăng LinkedIn 9h sáng mai", "đăng ngay 4821", "ok 4821 đăng ngay": bot đổi giờ luôn (`dbzGioY_`, `dbzGioLenh_`). Câu chưa rõ như "đăng sớm nhé" thì bot hỏi lại, "đúng" mới đổi.
- Bài đã giao hẹn giờ cho kênh: gỡ lịch cũ trước; gỡ không được thì giữ giờ cũ và báo.
- Đổi 3 tệp: Code, DangBaiZalo, DangBaiNhom. Quay lại: phiên bản 63.

## API 2.24.1 (Ma Loa: bài đã xóa trên kênh, 31/12/2026)

- Trang Ma Loa, bấm bài "Đã đăng" có nút **Đã xóa trên kênh**: chỉ ghi nhận, không gọi kênh. Kênh đó thôi tính trùng nên gửi lại đúng caption cũ được. Câu báo trùng chỉ luôn cách này.
- Đổi 2 tệp: Code, DangBai và trang dangbai.html. Quay lại: phiên bản 62.

## API 2.24.0 (Ma Loa: link "Thêm ảnh", 31/12/2026)

- Tin tóm tắt của bot có link thêm ảnh: mở trên điện thoại, chọn cả loạt, kéo đổi thứ tự, bỏ bớt, lưu. Bot gửi lại bài với mã mới, vẫn phải duyệt.
- Trang mới `themanh.html` không cần key. Link có chữ ký riêng từng bài (`dbaKy_`), chỉ đụng được ảnh của đúng bài đó và chỉ khi bài đang chờ duyệt; không đọc caption, không duyệt được. Chỉ nhận JPG, PNG, tối đa 10 ảnh mỗi bài, 40 lần tải mỗi 6 giờ. Muốn hủy mọi link cũ: xóa `DB_ZALO_KHOA` rồi bấm nối Zalo lại.
- Bài có video thì không có link này.

Đổi 3 tệp: Code, DangBaiZalo, DangBaiNhom, và thêm `themanh.html`. Đưa trang lên trước, rồi mới triển khai mã. Quay lại: phiên bản 61 (đi cùng một lần với 2.23.0).

## API 2.23.0 (Ma Loa: hẹn giờ trên kênh, đúng thứ tự ảnh, LinkedIn giữ bản Facebook, lệnh "hướng dẫn", 31/12/2026)

- Bài nhiều ảnh trên Facebook lên ngược thứ tự đã duyệt. Nay cả danh sách ảnh nằm trong một trường; đăng xong đọc lại, còn khác thì ghi vào nhật ký lượt đăng.
- LinkedIn giữ nguyên bản Facebook đã duyệt, chỉ chỉnh nhẹ: mã bỏ emoji, địa chỉ, link, hashtag thừa (`dbLiSach_`), AI chỉ được tỉa vế thừa. Bản AI có câu nào không nằm trong caption thì bỏ (`dbLiLech_`), dùng bản làm sạch. Mẫu mức chỉnh ở `DB_LI_MAU`.
- Mô tả YouTube theo cùng quy tắc (`dbTia_`), giữ link, bỏ link Facebook. Tiêu đề YouTube được viết lại nhưng mọi chữ và số phải có trong caption (`dbTdLech_`); không phương án nào đạt thì bắt viết lại một lần, vẫn sai thì lấy dòng đầu caption. Máy không bắt được nghĩa sai ghép từ chữ đúng, người duyệt vẫn đọc tiêu đề.
- Hẹn giờ trên chính kênh: bài đã duyệt được giao trước cho Facebook và Buffer (LinkedIn) kèm giờ đăng, tới giờ kênh tự đăng. Trạng thái mới "Đã hẹn giờ", cột mới "Hẹn trên kênh". Hủy, sửa, đổi giờ, dừng, tắt đăng thật đều gỡ bài hẹn trên kênh trước; gỡ chưa được thì báo rõ và lượt quét sau gỡ tiếp. Video Facebook, YouTube và bài duyệt trước bản này vẫn đăng theo lượt quét. Bỏ LinkedIn khỏi hẹn giờ: sửa `DB.HEN`.
- Lịch quét `dbQuet` 10 phút một lần để giao bài, kiểm bài, gửi link và đăng phần không hẹn được. Lượt quét đầu tiên sau khi triển khai tự đổi lịch, không phải bấm. Xem tổng thời gian chạy trong mục Lần thực thi, so với mức 90 phút mỗi ngày của tài khoản gmail.
- Bài Facebook lên xong thì xem thử như người chưa đăng nhập (`dbFbAn_`); không xem được thì ghi nhật ký, báo mail và nhóm Zalo. Bài Top 30 ngày 30/12 chỉ người có vai trò trong app Meta thấy.
- Bot báo link theo ngày: kênh đăng cùng ngày gộp một tin, kênh hẹn hôm khác báo sau khi lên. Tới 80% lượt tin tháng thì nhắc một lần, tới 95% thì chỉ còn gửi bài chờ duyệt và bài lỗi (`dbzNhan_`).
- Link bài Facebook dùng tên trang thay cho mã trang, vì app Facebook không mở được dạng mã trang. Trang Ma Loa tự đổi cả link đã lưu từ trước.
- Nhắn `hướng dẫn` (hoặc `cách dùng`, `lệnh`, `cú pháp`, `help`) trong nhóm hay chat riêng: bot gửi một tin đủ lệnh và hai cách gửi ảnh, kèm kênh nào đang đăng thật. Nhắn `cách gửi ảnh` thì chỉ gửi phần ảnh. Không gọi Gemini.
- Mọi hướng dẫn lấy từ một bảng `DBZ_LENH` (DangBaiZalo.gs). Thêm lệnh thì thêm một dòng; bộ thử nhắn từng câu mẫu để hướng dẫn luôn khớp với mã.
- Mỗi lệnh ghi y nguyên cách gõ, kèm tag bot, lấy đúng tên bot Zalo trả về. Dán lại bản hướng dẫn vào nhóm thì bot bỏ qua, không coi là bài mới.
- Bài phải duyệt lại do vừa bật đăng thật: bot nói đúng lý do đó, không còn ghi "vừa được sửa".

Đổi 7 tệp: Code, MaButCheck, TrangThai, DangBai, DangBaiKenh, DangBaiZalo, DangBaiNhom, và trang dangbai.html. Quay lại: phiên bản 61.

## API 2.22.0 (Ma Loa: duyệt bản nháp qua Zalo, 30/12/2026)

- Người duyệt nhắn `ok 1285` với bài đã thành bản nháp: bot nhắc bài đang là nháp, đăng kênh nào, mấy ảnh, vì sao bị trả, rồi chờ "đúng" mới lên lịch. Nháp còn thiếu nội dung thì bot nói thiếu gì. Nháp vừa đổi sau câu hỏi thì hỏi lại.
- `dbDuyet_` nhận `nhap: true` chỉ từ bot; trang vẫn phải mở bản nháp rồi bấm Duyệt và lên lịch.

Đổi 4 tệp: Code, DangBai, DangBaiZalo, DangBaiNhom. Không đổi trang. Quay lại: phiên bản 60.

Cùng ngày, chỉ đổi `dangbai.html` (không đổi API): khung Bản nháp có nút Xóa (gọi `dangbai.huy`, tệp trên Drive giữ nguyên; hiện với người có quyền Quản lý hoặc người tạo bài); thanh dưới liệt kê tối đa 3 điểm nên xem lại và bỏ hai dòng nhắc về cách duyệt khi người đang mở trang có quyền duyệt.

## API 2.21.0 (Ma Loa: xem trước đủ ảnh, xếp thứ tự ảnh, thư mục Drive, 30/12/2026)

- Xem trước hiện đủ ảnh theo lưới gần giống Facebook, LinkedIn, bấm để phóng to. Người duyệt mở bài ở máy khác cũng thấy ảnh: `dangbai.tep.xem` trả ảnh thu nhỏ, chỉ của tệp do Ma Loa tải lên.
- Cột nhập có ảnh nhỏ đánh số, kéo hoặc bấm mũi tên để đổi thứ tự. Chọn nhiều tệp một lúc thì xếp theo tên tệp.
- Trong Zalo: `xếp ảnh 1285: 3 1 2`, `ảnh 3 lên đầu`, `bỏ ảnh 2`, hoặc ghi số kèm từng ảnh lúc gửi. Không gọi AI. Số không khớp thì bot hỏi lại.
- Tệp vào thư mục `Ma Loa/2026-12` trên Drive của Marcom (`DB_THU_MUC` tự ghi). Lần đầu gom các tệp `MaLoa ...` đang nằm ngoài cùng. Thư mục trục trặc thì tệp vào thẳng Drive như cũ.
- Sửa bài đang chờ duyệt rồi lưu thì vẫn chờ duyệt. Bản nháp nằm đầu trang. Thông báo không che nút Duyệt. Bot gặp bản nháp thì gửi kèm link mở bài.

Không cần quyền Google mới. Quay lại: phiên bản 59.

## API 2.20.0 (Ma Loa: nhận ảnh gửi rời, không hứa suông, sửa lỗi tìm bằng thử ngẫu nhiên, 30/12/2026)

- Zalo chỉ chuyển cho bot tin có tag bot, nên ảnh gửi rời trong nhóm không tới. Người từng tag bot trong nhóm được gửi ảnh, hoặc cả bài, vào chat riêng với bot: ảnh tự ghép vào bài đang thiếu ảnh của người đó, xếp theo giờ gửi, giữ nguyên chữ, không gọi AI. Bản tóm tắt vẫn vào nhóm, duyệt vẫn trong nhóm (`DB_ZALO_QUEN`, xóa khi gỡ nhóm).
- Nhiều bài cùng thiếu ảnh thì bot hỏi mã. `thêm ảnh 4821` kèm ảnh là thêm, `thay ảnh 4821` là thay.
- Bài gửi qua Zalo chưa có ảnh: duyệt thì bot hỏi lại một câu, "CBQL đã phê duyệt" thì không lên lịch.
- Câu nhờ về ảnh trả lời bằng mẫu có sẵn. Câu AI tự nhận việc ("em ghi nhận", "em sẽ") không được gửi.
- Tải ảnh, video từ trang báo "Drive chưa cho tải tệp lên": `appsscript.json` chưa bật dịch vụ Drive v3 nên Drive từ chối lệnh gọi thẳng. Thêm dịch vụ vào manifest, quyền `drive.file` giữ nguyên. Lỗi giờ kèm mã Drive trả về. Phải chép cả manifest khi đưa lên.
- Nhật ký chạy ghi tên các trường của tin có tệp, không ghi nội dung.

### Sửa lỗi tìm được bằng thử ngẫu nhiên

Trạng thái của một bài, các điều luôn phải đúng và danh sách lỗi đã sửa: [tools/MA-LOA-TRANG-THAI.md](tools/MA-LOA-TRANG-THAI.md).

```
node tools/thu-dang-bai.js                      # 267 ca viết tay, dưới 5 giây
node tools/thu-ngau-nhien.js                    # 500 chuỗi thao tác bất kỳ, khoảng 15 giây
node tools/thu-ngau-nhien.js --lai 1234         # xem lại đúng chuỗi số 1234
```

Sửa bất cứ tệp `DangBai*.gs` nào thì chạy cả hai trước khi đưa lên. Không đổi trang, không cần quyền Google mới.

## API 2.19.0 (Ma Loa: bot Zalo gửi ít tin hơn, nói tự nhiên hơn, tự chọn kênh hợp nội dung, 29/12/2026)

- Mỗi bài đúng một tin tóm tắt: giờ dự kiến và dòng đầu từng kênh, điểm nên xem lại, link `#bai=` để xem đủ. Nhiều bài cùng lúc thì ghép chung tin.
- Bản sửa: một tin, kèm nguyên văn phần vừa sửa, làm ngay trong lượt nhận tin. Bỏ các tin báo đã nhận; chỉ hỏi khi thiếu caption. Bài được sửa trên trang thì chỉ báo ngắn mã mới.
- Đăng xong mọi kênh mới báo, gộp một tin. Kênh lỗi hoặc cần người xem thì báo ngay.
- Một vòng gửi, sửa một lần, duyệt, đăng tốn 4 tin; mỗi lần sửa thêm là một tin.
- Lời bot viết sẵn trong mã, đổi câu mở theo mã bài (`dbzCau_`), không gọi AI.
- Chọn kênh: AI xét luôn trong lượt soạn bài (`DB_HOP` ở DangBaiKenh.gs là tiêu chí). Kênh không hợp thì không tạo lượt đăng, lý do lưu ở cột cuối tab Bài và hiện trên trang, trong tin chờ duyệt. AI bận thì chỉ để Facebook, best cut không tự đăng.
- `thêm LinkedIn`, `bỏ YouTube`, `chỉ đăng Facebook`: đổi kênh bằng một câu, ra mã mới, phải duyệt lại. Bản của kênh bị bỏ giữ 6 giờ nên thêm lại không gọi AI. Bài đã duyệt thì người duyệt chỉ bớt được kênh. Caption có dòng đầu hoặc dòng cuối dặn kênh thì làm theo.
- Sửa chữ theo lời nhắn dùng Flash Lite trước, để dành lượt model viết hay cho lúc soạn bài. Bản sửa rơi mất nhiều chữ hoặc đụng kênh không được nhờ thì bỏ phần đó.
- `xem 4821`, `xem 4821 LinkedIn`: gửi nguyên văn cho người không mở được dashboard. Lời cảm ơn, chuyện phiếm thì bot không đáp.
- Thẻ Cài đặt hiện số tin đã gửi trong tháng so với hạn mức 3.000 (`DB_ZALO_DEM`, đếm gần đúng).

## API 2.18.0 (Ma Loa: gửi và duyệt bài trong nhóm Zalo, 29/12/2026)

- File mới `DangBaiNhom.gs`. Thêm bot vào nhóm, người đã nối Zalo tag bot và nhắn `nối nhóm`; từ đó bài chờ duyệt vào nhóm. `gỡ nhóm` để quay lại nhắn riêng. Mỗi lúc một nhóm.
- Gửi bài: tag bot kèm caption và ảnh, hoặc link Drive của ảnh, video (mở cho ai có link). Bot gom ảnh 1 phút, chép ảnh về Drive của Marcom, soạn ba bản rồi gửi lại kèm mã. Làm lại bài đã gửi: `sửa 4821` kèm caption mới.
- Ai trong nhóm cũng gửi bài và nhờ sửa chữ được. Chỉ người đã nối Zalo và còn quyền Quản lý mới duyệt, trả, dừng (`dừng 4821`, `dừng hết`).
- Tự xác nhận: ai trong nhóm nhắn `ok 4821 - CBQL đã phê duyệt` thì bài lên lịch, ghi tên người xác nhận, chờ ít nhất 30 phút mới đăng. Bài còn mục cần xác nhận hoặc điểm máy cảnh báo thì vẫn chờ người duyệt. Bot không kiểm được lời xác nhận, nên nhóm chỉ để người Marcom.
- Mỗi bài kèm giờ đăng dự kiến từng kênh và link quản lý `dangbai.html#bai=<mã>`: chưa duyệt thì mở để tự sửa rồi gửi lại (cần key có quyền Làm), đã duyệt thì mở lịch đăng. Báo lại sau khi duyệt.
- Câu nói thường do Gemini đoán ý. Máy chỉ duyệt thẳng khi câu có lời duyệt rõ, không có chữ ngụ ý chờ, sửa, phủ định, và chỉ có một bài để hiểu; còn lại bot hỏi lại và chờ chữ "đúng". Hết lượt AI thì vẫn dùng được các mẫu câu.
- Sửa chữ qua Zalo: bản sửa có số không nằm trong bài hay trong lời nhắn thì bỏ. Bản mới có mã mới, phải duyệt lại.
- Đăng xong, lỗi hay chưa chắc đã lên, bot báo lại đúng nơi duyệt.
- Giới hạn của Zalo: trong nhóm bot chỉ thấy tin có tag bot hoặc trả lời tin của bot, không thấy nội dung tin được trích. Tính năng nhóm còn thử nghiệm.
- Script property máy tự ghi: `DB_ZALO_NHOM`, `DB_ZALO_TEN`, `DB_ZALO_GOM_…` (bài đang gom, tự xóa).

## API 2.17.0 (Ma Loa: duyệt bài qua bot Zalo, 29/12/2026)

- File mới `DangBaiZalo.gs`. Bài vào "Chờ duyệt" thì bot nhắn đủ các bản kèm mã 4 số cho người duyệt; trả lời `ok 4821` để duyệt, `trả 4821 lý do` để gửi lại, `ds` để xem danh sách. Chỉ chat riêng, không nghe trong nhóm.
- Bật: tạo bot ở OA Zalo Bot Manager, dán token vào Script property `DB_ZALO_TOKEN` (chỉ dán ở đây). Người có quyền Quản lý mở Ma Loa, thẻ Cài đặt, bấm "Nối Zalo của tôi" rồi nhắn mã 6 số cho bot. Tắt: xóa property.
- An toàn: quyền Quản lý được kiểm lại ở mỗi tin trả lời; mã bài gắn với đúng bản đã gửi, bài sửa sau đó phải duyệt bằng mã mới; "ok nhưng..." không được tính là duyệt.
- 2.17.1: nhận tin bằng webhook, địa chỉ `/exec?zalo=<khóa>`; khóa máy tự tạo, nằm ở Script property `DB_ZALO_KHOA`. Bản 2.17.0 hỏi tin mỗi phút bằng `getUpdates` nên bỏ sót tin. Bấm "Nối Zalo của tôi" là đăng ký lại địa chỉ, cần làm sau khi đổi token hoặc tạo deployment mới.
- Lịch mỗi phút (`dbZalo`) chỉ để gửi bài mới chờ duyệt, gửi xong tự tắt.
- Gói Basic miễn phí của Zalo Bot: 50 người mỗi bot, 3.000 tin mỗi tháng.

## API 2.16.0 (Ma Loa: giao diện mới, duyệt theo Zalo, chuẩn viết từng kênh, 29/12/2026)

- `dangbai.html` mới: 5 thẻ, xem trước ba kênh, đổi tiêu đề một lần bấm, lịch tuần, link mở thẳng bài cần duyệt.
- Cách duyệt (Super Admin chọn ở Cài đặt): mặc định mọi bài có người duyệt trên trang; hoặc "đã duyệt trên Zalo" thì người nhập tự lên lịch bài sạch, bài có điểm lệch vẫn phải chờ. Script properties `DB_DUYET`, `DB_NGUOI_DUYET`.
- Chuẩn viết Facebook, YouTube, LinkedIn viết lại, nằm ở `MB_KENH` trong `MaButCheck.gs`, dùng chung cho Ma Bút và Ma Loa. Sửa một chỗ là cả hai đổi.
- Lời dặn viết lại: mỗi kênh một luận điểm, 3 phương án dòng đầu, gợi ý chữ trên ảnh bìa. Sửa lỗi bản LinkedIn viết thường đầu câu.
- Gemini: gói miễn phí tính lượt riêng từng model, nên mỗi việc có thứ tự model riêng (`MB_GEMINI.THU_TU` trong `MaButAI.gs`), hết lượt thì tự sang model kế tiếp và ghi tên model đã viết. `GEMINI_MODEL` chỉ ép cho Ma Bút rà bài.
- Tự sửa lỗi máy hay mắc: bỏ mốc chương bịa, bỏ link trong bài LinkedIn, trả lại đúng dấu của caption gốc.
- Chạy tay trong trình soạn mã, chỉ đọc: `dbSoiFacebook` so các cách viết trên số của Fanpage, `dbThuViet` và `dbThuVietLite` cho AI viết lại một caption cũ.

## API 2.15.1 (Ma Loa: dòng đầu viết hoa, 29/12/2026)

- Caption Facebook, LinkedIn: dòng đầu tự viết hoa hết (`dbHoa_`), trừ link, hashtag, @tên. Dòng đầu dài hơn 120 ký tự thì để nguyên và nhắc tách dòng tiêu đề.
- Tiêu đề YouTube: mặc định viết thường. Sáng thứ Hai Ma Loa so lượt xem hai kiểu tiêu đề của chính kênh, nhóm viết hoa hơn từ 25% (mỗi nhóm từ 8 video) thì đề xuất đổi.

## API 2.15.0 (Ma Loa đăng bài đã duyệt, 29/12/2026)

Trang `dangbai.html`: nhập caption Facebook đã duyệt kèm ảnh, video; Ma Loa viết lại cho YouTube, LinkedIn; người có quyền Quản lý duyệt cả ba bản; máy chọn giờ, đăng, đo sau 1, 3, 7 ngày. Best cut của Ma Cắt tự vào hàng chờ duyệt. Mặc định chạy thử, chỉ Super Admin bật đăng thật từng kênh.

1. Dự án chủ kênh YouTube (tài khoản chủ kênh, KHÔNG phải tài khoản dashboard): dán `youtube-chu-kenh/`, Script property `MLY_CHO` = email tài khoản chạy dashboard, triển khai web app.
2. Dashboard: thêm file `DangBai.gs`, `DangBaiKenh.gs`; dán đè `Code.gs` (Mã.gs), `TrangThai.gs`, `appsscript.json`; Lưu.
3. Script properties: `DB_FB_TOKEN`, `DB_BUFFER_KEY` (khóa, chỉ dán ở đây), `DB_YT_URL` (địa chỉ `/exec` của bước 1), `DB_MAIL_TO` (người nhận mail báo lỗi, bỏ trống thì không gửi).
4. Chạy `dbChuanBi`: Google hỏi thêm quyền (tệp Drive do dashboard tạo, thẻ danh tính), rồi kiểm ba kênh và bật lịch. Không đăng gì.
5. **Quản lý các bản triển khai → Phiên bản mới**. Làm bước 4 trước để dashboard không bị ngắt vì thiếu quyền.

`appsscript.json` từ bản này khai rõ `oauthScopes`; thêm dịch vụ Google mới thì phải thêm quyền vào đó. Tắt lịch: `dbTatLich`. Thử không cần Google: `node tools/thu-dang-bai.js`.
