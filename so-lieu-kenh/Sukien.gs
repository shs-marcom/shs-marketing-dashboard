/**
 * SHS Marcom – Sự kiện website nhóm P1 (GTM phiên bản 4, chạy từ 16/12/2026)
 * ----------------------------------------------------------------------------------------------
 * CHỈ ĐỌC GA4. Ghi vào tab GA4_Su_kien_Ngay để dashboard Marcom đọc.
 * Không sửa Code.gs hay Website.gs. Chạy riêng bằng trigger của file này (installSukienTrigger).
 *
 * Một dòng = Ngày × Sự kiện × Chiều × Giá trị chiều.
 *  - Chiều "Tổng": tổng lượt và người dùng của sự kiện trong ngày.
 *  - Các chiều khác lấy từ custom dimension trên GA4 (customEvent:<tham số>), chỉ có số từ 16/12/2026.
 * "Người dùng" là người dùng trong ngày; cộng nhiều ngày sẽ đếm trùng, dashboard chỉ cộng "Lượt".
 */

const SK = {
  GA4_PROPERTY: '471070288',            // Website SHS
  SHEET: 'GA4_Su_kien_Ngay',
  START: '2026-12-16',                  // ngày GTM phiên bản 4 chạy
  DAILY_HOUR: 7,
  EVENTS: ['open_account_click', 'app_download_click', 'report_file', 'report_read',
    'login_click', 'hotline_click', 'social_click'],
  // Chiều nào đi với sự kiện nào (theo thẻ GTM)
  DIMS: {
    page_type:       ['open_account_click', 'app_download_click', 'hotline_click', 'report_read', 'report_file', 'login_click', 'social_click'],
    cta_location:    ['open_account_click', 'app_download_click', 'hotline_click'],
    app_store:       ['app_download_click'],
    file_action:     ['report_file'],
    button_position: ['report_file'],
    report_category: ['report_file', 'report_read'],
    report_title:    ['report_file', 'report_read'],
    read_trigger:    ['report_read'],
    social_network:  ['social_click'],
  },
};

const SK_HEADERS = ['Ngày', 'Sự kiện', 'Chiều', 'Giá trị', 'Lượt', 'Người dùng', 'Cập nhật lúc'];

/** Chạy tay hoặc theo trigger. */
function runSukien() {
  const yday = Utilities.formatDate(new Date(Date.now() - 864e5), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  if (yday < SK.START) { log_('Website: sự kiện P1', 'OK', 0, 'Chưa tới ngày có số (từ ' + SK.START + ')'); return; }
  try {
    const n = pullWebEvents();
    log_('Website: sự kiện P1', 'OK', n, 'Tab ' + SK.SHEET);
  } catch (e) {
    log_('Website: sự kiện P1', 'LỖI', 0, String(e && e.message ? e.message : e));
  }
}

function pullWebEvents() {
  const now = stamp_();
  const out = [];
  const failed = [];   // chiều lỗi lần này: giữ số cũ của chiều đó thay vì xóa trắng
  // Tổng theo sự kiện
  skReport_(null, SK.EVENTS).forEach(r => out.push([r.date, r.event, 'Tổng', '', r.count, r.users, now]));
  // Theo từng chiều
  Object.keys(SK.DIMS).forEach(dim => {
    let rows = [];
    try {
      rows = skReport_(dim, SK.DIMS[dim]);
    } catch (e) {
      log_('Website: sự kiện P1', 'LỖI', 0, dim + ': ' + String(e && e.message ? e.message : e));
      failed.push(dim);
      return;
    }
    rows.forEach(r => out.push([r.date, r.event, dim, r.value, r.count, r.users, now]));
  });
  out.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : (a[2] < b[2] ? -1 : 1)));

  const sh = getSheet_(SK.SHEET, SK_HEADERS);
  if (failed.length && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, SK_HEADERS.length).getValues()
      .filter(r => failed.indexOf(String(r[2])) >= 0)
      .forEach(r => out.push(r));
    out.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : (a[2] < b[2] ? -1 : 1)));
  }
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  if (out.length) {
    sh.getRange(2, 1, out.length, 4).setNumberFormat('@');
    sh.getRange(2, 1, out.length, SK_HEADERS.length).setValues(out);
  }
  return out.length;
}

/** Một báo cáo GA4: ngày × eventName (× customEvent:dim), lọc đúng danh sách sự kiện. */
function skReport_(dim, events) {
  const dims = [{ name: 'date' }, { name: 'eventName' }];
  if (dim) dims.push({ name: 'customEvent:' + dim });
  const res = [];
  let offset = 0;
  while (true) {
    const rep = AnalyticsData.Properties.runReport({
      dateRanges: [{ startDate: SK.START, endDate: 'yesterday' }],
      dimensions: dims,
      metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }],
      dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: events } } },
      limit: 100000, offset: offset,
    }, 'properties/' + SK.GA4_PROPERTY);
    const rows = rep.rows || [];
    rows.forEach(r => {
      const d = r.dimensionValues[0].value;
      const v = dim ? (r.dimensionValues[2].value || '') : '';
      res.push({
        date: d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8),
        event: r.dimensionValues[1].value,
        value: v === '(not set)' ? '(chưa có)' : v,
        count: Math.round(Number(r.metricValues[0].value) || 0),
        users: Math.round(Number(r.metricValues[1].value) || 0),
      });
    });
    offset += rows.length;
    if (!rows.length || offset >= (rep.rowCount || 0)) break;
  }
  return res;
}

/** Bật chạy tự động mỗi sáng (chạy 1 lần trong trình soạn thảo). */
function installSukienTrigger() {
  removeSukienTrigger();
  ScriptApp.newTrigger('runSukien').timeBased().everyDays(1)
    .atHour(SK.DAILY_HOUR).inTimezone(CONFIG.TIMEZONE).create();
  log_('Website: sự kiện P1 trigger', 'OK', 0, 'Chạy tự động khoảng ' + SK.DAILY_HOUR + 'h hằng ngày');
}

function removeSukienTrigger() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'runSukien')
    .forEach(t => ScriptApp.deleteTrigger(t));
}
