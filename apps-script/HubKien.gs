/* Tổ Kiến Marcom SHS (trang chủ dashboard) — TT.Marcom SHS
 * Nội dung từng khoang nằm ở tab "To_Kien" của Sheet này, chỉ đọc được khi có key.
 * Repo công khai nên KHÔNG ghi tên người hay việc cụ thể vào file này.
 * Lần đầu gọi, nếu tab chưa có: tạo tab và điền bản mẫu từ HUB_SEED (file HubKien_Seed.gs, chỉ dán vào Apps Script, không đưa lên repo).
 *
 * Cách ghi trong tab To_Kien (mỗi dòng một khoang, 9 khoang cố định theo ID):
 *  - Trạng thái: Đang chạy / Hệ thống sẵn có / Đề xuất / Còn trống
 *  - Agent: mỗi dòng "Tên | việc làm | chạy" hoặc "Tên | việc làm | đề xuất"
 *  - Người: mỗi dòng "Mr Hiệp | việc làm" (thêm "| ảnh: A1" nếu đã có hình vẽ riêng)
 *  - Hệ thống: mỗi dòng một hệ thống đang dùng
 */
var HUB_SHEET = 'To_Kien';
var HUB_COLS = [['id', 'ID'], ['name', 'Tên khoang'], ['state', 'Trạng thái'], ['label', 'Dòng trạng thái'],
  ['agent', 'Agent'], ['people', 'Người'], ['sys', 'Hệ thống'], ['next', 'Tiếp theo'], ['at', 'Cập nhật']];

function hubGet_(s) {
  var sh = ss_().getSheetByName(HUB_SHEET);
  if (!sh) {
    sh = sheet_(HUB_SHEET, HUB_COLS);
    var seed = (typeof HUB_SEED !== 'undefined' && HUB_SEED) || [];
    if (seed.length) writeTable_(sh, HUB_COLS, seed);
    sh.setColumnWidths(5, 3, 320);
    sh.getRange(2, 5, Math.max(sh.getMaxRows() - 1, 1), 3).setWrap(true);
  }
  var rows = readTable_(sh, HUB_COLS).map(function (r) {
    var o = {};
    HUB_COLS.forEach(function (c) {
      var v = r[c[0]];
      o[c[0]] = (v instanceof Date) ? Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy') : String(v === null || v === undefined ? '' : v).trim();
    });
    return o;
  }).filter(function (r) { return r.id; });
  return { ok: true, rows: rows, at: nowIso_() };
}
