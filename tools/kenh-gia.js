/* Phần hẹn giờ của Facebook và Buffer, giả lập theo tài liệu của hai bên. Dùng chung cho thu-dang-bai.js và thu-ngau-nhien.js.
 * o.luc(): giờ hiện tại "yyyy-MM-ddTHH:mm" (VN). o.len(bài): gọi khi tới giờ và bài tự lên. o.sai(chữ): mã đã làm việc cấm. */
module.exports = function kenhGia(o) {
  const ds = {}, J = x => ({ code: 200, text: JSON.stringify(x) }), nay = () => Date.parse(o.luc() + ':00+07:00') / 1000;
  const hong = t => ({ code: 400, text: JSON.stringify({ error: { message: t } }) });
  let so = 0;
  const k = {
    ds,
    nhip() { Object.values(ds).filter(b => !b.len && b.luc <= nay()).sort((a, b) => a.luc - b.luc).forEach(b => { b.len = true; o.len && o.len(b); }); },
    con: () => Object.values(ds).filter(b => !b.len),
    /** Trả lời nếu là lệnh về bài hẹn giờ, không thì trả null để phần giả lập cũ lo. */
    goi(url, opt) {
      k.nhip();
      const p = opt.payload || {}, cach = String(opt.method || 'get').toLowerCase();
      if (/graph\.facebook/.test(url)) {
        if (cach === 'post' && p.scheduled_publish_time) {
          if (p.published !== 'false' || p.unpublished_content_type !== 'SCHEDULED') return hong('Invalid parameter');
          if (+p.scheduled_publish_time < nay() + 600 || +p.scheduled_publish_time > nay() + 30 * 86400) return hong('The specified scheduled publish time is invalid.');
          const id = '100_h' + (++so); ds[id] = { id, kenh: 'fb', chu: p.message, luc: +p.scheduled_publish_time, anh: p.attached_media }; return J({ id });
        }
        if (/\/scheduled_posts\?/.test(url)) return J({ data: k.con().filter(b => b.kenh === 'fb').map(b => ({ id: b.id, message: b.chu, scheduled_publish_time: b.luc })) });
        const id = (/\/(100_h\d+)(\?|$)/.exec(url) || [])[1]; if (!id || /attachments/.test(url)) return null;
        const b = ds[id]; if (!b) return hong("Unsupported get request. Object with ID '" + id + "' does not exist, cannot be loaded due to missing permissions");
        if (cach === 'delete') { if (b.len && o.sai) o.sai('Xóa bài đã lên Facebook'); delete ds[id]; return J({ success: true }); }
        return J({ is_published: !!b.len, permalink_url: 'https://www.facebook.com/100/posts/' + id.split('_')[1] });
      }
      if (/api\.buffer/.test(url)) {
        const q = JSON.parse(p).query, id = (/id: "(h\d+)"/.exec(q) || [])[1];
        if (/createPost/.test(q) && /customScheduled/.test(q)) {
          const luc = Date.parse((/dueAt: "([^"]+)"/.exec(q) || [])[1]) / 1000; if (!(luc > nay())) return J({ data: { createPost: { message: 'dueAt must be in the future' } } });
          const i = 'h' + (++so); ds[i] = { id: i, kenh: 'li', chu: JSON.parse(/text: ("(?:[^"\\]|\\.)*")/.exec(q)[1]), luc }; return J({ data: { createPost: { post: { id: i, status: 'scheduled' } } } });
        }
        if (/posts\(/.test(q)) return J({ data: { posts: { edges: k.con().filter(b => b.kenh === 'li').map(b => ({ node: { id: b.id, text: b.chu, dueAt: new Date(b.luc * 1000).toISOString() } })) } } });
        if (!id || /metrics/.test(q)) return null;
        const b = ds[id];
        if (/deletePost/.test(q)) { if (!b) return J({ data: { deletePost: { message: 'Post not found' } } }); if (b.len && o.sai) o.sai('Xóa bài đã lên LinkedIn'); delete ds[id]; return J({ data: { deletePost: { id } } }); }
        if (!b) return J({ data: { post: null }, errors: [{ message: 'Post not found' }] });
        return J({ data: { post: b.len ? { status: 'sent', externalLink: 'https://www.linkedin.com/feed/update/' + id } : { status: 'scheduled' } } });
      }
      return null;
    }
  };
  return k;
};
