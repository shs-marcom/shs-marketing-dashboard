/* Các chú Ma (agent) trên Tàu Marcom: mỗi chú một màu, một món đồ riêng và 3 biểu cảm theo việc.
 * Ma Lôm Côm có bộ 16 biểu cảm riêng ở assets/malomcom.js; file này dành cho các chú còn lại.
 * Thêm Ma mới: thêm một mục vào SPEC (màu, đồ riêng, 3 biểu cảm), tên phải trùng tên trong hub-data.js.
 * MAG.drawG(tên, sốBiểuCảm, chếĐộTay) trả về <g> để chèn vào SVG; MAG.draw(...) trả về <svg>.
 */
(function(){
const B='M-17 16V-14A17 17 0 0 1 17-14V16q-1.4 7-2.8 7t-2.9-6q-1.4-5-2.8-5t-2.9 5q-1.5 7-2.9 7t-2.8-7q-1.5-5-2.9-5t-2.8 5q-1.5 6-2.9 6t-2.8-7z';
const K='#1a1a2e';
const eyeW=(x,rx=5.2,ry=6.4)=>`<ellipse cx="${x}" cy="-13" rx="${rx}" ry="${ry}" fill="#fff"/>`;
const pup=(x,y=-12,r=3.2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${x+1.2}" cy="${y-1.6}" r="${r*.36}" fill="#fff"/>`;
const arc=x=>`<path d="M${x-4} -12q4 -5 8 0" stroke="${K}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
const star=(x,y,s=1)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-5l1.5 3.4 3.7.4-2.8 2.5.8 3.7L0 3.1-3.2 5l.8-3.7L-5.2-1.2l3.7-.4z" fill="#ffd23f" stroke="#7a5a00" stroke-width=".6"/>`;
const T=(x,y,s,c,t)=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="800" fill="${c}" font-family="system-ui,sans-serif">${t}</text>`;
const EYES={
 open:eyeW(-6.5)+eyeW(6.5)+pup(-5.6)+pup(7.4),
 wide:eyeW(-6.5,6,7.2)+eyeW(6.5,6,7.2)+pup(-6.5,-13,2)+pup(6.5,-13,2),
 focus:`<path d="M-11-14.5h9M2-14.5h9" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`+eyeW(-6.5,5,4.4)+eyeW(6.5,5,4.4)+pup(-6,-11.8,2.8)+pup(7,-11.8,2.8),
 happy:arc(-6.5)+arc(6.5),
 calm:`<path d="M-10-12q3.5 3 7 0M3-12q3.5 3 7 0" stroke="${K}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 star:star(-6.5,-13,1.1)+star(6.5,-13,1.1),
 side:eyeW(-6.5)+eyeW(6.5)+pup(-3.4,-12,3)+pup(9.4,-12,3),
 up:eyeW(-6.5)+eyeW(6.5)+pup(-5.4,-15,2.9)+pup(7.6,-15,2.9),
 wink:arc(-6.5)+eyeW(6.5)+pup(7.2),
 dots:`<circle cx="-6.5" cy="-13" r="2.2" fill="${K}"/><circle cx="6.5" cy="-13" r="2.2" fill="${K}"/>`
};
const BROW={
 worried:dk=>`<path d="M-12-21l7-3M12-21l-7-3" stroke="${dk}" stroke-width="2" stroke-linecap="round"/>`,
 knit:dk=>`<path d="M-12-23l8 3M12-23l-8 3" stroke="${dk}" stroke-width="2" stroke-linecap="round"/>`,
 raise:dk=>`<path d="M1-24q6-5 12-1" stroke="${dk}" stroke-width="2" fill="none" stroke-linecap="round"/>`
};
const MOUTH={
 smile:`<path d="M-4.5-5q4.5 6 9 0z" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/><path d="M-2-2.6q2 1.6 4 0" fill="#ff8fa0"/>`,
 grin:`<path d="M-6.5-5q6.5 10 13 0z" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/><path d="M-3-1.2q3 2.2 6 0" fill="#ff8fa0"/>`,
 o:`<ellipse cy="-2" rx="3.2" ry="4.2" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/>`,
 small:`<ellipse cy="-3" rx="1.8" ry="2.2" fill="#7a1f2b"/>`,
 flat:`<path d="M-4-3h8" stroke="#3a0e14" stroke-width="1.8" stroke-linecap="round"/>`,
 wavy:`<path d="M-5-2q2.5-3 5 0t5 0" stroke="#3a0e14" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
 tongue:`<path d="M-4-4q4 4 8 0" stroke="#3a0e14" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M0-2.4q0 4 2.4 4t2-4z" fill="#ff8fa0" stroke="#a33" stroke-width=".6"/>`,
 yell:`<path d="M-6-6q6 12 12 0z" fill="#7a1f2b" stroke="#3a0e14" stroke-width="1.1"/>`,
 hum:`<path d="M-3-4q3 2.6 6 0" stroke="#3a0e14" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
};
/* đồ nghề của Ma Cắt: kéo (góc mở a), cuộn phim dọc, khung video dọc */
const kNua=(k,a)=>`<g transform="rotate(${k*a})"><path d="M${-2.3*k} 2.5L${-1.4*k}-15.5Q${1.6*k}-13.5 ${2.1*k} 1.5z" fill="#eef3fb" stroke="#33415f" stroke-width="1" stroke-linejoin="round"/><path d="M0 1L${-2.6*k} 6" stroke="#c22a1c" stroke-width="3" stroke-linecap="round"/><ellipse cx="${-3.6*k}" cy="10.4" rx="3.7" ry="4.5" fill="none" stroke="#7a1409" stroke-width="3.8"/><ellipse cx="${-3.6*k}" cy="10.4" rx="3.7" ry="4.5" fill="none" stroke="#ff5b3d" stroke-width="2.2"/></g>`;
const keo=(x,y,r,a,s=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${kNua(1,a)}${kNua(-1,a)}<circle r="1.4" fill="#33415f"/></g>`;
const phim=(x,y,n,r,sao)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-5.5" width="11" height="${n*8.5+1}" rx="1" fill="#151a2b" stroke="#8fa0c4" stroke-width=".7"/>${Array.from({length:n},(_,i)=>`<rect x="-3" y="${i*8.5+1.6}" width="6" height="6.2" rx=".7" fill="${i===sao?'#ffe27a':'#6fb6ff'}"/><path d="M-4.4 ${i*8.5+2.4}v1.4M-4.4 ${i*8.5+5.6}v1.4M4.4 ${i*8.5+2.4}v1.4M4.4 ${i*8.5+5.6}v1.4" stroke="#fff" stroke-width="1"/>`).join('')}</g>`;
const reel=(x,y,r,s=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-7" y="-12" width="14" height="24" rx="2.6" fill="#151a2b" stroke="#fff" stroke-width="1.4"/><rect x="-5" y="-9.6" width="10" height="19" rx="1" fill="#ff5b3d"/><path d="M-2.4-4.4v7.6L4-.6z" fill="#fff"/><path d="M-3.4 6.4h6.8" stroke="#ffe27a" stroke-width="1.5" stroke-linecap="round"/></g>`;
const X={
 sweat:`<path d="M15-26q3 4 0 6q-3-2 0-6z" fill="#7fd3ff" stroke="#3a8ab5" stroke-width=".6"/>`,
 bulb:`<g transform="translate(22 -38)"><circle r="6" fill="#fff36b" stroke="#a88a00" stroke-width="1"/><rect x="-2.6" y="5" width="5.2" height="4" rx="1" fill="#9fb0d0"/><path d="M-10-4h-4M10-4h4M-7-10l-3-3M7-10l3-3M0-10v-5" stroke="#fff36b" stroke-width="1.6" stroke-linecap="round"/></g>`,
 bang:T(20,-30,16,'#ff4d6d','!'),
 bang2:T(18,-30,16,'#ff4d6d','!!'),
 check:`<g transform="translate(26 -32)"><circle r="7" fill="#3fcf6a" stroke="#145c2b" stroke-width="1"/><path d="M-3.5 0l2.5 2.8L4-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>`,
 sparkle:star(-30,-30,.6)+star(30,-38,.7),
 dots3:`<g transform="translate(24 -34)"><rect x="-10" y="-7" width="20" height="12" rx="6" fill="#fff" stroke="#c9d6f2"/><circle cx="-4.5" cy="-1" r="1.6" fill="#5a6b8c"/><circle cx="0" cy="-1" r="1.6" fill="#5a6b8c"/><circle cx="4.5" cy="-1" r="1.6" fill="#5a6b8c"/></g>`,
 notes:[[-32,-26,1],[28,-36,1.2]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})" fill="#ffd36b"><ellipse cx="-2.5" cy="4" rx="3" ry="2.2"/><path d="M0 4V-7l6 2v3l-4-1.4V4" stroke="#ffd36b" stroke-width="1.6"/></g>`).join(''),
 waves:`<path d="M27-20q5 6 0 12M32-24q8 10 0 20" stroke="#cdb6ff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-27-20q-5 6 0 12M-32-24q-8 10 0 20" stroke="#cdb6ff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 tick:T(16,-36,7,'#ff7a1a','tích tắc'),
 up:`<g transform="translate(24 -34)"><rect x="-9" y="-9" width="18" height="16" rx="2" fill="#fff" stroke="#1b4f9c" stroke-width="1"/><path d="M-6 4l4-5 3 3 5-7" stroke="#3fcf6a" stroke-width="2" fill="none" stroke-linecap="round"/></g>`,
 nums:T(-36,-30,8,'#9fd0ff','1+2')+T(20,-38,8,'#9fd0ff','%'),
 paper:`<g transform="translate(-34 -6) rotate(-10)"><rect x="-6" y="-8" width="13" height="16" rx="1.5" fill="#fff" stroke="#a02a62" stroke-width="1"/><path d="M-3-3h7M-3 0h7M-3 3h5" stroke="#a02a62" stroke-width=".8"/></g>`,
 planes:`<path d="M26-34l12-5-5 12-2-5z" fill="#fff" stroke="#a3281c" stroke-width=".8"/><path d="M-36-26l10-4-4 10-2-4z" fill="#fff" stroke="#a3281c" stroke-width=".8"/>`,
 coins:`<g transform="translate(26 6)"><ellipse cy="4" rx="7" ry="2.6" fill="#ffd23f" stroke="#8a6d00" stroke-width=".8"/><ellipse cy="0" rx="7" ry="2.6" fill="#ffd23f" stroke="#8a6d00" stroke-width=".8"/><ellipse cy="-4" rx="7" ry="2.6" fill="#ffe680" stroke="#8a6d00" stroke-width=".8"/></g>`,
 overArrow:`<g transform="translate(24 -32)"><path d="M0 8V-8M-5-3l5-5 5 5" stroke="#ff4d6d" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`+T(-38,-30,11,'#ff4d6d','!'),
 cal:`<g transform="translate(18 2) rotate(8)"><rect x="0" y="-6" width="16" height="18" rx="2" fill="#fff" stroke="#9a4a00" stroke-width="1.1"/><rect x="0" y="-6" width="16" height="5" rx="2" fill="#F7941D"/><path d="M4 6l3 3 5-6" stroke="#3fcf6a" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>`,
 hush:`<path d="M-2-8v8" stroke="#a3281c" stroke-width="3" stroke-linecap="round"/>`,
 drops:`<path d="M23 7q2 3 0 4.6q-2-1.6 0-4.6zM18 11q1.6 2.4 0 3.7q-1.6-1.3 0-3.7z" fill="#7fd3ff" stroke="#3a8ab5" stroke-width=".5"/>`,
 pen:`<g transform="translate(26 -34) rotate(35)"><rect x="-2" y="-9" width="4" height="14" rx="1.4" fill="#ffd36b" stroke="#33507f" stroke-width=".8"/><path d="M-2 5l2 4.5 2-4.5z" fill="#3a0e14"/></g>`,
 mail:`<g transform="translate(26 -34)"><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#fff" stroke="#33507f" stroke-width="1.1"/><path d="M-9-5l9 6 9-6" stroke="#33507f" stroke-width="1.1" fill="none"/></g>`+`<g transform="translate(-30 -30) scale(.8)"><circle r="7" fill="#3fcf6a" stroke="#145c2b" stroke-width="1"/><path d="M-3.5 0l2.5 2.8L4-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>`,
 cat:phim(-37,-34.5,4,0,-1)+phim(-36.8,9.5,3,5,0)+keo(-26,3,-90,17,1.05),
 live:`<g transform="translate(30 -37)"><rect x="-14" y="-5.5" width="28" height="11" rx="5.5" fill="#ff3b4e" stroke="#7a0f1c" stroke-width="1"/><circle cx="-8.5" r="2" fill="#fff"/><text x="3" y="2.5" text-anchor="middle" textLength="15" lengthAdjust="spacingAndGlyphs" font-size="7" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">LIVE</text></g>`,
 trung:keo(-27,-9,-16,20,1.05)+`<g transform="translate(30 -31) rotate(7)"><rect x="-12" y="-8.5" width="24" height="17" rx="2" fill="#151a2b" stroke="#ffe27a" stroke-width="1.8"/>${star(0,0,1.25)}</g>`,
 raReel:keo(-26,-3,-14,3,1)+reel(28,-7,10,1.15)+star(-32,-33,.6)+star(33,-36,.8),
 moon:`<g transform="translate(-32 -34)"><path d="M4-6a7 7 0 1 0 0 12a5.5 5.5 0 1 1 0-12z" fill="#fff3b0" stroke="#a88a00" stroke-width=".8"/></g>`
};
/* đồ riêng của từng chú: vẽ trên thân (trước) hoặc sau thân */
const ACC={
 so:{front:`<g fill="none" stroke="#0b2d5b" stroke-width="1.8"><rect x="-12.5" y="-19" width="12" height="11" rx="3"/><rect x="0.5" y="-19" width="12" height="11" rx="3"/><path d="M-.5-14h1"/></g>`+
   `<g transform="translate(0 8)"><rect x="-8" y="-5" width="16" height="11" rx="2" fill="#0b2d5b"/><rect x="-5.5" y="0" width="2.6" height="4" fill="#7fd6ff"/><rect x="-1.3" y="-2" width="2.6" height="6" fill="#ffd36b"/><rect x="2.9" y="-3.5" width="2.6" height="7.5" fill="#3fcf6a"/></g>`},
 tai:{front:`<path d="M-19-14q0-22 19-22t19 22" stroke="#3b2a6e" stroke-width="3" fill="none"/><rect x="-23" y="-18" width="8" height="13" rx="3.5" fill="#3b2a6e"/><rect x="15" y="-18" width="8" height="13" rx="3.5" fill="#3b2a6e"/><circle cx="-19" cy="-11.5" r="2" fill="#cdb6ff"/><circle cx="19" cy="-11.5" r="2" fill="#cdb6ff"/>`},
 soi:{front:`<circle cx="6.5" cy="-13" r="7.2" fill="#e6fbff" fill-opacity=".25" stroke="#c9a46a" stroke-width="1.8"/><path d="M13-9q3 8-2 14" stroke="#c9a46a" stroke-width="1" fill="none"/>`+
   `<path d="M-10-29q10-8 20 0" stroke="#0d6e6b" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="0" cy="-34" r="2.6" fill="#7ff0ec" stroke="#0d6e6b"/>`},
 but:{front:`<path d="M-15-26q2-11 15-11t14 9q-2 4-14 4t-15-2z" fill="#7a1a46"/><circle cx="2" cy="-37.5" r="2" fill="#7a1a46"/>`+
   `<g transform="translate(20 -26) rotate(28)"><rect x="-2" y="-10" width="4" height="18" rx="1.5" fill="#ffd36b" stroke="#a02a62" stroke-width=".8"/><path d="M-2 8l2 5 2-5z" fill="#3a0e14"/></g>`},
 lich:{front:`<g transform="translate(0 -36)"><path d="M-3 8v-4M3 8v-4" stroke="#9a4a00" stroke-width="1.8"/><circle r="7.5" fill="#fff" stroke="#9a4a00" stroke-width="1.6"/><path d="M0-4.5V0l3 2" stroke="${K}" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="-7" cy="-6" r="2.4" fill="#ffd36b" stroke="#9a4a00"/><circle cx="7" cy="-6" r="2.4" fill="#ffd36b" stroke="#9a4a00"/></g>`},
 loa:{front:`<g transform="translate(-22 -2) rotate(-18)"><path d="M0-4l-13-7v22L0 4z" fill="#ffd36b" stroke="#8a3a00" stroke-width="1.1"/><rect x="-1" y="-4" width="6" height="8" rx="1.5" fill="#fff" stroke="#8a3a00" stroke-width="1"/></g><path d="M-2-30q2-9 8-10" stroke="#a3281c" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="7" cy="-40" r="3" fill="#ffd36b" stroke="#a3281c"/>`},
 quy:{front:`<path d="M-17-24q17-8 34 0l-2 4q-15-6-30 0z" fill="#2e7d4f" fill-opacity=".9" stroke="#145c2b" stroke-width="1"/><path d="M-17-23q-3-3 0-6" stroke="#145c2b" stroke-width="1.4" fill="none"/>`+
   `<g transform="translate(0 8)"><circle r="6" fill="#ffd23f" stroke="#8a6d00" stroke-width="1"/>${T(-3.1,3.4,8.5,'#8a6d00','đ')}</g>`},
 xo:{front:`<g stroke="#b9c6de" stroke-width=".8" fill="none" opacity=".9"><path d="M-40-50l16 16M-40-50v22M-40-50h22"/><path d="M-40-41q5 0 7-7M-40-34q9 1 12-12M-40-36.5q6.5 0 9.5-9.5"/></g>`+
   `<g transform="translate(-22 6) rotate(-20)"><path d="M0 7v11" stroke="#6b4a2a" stroke-width="3.2" stroke-linecap="round"/><circle r="7.5" fill="#e6fbff" fill-opacity=".45" stroke="#33507f" stroke-width="2.2"/><path d="M-3.5-3a5 5 0 0 1 4-2" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`+
   `<g transform="translate(22 8) rotate(10)"><rect x="-6" y="-7" width="12" height="15" rx="1.4" fill="#eef3fb" stroke="#33507f" stroke-width=".9" transform="rotate(-8)"/><rect x="-6" y="-8" width="12" height="15" rx="1.4" fill="#fff" stroke="#33507f" stroke-width=".9"/><path d="M-3.5-4h7M-3.5-1h7M-3.5 2h5" stroke="#33507f" stroke-width=".8"/></g>`},
 cat:{front:`<g transform="translate(0 -31) rotate(-5)"><g stroke="#a47a42" stroke-width="1.2" stroke-linejoin="round"><rect x="-15" y="-4" width="30" height="7.5" rx="1.6" fill="#fff"/><path d="M-10.5-4h5l-3.5 7.5h-5zM-.5-4h5L1 3.5h-5zM9.5-4h4.5L10.5 3.5h-5z" fill="#151a2b" stroke="none"/></g>`+
   `<g transform="translate(-14.5 -4.5) rotate(-17)" stroke="#a47a42" stroke-width="1.2" stroke-linejoin="round"><rect y="-6.5" width="31" height="6.5" rx="1.6" fill="#fff"/><path d="M3.5-6.5h5l3.5 6.5H7zM13.5-6.5h5L22 0h-5zM23.5-6.5h4L30.5-1v1H27z" fill="#151a2b" stroke="none"/></g><circle cx="-14" cy="-4" r="2" fill="#ff5b3d" stroke="#151a2b" stroke-width=".8"/></g>`},
 vat:{front:`<path d="M-17-23q17-6 34 0" stroke="#5f6f00" stroke-width="3.2" fill="none"/><path d="M15-23l8-4M15-22l8 2" stroke="#5f6f00" stroke-width="2" stroke-linecap="round"/>`+
   `<g transform="translate(22 -2) rotate(-12)"><path d="M-6-4q6 3 12 0v6q-6 3-12 0z" fill="#ffd23f" stroke="#8a6d00" stroke-width="1"/>${T(-2.6,3,7,'#8a6d00','T')}</g>`}
};
/* màu và 3 biểu cảm cho từng chú (biểu cảm đầu là lúc làm việc thường ngày) */
const SPEC={
 'Ma Số':{c:'#4f97ff',dk:'#1b4f9c',lt:'#d6e7ff',acc:'so',job:'số liệu',moods:[
  {n:'Đang tính',e:'focus',m:'flat',x:X.nums},
  {n:'Phát hiện',e:'wide',m:'o',b:'raise',x:X.bulb},
  {n:'Báo cáo xong',e:'happy',m:'grin',x:X.up}]},
 'Ma Tai':{c:'#a77bff',dk:'#5a2fa8',lt:'#ece2ff',acc:'tai',job:'lắng nghe',moods:[
  {n:'Lắng nghe',e:'calm',m:'hum',x:X.waves},
  {n:'Tin tiêu cực',e:'wide',m:'wavy',b:'worried',x:X.bang+X.sweat},
  {n:'Tin vui',e:'star',m:'grin',x:X.notes}]},
 'Ma Soi':{c:'#22c7bf',dk:'#0d6e6b',lt:'#cbf6f3',acc:'soi',job:'đọc báo cáo phân tích',moods:[
  {n:'Soi báo cáo',e:'focus',m:'flat',b:'knit',x:''},
  {n:'Ra angle',e:'wide',m:'grin',x:X.bulb},
  {n:'Suy ngẫm',e:'up',m:'small',x:X.dots3}]},
 'Ma Bút':{c:'#ff74b4',dk:'#a02a62',lt:'#ffdcec',acc:'but',job:'viết bài',moods:[
  {n:'Đang viết',e:'focus',m:'tongue',x:X.paper},
  {n:'Bí ý',e:'dots',m:'wavy',b:'worried',x:X.sweat+X.dots3},
  {n:'Xong bài',e:'happy',m:'grin',x:X.sparkle}]},
 'Ma Lịch':{c:'#ff9a3c',dk:'#9a4a00',lt:'#ffe5c9',acc:'lich',job:'lịch đăng',moods:[
  {n:'Đúng giờ',e:'open',m:'smile',x:X.check},
  {n:'Gấp rồi',e:'wide',m:'o',b:'knit',x:X.sweat+X.tick},
  {n:'Đã lên lịch',e:'wink',m:'tongue',x:X.cal}]},
 'Ma Loa':{c:'#ff5a5f',dk:'#a3281c',lt:'#ffd9d6',acc:'loa',job:'đăng bài đã duyệt',moods:[
  {n:'Hô loa',e:'wide',m:'yell',x:X.bang},
  {n:'Thì thầm',e:'side',m:'small',x:X.hush},
  {n:'Lan tỏa xong',e:'happy',m:'grin',x:X.planes}]},
 'Ma Vắt':{c:'#cde64a',dk:'#5f6f00',lt:'#f3fbc8',acc:'vat',job:'vắt hạn mức token',moods:[
  {n:'Vắt token',e:'focus',m:'tongue',b:'knit',x:X.drops+X.moon},
  {n:'Chờ anh duyệt',e:'up',m:'small',x:X.dots3},
  {n:'Xong bản nháp',e:'happy',m:'grin',x:X.check}]},
 'Ma Xó':{c:'#8fa9d6',dk:'#33507f',lt:'#e2eaf8',acc:'xo',job:'đăng bài nội bộ',moods:[
  {n:'Quét bài',e:'side',m:'hum',x:''},
  {n:'Biên tập',e:'focus',m:'tongue',b:'knit',x:X.pen},
  {n:'Đã lên bài',e:'happy',m:'grin',x:X.mail}]},
 'Ma Cắt':{c:'#f4dfb6',dk:'#7a5528',lt:'#ffffff',acc:'cat',job:'cắt best cut livestream',moods:[
  {n:'Đang cắt',e:'focus',m:'tongue',x:X.cat+X.live},
  {n:'Trúng đoạn hay',e:'star',m:'grin',x:X.trung},
  {n:'Ra reel',e:'happy',m:'grin',x:X.raReel}]},
 'Ma Quỹ':{c:'#f2cf3a',dk:'#8a6d00',lt:'#fff4c2',acc:'quy',job:'ngân sách',moods:[
  {n:'Đếm quỹ',e:'focus',m:'hum',x:X.coins},
  {n:'Vượt ngân sách',e:'wide',m:'o',b:'worried',x:X.overArrow},
  {n:'Cân đối',e:'happy',m:'smile',x:X.check}]}
};
const DEF={c:'#F7941D',dk:'#c96a08',lt:'#ffc27a',acc:'',moods:[{n:'Làm việc',e:'open',m:'smile',x:''},{n:'Vui',e:'happy',m:'grin',x:X.sparkle},{n:'Bất ngờ',e:'wide',m:'o',x:X.bang}]};
const spec=n=>SPEC[n]||DEF;
/* mode: 'type' (gõ phím), 'fly' (bay), '' (vẫy nhẹ). ghost=true: Ma đề xuất (mờ, viền đứt) */
function drawG(name,i,mode,ghost){const s=spec(name),c=s.c,dk=s.dk,lt=s.lt,m=s.moods[(i||0)%s.moods.length],a=ACC[s.acc]||{};
 const nub=k=>{const cls=mode==='type'?'armT':mode==='fly'?'armF'+(k>0?' r':''):'armG'+(k>0?' r':'');
  return `<g class="${cls}"><ellipse cx="${19*k}" cy="2" rx="5" ry="7.5" transform="rotate(${-28*k} ${19*k} 2)" fill="${c}" stroke="${dk}" stroke-width="1.2"/></g>`};
 return `<g${ghost?' opacity=".62"':''}><ellipse class="shd" cy="34" rx="13" ry="3.2" fill="#000" opacity=".25"/><g class="flt">${nub(-1)}${nub(1)}
 <path d="${B}" fill="${c}" stroke="${ghost?'#e8eefc':dk}" stroke-width="${ghost?1.8:1.4}" ${ghost?'stroke-dasharray="4 3"':''} stroke-linejoin="round"/>
 <path d="M-11-24a13 13 0 0 1 9-7" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>
 <ellipse cy="7" rx="10" ry="8" fill="${lt}" opacity=".6"/>
 ${EYES[m.e]||EYES.open}${m.b?BROW[m.b](dk):''}
 <circle cx="-12" cy="-4.5" r="2.6" fill="#ff7a8a" opacity=".5"/><circle cx="12" cy="-4.5" r="2.6" fill="#ff7a8a" opacity=".5"/>
 ${MOUTH[m.m]||''}${a.front||''}${m.x||''}</g></g>`}
const draw=(name,i,cls)=>`<svg viewBox="-46 -56 92 96" ${cls?`class="${cls}" `:''}role="img" aria-label="${name}: ${spec(name).moods[(i||0)%3].n}">${drawG(name,i,'')}</svg>`;
window.MAG={SPEC,spec,drawG,draw,has:n=>!!SPEC[n]};
})();
