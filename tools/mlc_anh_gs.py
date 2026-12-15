"""Sinh apps-script/MlcAnh.gs: ảnh Ma Lôm Côm (assets/malomcom/*.png) dạng base64,
để mail gắn ảnh trực tiếp (cid) thay vì link ngoài, Outlook không chặn.
Chạy lại khi đổi ảnh: python3 tools/mlc_anh_gs.py"""
import base64, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
lines = ['/** Ảnh Ma Lôm Côm nhúng sẵn (base64 PNG), sinh bởi tools/mlc_anh_gs.py. Không sửa tay. */', 'var MLC_ANH = {']
for p in sorted((root / 'assets' / 'malomcom').glob('*.png')):
    lines.append("  '%s': '%s'," % (p.stem, base64.b64encode(p.read_bytes()).decode()))
lines.append('};')
(root / 'apps-script' / 'MlcAnh.gs').write_text('\n'.join(lines) + '\n', encoding='utf-8')
print('ok', len(lines) - 3, 'ảnh')
