/**
 * Ảnh gốc của từng người trên Tàu Marcom (thẻ cá nhân khi bấm vào người).
 * Ảnh KHÔNG để trong repo (repo công khai). Ảnh nằm trong một thư mục Google Drive riêng,
 * đặt tên theo mã hình vẽ: A1.jpg, A2.jpg ... (khớp "| ảnh: A1" trong assets/hub-data.js).
 * ID thư mục để ở Script Properties: HUB_PHOTO_FOLDER. Chỉ ai đăng nhập bằng key mới gọi được.
 * Ảnh nên nhỏ (khoảng 480px, dưới 70KB) để vừa bộ nhớ đệm.
 */
var HUB_ANH = { PROP: 'HUB_PHOTO_FOLDER', EXT: ['jpg', 'jpeg', 'png', 'webp'], CACHE_SEC: 21600 };

function hubPhoto_(s, b) {
  var av = String((b && b.av) || '').toUpperCase();
  if (!/^A\d{1,3}$/.test(av)) throw new Error('Mã ảnh không hợp lệ');
  var cache = CacheService.getScriptCache(), key = 'hubanh_' + av;
  var hit = cache.get(key);
  if (hit !== null) return { ok: true, av: av, url: hit || '' };
  var folderId = PropertiesService.getScriptProperties().getProperty(HUB_ANH.PROP);
  if (!folderId) return { ok: true, av: av, url: '', note: 'Chưa đặt HUB_PHOTO_FOLDER' };
  var folder = DriveApp.getFolderById(folderId), url = '';
  for (var i = 0; i < HUB_ANH.EXT.length && !url; i++) {
    var it = folder.getFilesByName(av + '.' + HUB_ANH.EXT[i]);
    if (it.hasNext()) {
      var blob = it.next().getBlob();
      url = 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
    }
  }
  try { if (url.length < 95000) cache.put(key, url, HUB_ANH.CACHE_SEC); } catch (e) {}
  return { ok: true, av: av, url: url };
}
