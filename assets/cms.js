/* CMS — Quản trị dữ liệu Marketing, TT.Marcom SHS */
(function () {
  'use strict';
  var S = window.SHS, esc = S.esc;
  var $ = function (id) { return document.getElementById(id); };

  var STATE = {
    user: null, checklist: [], catalog: { programs: [], channels: [], pics: [], versions: {} },
    conv: { rows: [], meta: {} }, statuses: ['Kế hoạch', 'Đang thực hiện', 'Hoàn thành', 'Hủy'], loadedAt: null
  };

  /* ===================================================================
   * Khởi động
   * =================================================================== */
  async function boot() {
    var ADMIN = S.isAdminPage();
    var user = await S.requireLogin(ADMIN
      ? { title: 'Quản trị người dùng & quyền', lead: 'Nhập key Super Admin để quản lý người dùng và quyền.' }
      : { title: 'Nhập liệu Marketing', lead: 'Nhập key có quyền sửa Product marketing để nhập liệu.' });
    STATE.user = user;
    $('userSlot').appendChild(S.userChip(user));
    if (ADMIN) {
      document.title = 'Quản trị – Tàu Marcom SHS';
      $('cmsTitle').textContent = 'Quản trị';
      $('cmsSub').textContent = 'Người dùng & quyền · Mail chào mừng · Nhật ký – TT.Marcom SHS';
      if (!S.isAdmin(user)) { blockMain('Trang Quản trị dành cho Super Admin', 'Key của bạn chưa có quyền quản lý người dùng và quyền.'); return; }
      document.querySelectorAll('#tabs button[data-tab]').forEach(function (b) { b.style.display = b.classList.contains('owner-only') ? '' : 'none'; });
      $('tabs').style.display = 'flex';
      $('main').style.display = 'block';
      bindTabs();
      initKeys();
      showTab('keys');
      return;
    }
    document.querySelectorAll('#tabs .owner-only').forEach(function (b) { b.remove(); });
    if (!S.can(user, 'product.edit')) {
      blockMain('Key của bạn chưa có quyền nhập liệu', 'Trang này dành cho key được quyền sửa Product marketing. Liên hệ TT.Marcom nếu cần quyền nhập liệu.');
      return;
    }
    $('tabs').style.display = 'flex';
    $('main').style.display = 'block';
    bindTabs();
    await loadAll();
    initChecklist();
    initMulti();
    initCatalogButtons();
    initConv();
    initPending();
    window.addEventListener('beforeunload', function (e) {
      if (ck.dirtyCount || Object.keys(cat.dirty).some(function (k) { return cat.dirty[k]; })) { e.preventDefault(); e.returnValue = ''; }
    });
  }
  function blockMain(title, text) {
    $('main').style.display = 'block';
    $('main').innerHTML = '<div class="viewer-block"><h2 style="color:var(--navy);margin-top:0">' + esc(title) + '</h2><p>' + esc(text) + '</p></div>';
  }

  async function loadAll() {
    S.loading(true, 'Đang tải dữ liệu…');
    try {
      var d = await S.api('data');
      STATE.checklist = d.checklist;
      STATE.catalog = d.catalog;
      STATE.conv = d.conv;
      if (d.statuses) STATE.statuses = d.statuses;
      STATE.loadedAt = new Date();
    } catch (e) {
      S.toast(e.message, 'err');
      throw e;
    } finally { S.loading(false); }
  }

  function bindTabs() {
    document.querySelectorAll('#tabs button[data-tab]').forEach(function (b) {
      b.onclick = function () { showTab(b.dataset.tab); };
    });
  }
  function showTab(name) {
    document.querySelectorAll('#tabs button[data-tab]').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
    document.querySelectorAll('section.pane').forEach(function (p) { p.classList.toggle('on', p.id === 'pane-' + name); });
    if (name === 'programs' || name === 'channels' || name === 'pics') ensureCatGrid(name);
    if (name === 'multi') refreshMultiOptions();
    if (name === 'pending') { if (!pd.loaded) loadPending(); else renderPending(); }
    if (name === 'keys') loadKeys();
    if (name === 'log') loadLog();
  }

  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (v) { v = (v === null || v === undefined) ? '' : String(v).trim(); if (v && !seen[v]) { seen[v] = 1; out.push(v); } });
    return out;
  }
  function newId() { return 'N' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); }
  function todayStr() { return S.toDateStr(new Date()); }

  /* ===================================================================
   * CHECKLIST — lưới kiểu Excel
   * =================================================================== */
  var COLS = ['id', 'date', 'cap1', 'cap2', 'cap3', 'group', 'channel', 'item', 'content', 'pic', 'qty', 'status',
    'views', 'eng', 'conv', 'url', 'note', 'updatedBy', 'updatedAtView', 'ver'];
  var C = {}; COLS.forEach(function (k, i) { C[k] = i; });
  var EDIT = ['date', 'cap1', 'cap2', 'cap3', 'group', 'channel', 'item', 'content', 'pic', 'qty', 'status', 'views', 'eng', 'conv', 'url', 'note'];
  var NUMS = { qty: 1, views: 1, eng: 1, conv: 1 };
  var LABEL = { date: 'Ngày đăng', cap1: 'Cấp 1', cap2: 'Cấp 2', cap3: 'Cấp 3', group: 'Nhóm kênh', channel: 'Kênh', item: 'Hạng mục',
    content: 'Nội dung', pic: 'PIC', qty: 'SL bài tin', status: 'Tình trạng', views: 'Hiển thị', eng: 'Tương tác', conv: 'Chuyển đổi', url: 'URL', note: 'Ghi chú' };

  var ck = { grid: null, snapshot: {}, dirtyCount: 0, timer: null, programmatic: false };

  function toGridRow(r) {
    return COLS.map(function (k) {
      if (k === 'updatedAtView') return S.fmtDateTimeVN(r.updatedAt);
      if (k === 'ver') return r.updatedAt || '';
      var v = r[k];
      if (k === 'date') return S.toDateStr(v);
      return (v === null || v === undefined) ? '' : v;
    });
  }
  function fromGridRow(a) {
    var o = {};
    COLS.forEach(function (k, i) { o[k] = a[i]; });
    var out = { id: String(o.id || '').trim(), ver: String(o.ver || '') };
    EDIT.forEach(function (k) {
      if (NUMS[k]) out[k] = S.toNum(o[k]);
      else if (k === 'date') out[k] = S.toDateStr(o[k]);
      else out[k] = String(o[k] === null || o[k] === undefined ? '' : o[k]).replace(/[ \t]+/g, ' ').trim();
    });
    return out;
  }
  function normServer(r) {
    var out = { id: r.id, ver: r.updatedAt || '' };
    EDIT.forEach(function (k) {
      if (NUMS[k]) out[k] = (r[k] === null || r[k] === '' || r[k] === undefined) ? null : +r[k];
      else if (k === 'date') out[k] = S.toDateStr(r[k]);
      else out[k] = String(r[k] === null || r[k] === undefined ? '' : r[k]).trim();
    });
    return out;
  }
  function isBlank(o) { return EDIT.every(function (k) { return o[k] === null || o[k] === '' || (k === 'qty' && o[k] === null); }); }
  function sameRow(a, b) { return EDIT.every(function (k) { return (a[k] === null ? '' : a[k]) === (b[k] === null ? '' : b[k]); }); }

  // ---- danh sách cho dropdown
  function lists() {
    var P = STATE.catalog.programs, H = STATE.catalog.channels, used = STATE.checklist;
    return {
      cap1: uniq(P.map(function (x) { return x.cap1; }).concat(used.map(function (x) { return x.cap1; }))),
      cap2: uniq(P.map(function (x) { return x.cap2; }).concat(used.map(function (x) { return x.cap2; }))),
      cap3: uniq(P.map(function (x) { return x.cap3; }).concat(used.map(function (x) { return x.cap3; }))),
      group: uniq(H.map(function (x) { return x.group; }).concat(used.map(function (x) { return x.group; }))),
      channel: uniq(H.map(function (x) { return x.channel; }).concat(used.map(function (x) { return x.channel; }))),
      item: uniq(H.map(function (x) { return x.item; }).concat(used.map(function (x) { return x.item; }))),
      pic: uniq(STATE.catalog.pics.map(function (x) { return x.pic; }).concat(used.map(function (x) { return x.pic; }))),
      status: STATE.statuses.slice()
    };
  }
  // lựa chọn hợp lệ theo cột cha (dùng cho dropdown phụ thuộc và kiểm tra khi lưu)
  function validChildren(kind, row) {
    var P = STATE.catalog.programs, H = STATE.catalog.channels;
    if (kind === 'cap2') return uniq(P.filter(function (x) { return x.cap1 === row.cap1; }).map(function (x) { return x.cap2; }));
    if (kind === 'cap3') return uniq(P.filter(function (x) { return x.cap1 === row.cap1 && (!row.cap2 || x.cap2 === row.cap2); }).map(function (x) { return x.cap3; }));
    if (kind === 'channel') return uniq(H.filter(function (x) { return x.group === row.group; }).map(function (x) { return x.channel; }));
    if (kind === 'item') return uniq(H.filter(function (x) { return x.group === row.group && x.channel === row.channel; }).map(function (x) { return x.item; }));
    return [];
  }
  function gridInst(el) { return el.jspreadsheet || el.jexcel || ck.grid; }
  function depFilter(kind, parentCol) {
    return function (el, cell, c, r, source) {
      var inst = gridInst(el);
      var rowArr = inst.getRowData(+r);
      var o = fromGridRow(rowArr);
      if (!o[parentCol]) return source;
      var v = validChildren(kind, o);
      return v.length ? v : source;
    };
  }

  function columnsDef() {
    var L = lists();
    var w = function (n) { return n; };
    return [
      { type: 'hidden', title: 'ID' },
      { type: 'calendar', title: 'Ngày đăng', width: w(100), options: { format: 'DD/MM/YYYY', today: true } },
      { type: 'dropdown', align: 'left', title: 'Cấp 1', width: w(130), source: L.cap1, autocomplete: true },
      { type: 'dropdown', align: 'left', title: 'Cấp 2', width: w(170), source: L.cap2, autocomplete: true, filter: depFilter('cap2', 'cap1') },
      { type: 'dropdown', align: 'left', title: 'Cấp 3', width: w(190), source: L.cap3, autocomplete: true, filter: depFilter('cap3', 'cap1') },
      { type: 'dropdown', align: 'left', title: 'Nhóm kênh', width: w(110), source: L.group, autocomplete: true },
      { type: 'dropdown', align: 'left', title: 'Kênh', width: w(130), source: L.channel, autocomplete: true, filter: depFilter('channel', 'group') },
      { type: 'dropdown', align: 'left', title: 'Hạng mục', width: w(190), source: L.item, autocomplete: true, filter: depFilter('item', 'channel') },
      { type: 'text', align: 'left', title: 'Nội dung / Thông điệp', width: w(320), wordWrap: true },
      { type: 'dropdown', align: 'left', title: 'PIC', width: w(95), source: L.pic, autocomplete: true },
      { type: 'numeric', align: 'right', title: 'SL', width: w(48) },
      { type: 'dropdown', align: 'left', title: 'Tình trạng', width: w(115), source: L.status },
      { type: 'numeric', align: 'right', title: 'Hiển thị', width: w(80) },
      { type: 'numeric', align: 'right', title: 'Tương tác', width: w(80) },
      { type: 'numeric', align: 'right', title: 'Chuyển đổi', width: w(80) },
      { type: 'text', align: 'left', title: 'URL', width: w(180) },
      { type: 'text', align: 'left', title: 'Ghi chú', width: w(160), wordWrap: true },
      { type: 'text', align: 'left', title: 'Người sửa', width: w(100), readOnly: true },
      { type: 'text', align: 'left', title: 'Sửa lúc', width: w(110), readOnly: true },
      { type: 'hidden', title: 'ver' }
    ];
  }

  function initChecklist() {
    buildCkGrid();
    $('ckAdd').onclick = addCkRow;
    $('ckSave').onclick = saveCk;
    $('ckDiscard').onclick = async function () {
      if (!(await S.confirm('Bỏ thay đổi', 'Bỏ toàn bộ <b>' + ck.dirtyCount + '</b> thay đổi chưa lưu và tải lại dữ liệu từ hệ thống?', 'Bỏ thay đổi', true))) return;
      await reloadCk(true);
    };
    $('ckReload').onclick = function () { reloadCk(false); };
    $('ckExport').onclick = exportCk;
  }

  function sortedChecklist() {
    return STATE.checklist.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
    });
  }

  function gridHeight() { return Math.max(320, window.innerHeight - 270) + 'px'; }

  function buildCkGrid() {
    ck.snapshot = {};
    STATE.checklist.forEach(function (r) { ck.snapshot[r.id] = normServer(r); });
    var data = sortedChecklist().map(toGridRow);
    var el = $('gridCk');
    el.innerHTML = '';
    if (ck.grid && ck.grid.destroy) { try { ck.grid.destroy(); } catch (e) { } }
    ck.grid = jspreadsheet(el, {
      parseFormulas: false, // ô bắt đầu bằng = không được chạy như công thức (jspreadsheet chạy bằng new Function)
      data: data.length ? data : [toGridRow({})],
      columns: columnsDef(),
      tableOverflow: true,
      tableHeight: gridHeight(),
      tableWidth: '100%',
      freezeColumns: 0,
      search: true,
      filters: true,
      columnSorting: true,
      allowInsertColumn: false, allowDeleteColumn: false, allowRenameColumn: false, allowManualInsertColumn: false,
      allowExport: false,
      defaultColWidth: 100,
      minDimensions: [COLS.length, 1],
      text: {
        search: 'Tìm', noRecordsFound: 'Không có dòng nào',
        insertANewRowBefore: 'Chèn dòng phía trên', insertANewRowAfter: 'Chèn dòng phía dưới',
        deleteSelectedRows: 'Xóa các dòng đang chọn', copy: 'Sao chép…', paste: 'Dán…',
        orderAscending: 'Sắp xếp tăng dần', orderDescending: 'Sắp xếp giảm dần',
        areYouSureToDeleteTheSelectedRows: 'Xóa các dòng đang chọn? (Chỉ thực sự xóa khi bấm Lưu thay đổi)',
        thisActionWillClearYourSearchResults: 'Thao tác này sẽ xóa kết quả tìm kiếm. Tiếp tục?',
        thisActionWillDestroyAnyExistingMergedCellsAreYouSure: 'Thao tác này sẽ bỏ gộp ô. Tiếp tục?'
      },
      contextMenu: function (obj, x, y) {
        var items = [];
        if (y !== null) {
          items.push({ title: 'Chèn dòng phía trên', onclick: function () { obj.insertRow(1, parseInt(y, 10), 1); } });
          items.push({ title: 'Chèn dòng phía dưới', onclick: function () { obj.insertRow(1, parseInt(y, 10)); } });
          items.push({ title: 'Nhân bản dòng này', onclick: function () { duplicateRow(parseInt(y, 10)); } });
          items.push({ title: 'Xóa các dòng đang chọn', onclick: function () { obj.deleteRow(obj.getSelectedRows().length ? undefined : parseInt(y, 10)); } });
          items.push({ type: 'line' });
        }
        items.push({ title: 'Sao chép', shortcut: 'Ctrl + C', onclick: function () { obj.copy(true); } });
        return items;
      },
      onchange: function (el, cell, x, y, value, oldValue) {
        x = +x; y = +y;
        if (!ck.programmatic && value !== oldValue) clearInvalidChildren(x, y);
        scheduleDirty();
      },
      onafterchanges: scheduleDirty,
      oninsertrow: function () { scheduleDirty(); },
      ondeleterow: function () { scheduleDirty(); },
      onsort: function () { scheduleDirty(); },
      onpaste: scheduleDirty,
      onundo: scheduleDirty, onredo: scheduleDirty
    });
    window.addEventListener('resize', function () {
      var c = el.querySelector('.jexcel_content'); if (c) c.style.maxHeight = gridHeight();
    });
    markDirty();
    updateCkStatus();
  }

  // Đổi cột cha → xóa cột con nếu không còn hợp lệ
  function clearInvalidChildren(x, y) {
    var deps = {};
    deps[C.cap1] = [['cap2', C.cap2], ['cap3', C.cap3]];
    deps[C.cap2] = [['cap3', C.cap3]];
    deps[C.group] = [['channel', C.channel], ['item', C.item]];
    deps[C.channel] = [['item', C.item]];
    if (!deps[x]) return;
    var o = fromGridRow(ck.grid.getRowData(y));
    ck.programmatic = true;
    try {
      deps[x].forEach(function (d) {
        var cur = o[d[0]];
        if (!cur) return;
        var valid = validChildren(d[0], o);
        if (valid.length && valid.indexOf(cur) < 0) { ck.grid.setValueFromCoords(d[1], y, '', true); o[d[0]] = ''; }
      });
    } finally { ck.programmatic = false; }
  }

  function scheduleDirty() { clearTimeout(ck.timer); ck.timer = setTimeout(markDirty, 120); }

  function diffCk() {
    var data = ck.grid.getData();
    var seen = {}, upserts = [], fresh = [], rowsInfo = [];
    data.forEach(function (arr, y) {
      var o = fromGridRow(arr);
      if (!o.id) {
        if (isBlank(o)) { rowsInfo.push(null); return; }
        fresh.push({ y: y, o: o }); rowsInfo.push('new'); return;
      }
      seen[o.id] = 1;
      var snap = ck.snapshot[o.id];
      if (!snap) { fresh.push({ y: y, o: o }); rowsInfo.push('new'); return; }
      if (!sameRow(o, snap)) { upserts.push({ y: y, o: o }); rowsInfo.push('dirty'); return; }
      rowsInfo.push(null);
    });
    var deletes = Object.keys(ck.snapshot).filter(function (id) { return !seen[id]; })
      .map(function (id) { return { id: id, ver: ck.snapshot[id].ver }; });
    return { upserts: upserts, fresh: fresh, deletes: deletes, rowsInfo: rowsInfo };
  }

  function markDirty() {
    if (!ck.grid) return;
    var d = diffCk();
    var rows = ck.grid.rows || [];
    d.rowsInfo.forEach(function (st, y) {
      var tr = rows[y]; if (!tr) return;
      tr.classList.toggle('row-dirty', st === 'dirty');
      tr.classList.toggle('row-new', st === 'new');
    });
    ck.dirtyCount = d.upserts.length + d.fresh.length + d.deletes.length;
    $('ckSave').disabled = !ck.dirtyCount;
    $('ckDiscard').disabled = !ck.dirtyCount;
    $('ckSave').textContent = ck.dirtyCount ? 'Lưu thay đổi (' + ck.dirtyCount + ')' : 'Lưu thay đổi';
    var b = $('badgeCk'); b.style.display = ck.dirtyCount ? '' : 'none'; b.textContent = ck.dirtyCount;
    updateCkStatus(d);
  }

  function updateCkStatus(d) {
    var parts = ['<b>' + STATE.checklist.length + '</b> dòng trên hệ thống'];
    if (d) {
      if (d.fresh.length) parts.push('<b style="color:var(--green)">' + d.fresh.length + '</b> dòng mới');
      if (d.upserts.length) parts.push('<b style="color:#B07C00">' + d.upserts.length + '</b> dòng sửa');
      if (d.deletes.length) parts.push('<b style="color:var(--red)">' + d.deletes.length + '</b> dòng xóa');
    }
    if (STATE.loadedAt) parts.push('tải lúc ' + STATE.loadedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    $('ckStatus').innerHTML = parts.join(' · ');
  }

  function addCkRow() {
    var g = ck.grid;
    var last = g.getData().length;
    var blank = toGridRow({ date: todayStr(), status: 'Kế hoạch', qty: 1 });
    blank[C.id] = '';
    g.insertRow(blank);
    var y = g.getData().length - 1;
    if (y < last) y = last;
    setTimeout(function () {
      g.updateSelectionFromCoords(C.date, y, C.date, y);
      var td = g.getCellFromCoords(C.date, y); if (td && td.scrollIntoView) td.scrollIntoView({ block: 'center' });
    }, 30);
    scheduleDirty();
  }

  function duplicateRow(y) {
    var src = ck.grid.getRowData(y).slice();
    src[C.id] = ''; src[C.updatedBy] = ''; src[C.updatedAtView] = ''; src[C.ver] = '';
    ck.grid.insertRow(src, y);
    scheduleDirty();
  }

  // ---- kiểm tra dữ liệu trước khi lưu
  function validateRow(o) {
    var errs = [];
    var L = lists();
    if (!o.date) errs.push(['date', 'thiếu hoặc sai Ngày đăng']);
    if (!o.cap1) errs.push(['cap1', 'thiếu Cấp 1']);
    if (!o.group) errs.push(['group', 'thiếu Nhóm kênh']);
    if (!o.channel) errs.push(['channel', 'thiếu Kênh']);
    if (!o.content) errs.push(['content', 'thiếu Nội dung']);
    if (!o.pic) errs.push(['pic', 'thiếu PIC']);
    if (!o.status) errs.push(['status', 'thiếu Tình trạng']);
    else if (L.status.indexOf(o.status) < 0) errs.push(['status', 'Tình trạng "' + o.status + '" không hợp lệ']);
    var catPics = STATE.catalog.pics.map(function (x) { return x.pic; });
    if (o.pic && catPics.indexOf(o.pic) < 0) errs.push(['pic', 'PIC "' + o.pic + '" chưa có trong danh mục PIC']);
    var P = STATE.catalog.programs, H = STATE.catalog.channels;
    if (o.cap1 && !P.some(function (x) { return x.cap1 === o.cap1; })) errs.push(['cap1', 'Cấp 1 "' + o.cap1 + '" chưa có trong danh mục']);
    if (o.cap2 && !P.some(function (x) { return x.cap1 === o.cap1 && x.cap2 === o.cap2; })) errs.push(['cap2', 'Cấp 2 không thuộc Cấp 1 đã chọn']);
    if (o.cap3 && !P.some(function (x) { return x.cap1 === o.cap1 && (!o.cap2 || x.cap2 === o.cap2) && x.cap3 === o.cap3; })) errs.push(['cap3', 'Cấp 3 không thuộc Cấp 1/Cấp 2 đã chọn']);
    if (o.group && !H.some(function (x) { return x.group === o.group; })) errs.push(['group', 'Nhóm kênh "' + o.group + '" chưa có trong danh sách kênh']);
    if (o.channel && !H.some(function (x) { return x.group === o.group && x.channel === o.channel; })) errs.push(['channel', 'Kênh không thuộc Nhóm kênh đã chọn']);
    if (o.item && !H.some(function (x) { return x.group === o.group && x.channel === o.channel && x.item === o.item; })) errs.push(['item', 'Hạng mục không thuộc Kênh đã chọn']);
    ['qty', 'views', 'eng', 'conv'].forEach(function (k) { if (o[k] !== null && o[k] < 0) errs.push([k, LABEL[k] + ' không được âm']); });
    if (o.qty !== null && o.qty !== Math.round(o.qty)) errs.push(['qty', 'SL bài tin phải là số nguyên']);
    return errs;
  }

  function clearCellErrors() {
    document.querySelectorAll('#gridCk td.cell-err').forEach(function (td) { td.classList.remove('cell-err'); td.removeAttribute('title'); });
    $('ckErr').classList.remove('show'); $('ckErr').innerHTML = '';
  }

  function showErrors(list, title) {
    var box = $('ckErr');
    box.innerHTML = '<b>' + esc(title) + '</b><ul>' + list.slice(0, 60).map(function (e, i) {
      return '<li><a data-i="' + i + '">Dòng ' + (e.y + 1) + '</a>: ' + esc(e.msg) + '</li>';
    }).join('') + (list.length > 60 ? '<li>… và ' + (list.length - 60) + ' lỗi khác</li>' : '') + '</ul>';
    box.classList.add('show');
    box.querySelectorAll('a[data-i]').forEach(function (a) {
      a.onclick = function () {
        var e = list[+a.dataset.i];
        ck.grid.updateSelectionFromCoords(e.x, e.y, e.x, e.y);
        var td = ck.grid.getCellFromCoords(e.x, e.y); if (td) td.scrollIntoView({ block: 'center', inline: 'center' });
      };
    });
  }

  async function saveCk() {
    clearCellErrors();
    var d = diffCk();
    var toCheck = d.fresh.concat(d.upserts);
    var errList = [];
    toCheck.forEach(function (it) {
      validateRow(it.o).forEach(function (e) {
        var x = C[e[0]];
        errList.push({ y: it.y, x: x, msg: e[1] });
        var td = ck.grid.getCellFromCoords(x, it.y);
        if (td) { td.classList.add('cell-err'); td.title = e[1]; }
      });
    });
    if (errList.length) {
      showErrors(errList, 'Chưa lưu được — ' + errList.length + ' ô cần sửa (đã tô đỏ):');
      S.toast('Có ' + errList.length + ' ô cần sửa trước khi lưu.', 'err');
      return;
    }
    if (d.deletes.length) {
      var ok = await S.confirm('Xác nhận xóa', 'Bạn sắp xóa <b>' + d.deletes.length + '</b> dòng khỏi checklist. Dòng xóa được lưu sang tab "Đã xóa" trong Google Sheet để khôi phục khi cần.', 'Lưu và xóa', true);
      if (!ok) return;
    }
    // gán ID cho dòng mới
    ck.programmatic = true;
    try {
      d.fresh.forEach(function (it) {
        if (!it.o.id || ck.snapshot[it.o.id]) { it.o.id = newId(); ck.grid.setValueFromCoords(C.id, it.y, it.o.id, true); }
      });
    } finally { ck.programmatic = false; }

    var upserts = d.fresh.map(function (it) { var o = Object.assign({}, it.o); delete o.ver; return o; })
      .concat(d.upserts.map(function (it) { return it.o; }));
    $('ckSave').disabled = true;
    S.loading(true, 'Đang lưu ' + (upserts.length + d.deletes.length) + ' thay đổi…');
    try {
      var r = await S.api('saveChecklist', { upserts: upserts, deletes: d.deletes });
      // cập nhật ảnh chụp & cột hệ thống theo kết quả máy chủ
      var byId = {};
      r.rows.forEach(function (row) { byId[row.id] = row; });
      var data = ck.grid.getData();
      ck.programmatic = true;
      try {
        data.forEach(function (arr, y) {
          var id = arr[C.id], row = byId[id];
          if (!row) return;
          ck.snapshot[id] = normServer(row);
          ck.grid.setValueFromCoords(C.updatedBy, y, row.updatedBy, true);
          ck.grid.setValueFromCoords(C.updatedAtView, y, S.fmtDateTimeVN(row.updatedAt), true);
          ck.grid.setValueFromCoords(C.ver, y, row.updatedAt, true);
        });
      } finally { ck.programmatic = false; }
      var conflictIds = {};
      r.conflicts.forEach(function (c) { conflictIds[c.id] = c; });
      d.deletes.forEach(function (x) { if (!conflictIds[x.id]) delete ck.snapshot[x.id]; });
      // đồng bộ STATE.checklist
      var map = {};
      STATE.checklist.forEach(function (x) { map[x.id] = x; });
      r.rows.forEach(function (row) { map[row.id] = row; });
      d.deletes.forEach(function (x) { if (!conflictIds[x.id]) delete map[x.id]; });
      STATE.checklist = Object.keys(map).map(function (k) { return map[k]; });

      if (r.conflicts.length) {
        var list = [];
        data.forEach(function (arr, y) { var c = conflictIds[arr[C.id]]; if (c) list.push({ y: y, x: C.content, msg: c.reason }); });
        r.conflicts.forEach(function (c) { if (!list.some(function (l) { return data[l.y][C.id] === c.id; })) list.push({ y: 0, x: C.content, msg: '(dòng đã xóa) ' + c.reason }); });
        showErrors(list, r.conflicts.length + ' dòng không lưu được do người khác vừa sửa. Bấm "Tải lại" để lấy bản mới nhất rồi nhập lại phần của bạn:');
        S.toast('Đã lưu ' + r.saved + ' dòng. ' + r.conflicts.length + ' dòng bị xung đột.', 'err');
      } else {
        S.toast('Đã lưu ' + r.saved + ' dòng' + (r.deleted ? ', xóa ' + r.deleted + ' dòng' : '') + '.', 'ok');
      }
    } catch (e) {
      S.toast(e.message, 'err');
    } finally {
      S.loading(false);
      markDirty();
    }
  }

  async function reloadCk(force) {
    if (!force && ck.dirtyCount) {
      if (!(await S.confirm('Tải lại dữ liệu', 'Bạn đang có <b>' + ck.dirtyCount + '</b> thay đổi chưa lưu. Tải lại sẽ <b>mất</b> các thay đổi này.', 'Vẫn tải lại', true))) return;
    }
    clearCellErrors();
    await loadAll();
    buildCkGrid();
    refreshMultiOptions();
    S.toast('Đã tải dữ liệu mới nhất.', 'ok');
  }

  function exportCk() {
    var data = ck.grid.getData().map(fromGridRow).filter(function (o) { return !isBlank(o); });
    var rows = data.map(function (o) {
      var r = { 'ID': o.id };
      EDIT.forEach(function (k) {
        var v = o[k];
        if (k === 'date') v = S.fmtDateVN(v);
        r[LABEL[k]] = v === null ? '' : v;
      });
      return r;
    });
    var ws = XLSX.utils.json_to_sheet(rows);
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Checklist');
    XLSX.writeFile(wb, 'Checklist_truyen_thong_' + todayStr().replace(/-/g, '') + '.xlsx');
  }

  /* ===================================================================
   * ĐĂNG 1 NỘI DUNG NHIỀU KÊNH
   * =================================================================== */
  function fillSelect(sel, values, keep, placeholder) {
    var cur = keep ? sel.value : '';
    sel.innerHTML = '<option value="">' + esc(placeholder || '— Chọn —') + '</option>' +
      values.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('');
    if (cur && values.indexOf(cur) >= 0) sel.value = cur;
  }

  function initMulti() {
    $('mDate').value = todayStr();
    ['mCap1', 'mCap2'].forEach(function (id) { $(id).addEventListener('change', refreshMultiCaps); });
    $('mClearCh').onclick = function () { document.querySelectorAll('#mChannels input[type=checkbox]').forEach(function (c) { c.checked = false; c.closest('.ch-it').classList.remove('on'); }); updateMultiCount(); };
    $('mSubmit').onclick = submitMulti;
    refreshMultiOptions();
  }

  function refreshMultiOptions() {
    var L = lists();
    fillSelect($('mCap1'), uniq(STATE.catalog.programs.map(function (x) { return x.cap1; })), true);
    refreshMultiCaps();
    fillSelect($('mPic'), STATE.catalog.pics.map(function (x) { return x.pic; }), true);
    fillSelect($('mStatus'), L.status, true);
    if (!$('mStatus').value) $('mStatus').value = 'Kế hoạch';
    // kênh: Nhóm kênh → Kênh → Hạng mục
    var checked = {}, urls = {};
    document.querySelectorAll('#mChannels input[type=checkbox]:checked').forEach(function (c) { checked[c.value] = 1; });
    document.querySelectorAll('#mChannels .ch-entries').forEach(function (box) {
      var vals = Array.prototype.map.call(box.querySelectorAll('.ch-entry'), readEntry);
      if (vals.length > 1 || vals.some(function (v) { return v.url.trim() || v.views || v.eng || v.conv; })) urls[box.dataset.key] = vals;
    });
    var groups = {};
    STATE.catalog.channels.forEach(function (x) {
      if (!x.group || !x.channel) return;
      groups[x.group] = groups[x.group] || {};
      groups[x.group][x.channel] = groups[x.group][x.channel] || [];
      groups[x.group][x.channel].push(x.item || '');
    });
    $('mChannels').innerHTML = Object.keys(groups).map(function (g) {
      return '<div class="ch-group"><div class="gh">' + esc(g) + '</div>' + Object.keys(groups[g]).map(function (c) {
        return '<div class="ch-chan"><div class="cn">' + esc(c) + '<button type="button" data-all>Chọn tất cả</button></div>' +
          groups[g][c].map(function (it) {
            var val = JSON.stringify([g, c, it]);
            var on = !!checked[val];
            var entries = urls[val] || [{}];
            return '<div class="ch-it' + (on ? ' on' : '') + '"><label><input type="checkbox" value="' + esc(val) + '"' + (on ? ' checked' : '') + '>' +
              '<span>' + esc(it || '(không có hạng mục)') + '</span><b class="ch-n"></b></label>' +
              '<div class="ch-entries" data-key="' + esc(val) + '">' + entries.map(entryHtml).join('') + '</div>' +
              '<button type="button" class="ch-add">+ Thêm bài</button></div>';
          }).join('') + '</div>';
      }).join('') + '</div>';
    }).join('');
    $('mChannels').querySelectorAll('input[type=checkbox]').forEach(function (c) {
      c.onchange = function () { c.closest('.ch-it').classList.toggle('on', c.checked); updateMultiCount(); };
    });
    // thêm / bỏ bài trong một hạng mục
    $('mChannels').onclick = function (e) {
      var add = e.target.closest('.ch-add'), del = e.target.closest('.ch-del');
      if (add) {
        var box = add.closest('.ch-it').querySelector('.ch-entries');
        box.insertAdjacentHTML('beforeend', entryHtml({}));
        renumber(box);
        var ta = box.querySelectorAll('textarea.ch-url'); ta[ta.length - 1].focus();
        updateMultiCount();
      } else if (del) {
        var b2 = del.closest('.ch-entries');
        if (b2.children.length > 1) del.closest('.ch-entry').remove();
        else { var e0 = b2.querySelector('.ch-entry'); e0.outerHTML = entryHtml({}); }
        renumber(b2);
        updateMultiCount();
      }
    };
    $('mChannels').oninput = function (e) { if (e.target.matches('textarea.ch-url')) fitArea(e.target); };
    $('mChannels').querySelectorAll('.ch-entries').forEach(renumber);
    setTimeout(function () { $('mChannels').querySelectorAll('textarea.ch-url').forEach(fitArea); }, 0);
    $('mChannels').querySelectorAll('[data-all]').forEach(function (b) {
      b.onclick = function () {
        var boxes = b.closest('.ch-chan').querySelectorAll('input[type=checkbox]');
        var all = Array.prototype.every.call(boxes, function (x) { return x.checked; });
        boxes.forEach(function (x) { x.checked = !all; x.closest('.ch-it').classList.toggle('on', x.checked); });
        updateMultiCount();
      };
    });
    updateMultiCount();
  }

  function entryHtml(v) {
    v = v || {};
    var num = function (cls, label) {
      return '<label class="m"><span>' + label + '</span><input type="text" inputmode="numeric" class="' + cls + '" value="' + esc(v[cls] || '') + '" placeholder="—"></label>';
    };
    return '<div class="ch-entry"><span class="no"></span><div class="ch-body">' +
      '<textarea class="ch-url" rows="1" placeholder="Link bài (không bắt buộc)">' + esc(v.url || '') + '</textarea>' +
      '<div class="ch-metrics">' + num('views', 'Hiển thị') + num('eng', 'Tương tác') + num('conv', 'Chuyển đổi') + '</div>' +
      '</div><button type="button" class="ch-del" title="Bỏ bài này" aria-label="Bỏ bài này">&times;</button></div>';
  }
  function readEntry(en) {
    return { url: en.querySelector('textarea.ch-url').value, views: en.querySelector('input.views').value,
      eng: en.querySelector('input.eng').value, conv: en.querySelector('input.conv').value };
  }
  function renumber(box) {
    var list = box.querySelectorAll('.ch-entry');
    list.forEach(function (en, i) { en.querySelector('.no').textContent = list.length > 1 ? (i + 1) + '.' : ''; });
    box.classList.toggle('multi', list.length > 1);
    var n = box.closest('.ch-it').querySelector('.ch-n');
    n.textContent = list.length > 1 ? '× ' + list.length + ' bài' : '';
  }
  function fitArea(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 140) + 'px'; }

  function refreshMultiCaps() {
    var cap1 = $('mCap1').value;
    fillSelect($('mCap2'), validChildren('cap2', { cap1: cap1 }), true, cap1 ? '— Chọn —' : '— Chọn Cấp 1 trước —');
    fillSelect($('mCap3'), validChildren('cap3', { cap1: cap1, cap2: $('mCap2').value }), true, cap1 ? '— Chọn —' : '— Chọn Cấp 1 trước —');
  }

  function updateMultiCount() {
    var n = 0;
    document.querySelectorAll('#mChannels input[type=checkbox]:checked').forEach(function (c) {
      n += c.closest('.ch-it').querySelectorAll('.ch-entry').length;
    });
    $('mCount').textContent = n;
    $('mSubmit').disabled = !n;
    $('mSubmit').textContent = n ? 'Tạo ' + n + ' dòng & lưu' : 'Tạo dòng & lưu';
  }

  async function submitMulti() {
    var base = {
      date: S.toDateStr($('mDate').value), cap1: $('mCap1').value, cap2: $('mCap2').value, cap3: $('mCap3').value,
      content: $('mContent').value.replace(/[ \t]+/g, ' ').trim(), pic: $('mPic').value, status: $('mStatus').value,
      qty: Math.max(1, parseInt($('mQty').value, 10) || 1), url: '', note: $('mNote').value.trim(),
      views: null, eng: null, conv: null
    };
    var miss = [];
    if (!base.date) miss.push('Ngày đăng');
    if (!base.cap1) miss.push('Cấp 1');
    if (!base.content) miss.push('Nội dung');
    if (!base.pic) miss.push('PIC');
    if (!base.status) miss.push('Tình trạng');
    if (miss.length) { S.toast('Vui lòng nhập: ' + miss.join(', ') + '.', 'err'); return; }
    var splitUrls = function (txt) { return String(txt || '').split(/[\s,;]+/).map(function (x) { return x.trim(); }).filter(Boolean); };
    var commonUrls = splitUrls($('mUrl').value);
    var badUrl = [], badNum = [];
    var picks = [];
    document.querySelectorAll('#mChannels input[type=checkbox]:checked').forEach(function (c) {
      var p = JSON.parse(c.value);
      c.closest('.ch-it').querySelectorAll('.ch-entry').forEach(function (en, idx) {   // mỗi bài = 1 dòng checklist
        var v = readEntry(en);
        var own = splitUrls(v.url);
        var list = own.length ? own : commonUrls;
        var label = (p[2] || p[1]) + (idx ? ' (bài ' + (idx + 1) + ')' : '');
        list.forEach(function (u) { if (!/^https?:\/\/\S+\.\S+/i.test(u)) badUrl.push(label + ': ' + u); });
        var m = {};
        ['views', 'eng', 'conv'].forEach(function (k) {
          var raw = String(v[k] || '').trim();
          var n = raw === '' ? null : S.toNum(raw);
          if (raw !== '' && (n === null || n < 0 || n !== Math.round(n))) badNum.push(label + ': ' + LABEL[k] + ' "' + raw + '"');
          m[k] = n;
        });
        picks.push({ p: p, url: list.join('\n'), n: list.length, m: m });
      });
    });
    if (badUrl.length) { S.toast('Link chưa đúng định dạng (cần bắt đầu bằng http:// hoặc https://): ' + badUrl.slice(0, 3).join(' · '), 'err', 8000); return; }
    if (badNum.length) { S.toast('Chỉ số phải là số nguyên không âm: ' + badNum.slice(0, 3).join(' · '), 'err', 8000); return; }
    var rows = picks.map(function (x) {
      return Object.assign({}, base, { id: newId(), group: x.p[0], channel: x.p[1], item: x.p[2], url: x.url, views: x.m.views, eng: x.m.eng, conv: x.m.conv });
    });
    var withLink = picks.filter(function (x) { return x.n; }).length;
    if (!(await S.confirm('Tạo ' + rows.length + ' dòng', 'Nội dung "<b>' + esc(base.content.slice(0, 120)) + '</b>" sẽ được tạo thành <b>' + rows.length +
      '</b> dòng checklist (mỗi bài một dòng) và lưu ngay lên hệ thống. ' + withLink + '/' + rows.length + ' dòng có link.', 'Tạo & lưu'))) return;
    S.loading(true, 'Đang lưu ' + rows.length + ' dòng…');
    try {
      var r = await S.api('saveChecklist', { upserts: rows, deletes: [] });
      r.rows.forEach(function (row) {
        STATE.checklist.push(row);
        ck.snapshot[row.id] = normServer(row);
        ck.programmatic = true;
        try { ck.grid.insertRow(toGridRow(row)); } finally { ck.programmatic = false; }
      });
      S.toast('Đã tạo ' + r.saved + ' dòng. Xem ở tab Checklist.', 'ok');
      $('mContent').value = ''; $('mUrl').value = ''; $('mNote').value = '';
      document.querySelectorAll('#mChannels input[type=checkbox]').forEach(function (c) { c.checked = false; c.closest('.ch-it').classList.remove('on'); });
      document.querySelectorAll('#mChannels .ch-entries').forEach(function (box) {
        box.innerHTML = entryHtml({}); renumber(box);
      });
      updateMultiCount();
      scheduleDirty();
    } catch (e) { S.toast(e.message, 'err'); } finally { S.loading(false); }
  }

  /* ===================================================================
   * DANH MỤC
   * =================================================================== */
  var CAT = {
    programs: { el: 'gridPrograms', cols: [['cap1', 'Cấp 1', 150], ['cap2', 'Cấp 2', 240], ['cap3', 'Cấp 3', 300], ['note', 'Ghi chú', 260]] },
    channels: { el: 'gridChannels', cols: [['group', 'Nhóm kênh', 160], ['channel', 'Kênh', 220], ['item', 'Hạng mục', 360]] },
    pics: { el: 'gridPics', cols: [['pic', 'PIC', 200], ['note', 'Ghi chú', 360]] }
  };
  var cat = { grids: {}, dirty: {}, timer: {} };

  function catRows(kind) {
    return STATE.catalog[kind].map(function (r) { return CAT[kind].cols.map(function (c) { return r[c[0]] || ''; }); });
  }
  function catFromGrid(kind) {
    return cat.grids[kind].getData().map(function (a) {
      var o = {};
      CAT[kind].cols.forEach(function (c, i) { o[c[0]] = String(a[i] === null || a[i] === undefined ? '' : a[i]).replace(/[ \t]+/g, ' ').trim(); });
      return o;
    }).filter(function (o) { return CAT[kind].cols.some(function (c) { return c[0] !== 'note' && o[c[0]]; }); });
  }

  function ensureCatGrid(kind) {
    if (cat.grids[kind]) return;
    var el = $(CAT[kind].el);
    el.innerHTML = '';
    var rows = catRows(kind);
    cat.grids[kind] = jspreadsheet(el, {
      parseFormulas: false,
      data: rows.length ? rows : [CAT[kind].cols.map(function () { return ''; })],
      columns: CAT[kind].cols.map(function (c) { return { type: 'text', align: 'left', title: c[1], width: c[2], wordWrap: true }; }),
      tableOverflow: true, tableHeight: gridHeight(), tableWidth: '100%',
      search: true, columnSorting: true, allowInsertColumn: false, allowDeleteColumn: false, allowRenameColumn: false,
      allowManualInsertColumn: false, minDimensions: [CAT[kind].cols.length, 1],
      text: { search: 'Tìm', noRecordsFound: 'Không có dòng nào', insertANewRowBefore: 'Chèn dòng phía trên', insertANewRowAfter: 'Chèn dòng phía dưới',
        deleteSelectedRows: 'Xóa các dòng đang chọn', copy: 'Sao chép…', paste: 'Dán…', orderAscending: 'Sắp xếp tăng dần', orderDescending: 'Sắp xếp giảm dần',
        areYouSureToDeleteTheSelectedRows: 'Xóa các dòng đang chọn? (Chỉ thực sự xóa khi bấm Lưu danh mục)' },
      onchange: function () { catDirty(kind); }, onafterchanges: function () { catDirty(kind); },
      oninsertrow: function () { catDirty(kind); }, ondeleterow: function () { catDirty(kind); },
      onpaste: function () { catDirty(kind); }, onundo: function () { catDirty(kind); }, onredo: function () { catDirty(kind); }
    });
    catDirty(kind);
  }

  function catDirty(kind) {
    clearTimeout(cat.timer[kind]);
    cat.timer[kind] = setTimeout(function () {
      var now = JSON.stringify(catFromGrid(kind));
      var orig = JSON.stringify(STATE.catalog[kind].map(function (r) { var o = {}; CAT[kind].cols.forEach(function (c) { o[c[0]] = (r[c[0]] || '').trim(); }); return o; })
        .filter(function (o) { return CAT[kind].cols.some(function (c) { return c[0] !== 'note' && o[c[0]]; }); }));
      cat.dirty[kind] = now !== orig;
      var btn = document.querySelector('[data-cat-save="' + kind + '"]');
      btn.disabled = !cat.dirty[kind];
      btn.textContent = cat.dirty[kind] ? 'Lưu danh mục (có thay đổi)' : 'Lưu danh mục';
      document.querySelector('[data-cat-status="' + kind + '"]').innerHTML = '<b>' + STATE.catalog[kind].length + '</b> dòng trên hệ thống';
    }, 120);
  }

  function initCatalogButtons() {
    document.querySelectorAll('[data-cat-add]').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.catAdd, g = cat.grids[k];
        g.insertRow();
        var y = g.getData().length - 1;
        setTimeout(function () { g.updateSelectionFromCoords(0, y, 0, y); var td = g.getCellFromCoords(0, y); if (td) td.scrollIntoView({ block: 'center' }); }, 30);
      };
    });
    document.querySelectorAll('[data-cat-save]').forEach(function (b) { b.onclick = function () { saveCatalog(b.dataset.catSave); }; });
    document.querySelectorAll('[data-cat-reload]').forEach(function (b) {
      b.onclick = async function () {
        var k = b.dataset.catReload;
        if (cat.dirty[k] && !(await S.confirm('Tải lại danh mục', 'Thay đổi chưa lưu trong danh mục này sẽ bị mất.', 'Vẫn tải lại', true))) return;
        await loadAll();
        Object.keys(cat.grids).forEach(function (kk) { try { cat.grids[kk].destroy(); } catch (e) { } delete cat.grids[kk]; });
        ensureCatGrid(k);
        refreshCkSources();
        refreshMultiOptions();
      };
    });
  }

  // các giá trị đang được checklist dùng nhưng sắp biến mất khỏi danh mục
  function orphanedUsage(kind, rows) {
    var key, used = {};
    var fields = kind === 'programs' ? ['cap1', 'cap2', 'cap3'] : kind === 'channels' ? ['group', 'channel', 'item'] : ['pic'];
    var exists = {};
    rows.forEach(function (r) { exists[fields.map(function (f) { return r[f] || ''; }).join('␟')] = 1; });
    // so khớp ở mức tổ hợp; dòng checklist có cấp con trống được coi là khớp nếu tổ hợp cha tồn tại
    STATE.checklist.forEach(function (r) {
      var vals = fields.map(function (f) { return r[f] || ''; });
      if (!vals[0]) return;
      var ok = rows.some(function (c) {
        return fields.every(function (f, i) { return !vals[i] || (c[f] || '') === vals[i]; });
      });
      if (!ok) { key = vals.filter(Boolean).join(' › '); used[key] = (used[key] || 0) + 1; }
    });
    return used;
  }

  async function saveCatalog(kind) {
    var rows = catFromGrid(kind);
    var orphan = orphanedUsage(kind, rows);
    var keys = Object.keys(orphan);
    if (keys.length) {
      var html = 'Các giá trị sau đang được dùng trong checklist nhưng <b>không còn</b> trong danh mục mới. Các dòng cũ vẫn giữ nguyên giá trị, nhưng sẽ bị báo lỗi khi sửa lại:<ul style="margin:8px 0 0;padding-left:18px">' +
        keys.slice(0, 15).map(function (k) { return '<li>' + esc(k) + ' — ' + orphan[k] + ' dòng</li>'; }).join('') + (keys.length > 15 ? '<li>…</li>' : '') + '</ul>';
      if (!(await S.confirm('Giá trị đang được sử dụng', html, 'Vẫn lưu', true))) return;
    }
    S.loading(true, 'Đang lưu danh mục…');
    try {
      var r = await S.api('saveCatalog', { kind: kind, rows: rows, ver: STATE.catalog.versions[kind] || '' });
      STATE.catalog[kind] = r.rows;
      STATE.catalog.versions[kind] = r.ver;
      try { cat.grids[kind].destroy(); } catch (e) { }
      delete cat.grids[kind];
      ensureCatGrid(kind);
      refreshCkSources();
      refreshMultiOptions();
      S.toast('Đã lưu danh mục (' + r.rows.length + ' dòng).', 'ok');
    } catch (e) { S.toast(e.message, 'err'); } finally { S.loading(false); }
  }

  function refreshCkSources() {
    if (!ck.grid) return;
    var L = lists();
    var map = { cap1: C.cap1, cap2: C.cap2, cap3: C.cap3, group: C.group, channel: C.channel, item: C.item, pic: C.pic };
    Object.keys(map).forEach(function (k) { ck.grid.options.columns[map[k]].source = L[k]; });
  }

  /* ===================================================================
   * DỮ LIỆU CHUYỂN ĐỔI
   * =================================================================== */
  var convPending = null;

  function renderConvCurrent() {
    var rows = STATE.conv.rows || [], m = STATE.conv.meta || {};
    $('convCurrent').innerHTML = [
      ['File đang dùng', m.file || '—'], ['Số ngày', rows.length],
      ['Từ ngày', rows.length ? S.fmtDateVN(rows[0].date) : '—'], ['Đến ngày', rows.length ? S.fmtDateVN(rows[rows.length - 1].date) : '—'],
      ['Up bởi', m.uploadedBy || '—'], ['Up lúc', S.fmtDateTimeVN(m.uploadedAt) || '—']
    ].map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('');
  }

  function initConv() {
    renderConvCurrent();
    $('convPick').onclick = function () { $('convFile').click(); };
    $('convFile').onchange = function (e) { if (e.target.files[0]) readConvFile(e.target.files[0]); e.target.value = ''; };
    var drop = $('convDrop');
    ['dragover', 'dragenter'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('drag'); }); });
    drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) readConvFile(f); });
  }

  async function readConvFile(file) {
    if (!/\.csv$/i.test(file.name)) { S.toast('Chỉ nhận file .csv', 'err'); return; }
    var parsed;
    try { parsed = S.parseConvCsv(await file.text()); } catch (e) { $('convPreview').innerHTML = '<div class="warn bad">Không đọc được file: ' + esc(e.message) + '</div>'; return; }
    convPending = { file: file.name, parsed: parsed };
    var rows = parsed.rows, cur = STATE.conv.rows || [];
    var curDates = {}; cur.forEach(function (r) { curDates[r.date] = 1; });
    var newDates = {}; rows.forEach(function (r) { newDates[r.date] = 1; });
    var added = rows.filter(function (r) { return !curDates[r.date]; }).length;
    var lost = cur.filter(function (r) { return !newDates[r.date]; });
    var html = '<div class="kv" style="margin-top:14px">' +
      [['File mới', file.name], ['Số ngày', rows.length], ['Từ ngày', rows.length ? S.fmtDateVN(rows[0].date) : '—'],
        ['Đến ngày', rows.length ? S.fmtDateVN(rows[rows.length - 1].date) : '—'], ['Ngày mới so với bản đang dùng', '+' + added]]
        .map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
    var bad = false;
    if (!rows.length) { html += '<div class="warn bad">File không có dòng dữ liệu hợp lệ.</div>'; bad = true; }
    if (lost.length) {
      bad = true;
      html += '<div class="warn bad"><b>Cảnh báo:</b> file mới <b>thiếu ' + lost.length + ' ngày</b> đang có trên hệ thống (ví dụ: ' +
        lost.slice(0, 5).map(function (r) { return S.fmtDateVN(r.date); }).join(', ') + (lost.length > 5 ? '…' : '') +
        '). Vì file mới thay toàn bộ dữ liệu, các ngày này sẽ <b>mất</b> khỏi Dashboard. Chỉ tiếp tục nếu đây là chủ đích.</div>';
    }
    var optional = { navNew: 'NAV KH mới', navMkt: 'NAV theo kênh', paidMkt: 'SL KH nộp tiền theo kênh', debt: 'Tổng dư nợ', nav: 'Tổng NAV' };
    var missOpt = parsed.missing.filter(function (k) { return optional[k]; }).map(function (k) { return optional[k]; });
    if (missOpt.length) html += '<div class="warn">File thiếu cột: ' + esc(uniq(missOpt).join(', ')) + '. Các phần tương ứng trên Dashboard sẽ ẩn.</div>';
    parsed.warnings.forEach(function (w) { html += '<div class="warn">' + esc(w) + '</div>'; });
    if (!bad && !parsed.warnings.length && !missOpt.length) html += '<div class="good">File hợp lệ, đủ cột, số liệu các kênh khớp tổng.</div>';
    html += '<div class="form-foot"><button class="ui-btn ' + (bad ? 'danger' : 'save') + '" id="convSave"' + (rows.length ? '' : ' disabled') + '>Lưu lên hệ thống</button>' +
      '<button class="ui-btn" id="convCancel">Hủy</button></div>';
    $('convPreview').innerHTML = html;
    $('convCancel').onclick = function () { convPending = null; $('convPreview').innerHTML = ''; };
    $('convSave').onclick = function () { saveConv(bad); };
  }

  async function saveConv(bad) {
    if (!convPending) return;
    if (bad && !(await S.confirm('Lưu file có cảnh báo', 'File mới thiếu dữ liệu so với bản đang dùng. Bạn chắc chắn muốn thay toàn bộ?', 'Vẫn lưu', true))) return;
    S.loading(true, 'Đang lưu dữ liệu chuyển đổi…');
    try {
      var r = await S.api('uploadConv', { rows: convPending.parsed.rows, fileName: convPending.file });
      STATE.conv.rows = convPending.parsed.rows;
      STATE.conv.meta = { file: convPending.file, uploadedAt: r.uploadedAt, uploadedBy: STATE.user.name };
      convPending = null;
      $('convPreview').innerHTML = '<div class="good">Đã lưu ' + r.days + ' ngày (' + S.fmtDateVN(r.from) + ' → ' + S.fmtDateVN(r.to) + '). Dashboard của mọi người sẽ thấy bản này khi tải lại.</div>';
      renderConvCurrent();
      S.toast('Đã cập nhật dữ liệu chuyển đổi.', 'ok');
    } catch (e) { S.toast(e.message, 'err'); } finally { S.loading(false); }
  }

  /* ===================================================================
   * KEY TRUY CẬP (chỉ Chủ hệ thống)
   * =================================================================== */
  var keysCache = [], membersCache = [], modulesCache = [];
  var LV = { 0: 'Không vào', 1: 'Xem', 2: 'Làm', 3: 'Quản lý' }, LV_KEY = { 1: 'xem', 2: 'lam', 3: 'quanly' };
  var ROLE_NAME = { owner: 'Chủ hệ thống', super: 'Super Admin', member: 'Thành viên', guest: 'Khách' };
  /* Mẫu quyền dựng sẵn: cấp nhanh rồi chỉnh từng ô. Mẫu nào không có phân hệ thì phân hệ đó Không vào. */
  var TEMPLATES = [
    { id: 'marcomer', name: 'Marcomer', role: 'member', lv: { hub: 1, marcom: 1, kanban: 2, product: 1, mabut: 2 } },
    { id: 'lead', name: 'Trưởng nhóm', role: 'member', lv: { hub: 1, marcom: 3, kanban: 3, listening: 1, product: 2, mabut: 2 } },
    { id: 'product', name: 'Nhập liệu Product', role: 'member', lv: { hub: 1, marcom: 1, kanban: 2, product: 2 } },
    { id: 'guest', name: 'Khách xem báo cáo', role: 'guest', lv: { hub: 1, marcom: 1, product: 1 } },
    { id: 'none', name: 'Chưa cấp gì', role: 'member', lv: {} }
  ];
  function tplOf(id) { return TEMPLATES.filter(function (t) { return t.id === id; })[0]; }
  function myName() { return (STATE.user && STATE.user.name) || ''; }

  function initKeys() {
    $('kMode').onchange = function () { $('kCustomWrap').style.display = $('kMode').value === 'custom' ? '' : 'none'; };
    $('kMember').onchange = function () { if (!$('kName').value.trim()) $('kName').value = $('kMember').value; };
    $('kTpl').innerHTML = TEMPLATES.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; }).join('') +
      '<option value="super">Super Admin (mọi quyền + quản lý người)</option>';
    $('kCreate').onclick = createKey;
    $('kAutoMap').onclick = autoMap;
    $('mAdd').onclick = addMember;
    $('keyRows').addEventListener('change', onMatrixChange);
    $('wLoad').onclick = loadWelcome;
    $('wTest').onclick = function () { sendWelcome('test'); };
    $('wLive').onclick = function () { sendWelcome('live'); };
    $('wAll').onchange = function () {
      Array.prototype.forEach.call(document.querySelectorAll('#wRows input[data-w]:not(:disabled)'), function (c) { c.checked = $('wAll').checked; });
      wCount();
    };
    $('wRows').addEventListener('change', wCount);
  }

  /* ---------- Mail chào mừng (Ma Lôm Côm gửi key mới) ---------- */
  var welcomeRows = [];
  async function loadWelcome() {
    try {
      S.loading(true);
      var r = await S.api('welcome.list');
      welcomeRows = r.rows || [];
      $('wRows').innerHTML = welcomeRows.map(function (w) {
        return '<tr' + (w.ready ? '' : ' style="opacity:.55"') + '><td><input type="checkbox" data-w="' + esc(w.id) + '"' + (w.ready ? ' checked' : ' disabled') + '></td>' +
          '<td>' + esc(w.key) + '</td><td>' + esc(w.member || '') + (w.auto ? ' <span class="hint">(tự khớp)</span>' : '') + '</td>' +
          '<td>' + esc(w.email || '') + '</td><td>' + esc(w.access || '') + '</td>' +
          '<td>' + (w.ready ? '<span style="color:#1e9e5a">Sẵn sàng</span>' : esc(w.why)) + '</td></tr>';
      }).join('') || '<tr><td colspan="6" class="hint">Chưa có key nào.</td></tr>';
      $('wAll').checked = true;
      wCount();
    } catch (e) { S.toast(e.message, 'err'); } finally { S.loading(false); }
  }
  function wPicked() {
    return Array.prototype.map.call(document.querySelectorAll('#wRows input[data-w]:checked'), function (c) { return c.getAttribute('data-w'); });
  }
  function wCount() {
    var n = wPicked().length, ready = welcomeRows.filter(function (w) { return w.ready; }).length;
    $('wStat').textContent = welcomeRows.length ? n + ' / ' + ready + ' người sẵn sàng được chọn' : '';
    $('wTest').disabled = $('wLive').disabled = !n;
  }
  async function sendWelcome(mode) {
    var ids = wPicked();
    if (!ids.length) return;
    var names = welcomeRows.filter(function (w) { return ids.indexOf(String(w.id)) >= 0; }).map(function (w) { return w.member; });
    if (mode === 'live') {
      var html = 'Ma Lôm Côm sẽ gửi mail kèm <b>key mới</b> cho <b>' + ids.length + '</b> người: ' + esc(names.join(', ')) +
        '.<br><br>Key cũ của những người này <b>hết hiệu lực ngay</b>. Mail đi rồi thì không thu hồi được.';
      if (!(await S.confirm('Gửi thật mail chào mừng', html, 'Gửi ' + ids.length + ' mail', true))) return;
    }
    try {
      S.loading(true);
      var r = await S.api('welcome.send', { mode: mode, ids: ids });
      var msg = (mode === 'live' ? 'Đã gửi kèm key mới cho ' : 'Đã gửi thử về hộp thư Mr Hiệp: ') + r.sent.length + ' mail.';
      if (r.failed && r.failed.length) msg += ' Lỗi: ' + r.failed.join('; ');
      S.toast(msg, r.failed && r.failed.length ? 'err' : 'ok', 8000);
      if (mode === 'live') { loadKeys(); loadWelcome(); }
    } catch (e) { S.toast(e.message, 'err'); } finally { S.loading(false); }
  }
  async function loadKeys() {
    try { var r = await S.api('keys.list'); takeKeys(r); } catch (e) { S.toast(e.message, 'err'); }
  }
  function takeKeys(r) {
    keysCache = r.keys || [];
    if (r.members) membersCache = r.members;
    if (r.modules) modulesCache = r.modules;
    renderKeys(); renderMembers();
  }
  function emailOf(name) { var m = membersCache.filter(function (x) { return x.name === name; })[0]; return m ? m.email : ''; }
  function levelsOfModule(m) { return Object.keys(m.levels).map(function (k) { return { v: { xem: 1, lam: 2, quanly: 3 }[k], hint: m.levels[k] }; }); }

  /* ---------- Bảng người × phân hệ ---------- */
  function renderKeys() {
    $('keyHead').innerHTML = '<tr><th>Key</th><th>Người trên Bảng việc</th><th>Vai trò</th>' +
      modulesCache.map(function (m) {
        var tip = levelsOfModule(m).map(function (l) { return LV[l.v] + ': ' + l.hint; }).join('\n');
        return '<th title="' + esc(tip) + '">' + esc(m.name) + '</th>';
      }).join('') + '<th>Trạng thái</th><th>Dùng lần cuối</th><th>Thao tác</th></tr>';
    var cnt = { super: 0, member: 0, guest: 0, off: 0 };
    $('keyRows').innerHTML = keysCache.map(function (k) {
      if (!k.active) cnt.off++; else if (cnt[k.role] !== undefined) cnt[k.role]++;
      var self = k.name === myName(), all = k.owner || k.role === 'super';
      var mem;
      if (k.owner) mem = '<span class="hint">Key kỹ thuật, cất riêng</span>';
      else {
        mem = '<select data-f="member" class="mx"><option value="">—</option>' + membersCache.map(function (m) {
          return '<option value="' + esc(m.name) + '"' + (m.name === k.member ? ' selected' : '') + '>' + esc(m.name) + (m.name === k.member && k.memberAuto ? ' (tự khớp)' : '') + '</option>';
        }).join('') + '</select>';
        if (k.member && k.memberMissing) mem += '<br><span class="pill off">Không còn trong Bảng việc</span>';
        else if (k.member) mem += '<br><span class="hint">' + (emailOf(k.member) ? esc(emailOf(k.member)) : 'chưa có email') + '</span>';
        else if (k.role !== 'guest') mem += '<br><span class="pill off">Chưa gắn</span>';
      }
      var role = k.owner ? '<span class="pill owner">Chủ hệ thống</span>' :
        '<select data-f="role" class="mx"' + (self ? ' disabled title="Không tự đổi vai trò của chính mình"' : '') + '>' +
        ['super', 'member', 'guest'].map(function (r) { return '<option value="' + r + '"' + (k.role === r ? ' selected' : '') + '>' + ROLE_NAME[r] + '</option>'; }).join('') + '</select>';
      var cells = modulesCache.map(function (m) {
        var cur = (k.levels || {})[m.id] || 0;
        if (all) return '<td class="lv lv' + cur + '">' + LV[cur] + '</td>';
        var opts = [0].concat(levelsOfModule(m).map(function (l) { return l.v; })).filter(function (v) { return k.role !== 'guest' || v <= 1; });
        return '<td class="lv lv' + cur + '"><select data-f="lv" data-m="' + m.id + '" class="mx">' + opts.map(function (v) {
          return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + LV[v] + '</option>';
        }).join('') + '</select></td>';
      }).join('');
      var st = k.active ? '<span class="pill on">Đang dùng</span>' : '<span class="pill off">Đã khóa</span>';
      var acts = '';
      if (!k.owner) {
        acts = '<button data-a="rename">Đổi tên</button><button data-a="reset">Đặt lại key</button>';
        if (!all) acts += '<button data-a="tpl">Áp mẫu</button>';
        if (!self) acts += (k.active ? '<button data-a="lock" class="danger">Khóa</button>' : '<button data-a="unlock">Mở khóa</button>') +
          '<button data-a="del" class="danger">Xóa</button>';
      }
      var old = !k.owner && k.role !== 'super' && !k.permsSet ? ' <span class="hint" title="Key tạo trước khi có bảng phân quyền mới; đang giữ đúng quyền cũ. Chỉnh một ô bất kỳ là chốt sang quyền mới.">(quyền cũ)</span>' : '';
      return '<tr data-id="' + esc(k.id) + '"' + (k.active ? '' : ' class="off"') + '><td><b>' + esc(k.name) + '</b>' + (self ? ' <span class="hint">(anh/chị)</span>' : '') + old +
        (k.note ? '<br><span class="hint">' + esc(k.note) + '</span>' : '') + '</td><td>' + mem + '</td><td>' + role + '</td>' + cells +
        '<td>' + st + '</td><td>' + esc(S.fmtDateTimeVN(k.lastUsed) || '—') + '</td><td><div class="acts-cell">' + acts + '</div></td></tr>';
    }).join('') || '<tr><td colspan="9" class="hint">Chưa có key nào.</td></tr>';
    $('keyStat').textContent = cnt.super + ' Super Admin · ' + cnt.member + ' Thành viên · ' + cnt.guest + ' Khách' + (cnt.off ? ' · ' + cnt.off + ' key đang khóa' : '');
    $('keyRows').querySelectorAll('button[data-a]').forEach(function (b) {
      b.onclick = function () { keyAction(b.closest('tr').dataset.id, b.dataset.a); };
    });
  }
  function rowLevels(tr) {
    var o = {};
    tr.querySelectorAll('select[data-f=lv]').forEach(function (s) { o[s.dataset.m] = LV_KEY[+s.value] || 0; });
    return o;
  }
  async function onMatrixChange(e) {
    var sel = e.target.closest('select[data-f]'); if (!sel) return;
    var tr = sel.closest('tr[data-id]'), k = keysCache.filter(function (x) { return x.id === tr.dataset.id; })[0];
    if (!k) return;
    var upd = { id: k.id }, msg;
    if (sel.dataset.f === 'lv') { upd.levels = rowLevels(tr); msg = 'Đã lưu quyền cho ' + k.name + '.'; }
    if (sel.dataset.f === 'member') { upd.member = sel.value; msg = sel.value ? 'Đã gắn ' + k.name + ' với ' + sel.value + '.' : 'Đã bỏ gắn ' + k.name + '.'; }
    if (sel.dataset.f === 'role') {
      var nr = sel.value;
      if (nr === 'super' && !(await S.confirm('Cấp Super Admin', '<b>' + esc(k.name) + '</b> sẽ có mọi quyền ở mọi phân hệ và quản lý được người, quyền của người khác (trừ key Chủ hệ thống). Cấp?', 'Cấp Super Admin', true))) { renderKeys(); return; }
      if (k.role === 'super' && nr !== 'super') { var t = tplOf(nr === 'guest' ? 'guest' : 'marcomer'); upd.levels = levelsFrom(t.lv); }
      if (nr === 'guest') upd.levels = levelsFrom(Object.keys(k.levels || {}).reduce(function (o, m) { if (k.levels[m]) o[m] = 1; return o; }, {}));
      upd.role = nr; msg = k.name + ' → ' + ROLE_NAME[nr] + '.';
    }
    tr.querySelectorAll('select').forEach(function (s) { s.disabled = true; });
    try { takeKeys(await S.api('keys.update', upd)); S.toast(msg + ' Người dùng thấy thay đổi khi mở lại trang.', 'ok'); }
    catch (err) { S.toast(err.message, 'err'); renderKeys(); }
  }
  function levelsFrom(lv) { var o = {}; Object.keys(lv || {}).forEach(function (m) { o[m] = LV_KEY[lv[m]] || 0; }); return o; }

  /* ---------- Thành viên Bảng việc ---------- */
  function renderMembers() {
    var sel = $('kMember'), cur = sel.value;
    sel.innerHTML = '<option value="">Không gắn (Khách, Ban TGĐ…)</option>' + membersCache.map(function (m) {
      return '<option' + (m.name === cur ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');
    $('memRows').innerHTML = membersCache.map(function (m) {
      var ks = keysCache.filter(function (k) { return k.member === m.name; }).map(function (k) {
        return esc(k.name) + (k.memberAuto ? ' <span class="hint">(tự khớp)</span>' : '');
      });
      return '<tr data-n="' + esc(m.name) + '"><td><b>' + esc(m.name) + '</b></td><td>' + (m.email ? esc(m.email) : '<span class="pill off">Chưa có email</span>') +
        '</td><td>' + (ks.join(', ') || '<span class="pill off">Chưa có key</span>') + '</td><td><div class="acts-cell"><button data-a="mail">Sửa email</button>' +
        (ks.length ? '' : '<button data-a="key">Tạo key</button>') + '</div></td></tr>';
    }).join('') || '<tr><td colspan="4" class="hint">Không đọc được danh sách Bảng việc.</td></tr>';
    $('memRows').querySelectorAll('button[data-a]').forEach(function (b) {
      b.onclick = function () { memberAction(b.closest('tr').dataset.n, b.dataset.a); };
    });
  }
  async function memberAction(name, a) {
    var m = membersCache.filter(function (x) { return x.name === name; })[0];
    if (!m) return;
    if (a === 'key') {
      $('kMember').value = name; $('kName').value = name;
      $('kName').scrollIntoView({ behavior: 'smooth', block: 'center' });
      S.toast('Chọn mẫu quyền rồi bấm Tạo key.', 'ok');
      return;
    }
    var email = await S.modal({ title: 'Email nhận mail: ' + name, html: '<input id="me" value="' + esc(m.email || '') + '" placeholder="ten@shs.com.vn">',
      buttons: [{ label: 'Hủy', value: null }, { label: 'Lưu', cls: 'primary', collect: function (bg) { return { v: bg.querySelector('#me').value.trim() }; } }] });
    if (!email) return;
    try { takeKeys(await S.api('members.save', { name: name, email: email.v })); S.toast('Đã lưu email cho ' + name + '.', 'ok'); }
    catch (e) { S.toast(e.message, 'err'); }
  }
  async function addMember() {
    var name = $('mName').value.trim(), email = $('mEmail').value.trim();
    if (!name) { S.toast('Vui lòng nhập tên.', 'err'); return; }
    if (membersCache.some(function (m) { return m.name === name; })) { S.toast(name + ' đã có trong Bảng việc. Bấm Sửa email ở dòng đó.', 'err'); return; }
    try {
      takeKeys(await S.api('members.save', { name: name, email: email, isNew: true }));
      $('mName').value = ''; $('mEmail').value = '';
      S.toast('Đã thêm ' + name + ' vào Bảng việc.', 'ok');
    } catch (e) { S.toast(e.message, 'err'); }
  }
  async function autoMap() {
    try {
      var r = await S.api('keys.automap');
      takeKeys(r);
      S.toast(r.mapped && r.mapped.length ? 'Đã gắn ' + r.mapped.length + ' key: ' + r.mapped.join('; ') : 'Không còn key nào cần gắn theo gợi ý.', 'ok');
    } catch (e) { S.toast(e.message, 'err'); }
  }

  function revealKey(name, key) {
    return S.modal({
      title: 'Key của "' + name + '"', sticky: true,
      html: '<p>Key chỉ hiển thị <b>một lần</b>. Sao chép và gửi riêng cho người dùng qua kênh nội bộ.</p><div class="key-reveal" id="kShow">' + esc(key) + '</div>',
      buttons: [{ label: 'Sao chép', cls: 'primary', collect: function (bg) {
        var t = bg.querySelector('#kShow').textContent;
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { S.toast('Đã sao chép key.', 'ok'); });
        return true;
      } }, { label: 'Đã lưu, đóng', value: true }]
    });
  }

  async function createKey() {
    var name = $('kName').value.trim();
    if (!name) { S.toast('Vui lòng đặt tên cho key.', 'err'); return; }
    var tv = $('kTpl').value, t = tplOf(tv);
    if (tv === 'super' && !(await S.confirm('Tạo key Super Admin', 'Key <b>' + esc(name) + '</b> sẽ có mọi quyền và quản lý được người, quyền của người khác (trừ key Chủ hệ thống). Tạo?', 'Tạo', true))) return;
    var payload = { name: name, role: tv === 'super' ? 'super' : t.role, levels: tv === 'super' ? {} : levelsFrom(t.lv), note: $('kNote').value.trim(), member: $('kMember').value };
    if ($('kMode').value === 'custom') payload.key = $('kCustom').value.trim();
    try {
      var r = await S.api('keys.create', payload);
      takeKeys(r);
      $('kMember').value = ''; $('kName').value = ''; $('kCustom').value = ''; $('kNote').value = '';
      await revealKey(name, r.key);
      S.toast('Đã tạo key ' + name + '. Chỉnh từng ô trong bảng nếu cần.', 'ok');
    } catch (e) { S.toast(e.message, 'err'); }
  }

  async function keyAction(id, a) {
    var k = keysCache.filter(function (x) { return x.id === id; })[0];
    if (!k) return;
    var r;
    try {
      if (a === 'rename') {
        var name = await S.modal({ title: 'Đổi tên key', html: '<input id="nn" value="' + esc(k.name) + '">',
          buttons: [{ label: 'Hủy', value: null }, { label: 'Lưu', cls: 'primary', collect: function (bg) { return bg.querySelector('#nn').value.trim(); } }] });
        if (!name) return;
        r = await S.api('keys.update', { id: id, name: name });
      } else if (a === 'reset') {
        var mode = await S.modal({ title: 'Đặt lại key cho "' + k.name + '"',
          html: '<p>Key cũ sẽ hết hiệu lực ngay. Chọn cách tạo key mới:</p><select id="rm"><option value="auto">Tự sinh (khuyến nghị)</option><option value="custom">Tự đặt</option></select>' +
            '<input id="rc" placeholder="Key tự đặt, ít nhất 10 ký tự" style="margin-top:8px;display:none">',
          onOpen: function (bg) { var sel = bg.querySelector('#rm'); sel.onchange = function () { bg.querySelector('#rc').style.display = sel.value === 'custom' ? '' : 'none'; }; },
          buttons: [{ label: 'Hủy', value: null }, { label: 'Đặt lại', cls: 'danger', collect: function (bg) {
            return bg.querySelector('#rm').value === 'custom' ? (bg.querySelector('#rc').value.trim() || null) : true;
          } }] });
        if (!mode) return;
        r = await S.api('keys.update', { id: id, resetKey: mode });
        takeKeys(r);
        await revealKey(k.name, r.key);
        return;
      } else if (a === 'tpl') {
        var opts = TEMPLATES.filter(function (t) { return k.role !== 'guest' ? t.role === 'member' : t.role === 'guest' || t.id === 'none'; });
        var tv = await S.modal({ title: 'Áp mẫu quyền cho ' + k.name,
          html: '<select id="tp">' + opts.map(function (t) {
            return '<option value="' + t.id + '">' + esc(t.name) + ': ' + esc(modulesCache.filter(function (m) { return t.lv[m.id]; }).map(function (m) { return m.name + ' ' + LV[t.lv[m.id]]; }).join(', ') || 'không phân hệ nào') + '</option>';
          }).join('') + '</select><p class="hint">Quyền hiện tại của ' + esc(k.name) + ' sẽ được thay bằng mẫu này.</p>',
          buttons: [{ label: 'Hủy', value: null }, { label: 'Áp mẫu', cls: 'primary', collect: function (bg) { return { v: bg.querySelector('#tp').value }; } }] });
        if (!tv) return;
        r = await S.api('keys.update', { id: id, levels: levelsFrom(tplOf(tv.v).lv) });
      } else if (a === 'lock' || a === 'unlock') {
        if (a === 'lock' && !(await S.confirm('Khóa key', 'Khóa key "<b>' + esc(k.name) + '</b>"? Người đang dùng key này sẽ bị đăng xuất ngay.', 'Khóa', true))) return;
        r = await S.api('keys.update', { id: id, active: a === 'unlock' });
      } else if (a === 'del') {
        if (!(await S.confirm('Xóa key', 'Xóa hẳn key "<b>' + esc(k.name) + '</b>"? Thao tác không hoàn tác được.', 'Xóa', true))) return;
        r = await S.api('keys.delete', { id: id });
      }
      if (r) { takeKeys(r); S.toast('Đã cập nhật.', 'ok'); }
    } catch (e) { S.toast(e.message, 'err'); }
  }

  /* ===================================================================
   * CHỜ DUYỆT — bài Facebook / YouTube lấy từ Sheet Số liệu kênh
   * =================================================================== */
  var PD_GROUP = 'Kênh sở hữu';
  var PD_CHANNEL = { Facebook: 'Facebook SHS', YouTube: 'YouTube SHS' };
  var PD_PM = 'Product Marketing';
  var PD_NONE = '(chưa phân nhóm)';
  var pd = { rows: [], edits: {}, sel: {}, loaded: false, lastSync: '', unsupported: false };

  function initPending() {
    $('pdSync').onclick = syncPending;
    $('pdFilter').onchange = function () { pd.sel = {}; renderPending(); };
    $('pdApprove').onclick = approvePending;
    $('pdReject').onclick = function () { rejectPending(Object.keys(pd.sel), false); };
    $('pdAll').onchange = function () {
      var on = $('pdAll').checked;
      pdVisible().forEach(function (r) { if (r.state === 'Chờ duyệt') { if (on) pd.sel[r.key] = 1; else delete pd.sel[r.key]; } });
      renderPending();
    };
    var tb = $('pdRows');
    tb.addEventListener('change', function (e) {
      var tr = e.target.closest('tr[data-key]'); if (!tr) return;
      var key = tr.dataset.key;
      if (e.target.matches('input.pd-sel')) {
        if (e.target.checked) pd.sel[key] = 1; else delete pd.sel[key];
        tr.classList.toggle('sel', e.target.checked); pdButtons(); return;
      }
      var f = e.target.dataset.f; if (!f) return;
      var ed = pdEdit(key);
      ed[f] = e.target.value;
      if (f === 'cap1' || f === 'cap2') {
        if (validChildren('cap2', ed).indexOf(ed.cap2) < 0) ed.cap2 = '';
        if (validChildren('cap3', ed).indexOf(ed.cap3) < 0) ed.cap3 = '';
      }
      pd.sel[key] = 1;
      renderPending();
    });
    tb.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]'); if (!b) return;
      var key = b.closest('tr[data-key]').dataset.key;
      if (b.dataset.act === 'ok') { pd.sel = {}; pd.sel[key] = 1; approvePending(); }
      else if (b.dataset.act === 'no') rejectPending([key], false);
      else if (b.dataset.act === 'reopen') rejectPending([key], true);
    });
    loadPending(true);
  }

  async function loadPending(quiet) {
    try {
      var r = await S.api('pending.list');
      pd.rows = r.rows || []; pd.lastSync = r.lastSync || ''; pd.loaded = true; pd.unsupported = false;
    } catch (e) {
      if (e.code === 'bad_action') { pd.unsupported = true; pd.loaded = true; }
      else if (!quiet) S.toast(e.message, 'err');
    }
    renderPending();
  }

  async function syncPending() {
    $('pdSync').disabled = true;
    S.loading(true, 'Đang lấy bài mới từ Sheet Số liệu kênh…');
    try {
      var r = await S.api('pending.sync');
      pd.rows = r.rows || []; pd.lastSync = r.lastSync || ''; pd.loaded = true;
      var m = r.summary || {};
      S.toast((m.newPending || 0) + ' bài mới chờ duyệt · ' + (m.approvedSheet || 0) + ' bài duyệt trên Sheet · ' + (m.refreshed || 0) + ' dòng cập nhật số.', 'ok', 5000);
      pdShowWarnings(m.warnings || []);
      if ((m.approvedSheet || 0) + (m.refreshed || 0) > 0) await pdRefreshChecklist();
    } catch (e) { S.toast(e.message, 'err'); }
    finally { S.loading(false); $('pdSync').disabled = false; renderPending(); }
  }

  function pdShowWarnings(list) {
    var box = $('pdErr');
    if (!list.length) { box.classList.remove('show'); box.innerHTML = ''; return; }
    box.innerHTML = '<b>Bài duyệt trên Sheet chưa đưa lên được:</b><ul>' + list.slice(0, 40).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    box.classList.add('show');
  }

  /** Lấy lại Checklist sau khi hệ thống thêm / cập nhật dòng; giữ nguyên nếu đang có thay đổi chưa lưu. */
  async function pdRefreshChecklist() {
    if (ck.dirtyCount) { S.toast('Tab Checklist có thay đổi chưa lưu nên chưa tải lại. Lưu xong bấm "Tải lại" để thấy dòng mới.', '', 7000); return; }
    try { var d = await S.api('data'); STATE.checklist = d.checklist; STATE.loadedAt = new Date(); buildCkGrid(); } catch (e) { }
  }

  function pdEdit(key) {
    if (pd.edits[key]) return pd.edits[key];
    var r = pd.rows.filter(function (x) { return x.key === key; })[0] || {};
    var ed = {
      cap1: r.cap1 || '', cap2: r.cap2 === PD_NONE ? '' : (r.cap2 || ''), cap3: r.cap3 === PD_NONE ? '' : (r.cap3 || ''),
      group: PD_GROUP, channel: PD_CHANNEL[r.src] || r.src, item: r.item || '', pic: pdDefaultPic()
    };
    pd.edits[key] = ed;
    return ed;
  }

  /** PIC mặc định: tên trong danh mục PIC khớp phần đầu tên key (VD key "Ngọc - Marcom" → "Ngọc"), không có thì "Marcom". */
  function pdDefaultPic() {
    var pics = STATE.catalog.pics.map(function (x) { return String(x.pic || '').trim(); }).filter(Boolean);
    var first = String((STATE.user && STATE.user.name) || '').split(' - ')[0].trim().toLowerCase();
    var hit = pics.filter(function (p) { return p.toLowerCase() === first; })[0];
    if (hit) return hit;
    return pics.indexOf('Marcom') >= 0 ? 'Marcom' : '';
  }

  function pdVisible() {
    var f = $('pdFilter').value;
    return pd.rows.filter(function (r) {
      if (f === 'wait-pm') return r.state === 'Chờ duyệt' && r.cap1 === PD_PM;
      if (f === 'wait-all') return r.state === 'Chờ duyệt';
      if (f === 'ok') return r.state === 'Đã duyệt';
      if (f === 'no') return r.state === 'Không đưa lên';
      if (f === 'dup') return r.state === 'Đã có sẵn';
      return true;
    });
  }

  function pdOpts(values, cur, placeholder) {
    var list = values.slice();
    if (cur && list.indexOf(cur) < 0) list.unshift(cur);
    return '<option value="">' + esc(placeholder || '—') + '</option>' +
      list.map(function (v) { return '<option' + (v === cur ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }

  function pdRowErrors(ed) {
    var bad = {};
    var P = STATE.catalog.programs, H = STATE.catalog.channels;
    if (!ed.cap1 || !P.some(function (x) { return x.cap1 === ed.cap1; })) bad.cap1 = 1;
    if (ed.cap2 && validChildren('cap2', ed).indexOf(ed.cap2) < 0) bad.cap2 = 1;
    if (ed.cap3 && validChildren('cap3', ed).indexOf(ed.cap3) < 0) bad.cap3 = 1;
    if (!H.some(function (x) { return x.group === ed.group && x.channel === ed.channel; })) bad.item = 1;
    else if (ed.item && validChildren('item', ed).indexOf(ed.item) < 0) bad.item = 1;
    var pics = STATE.catalog.pics.map(function (x) { return x.pic; });
    if (!ed.pic || pics.indexOf(ed.pic) < 0) bad.pic = 1;
    return bad;
  }

  function renderPending() {
    var tb = $('pdRows');
    if (pd.unsupported) {
      tb.innerHTML = '<tr><td colspan="13">Máy chủ API chưa có phiên bản hỗ trợ mục Chờ duyệt. Cần cập nhật code Apps Script của dashboard (file TuDong.gs) và triển khai phiên bản mới.</td></tr>';
      $('pdStatus').textContent = ''; pdButtons(); pdBadge(); return;
    }
    var rows = pdVisible();
    var cap1s = uniq(STATE.catalog.programs.map(function (x) { return x.cap1; }));
    var pics = STATE.catalog.pics.map(function (x) { return x.pic; });
    tb.innerHTML = rows.map(function (r) {
      var wait = r.state === 'Chờ duyệt';
      var link = /^https:\/\//i.test(r.url) ? ' <a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">Mở bài &#8599;</a>' : '';
      var head = '<td>' + (wait ? '<input type="checkbox" class="pd-sel"' + (pd.sel[r.key] ? ' checked' : '') + '>' : '') + '</td>' +
        '<td style="white-space:nowrap">' + esc(S.fmtDateVN(r.date)) + '</td>' +
        '<td><span class="src">' + esc(r.src) + '</span></td>' +
        '<td class="c-content"><div class="t" title="' + esc(r.content) + '">' + esc(r.content) + '</div>' + link + '</td>' +
        '<td class="num">' + (r.views === null ? '' : esc(Number(r.views).toLocaleString('vi-VN'))) + '</td>' +
        '<td class="num">' + (r.eng === null ? '' : esc(Number(r.eng).toLocaleString('vi-VN'))) + '</td>';
      if (!wait) {
        var cls = r.state === 'Đã duyệt' ? 'on' : (r.state === 'Không đưa lên' ? 'off' : 'dup');
        return '<tr data-key="' + esc(r.key) + '">' + head +
          '<td>' + esc(r.cap1) + '</td><td>' + esc(r.cap2) + '</td><td>' + esc(r.cap3) + '</td><td>' + esc(r.item) + '</td><td></td>' +
          '<td><span class="pill ' + cls + '">' + esc(r.state) + '</span>' +
          (r.reviewer ? '<div class="muted">' + esc(r.reviewer) + (r.via ? ' · ' + esc(r.via) : '') + (r.reviewedAt ? ' · ' + esc(S.fmtDateTimeVN(r.reviewedAt)) : '') + '</div>' : '') +
          (r.note ? '<div class="muted">' + esc(r.note) + '</div>' : '') + '</td>' +
          '<td class="acts-cell">' + (r.state === 'Không đưa lên' ? '<button data-act="reopen">Mở lại</button>' : '') + '</td></tr>';
      }
      var ed = pdEdit(r.key), bad = pdRowErrors(ed);
      var sel = function (f, opts, ph) { return '<select data-f="' + f + '"' + (bad[f] ? ' class="bad"' : '') + '>' + pdOpts(opts, ed[f], ph) + '</select>'; };
      return '<tr data-key="' + esc(r.key) + '"' + (pd.sel[r.key] ? ' class="sel"' : '') + '>' + head +
        '<td>' + sel('cap1', cap1s, 'Chọn Cấp 1') + '</td>' +
        '<td>' + sel('cap2', validChildren('cap2', ed), '—') + '</td>' +
        '<td>' + sel('cap3', validChildren('cap3', ed), '—') + '</td>' +
        '<td>' + sel('item', validChildren('item', ed), '—') + '</td>' +
        '<td>' + sel('pic', pics, 'Chọn PIC') + '</td>' +
        '<td><span class="pill wait">Chờ duyệt</span>' + (r.conf ? '<div class="muted">' + (r.conf === 'AI' ? 'AI đoán nhóm' : 'Máy đoán: độ chắc ' + esc(r.conf)) + '</div>' : '') +
        (r.note ? '<div class="muted">' + esc(r.note) + '</div>' : '') + '</td>' +
        '<td class="acts-cell"><button data-act="ok">Duyệt</button><button data-act="no" class="danger">Không đưa lên</button></td></tr>';
    }).join('') || '<tr><td colspan="13">Không có bài nào ở mục này.</td></tr>';
    var waitAll = pd.rows.filter(function (r) { return r.state === 'Chờ duyệt'; }).length;
    $('pdStatus').innerHTML = '<b>' + rows.length + '</b> bài đang hiện · <b>' + waitAll + '</b> bài chờ duyệt' +
      (pd.lastSync ? ' · lấy lúc ' + esc(S.fmtDateTimeVN(pd.lastSync)) : '');
    $('pdAll').checked = false;
    pdButtons(); pdBadge();
  }

  function pdButtons() {
    var n = Object.keys(pd.sel).length;
    $('pdApprove').disabled = !n; $('pdReject').disabled = !n;
    $('pdApprove').textContent = n ? 'Duyệt ' + n + ' bài đã chọn' : 'Duyệt bài đã chọn';
  }
  function pdBadge() {
    var n = pd.rows.filter(function (r) { return r.state === 'Chờ duyệt' && r.cap1 === PD_PM; }).length;
    var b = $('badgePending'); b.style.display = n ? '' : 'none'; b.textContent = n;
  }

  async function approvePending() {
    var keys = Object.keys(pd.sel);
    if (!keys.length) return;
    var errs = [];
    var items = keys.map(function (k) {
      var r = pd.rows.filter(function (x) { return x.key === k; })[0];
      var ed = pdEdit(k), bad = pdRowErrors(ed);
      if (Object.keys(bad).length) errs.push((r ? S.fmtDateVN(r.date) + ' ' + r.src + ': ' : '') + 'cần chọn lại ' + Object.keys(bad).map(function (f) { return LABEL[f]; }).join(', '));
      return { key: k, cap1: ed.cap1, cap2: ed.cap2, cap3: ed.cap3, item: ed.item, pic: ed.pic };
    });
    if (errs.length) { pdShowWarnings(errs); S.toast('Có ' + errs.length + ' bài cần sửa (ô viền đỏ) trước khi duyệt.', 'err'); return; }
    if (!(await S.confirm('Duyệt bài', 'Thêm <b>' + items.length + '</b> bài vào Checklist, người duyệt là <b>' + esc(STATE.user.name) + '</b>?', 'Duyệt'))) return;
    S.loading(true, 'Đang thêm vào Checklist…');
    try {
      var r = await S.api('pending.approve', { items: items });
      pd.rows = r.queue || pd.rows; pd.sel = {};
      items.forEach(function (it) { delete pd.edits[it.key]; });
      if (r.rows && r.rows.length) {
        if (ck.dirtyCount) S.toast('Tab Checklist có thay đổi chưa lưu nên chưa hiện dòng mới. Lưu xong bấm "Tải lại".', '', 7000);
        else { STATE.checklist = STATE.checklist.concat(r.rows); buildCkGrid(); }
      }
      S.toast('Đã thêm ' + r.added + ' bài vào Checklist.', 'ok');
      pdShowWarnings((r.skipped || []).map(function (x) { return x.reason; }));
    } catch (e) { S.toast(e.message, 'err'); }
    finally { S.loading(false); renderPending(); }
  }

  async function rejectPending(keys, reopen) {
    if (!keys.length) return;
    if (!reopen && !(await S.confirm('Không đưa lên dashboard', '<b>' + keys.length + '</b> bài sẽ chuyển sang mục "Không đưa lên". Có thể mở lại sau.', 'Đồng ý'))) return;
    try {
      var r = await S.api('pending.reject', { keys: keys, reopen: !!reopen });
      pd.rows = r.queue || pd.rows;
      keys.forEach(function (k) { delete pd.sel[k]; delete pd.edits[k]; });
      S.toast(reopen ? 'Đã đưa bài về Chờ duyệt.' : 'Đã chuyển ' + r.changed + ' bài sang Không đưa lên.', 'ok');
    } catch (e) { S.toast(e.message, 'err'); }
    renderPending();
  }

  async function loadLog() {
    try {
      var r = await S.api('log.list', { limit: 200 });
      $('logRows').innerHTML = r.log.map(function (l) {
        return '<tr><td style="white-space:nowrap">' + esc(S.fmtDateTimeVN(l.time)) + '</td><td>' + esc(l.who) + '</td><td>' + esc(l.action) + '</td><td>' + esc(l.detail) + '</td></tr>';
      }).join('') || '<tr><td colspan="4">Chưa có hoạt động.</td></tr>';
    } catch (e) { S.toast(e.message, 'err'); }
  }

  boot().catch(function (e) { console.error(e); });
})();
