/**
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
    i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg && (+i || +d) ? '-' : '') + i + (d ? ',' + d : '');
  };
  const fmt = n => (n==null || isNaN(n)) ? '–' : __vn(Math.round(n), 0);
  const fmt1 = n => (n==null || isNaN(n)) ? '–' : __vn(n, 1);
  const pct = (a,b) => (a==null || !b) ? null : a/b*100;
  const pctS = v => v==null ? '–' : __vn(v, 1) + '%';
  const fmtTy = n => {
    if(n==null || isNaN(n)) return '–';
    const a = Math.abs(n), sg = n<0 ? '-' : '';
    const d = (v,f)=>__vn(v, f);
    if(a >= 1e12) return sg + d(a/1e12,2) + ' nghìn tỷ';
    if(a >= 1e9)  return sg + d(a/1e9,1) + ' tỷ';
    if(a >= 1e6)  return sg + d(a/1e6,1) + ' triệu';
    return sg + d(a,0) + ' đ';
  };
  const pad = n => String(n).padStart(2,'0');
  const localStr = dt => dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());
  const toUTC = s => { const [y,m,d] = s.split('-').map(Number); return new Date(Date.UTC(y,m-1,d)); };
  const utcStr = dt => dt.getUTCFullYear()+'-'+pad(dt.getUTCMonth()+1)+'-'+pad(dt.getUTCDate());
  const addDays = (s,n) => { const t = toUTC(s); t.setUTCDate(t.getUTCDate()+n); return utcStr(t); };
  const dayDiff = (a,b) => Math.round((toUTC(b)-toUTC(a))/86400000);
  const weekStart = s => { const t = toUTC(s); const wd = (t.getUTCDay()+6)%7; t.setUTCDate(t.getUTCDate()-wd); return utcStr(t); };
  const vnDate = s => s ? s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4) : '';
  const vnShort = s => s ? s.slice(8,10)+'/'+s.slice(5,7) : '';
  const inR = (d,r) => d >= r.from && d <= r.to;
  function col(obj, name){ return obj && obj.cols ? obj.cols.indexOf(name) : -1; }
  function sumIn(rows, i, r, filter){
    let s = 0, n = 0;
    (rows||[]).forEach(x => { if(inR(x[0], r) && (!filter || filter(x))){ n++; s += (+x[i]||0); } });
    return n ? s : null;
  }
  function lastUpTo(rows, i, d){
    let v = null, at = null;
    (rows||[]).forEach(x => { if(x[0] <= d && x[i] != null && x[i] !== ''){ v = +x[i]; at = x[0]; } });
    return v == null ? null : { v, at };
  }
  function covers(dates, from){
    let min = null; (dates||[]).forEach(d => { if(d && (min === null || d < min)) min = d; });
    return min !== null && min <= addDays(from || P.from, 3);
  }
  const firstCol = rows => (rows||[]).map(x => x[0]);
  const add = (...v) => v.every(x => x == null) ? null : v.reduce((t,x) => t + (x||0), 0);
  const addAll = (...v) => v.some(x => x == null) ? null : v.reduce((t,x) => t + x, 0);
  function delta(cur, prev, invert){
    if(cur == null || prev == null || prev === 0) return { cls:'na', txt:'kỳ trước: N/A' };
    const p = (cur-prev)/Math.abs(prev)*100;
    let cls = p >= 0 ? 'up' : 'down';
    if(invert) cls = cls === 'up' ? 'down' : 'up';
    return { cls, p, txt: (p>=0?'▲ ':'▼ ') + __vn(Math.abs(p), 1) + '%' };
  }
  const noNeg = () => !!(D && D.pr && D.pr.noNeg);
  function webPropIndex(){
    const props = (D.web && D.web.props) || [];
    const i = props.findIndex(p => /website/i.test(p));
    return i >= 0 ? i : 0;
  }
  function fbFollowersAt(d){
    const fb = D.fb || {};
    const a = lastUpTo(fb.days, col(fb,'follows'), d);
    const tots = (fb.totals||[]).filter(t => t.d <= d && t.followers != null);
    const b = tots.length ? { v: tots[tots.length-1].followers, at: tots[tots.length-1].d } : null;
    if(a && b) return a.at >= b.at ? a : b;
    return a || b;
  }
  function backFill(rows, net, d, snap){
    if(!snap) return null;
    let s = 0, n = 0;
    for(const x of (rows||[])){
      if(x[0] > d && x[0] <= snap.at){ const v = net(x); if(v == null) return null; s += v; n++; }
    }
    const need = Math.round((new Date(snap.at) - new Date(d)) / 864e5);
    if(n < need) return null;
    return { v: snap.v - s, at: d, est: true };
  }
  function liFollowersAt(d){
    const li = D.li || {}, iF = col(li,'followers'), iN = col(li,'newF');
    const a = lastUpTo(li.days, iF, d);
    if(a) return a;
    const nx = (li.days||[]).find(x => x[0] > d && x[iF] != null && x[iF] !== '');
    return nx ? backFill(li.days, x => x[iN] == null || x[iN] === '' ? null : +x[iN], d, { v: +nx[iF], at: nx[0] }) : null;
  }
  function ytSubsAt(d){
    const yt = D.yt || {}, all = (yt.totals||[]).filter(t => t.subs != null);
    const tots = all.filter(t => t.d <= d);
    if(tots.length) return { v: tots[tots.length-1].subs, at: tots[tots.length-1].d };
    const nx = all.find(t => t.d > d);
    const iG = col(yt,'subsGained'), iL = col(yt,'subsLost');
    return nx ? backFill(yt.days, x => x[iG] == null || x[iG] === '' ? null : (+x[iG]) - (+x[iL]||0), d, { v: nx.subs, at: nx.d }) : null;
  }
  function calc(r){
    const fb = D.fb || {}, yt = D.yt || {}, web = D.web || {}, ws = D.webSrc || null;
    const F = n => col(fb,n), Y = n => col(yt,n), W = n => col(web,n), S = n => col(ws,n);
    const wp = webPropIndex(), onlyWeb = x => x[W('prop')] === wp;
    const posts = (D.posts && D.posts.rows) || [];
    const fbGain = sumIn(fb.days, F('newF'), r), fbLost = sumIn(fb.days, F('unF'), r);
    const ytGain = sumIn(yt.days, Y('subsGained'), r), ytLost = sumIn(yt.days, Y('subsLost'), r);
    const ytL = sumIn(yt.days, Y('likes'), r);
    const o = {
      fb: { views: sumIn(fb.days, F('views'), r), eng: sumIn(fb.days, F('eng'), r),
            net: fbGain == null ? null : fbGain - (fbLost||0),
            posts: posts.filter(p => p[0]==='fb' && inR(p[1], r)).length },
      yt: { views: sumIn(yt.days, Y('views'), r), minutes: sumIn(yt.days, Y('minutes'), r),
            eng: ytL == null ? null : ytL + (sumIn(yt.days, Y('comments'), r)||0) + (sumIn(yt.days, Y('shares'), r)||0),
            net: ytGain == null ? null : ytGain - (ytLost||0),
            posts: posts.filter(p => p[0]==='yt' && inR(p[1], r)).length },
      web:{ users: sumIn(web.days, W('users'), r, onlyWeb), newUsers: sumIn(web.days, W('newUsers'), r, onlyWeb),
            sessions: sumIn(web.days, W('sessions'), r, onlyWeb), engaged: sumIn(web.days, W('engaged'), r, onlyWeb),
            pageViews: sumIn(web.days, W('pageViews'), r, onlyWeb), keyEvents: sumIn(web.days, W('keyEvents'), r, onlyWeb),
            dur: ws ? sumIn(ws.days, S('dur'), r) : null, srcSessions: ws ? sumIn(ws.days, S('sessions'), r) : null }
    };
    const li = D.li || {}, L_ = n => col(li,n);
    o.li = { impr: sumIn(li.days, L_('impr'), r), pageViews: sumIn(li.days, L_('pageViews'), r), viewers: sumIn(li.days, L_('viewers'), r),
             clicks: sumIn(li.days, L_('clicks'), r), eng: sumIn(li.days, L_('eng'), r), likes: sumIn(li.days, L_('likes'), r),
             comments: sumIn(li.days, L_('comments'), r), shares: sumIn(li.days, L_('shares'), r), newF: sumIn(li.days, L_('newF'), r),
             followers: liFollowersAt(r.to) };
    o.li.rate = pct(o.li.eng, o.li.impr);
    o.li.ctr = pct(o.li.clicks, o.li.impr);
    o.fb.rate = pct(o.fb.eng, o.fb.views);
    o.yt.avgMin = o.yt.views ? o.yt.minutes / o.yt.views : null;
    o.web.bounce = o.web.sessions ? 100 - pct(o.web.engaged, o.web.sessions) : null;
    o.web.pps = o.web.sessions ? o.web.pageViews / o.web.sessions : null;
    o.web.avgDur = o.web.srcSessions ? o.web.dur / o.web.srcSessions : null;
    const fol = fbFollowersAt(r.to), subs = ytSubsAt(r.to);
    o.fb.followers = fol; o.yt.subs = subs;
    o.aw = { views: add(o.fb.views, o.yt.views, o.web.pageViews), eng: add(o.fb.eng, o.yt.eng),
             followers: (fol || subs) ? add(fol && fol.v, subs && subs.v) : null,
             folKey: (fol ? 'f' : '') + (subs ? 'y' : '') };
    o.pr = prAgg(r);
    o.cv = convSum(r);
    return o;
  }
  function calcPrev(r, pr){
    r = r || R; pr = pr || P;
    const p = calc(pr), cur = calc(r);
    const cov = d => covers(d, pr.from);
    const wpr = webPostRows();
    const ok = {
      fb: cov(firstCol((D.fb||{}).days)), yt: cov(firstCol((D.yt||{}).days)), web: cov(firstCol((D.web||{}).days)),
      li: cov(firstCol((D.li||{}).days)),
      ws: D.webSrc ? cov(firstCol(D.webSrc.days)) : false,
      posts: cov(((D.posts||{}).rows||[]).map(x => x[1])), pr: cov(firstCol((D.pr||{}).days)),
      cv: cov((D.conv||[]).map(x => x.date)), wp: wpr ? cov(wpr.filter(x => !x[7]).map(x => x[1])) : false
    };
    const nul = o => { const r = {}; Object.keys(o).forEach(k => r[k] = null); return r; };
    if(!ok.fb){ const f = p.fb.followers; p.fb = nul(p.fb); p.fb.followers = f; }
    if(!ok.yt){ const s = p.yt.subs; p.yt = nul(p.yt); p.yt.subs = s; }
    if(!ok.web) p.web = nul(p.web);
    if(!ok.li){ const f = p.li.followers; p.li = nul(p.li); p.li.followers = f; }
    if(!ok.ws) p.web.avgDur = null;
    if(!ok.posts){ p.fb.posts = null; p.yt.posts = null; }
    if(!ok.pr) p.pr = null;
    if(!ok.cv) p.cv = null;
    p.aw = { views: ok.fb && ok.yt && ok.web ? addAll(p.fb.views, p.yt.views, p.web.pageViews) : null,
             eng: ok.fb && ok.yt ? addAll(p.fb.eng, p.yt.eng) : null,
             // chỉ so người theo dõi khi hai kỳ cộng cùng các kênh
             followers: p.aw.folKey === cur.aw.folKey ? p.aw.followers : null };
    if(!(p.yt.subs && cur.yt.subs)) p.yt.subs = null;
    p.ok = ok;
    return p;
  }
  function prAgg(r){
    const pr = D.pr; if(!pr || !pr.days) return null;
    const I = n => col(pr, n);
    const days = pr.days.filter(x => inR(x[0], r));
    const s = i => days.reduce((t,x) => t + (+x[i]||0), 0);
    const nn = !!pr.noNeg;
    return { n: s(I('n')), pos: s(I('pos')), neu: s(I('neu')), neg: nn ? null : s(I('neg')), key: s(I('keySrc')), focus: s(I('focus')) };
  }
  function convSum(r){
    const rows = (D.conv || []).filter(c => inR(c.date, r));
    if(!rows.length) return null;
    const s = k => rows.some(c => c[k] != null) ? rows.reduce((t,c) => t + (c[k]||0), 0) : null;
    const last = k => { for(let i = rows.length-1; i >= 0; i--) if(rows[i][k] != null) return { v: rows[i][k], at: rows[i].date }; return null; };
    return { tot:s('tot'), mkt:s('mkt'), tvdt:s('tvdt'), counter:s('counter'), paid:s('paid'), act:s('act'),
             paidMkt:s('paidMkt'), paidTvdt:s('paidTvdt'), paidQuay:s('paidQuay'),
             navMkt:s('navMkt'), navTvdt:s('navTvdt'), navQuay:s('navQuay'),
             navNew:s('navNew'), nav:last('nav'), debt:last('debt') };
  }
  function webPostRows(){ return (D.webPosts && D.webPosts.rows) || null; }
  function srcAgg(r){
    const ws = D.webSrc; if(!ws || !ws.days) return [];
    const I = n => col(ws, n), m = {};
    ws.days.forEach(x => { if(inR(x[0], r)){ const k = ws.srcs[x[1]] || 'Khác'; const a = m[k] || (m[k] = { k, s:0, e:0, d:0, nu:0, ke:0 });
      a.s += +x[I('sessions')]||0; a.e += +x[I('engaged')]||0; a.d += +x[I('dur')]||0; a.nu += +x[I('newUsers')]||0; a.ke += +x[I('keyEvents')]||0; } });
    return Object.values(m).sort((a,b) => b.s - a.s);
  }
  function cap3Agg(r){
    const m = {};
    ((D.posts && D.posts.rows) || []).filter(p => inR(p[1], r) && p[7]).forEach(p => {
      const k = String(p[7]).trim(); const a = m[k] || (m[k] = { k, n:0, v:0 }); a.n++; a.v += (+p[4]||0); });
    return Object.values(m).sort((a,b) => b.v - a.v);
  }
  function periodStart(kind, d){
    if(kind === 'Tuần') return weekStart(d);
    if(kind === 'Tháng') return d.slice(0,8) + '01';
    const m = +d.slice(5,7); return d.slice(0,5) + pad(Math.floor((m-1)/3)*3+1) + '-01';
  }
  function periodEnd(kind, st){
    if(kind === 'Tuần') return addDays(st, 6);
    const y = +st.slice(0,4), m = +st.slice(5,7) + (kind === 'Quý' ? 3 : 1);
    return addDays((m > 12 ? y+1 : y) + '-' + pad(m > 12 ? m-12 : m) + '-01', -1);
  }
  function periodLabel(kind, st){
    if(kind === 'Tuần') return 'Tuần ' + vnShort(st) + ' – ' + vnShort(addDays(st, 6));
    if(kind === 'Tháng') return 'Tháng ' + (+st.slice(5,7)) + '/' + st.slice(0,4);
    return 'Quý ' + (Math.floor((+st.slice(5,7)-1)/3)+1) + '/' + st.slice(0,4);
  }
  function insPeriods(kind){
    const yday = addDays(__today, -1);
    const n = kind === 'Tuần' ? 10 : kind === 'Tháng' ? 6 : 4, out = [];
    let st = periodStart(kind, yday);
    for(let i = 0; i < n; i++){
      const end = periodEnd(kind, st);
      out.push({ kind, from: st, to: end > yday ? yday : end, end, running: end > yday, label: periodLabel(kind, st) });
      st = periodStart(kind, addDays(st, -1));
    }
    return out;
  }
  function prevPeriod(per){
    const st = periodStart(per.kind, addDays(per.from, -1)), end = periodEnd(per.kind, st);
    const to = addDays(st, dayDiff(per.from, per.to));
    return { from: st, to: to < end ? to : end };
  }
  function insFor(per){ return (D.insights || []).filter(x => x.kind === per.kind && x.from === per.from).pop(); }
  function insightData(per){
    const r = { from: per.from, to: per.to }, pr = prevPeriod(per);
    const c = calc(r), p = calcPrev(r, pr);
    const L = [];
    const f0 = v => v == null || isNaN(v) ? 'chưa có' : fmt(v);
    const line = (lbl, cur, prev, f) => { f = f || f0; L.push('- ' + lbl + ': ' + f(cur) + (prev != null ? ' | kỳ trước: ' + f(prev) + (cur != null && prev ? ' (' + delta(cur, prev).txt + ')' : '') : '')); };
    const pt = v => v == null ? 'chưa có' : pctS(v);
    const ty = v => v == null ? 'chưa có' : fmtTy(v);
    const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
    L.push('KỲ PHÂN TÍCH: ' + per.label + ', số liệu từ ' + vnDate(r.from) + ' đến ' + vnDate(r.to) + (per.running ? ' (kỳ đang chạy, chưa đủ ngày)' : ''));
    L.push('KỲ SO SÁNH: ' + vnDate(pr.from) + ' – ' + vnDate(pr.to) + ' (cùng số ngày, tính từ đầu kỳ trước)');

    L.push('', '1. PHỄU KHÁCH HÀNG (chuẩn 7 bước của SHS)');
    line('01 Nhận biết, lượt xem tổng (Fanpage + YouTube + lượt xem trang website)', c.aw.views, p.aw.views);
    line('01 Nhận biết, tương tác mạng xã hội', c.aw.eng, p.aw.eng);
    line('01 Nhận biết, người theo dõi cuối kỳ (Fanpage + YouTube)', c.aw.followers, p.aw.followers);
    if(c.cv){
      const a = c.cv, b = p.cv || {};
      line('02 Lựa chọn, tài khoản mở mới', a.tot, b.tot);
      line('    trong đó Online & MKT', a.mkt, b.mkt); L.push('    tỷ trọng Online & MKT: ' + pt(pct(a.mkt, a.tot)) + (p.cv ? ' | kỳ trước: ' + pt(pct(b.mkt, b.tot)) : ''));
      line('    trong đó TVĐT', a.tvdt, b.tvdt); line('    trong đó Quầy', a.counter, b.counter);
      line('03 Chuyển tài sản, tài khoản có nạp tiền', a.paid, b.paid);
      L.push('    tỷ lệ TK mở mới có nạp tiền: ' + pt(pct(a.paid, a.tot)) + (p.cv ? ' | kỳ trước: ' + pt(pct(b.paid, b.tot)) : ''));
      line('    NAV khách hàng mới', a.navNew, b.navNew, ty);
      line('05 Phát triển tài sản, NAV cuối kỳ', a.nav && a.nav.v, b.nav && b.nav.v, ty);
      line('05 Phát triển tài sản, dư nợ cuối kỳ', a.debt && a.debt.v, b.debt && b.debt.v, ty);
    } else L.push('- 02, 03, 05: chưa có file chuyển đổi cho kỳ này');
    L.push('- Chưa có dữ liệu: 04 Sử dụng giải pháp, 06 Gắn bó, 07 Giới thiệu khách hàng, NNM (NAV nạp thêm)');

    L.push('', '2. NỘI DUNG ĐĂNG TRONG KỲ');
    const all = (D.posts && D.posts.rows) || [];
    const chPosts = (ch, rr) => all.filter(x => x[0] === ch && inR(x[1], rr));
    const wpr = webPostRows() || [];
    const wCur = wpr.filter(x => x[1] && inR(x[1], r)), wPrev = p.ok.wp ? wpr.filter(x => x[1] && inR(x[1], pr)) : null;
    const avg = (list, i) => list && list.length ? list.reduce((t,x) => t + (+x[i]||0), 0) / list.length : null;
    [['Website (bài mới, lượt xem cộng dồn đến hôm qua)', wCur, wPrev, 4], ['Fanpage', chPosts('fb', r), p.ok.posts ? chPosts('fb', pr) : null, 4], ['YouTube (video)', chPosts('yt', r), p.ok.posts ? chPosts('yt', pr) : null, 4]]
      .forEach(([nm, cur, prev, i]) => L.push('- ' + nm + ': ' + cur.length + ' nội dung, xem TB ' + f0(avg(cur, i)) + ' / nội dung' + (prev ? ' | kỳ trước: ' + prev.length + ' nội dung, xem TB ' + f0(avg(prev, i)) : '')));
    const top = (nm, list, fmtRow, n) => { if(!list.length) return; L.push('  ' + nm + ':'); list.forEach((x, k) => { if(k < n) L.push('   * ' + fmtRow(x)); }); };
    const byV = (list, i) => list.slice().sort((a,b) => (+b[i]||0) - (+a[i]||0));
    top('Website, xem nhiều nhất', byV(wCur, 4), x => '"' + cut(x[2], 110) + '" | ' + x[0] + ' | ' + vnDate(x[1]) + ' | ' + fmt(x[4]) + ' lượt xem', 5);
    const postRow = x => '"' + cut(x[2], 110) + '" | ' + vnDate(x[1]) + ' | nhóm: ' + (x[6] || 'chưa phân nhóm') + (x[7] ? ' / ' + cut(x[7], 40) : '') + ' | ' + fmt(x[4]) + ' lượt xem' + (x[5] != null ? ', ' + fmt(x[5]) + ' tương tác' : '');
    const fbC = byV(chPosts('fb', r), 4), ytC = byV(chPosts('yt', r), 4);
    top('Fanpage, xem nhiều nhất', fbC, postRow, 5);
    if(fbC.length > 8) top('Fanpage, xem ít nhất', fbC.slice(-3).reverse(), postRow, 3);
    top('YouTube, xem nhiều nhất', ytC, postRow, 5);
    if(ytC.length > 6) top('YouTube, xem ít nhất', ytC.slice(-2).reverse(), postRow, 2);
    const prIt = ((D.pr && D.pr.items) || []).filter(x => inR(x.d, r));
    top('PR, tin đáng chú ý về SHS (tin trùng tiêu đề đã gộp)', prSort(prIt),
      x => '"' + cut(x.t, 110) + '" | ' + (x.g || '') + ' | ' + x.srcs.length + ' báo (' + x.keySrcs.length + ' nguồn trọng điểm) | ' + vnDate(x.d) + ' | ' + (x.s || 'chưa rõ sắc thái') + (x.imp ? ' | ' + x.imp : ''), 6);

    L.push('', '3. NHÓM SẢN PHẨM, DỊCH VỤ (bài Fanpage + YouTube, nhóm Cấp 2; người duyệt chốt hoặc máy đoán)');
    const gC = groupAgg(r), gP = p.ok.posts ? groupAgg(pr) : [];
    const gPm = {}; gP.forEach(x => gPm[x.g] = x);
    gC.slice(0, 10).forEach(x => { const q = gPm[x.g];
      L.push('- ' + x.g + ': ' + x.n + ' bài, ' + fmt(x.views) + ' lượt xem, TB ' + fmt(x.n ? x.views / x.n : null) + '/bài' + (q ? ' | kỳ trước: ' + q.n + ' bài, ' + fmt(q.views) + ' lượt xem' : (p.ok.posts ? ' | kỳ trước: 0 bài' : ''))); });
    if(!gC.length) L.push('- Chưa có bài Fanpage / YouTube trong kỳ');
    const c3 = cap3Agg(r).slice(0, 8);
    if(c3.length) L.push('  Sản phẩm, dịch vụ cụ thể (Cấp 3): ' + c3.map(x => x.k + ' (' + x.n + ' bài, ' + fmt(x.v) + ' lượt xem)').join('; '));

    L.push('', '4. KÊNH TRUYỀN THÔNG');
    L.push('Website (GA4)');
    line('  Người dùng (cộng theo ngày)', c.web.users, p.web.users); line('  Người dùng mới', c.web.newUsers, p.web.newUsers);
    line('  Phiên', c.web.sessions, p.web.sessions); line('  Tỷ lệ thoát %', c.web.bounce, p.web.bounce, v => v == null ? 'chưa có' : fmt1(v));
    line('  Thời gian TB / phiên (giây)', c.web.avgDur, p.web.avgDur); line('  Sự kiện chính GA4', c.web.keyEvents, p.web.keyEvents);
    const srcs = srcAgg(r).slice(0, 5), tot = srcAgg(r).reduce((t,x) => t + x.s, 0);
    if(srcs.length) L.push('  Nguồn truy cập: ' + srcs.map(x => x.k + ' ' + pctS(pct(x.s, tot)) + ' phiên, thoát ' + pctS(x.s ? 100 - pct(x.e, x.s) : null)).join('; '));
    L.push('Fanpage');
    line('  Lượt xem', c.fb.views, p.fb.views); line('  Tương tác', c.fb.eng, p.fb.eng);
    L.push('  Tỷ lệ tương tác / lượt xem: ' + pt(c.fb.rate) + (p.fb.rate != null ? ' | kỳ trước: ' + pt(p.fb.rate) : ''));
    line('  Tăng ròng người theo dõi', c.fb.net, p.fb.net); line('  Người theo dõi cuối kỳ', c.fb.followers && c.fb.followers.v, null);
    L.push('YouTube');
    line('  Lượt xem', c.yt.views, p.yt.views); line('  Phút xem', c.yt.minutes, p.yt.minutes); line('  Tương tác', c.yt.eng, p.yt.eng);
    line('  Tăng ròng người đăng ký', c.yt.net, p.yt.net); line('  Người đăng ký cuối kỳ', c.yt.subs && c.yt.subs.v, null);
    L.push('PR & báo chí (chỉ tin về SHS)');
    if(c.pr){ line('  Số tin', c.pr.n, p.pr && p.pr.n); line('  Tích cực', c.pr.pos, p.pr && p.pr.pos); if(!noNeg()) line('  Tiêu cực', c.pr.neg, p.pr && p.pr.neg);
      line('  Nguồn trọng điểm', c.pr.key, p.pr && p.pr.key); line('  Tin tập trung vào SHS', c.pr.focus, p.pr && p.pr.focus); }
    else L.push('  Chưa có số liệu PR');
    if(D.li){
      L.push('LinkedIn (trang SHS)');
      line('  Hiển thị', c.li.impr, p.li.impr); line('  Tương tác', c.li.eng, p.li.eng); line('  Click', c.li.clicks, p.li.clicks);
      L.push('  Tỷ lệ tương tác / hiển thị: ' + pt(c.li.rate) + (p.li.rate != null ? ' | kỳ trước: ' + pt(p.li.rate) : ''));
      line('  Lượt xem trang', c.li.pageViews, p.li.pageViews); line('  Người theo dõi mới', c.li.newF, p.li.newF);
      line('  Người theo dõi cuối kỳ', c.li.followers && c.li.followers.v, null);
    } else L.push('LinkedIn: chưa có dữ liệu');

    const gaps = Object.keys(p.ok).filter(k => !p.ok[k]);
    const nm = { fb:'Fanpage', yt:'YouTube', li:'LinkedIn', web:'Website', ws:'Nguồn truy cập website', posts:'Bài Fanpage/YouTube', pr:'PR', cv:'Chuyển đổi', wp:'Bài website' };
    L.push('', '5. GHI CHÚ DỮ LIỆU');
    L.push('- Kỳ trước chưa đủ số để so: ' + (gaps.length ? gaps.map(k => nm[k] || k).join(', ') : 'không có'));
    (D.warnings || []).forEach(w => L.push('- Cảnh báo khi đọc số: ' + cut(w, 160)));
    return L.join('\n').slice(0, 28000);
  }
  const prKey = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function prGroup(items){
    const m = new Map();
    items.forEach(x => {
      const k = prKey(x.t) || x.url || Math.random();
      let a = m.get(k);
      if(!a){ a = { t:x.t, url:'', g:x.g, d:x.d, d0:x.d, imp:'', f:0, n:0, keyN:0, srcs:[], keySrcs:[], sent:{} }; m.set(k, a); }
      a.n++;
      if(x.src && a.srcs.indexOf(x.src) < 0) a.srcs.push(x.src);
      if(x.key){ a.keyN++; if(x.src && a.keySrcs.indexOf(x.src) < 0) a.keySrcs.push(x.src); }
      if(x.d > a.d) a.d = x.d; if(x.d < a.d0) a.d0 = x.d;
      if((PR_IMP[x.imp]||0) > (PR_IMP[a.imp]||0)) a.imp = x.imp;
      if(x.f) a.f = 1;
      if(PR_GW[x.g] > (PR_GW[a.g]||0)) a.g = x.g;
      if(x.url && (!a.url || (x.key && !a.urlKey))){ a.url = x.url; a.urlKey = !!x.key; }
      const sv = x.s || 'Chưa rõ'; a.sent[sv] = (a.sent[sv]||0) + 1;
    });
    return [...m.values()].map(a => {
      a.s = a.sent['Tiêu cực'] ? 'Tiêu cực' : ((a.sent['Tích cực']||0) >= (a.sent['Trung lập']||0) && a.sent['Tích cực'] ? 'Tích cực' : (a.sent['Trung lập'] ? 'Trung lập' : 'Chưa rõ'));
      a.score = prScore(a); return a;
    });
  }
  const PR_GW = { 'Lãnh đạo SHS':30, 'Tin về SHS':18, 'Nhận định chuyên gia SHS':10, 'Nhận định cổ phiếu SHS':6 };
  const PR_IMP = { 'Rất quan trọng':3, 'Quan trọng':2 };
  function prScore(a){
    return (PR_GW[a.g] || 0) + (a.g === 'Tin về SHS' && a.f ? 8 : 0) + (PR_IMP[a.imp] || 0) * 4
      + Math.min(a.keySrcs.length, 5) * 6 + Math.min(a.srcs.length || a.n, 10) * 2 + (a.s === 'Tiêu cực' ? 25 : 0);
  }
  function prSort(items){
    return prGroup(items).sort((a,b) => (b.score - a.score) || (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
  }
  function groupAgg(r){
    const m = {};
    ((D.posts && D.posts.rows) || []).filter(p => inR(p[1], r)).forEach(p => {
      const g = p[6] || 'Chưa phân nhóm';
      const a = m[g] || (m[g] = { g, n:0, views:0, appr:0 });
      a.n++; a.views += (+p[4]||0); if(p[8]) a.appr++;
    });
    return Object.values(m).sort((a,b) => b.views - a.views);
  }
  /** Chạy fn với payload data và ngày hôm nay (yyyy-mm-dd, giờ Việt Nam). */
  function withData(data, today, fn) {
    D = data; __today = today; P = null; R = null;
    try { return fn(); } finally { D = null; }
  }
  return { withData: withData, insPeriods: insPeriods, prevPeriod: prevPeriod, insFor: insFor, insightData: insightData };
})();
