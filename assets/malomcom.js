/* Ma Lôm Côm: chú Ma xanh lá giữ Bảng việc Marcom (Kanban).
 * Tính cách: tinh nghịch, hay trêu, nhưng tốt bụng; trêu việc chứ không trêu người.
 * Nhân vật do TT.Marcom tự thiết kế (anh Hiệp duyệt 15/12/2026): thân ma tròn, tóc rối 3 sợi và một chiếc lá.
 * Dùng chung cho kanban.html (thẻ, bảng tâm trạng) và Tàu Marcom (index.html).
 * MLC.draw(mood) trả về <svg>, MLC.drawG(mood) trả về <g> để chèn vào SVG khác.
 * Ảnh PNG cho mail nằm ở assets/malomcom/<slug>.png (vẽ từ chính file này bằng tools/malomcom_png.py).
 */
(function(){
const B='M-17 16V-14A17 17 0 0 1 17-14V16q-1.4 7-2.8 7t-2.9-6q-1.4-5-2.8-5t-2.9 5q-1.5 7-2.9 7t-2.8-7q-1.5-5-2.9-5t-2.8 5q-1.5 6-2.9 6t-2.8-7z';
const G={c:'#3fcf6a',dk:'#145c2b',lt:'#c9f7d6'},S={c:'#a9b3ad',dk:'#4f5a53',lt:'#d9dfdb'};
const K='#1a1a2e';
const eyeW=(x,rx=5.4,ry=6.6)=>`<ellipse cx="${x}" cy="-13" rx="${rx}" ry="${ry}" fill="#fff"/>`;
const pup=(x,y=-12,r=3.3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${x+1.2}" cy="${y-1.6}" r="${r*.36}" fill="#fff"/>`;
const arc=(x,up)=>`<path d="M${x-4} -12q4 ${up?-5:5} 8 0" stroke="${K}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
const star=(x,y,s=1)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-5l1.5 3.4 3.7.4-2.8 2.5.8 3.7L0 3.1-3.2 5l.8-3.7L-5.2-1.2l3.7-.4z" fill="#ffd23f" stroke="#7a5a00" stroke-width=".6"/>`;
const heart=(x,y,s=1,f='#ff4d6d')=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6-1-5.5-5.5-2.8-5.5-1.2-5.5 0-4 0-3c0-1 1.2-2.5 2.8-2.5C5.5-5.5 6-1 0 4z" fill="${f}" stroke="#8a1030" stroke-width=".6"/>`;
const EYES={
 open:eyeW(-6.5)+eyeW(6.5)+pup(-5.6)+pup(7.4),
 wide:eyeW(-6.5,6.2,7.4)+eyeW(6.5,6.2,7.4)+pup(-6.5,-13,2)+pup(6.5,-13,2),
 squint:`<path d="M-11-13q5-2 10 0" stroke="${K}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`+eyeW(6.5)+pup(7.6),
 happy:arc(-6.5,1)+arc(6.5,1),
 sleep:`<path d="M-10-12q3.5 3 7 0M3-12q3.5 3 7 0" stroke="${K}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 star:star(-6.5,-13,1.15)+star(6.5,-13,1.15),
 heart:heart(-6.5,-12.5,1.1)+heart(6.5,-12.5,1.1),
 side:eyeW(-6.5)+eyeW(6.5)+pup(-3.2,-11.5,3)+pup(9.6,-11.5,3)+`<path d="M-12-15.5h11M1-15.5h11" stroke="${'#2a8a48'}" stroke-width="5" stroke-linecap="round" opacity=".9"/>`,
 wink:arc(-6.5,1)+eyeW(6.5)+pup(7.2),
 teary:eyeW(-6.5,6,7.2)+eyeW(6.5,6,7.2)+`<circle cx="-6.5" cy="-12.5" r="4.6" fill="${K}"/><circle cx="6.5" cy="-12.5" r="4.6" fill="${K}"/><circle cx="-5" cy="-14.5" r="1.8" fill="#fff"/><circle cx="8" cy="-14.5" r="1.8" fill="#fff"/><circle cx="-8" cy="-10.5" r=".9" fill="#fff"/><circle cx="5" cy="-10.5" r=".9" fill="#fff"/>`,
 cry:eyeW(-6.5)+eyeW(6.5)+pup(-6,-11)+pup(7,-11)+`<path d="M-9-7v14M9-7v14" stroke="#7fd3ff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
 angry:eyeW(-6.5)+eyeW(6.5)+pup(-5.6,-11.5)+pup(5.6,-11.5)+`<path d="M-12-18l9 4M12-18l-9 4" stroke="#2a8a48" stroke-width="5" stroke-linecap="round"/>`,
 stone:`<path d="M-10-13h7M3-13h7" stroke="#3b443e" stroke-width="2.2" stroke-linecap="round"/>`,
 dots:`<circle cx="-6.5" cy="-13" r="2.2" fill="${K}"/><circle cx="6.5" cy="-13" r="2.2" fill="${K}"/>`
};
const BROW={
 raise:`<path d="M1-24q6-5 12-1" stroke="#145c2b" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 worried:`<path d="M-12-21l7-3M12-21l-7-3" stroke="#145c2b" stroke-width="2" stroke-linecap="round"/>`,
 knit:`<path d="M-12-23l8 3M12-23l-8 3" stroke="#145c2b" stroke-width="2" stroke-linecap="round"/>`
};
const MOUTH={
 smile:`<path d="M-4.5-5q4.5 6 9 0z" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/><path d="M-2-2.6q2 1.6 4 0" fill="#ff8fa0"/>`,
 grin:`<path d="M-6.5-5q6.5 10 13 0z" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/><path d="M-3-1.2q3 2.2 6 0" fill="#ff8fa0"/>`,
 smirk:`<path d="M-4-3q6 3 9-2" stroke="#3a0e14" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
 o:`<ellipse cy="-2" rx="3.4" ry="4.4" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/>`,
 small_o:`<ellipse cy="-3" rx="1.8" ry="2.2" fill="#7a1f2b"/>`,
 flat:`<path d="M-4-3h8" stroke="#3a0e14" stroke-width="1.8" stroke-linecap="round"/>`,
 wavy:`<path d="M-5-2q2.5-3 5 0t5 0" stroke="#3a0e14" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
 pout:`<path d="M-3-1q3-4 6 0" stroke="#3a0e14" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
 tremble:`<path d="M-4-1q2-4 4 0t4 0" stroke="#3a0e14" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
 yell:`<path d="M-6-6q6 12 12 0z" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/>`,
 tongue:`<path d="M-4-4q4 4 8 0" stroke="#3a0e14" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M0-2.4q0 4 2.4 4t2-4z" fill="#ff8fa0" stroke="#a33" stroke-width=".6"/>`,
 none:''
};
const drawG=(o)=>{
 const P=o.stone?S:G,c=P.c,dk=P.dk,lt=P.lt;
 const A=(m,p)=>{const [x,y,r]=({down:[19,2,-28],up:[19,-12,40],side:[21,-4,70],fold:[9,11,-78],pray:[4,9,-12]})[p];
  return `<ellipse cx="${x*m}" cy="${y}" rx="5" ry="7.5" transform="rotate(${r*m} ${x*m} ${y})" fill="${c}" stroke="${dk}" stroke-width="1.2"/>`};
 const al=o.al||'down',ar=o.ar||'down',front=al==='fold'||al==='pray';
 const arms=A(-1,al)+A(1,ar);
 const hair=o.hat?'':`<path d="M-5-30q-4-7 0-12M0-31q0-8 6-11M4-30q6-5 11-3" stroke="${dk}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-7-34q-7-4-9 2q6 3 9-2z" fill="${o.stone?'#c3cbc6':'#8be06a'}" stroke="${dk}" stroke-width="1"/>`;
 const cheek=o.puff?`<circle cx="-12" cy="-4" r="4.2" fill="#ff7a8a" opacity=".7"/><circle cx="12" cy="-4" r="4.2" fill="#ff7a8a" opacity=".7"/>`:o.stone?'':`<circle cx="-12" cy="-4" r="2.6" fill="#ff7a8a" opacity=".55"/><circle cx="12" cy="-4" r="2.6" fill="#ff7a8a" opacity=".55"/>`;
 const rot=o.tilt?` transform="rotate(${o.tilt})"`:'';
 return `<g><ellipse cy="34" rx="14" ry="3.4" fill="#000" opacity=".2"/>${o.back||''}<g class="${o.stone?'':'flt'}"${rot}>${front?'':arms}<path d="${B}" fill="${c}" stroke="${dk}" stroke-width="1.5" stroke-linejoin="round"/>${hair}<path d="M-11-24a13 13 0 0 1 9-7" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cy="7" rx="10" ry="8" fill="${lt}" opacity=".6"/>${cheek}${EYES[o.e]}${o.b?BROW[o.b]:''}${MOUTH[o.m]}${front?arms:''}${o.x||''}</g>${o.front||''}</g>`;
};
const draw=(o,cls)=>`<svg viewBox="-46 -56 92 96" ${cls?`class="${cls}" `:''}role="img" aria-label="Ma Lôm Côm: ${o.n||''}">${drawG(o)}</svg>`;
const PROP={
 cup:`<g transform="translate(24 -2)"><rect x="-4" y="-5" width="9" height="10" rx="1.5" fill="#fff" stroke="#5a3d1a" stroke-width="1.2"/><path d="M5-2q4 0 0 4" stroke="#5a3d1a" stroke-width="1.2" fill="none"/><path d="M-1-8q-1.5-3 0-5M2-8q-1.5-3 0-5" stroke="#bbb" stroke-width="1" fill="none"/></g>`,
 glass:`<circle cx="28" cy="-26" r="7" fill="#e6fbff" fill-opacity=".5" stroke="#5a3d1a" stroke-width="2.2"/><path d="M23-21l-5 6" stroke="#5a3d1a" stroke-width="3" stroke-linecap="round"/>`,
 cal:`<g transform="translate(16 4) rotate(8)"><rect x="0" y="-6" width="18" height="20" rx="2" fill="#fff" stroke="#145c2b" stroke-width="1.2"/><rect x="0" y="-6" width="18" height="5" rx="2" fill="#ff5a5a"/><text x="9" y="10" text-anchor="middle" font-size="8" font-weight="800" fill="#c62828" font-family="system-ui">-76</text></g>`,
 clock:`<g transform="translate(28 -18)"><circle r="8" fill="#fff" stroke="#145c2b" stroke-width="1.6"/><path d="M0-5v5l3.5 2" stroke="${K}" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M-6-9l-3-3M6-9l3-3" stroke="#145c2b" stroke-width="1.6" stroke-linecap="round"/></g><text x="12" y="-34" font-size="7" fill="#ff7a1a" font-weight="800" font-family="system-ui">tích tắc</text>`,
 sweat:`<path d="M15-26q3 4 0 6q-3-2 0-6z" fill="#7fd3ff" stroke="#3a8ab5" stroke-width=".6"/>`,
 zz:`<text x="16" y="-30" font-size="10" font-weight="800" fill="#4fa3ff" font-family="system-ui">z</text><text x="24" y="-38" font-size="13" font-weight="800" fill="#4fa3ff" font-family="system-ui">Z</text><text x="33" y="-46" font-size="9" font-weight="800" fill="#4fa3ff" font-family="system-ui">z</text>`,
 det:`<g><path d="M-19-27q19-12 38 0z" fill="#8a6a43" stroke="#4a3520" stroke-width="1.2"/><path d="M-13-28q13-20 26 0" fill="#a88356" stroke="#4a3520" stroke-width="1.2"/><path d="M-13-31h26" stroke="#4a3520" stroke-width="3"/></g>`,
 note:`<g transform="translate(-30 -2) rotate(-8)"><rect x="-6" y="-8" width="13" height="16" rx="1.5" fill="#fff8d6" stroke="#7a5a00" stroke-width="1"/><path d="M-3-3h7M-3 0h7M-3 3h5" stroke="#7a5a00" stroke-width=".8"/></g>`,
 mega:`<g transform="translate(22 -14) rotate(-20)"><path d="M0-4l14-7v22L0 4z" fill="#ff7a1a" stroke="#8a3a00" stroke-width="1.2"/><rect x="-5" y="-4" width="6" height="8" rx="1.5" fill="#ffd23f" stroke="#8a3a00" stroke-width="1"/></g><path d="M40-32l5-4M42-24h6M40-16l5 3" stroke="#ff7a1a" stroke-width="2" stroke-linecap="round"/>`,
 party:`<path d="M-4-29L4-52L12-29z" fill="#ff7a1a" stroke="#8a3a00" stroke-width="1.1"/><path d="M0-40h8M-2-34h12" stroke="#ffd23f" stroke-width="2"/><circle cx="4" cy="-53" r="2.6" fill="#ffd23f"/>`,
 confetti:`<g><rect x="-36" y="-42" width="3" height="5" fill="#ffd23f" transform="rotate(20 -36 -42)"/><rect x="32" y="-46" width="3" height="5" fill="#ff7a1a" transform="rotate(-25 32 -46)"/><circle cx="-30" cy="-24" r="1.8" fill="#4fc3ff"/><circle cx="36" cy="-20" r="1.8" fill="#ffd23f"/><rect x="-24" y="-48" width="3" height="5" fill="#ff4d6d" transform="rotate(-30 -24 -48)"/><circle cx="24" cy="-50" r="1.6" fill="#4fc3ff"/></g>`,
 hearts:heart(-30,-34,.9)+heart(32,-40,1.1)+heart(26,-26,.7),
 thumb:`<g transform="translate(27 -9)"><rect x="-3.5" y="-2" width="7" height="8" rx="2" fill="#3fcf6a" stroke="#145c2b" stroke-width="1"/><rect x="-1.6" y="-8" width="3.2" height="7" rx="1.6" fill="#3fcf6a" stroke="#145c2b" stroke-width="1"/></g>`,
 crack:`<path d="M-6-27l3 6-4 5 3 6M10 2l-4 5 3 4M-12 4l4 3" stroke="#4f5a53" stroke-width="1.2" fill="none"/>`,
 web:`<path d="M-40-50q8 8 4 18M-40-50q12 2 18 10M-40-50l16 12" stroke="#c3cbc6" stroke-width=".8" fill="none"/>`,
 steam:`<path d="M-24-40q-3-4 0-8t0-8M24-40q3-4 0-8t0-8" stroke="#ff7a8a" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 sparkle:star(-32,-30,.6)+star(30,-38,.7),
 bang:`<text x="22" y="-32" font-size="18" font-weight="800" fill="#ff4d6d" font-family="system-ui">!!</text>`
};
const MOODS=[
 {n:'Chào buổi sáng',d:'Mở đầu mail bình thường, ngày board ổn.',e:'happy',m:'smile',ar:'up',x:PROP.cup},
 {n:'Soi',d:'Nheo mắt cầm kính lúp: thẻ quá hạn 4 đến 13 ngày, hoặc Doing nằm im 7 ngày.',e:'squint',b:'raise',m:'smirk',ar:'up',x:PROP.glass},
 {n:'Thám tử',d:'Đội mũ, cầm sổ: soi LOG, ai 7 ngày chưa ghé board.',e:'side',m:'flat',hat:1,x:PROP.det+PROP.note},
 {n:'Sốt ruột',d:'Gõ đồng hồ: thẻ còn 2 ngày tới hạn.',e:'open',b:'knit',m:'flat',ar:'up',x:PROP.clock+PROP.sweat},
 {n:'Liếc',d:'Liếc xéo: thẻ kẹt ở Review từ 5 ngày.',e:'side',m:'pout'},
 {n:'Sốc',d:'Tóc dựng, miệng chữ O: thẻ vừa quá hạn 1 đến 3 ngày.',e:'wide',m:'o',al:'up',ar:'up',x:PROP.bang},
 {n:'Hờn',d:'Phồng má, khoanh tay: lần thứ hai nhắc mà chưa ai động.',e:'angry',m:'pout',puff:1,al:'fold',ar:'fold',x:PROP.steam},
 {n:'Cầu xin',d:'Mắt long lanh, chắp tay: xin một dòng cập nhật thôi.',e:'teary',b:'worried',m:'tremble',al:'pray',ar:'pray'},
 {n:'Kịch tính',d:'Khóc thành suối, ôm lịch: thẻ quá hạn 14 đến 29 ngày.',e:'cry',m:'wavy',x:PROP.cal},
 {n:'Ngủ đông',d:'Ngủ gật: thẻ Backlog nằm im từ 21 ngày.',e:'sleep',m:'small_o',tilt:-8,x:PROP.zz},
 {n:'Hóa đá',d:'Thành tượng, mạng nhện giăng: thẻ quá hạn hoặc nằm im từ 30 ngày.',e:'stone',m:'flat',stone:1,x:PROP.crack,back:PROP.web},
 {n:'Cầm loa',d:'Hét qua loa: việc ưu tiên Cao trễ dù chỉ 1 ngày.',e:'wide',b:'knit',m:'yell',ar:'up',x:PROP.mega},
 {n:'Nháy mắt',d:'Giơ ngón cái: gợi ý nhẹ, nhân tiện nhắc thêm.',e:'wink',m:'tongue',ar:'side',x:PROP.thumb},
 {n:'Mắt tim',d:'Mắt tim, tim bay: ai đó vừa cập nhật board.',e:'heart',m:'smile',x:PROP.hearts},
 {n:'Khen',d:'Mắt sao, tung kim tuyến: kéo thẻ sang Done.',e:'star',m:'grin',al:'up',ar:'up',x:PROP.confetti},
 {n:'Ăn mừng',d:'Đội nón tiệc: đóng nhiều thẻ trong tuần, bản tổng có tin vui.',e:'happy',m:'grin',al:'up',ar:'up',hat:1,tilt:6,x:PROP.party+PROP.sparkle}
];

const SLUG=["chao", "soi", "thamtu", "sotruot", "liec", "soc", "hon", "cauxin", "kichtinh", "ngudong", "hoada", "camloa", "nhaymat", "mattim", "khen", "anmung"];
MOODS.forEach((m,i)=>{m.slug=SLUG[i];});
const BY=Object.fromEntries(MOODS.map(m=>[m.n,m]));
const mood=n=>BY[n]||BY['Chào buổi sáng'];
window.MLC={G,MOODS,mood,drawG:o=>drawG(typeof o==='string'?mood(o):o),draw:(o,cls)=>draw(typeof o==='string'?mood(o):o,cls)};
})();
