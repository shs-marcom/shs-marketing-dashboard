#!/usr/bin/env python3
"""Sinh apps-script/MarcomCore.gs từ marcom.html.

Phần tính số liệu nhận định (insightData và các hàm nó dùng) chỉ viết một lần trong marcom.html.
Script này chép nguyên các hàm đó sang Apps Script để máy chủ tạo được đúng bản số liệu như trang,
dùng cho việc chạy nhận định tự động (tools/nhan-dinh-tu-dong). Sửa marcom.html xong thì chạy lại:
    python3 tools/build-core.py
"""
import re, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h = open(os.path.join(ROOT, 'marcom.html'), encoding='utf-8').read()
js = h[h.rindex('<script>') + 8:h.rindex('</script>')]
lines = js.split('\n')
pat = re.compile(r"^(async function |function |const |let |\$\(|document\.|/\*|//|\(async|window\.|'use strict)")
starts = [i for i, l in enumerate(lines) if pat.match(l)] + [len(lines)]
chunks, order = {}, []
for k in range(len(starts) - 1):
    t = '\n'.join(lines[starts[k]:starts[k + 1]]).rstrip()
    m = re.match(r'^(?:async )?function (\w+)|^const (\w+)\s*=', t)
    if m:
        n = m.group(1) or m.group(2)
        chunks[n] = t; order.append(n)
ROOTS = ['insightData', 'insPeriods', 'prevPeriod', 'insFor']
need, todo = set(ROOTS), list(ROOTS)
while todo:
    src = chunks[todo.pop()]
    for o in chunks:
        if o not in need and re.search(r'(?<![\w.$])' + re.escape(o) + r'(?!\w)', src):
            need.add(o); todo.append(o)
src = '\n'.join(chunks[n] for n in order if n in need)
for bad in ('document', '$(', 'SHS.', 'window', 'USER', 'insKind', 'insSel'):
    assert bad not in src, 'Hàm lõi đang dùng giao diện: ' + bad
# Apps Script không chắc định dạng số kiểu vi-VN: thay bằng hàm tự viết.
src, n = re.subn(r"(Math\.\w+\([\w/]+\)|\w+)\.toLocaleString\('vi-VN'(?:,\s*\{maximumFractionDigits:(\w+)\})?\)",
                 lambda m: '__vn(%s, %s)' % (m.group(1), m.group(2) or '0'), src)
assert 'toLocaleString' not in src, 'Còn toLocaleString chưa thay'
src, n2 = re.subn(r'localStr\(new Date\(\)\)', '__today', src)
assert n2 == 1, 'Không tìm thấy chỗ lấy ngày hôm nay'
out = """/**
 * TỰ SINH từ marcom.html bằng tools/build-core.py. KHÔNG SỬA TAY.
 * Các hàm tính số liệu nhận định, giống hệt trên trang MARCOM OVERVIEW,
 * để máy chủ tạo bản số liệu cho việc chạy nhận định tự động.
 */
var MarcomCore = (function () {
  'use strict';
  let D = null, P = null, R = null, __today = null;
  const __vn = (v, f) => {
    if (v == null || isNaN(v)) return String(v);
    const neg = v < 0; let [i, d] = Math.abs(v).toFixed(f || 0).split('.');
    if (d) d = d.replace(/0+$/, '');
    i = i.replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
    return (neg && (+i || +d) ? '-' : '') + i + (d ? ',' + d : '');
  };
""" + '\n'.join('  ' + l if l else l for l in src.split('\n')) + """
  /** Chạy fn với payload data và ngày hôm nay (yyyy-mm-dd, giờ Việt Nam). */
  function withData(data, today, fn) {
    D = data; __today = today; P = null; R = null;
    try { return fn(); } finally { D = null; }
  }
  return { withData: withData, insPeriods: insPeriods, prevPeriod: prevPeriod, insFor: insFor, insightData: insightData };
})();
"""
open(os.path.join(ROOT, 'apps-script', 'MarcomCore.gs'), 'w', encoding='utf-8').write(out)
print('MarcomCore.gs: %d hàm, %d chỗ định dạng số' % (len(need), n))
