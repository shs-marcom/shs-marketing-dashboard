/**
 * Sổ cấu hình chung cho agent Marcom (Google Sheet riêng trên tài khoản Marcom).
 *
 * cfg_(khoa, macDinh) đọc giá trị của một khóa trong sổ. Mọi tab dùng chung 6 cột:
 *   khoa | gia_tri | mo_ta | nguon | trang_thai | ngay
 * Chỉ dùng dòng có trang_thai "Đã chốt" hoặc "Suy ra từ file".
 *
 * An toàn khi triển khai: chưa đặt Script property SO_CAU_HINH_ID, sổ không mở được,
 * hoặc sổ không có dòng dùng được cho khóa đó, thì trả macDinh (giá trị đang ghi trong mã),
 * nên bản này không đổi hành vi cho tới khi đặt property.
 *
 * Sổ đọc một lần mỗi lượt chạy, cache 10 phút. Không ghi email hay token vào repo này;
 * email nhân sự nằm ở tab MEMBERS của Sheet MARCOM BOARD.
 */
var SCH = {
  P_ID: 'SO_CAU_HINH_ID',
  CACHE: 'so_cau_hinh_v1',
  TTL: 600,
  OK: { 'Đã chốt': 1, 'Suy ra từ file': 1 }
};
var SCH_MAP_ = null;

function schMap_() {
  if (SCH_MAP_) return SCH_MAP_;
  var cache = CacheService.getScriptCache(), raw = cache.get(SCH.CACHE);
  if (raw) {
    try { return (SCH_MAP_ = JSON.parse(raw)); } catch (e) { /* đọc lại từ sổ */ }
  }
  var id = String(PropertiesService.getScriptProperties().getProperty(SCH.P_ID) || '').trim();
  if (!id) return (SCH_MAP_ = {});
  var map = {};
  try {
    SpreadsheetApp.openById(id).getSheets().forEach(function (sh) {
      var v = sh.getDataRange().getValues();
      for (var i = 1; i < v.length; i++) {
        var k = String(v[i][0] || '').trim(), val = String(v[i][1] == null ? '' : v[i][1]).trim();
        if (k && val && SCH.OK[String(v[i][4] || '').trim()]) map[k] = val;
      }
    });
  } catch (e) {
    console.warn('Không đọc được sổ cấu hình, dùng giá trị mặc định trong mã: ' + e);
    return (SCH_MAP_ = {});
  }
  try { cache.put(SCH.CACHE, JSON.stringify(map), SCH.TTL); } catch (e) { /* cache đầy thì bỏ qua */ }
  return (SCH_MAP_ = map);
}

/** Giá trị của khóa trong sổ, hoặc macDinh khi sổ chưa có giá trị dùng được. */
function cfg_(khoa, macDinh) {
  var v = schMap_()[khoa];
  return v === undefined ? macDinh : v;
}

/** URL trang Tàu Marcom, luôn kết thúc bằng "/". */
function cfgDashboardUrl_() {
  return String(cfg_('dashboard.url', 'https://shs-marcom.github.io/shs-marketing-dashboard/')).replace(/\/?$/, '/');
}
