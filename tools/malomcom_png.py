"""Vẽ 16 biểu cảm Ma Lôm Côm ra PNG cho mail (assets/malomcom/<slug>.png).
Chạy: python3 tools/malomcom_png.py   (cần node và cairosvg)
Nguồn hình là assets/malomcom.js, sửa hình ở đó rồi chạy lại file này."""
import json, os, subprocess, sys
import cairosvg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(ROOT, 'assets', 'malomcom.js')
OUT = os.path.join(ROOT, 'assets', 'malomcom')
dump = subprocess.run(['node', '-e', '''
global.window={};require(process.argv[1]);
console.log(JSON.stringify(window.MLC.MOODS.map(m=>[m.slug,window.MLC.draw(m)])));
''', JS], capture_output=True, text=True, check=True).stdout
os.makedirs(OUT, exist_ok=True)
for slug, svg in json.loads(dump):
    svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="184" height="192" ', 1)
    cairosvg.svg2png(bytestring=svg.encode('utf-8'), write_to=os.path.join(OUT, slug + '.png'), output_width=184, output_height=192)
    print('ok', slug)
