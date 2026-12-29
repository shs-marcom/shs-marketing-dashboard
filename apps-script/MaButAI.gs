/**
 * SHS Marketing Dashboard — Ma Bút: chọn AI cho phần rà nâng cao (Claude hoặc Gemini)
 * TT.Marcom SHS
 *
 * Chỉ Ma Bút dùng file này (rà nâng cao + đề xuất định kỳ). Ma Số / Nhận định vẫn gọi Claude như cũ (MarcomTong.gs).
 *
 * Script properties:
 *  - GEMINI_API_KEY : key lấy ở Google AI Studio (aistudio.google.com → Get API key).
 *  - MABUT_AI       : 'gemini' hoặc 'claude'. Bỏ trống: có GEMINI_API_KEY thì dùng Gemini, không thì Claude.
 *  - GEMINI_MODEL   : ép Ma Bút rà bài bằng model này trước. Ma Loa viết lại và gán nhóm nội dung luôn theo MB_GEMINI.THU_TU.
 *  - GEMINI_FALLBACK: ép danh sách dự phòng (cách nhau dấu phẩy). Bỏ trống: các model còn lại trong THU_TU.
 *
 * Lưu ý dữ liệu: ở gói Gemini miễn phí, Google được dùng nội dung gửi lên để cải thiện sản phẩm và người của Google
 * có thể đọc (điều khoản Gemini API). Bật thanh toán cho project AI Studio thì không còn điều này.
 *
 * "Dạy" Gemini: không huấn luyện lại model. Cả hai AI nhận cùng một bộ chỉ dẫn (MB_SYSTEM), checklist tiêu chí,
 * chuẩn kênh và sổ tay văn phong học từ bài Fanpage / YouTube đã đăng (MaButHoc.gs). Sửa các phần đó là sửa cho cả hai.
 */

var MB_GEMINI = {
  MODEL: 'gemini-3.8-flash',
  // Gói miễn phí tính hạn mức theo ngày RIÊNG từng model (29/12/2026: bản Flash 20 lượt, Flash Lite 500 lượt).
  // Mỗi việc đi theo một thứ tự khác nhau để không tranh lượt; hết lượt hoặc quá tải thì sang model kế tiếp.
  THU_TU: {
    viet: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],       // Ma Loa viết lại: cần bản hay nhất
    ra: ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],         // Ma Bút rà bài, đề xuất định kỳ
    phanloai: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.6-flash']                       // gán nhóm nội dung hằng ngày: việc đơn giản
  },
  URL: 'https://generativelanguage.googleapis.com/v1beta/models/',
  MAX_TOKENS: 16000,
  THINKING: 'low',   // mức suy nghĩ mặc định (Script property GEMINI_THINKING: low | medium | high | off)
  RETRY: [3000, 8000], // chờ trước mỗi lần thử lại khi máy chủ quá tải (ms), chỉ dùng với model cuối cùng trong danh sách
  CHAM: 20000          // một lần gọi lâu hơn mức này mà vẫn lỗi thì không gọi lại model đó
};

/** Cấu hình AI cho lượt này: {ok, provider, name, key, model, models}. viec: 'viet' | 'ra' | 'phanloai' (mặc định 'ra'). */
function mbAIConf_(viec) {
  var p = PropertiesService.getScriptProperties();
  var gKey = String(p.getProperty('GEMINI_API_KEY') || '').trim();
  var cKey = String(p.getProperty('ANTHROPIC_API_KEY') || '').trim();
  var pick = String(p.getProperty('MABUT_AI') || '').trim().toLowerCase();
  if (pick !== 'gemini' && pick !== 'claude') pick = gKey ? 'gemini' : 'claude';
  if (pick === 'gemini') {
    var ds = MB_GEMINI.THU_TU[viec] || MB_GEMINI.THU_TU.ra, ep = String(p.getProperty('GEMINI_MODEL') || '').trim(), du = String(p.getProperty('GEMINI_FALLBACK') || '').trim();
    var dau = viec === 'phanloai' || viec === 'viet' || !ep || ep === MB_GEMINI.MODEL ? ds[0] : ep;   // property đang để đúng model mặc định thì coi như bỏ trống
    ds = [dau].concat(du ? du.split(/[,;\s]+/) : ds).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    return { ok: !!gKey, provider: 'gemini', name: 'Gemini', key: gKey, keyName: 'GEMINI_API_KEY', model: ds[0], models: ds };
  }
  return { ok: !!cKey, provider: 'claude', name: 'Claude', key: cKey, keyName: 'ANTHROPIC_API_KEY',
    model: String(p.getProperty('CLAUDE_MODEL') || CLAUDE.MODEL).trim() };
}

/** Gọi AI đã chọn, trả về object JSON theo schema. effort chỉ dùng cho Claude. */
function mbAI_(conf, effort, userText, system, schema) {
  if (conf.provider === 'gemini') return mbGemini_(conf.key, conf.model, userText, system, schema, conf);
  return mbClaude_(conf.key, conf.model, effort, userText, system, schema);
}

/** Gemini generateContent, đầu ra JSON theo schema.
 *  Máy chủ quá tải (500/503) thì chờ rồi thử lại; vẫn lỗi, hết hạn mức (429) hoặc model bị gỡ (404) thì sang model kế tiếp trong conf.models.
 *  Model vừa báo 429 thì bỏ qua 10 phút, khỏi tốn thời gian gọi lại. conf.modelUsed = model đã trả lời. */
function mbGemini_(key, model, userText, system, schema, conf) {
  var base = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: userText }] }]
  };
  var models = conf && conf.models ? conf.models.slice() : [model], r = null, fb = null, c = CacheService.getScriptCache();
  var con = models.filter(function (x) { return !c.get('mb_het_' + x); });
  if (con.length) models = con;
  for (var m = 0; m < models.length; m++) {
    for (var t = 0; t < MB_GEMINI.RETRY.length + 1; t++) {
      if (t > 0) Utilities.sleep(MB_GEMINI.RETRY[t - 1]);
      var t0 = Date.now();
      r = mbGeminiCall_(key, models[m], base, schema);
      console.log(models[m] + ': mã ' + r.code + ', ' + Math.round((Date.now() - t0) / 1000) + ' giây');
      var cham = Date.now() - t0 > MB_GEMINI.CHAM, qua = r.code === 500 || r.code === 503 || r.code === 504;
      // Còn model khác để chuyển thì không chờ thử lại: người dùng đang đợi trên màn hình. Model vừa quá tải thì bỏ qua 10 phút.
      if (qua && (cham || m < models.length - 1)) { c.put('mb_het_' + models[m], '1', 600); break; }
      if (!qua) break;
    }
    if (r.code === 200 && r.json) { if (conf) conf.modelUsed = models[m]; return mbGeminiParse_(r.json); }
    if (r.code === 429) c.put('mb_het_' + models[m], '1', 600);
    if ([500, 503, 504, 429, 404].indexOf(r.code) < 0) break;
    if (fb === null && m === models.length - 1) { fb = mbGeminiFallbacks_(key, model); models = models.concat(fb.filter(function (x) { return models.indexOf(x) < 0; })); }
  }
  mbGeminiFail_(r, models[Math.min(m, models.length - 1)]);
}

/** Một lần gọi. Thử dạng responseFormat trước, máy chủ không nhận thì dùng responseJsonSchema. */
function mbGeminiCall_(key, model, base, schema) {
  // Mức suy nghĩ: rà bài ngắn không cần suy nghĩ sâu; 'low' nhanh hơn nhiều. Đổi bằng Script property GEMINI_THINKING.
  var lv = String(PropertiesService.getScriptProperties().getProperty('GEMINI_THINKING') || MB_GEMINI.THINKING).trim().toLowerCase();
  var th = lv && lv !== 'off' ? { thinkingConfig: { thinkingLevel: lv } } : {};
  var mk = function (o, withTh) { var g = { maxOutputTokens: MB_GEMINI.MAX_TOKENS }; Object.keys(o).forEach(function (k) { g[k] = o[k]; }); if (withTh) Object.keys(th).forEach(function (k) { g[k] = th[k]; }); return g; };
  var A = { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: schema } } };
  var B = { responseMimeType: 'application/json', responseJsonSchema: schema };
  // Thử lần lượt; máy chủ không nhận trường nào (400) thì bỏ trường đó.
  var forms = th.thinkingConfig ? [mk(A, true), mk(B, true), mk(A, false), mk(B, false)] : [mk(A, false), mk(B, false)];
  var res, code, json;
  for (var i = 0; i < forms.length; i++) {
    var body = JSON.parse(JSON.stringify(base)); body.generationConfig = forms[i];
    try {
      res = UrlFetchApp.fetch(MB_GEMINI.URL + encodeURIComponent(model) + ':generateContent', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body)
      });
    } catch (e) {
      throw apiError_('Không gọi được Gemini (' + String(e && e.message || e).slice(0, 160) + '). Thử lại sau ít phút.', 'claude_error');
    }
    code = res.getResponseCode(); json = null;
    try { json = JSON.parse(res.getContentText()); } catch (e) { }
    var msg = json && json.error && json.error.message ? String(json.error.message) : '';
    if (code === 400 && i < forms.length - 1 && /responseFormat|Unknown name|Invalid JSON payload|thinking/i.test(msg)) continue;
    break;
  }
  return { code: code, json: json };
}

/** Model Flash dự phòng: từ GEMINI_FALLBACK, hoặc tự chọn từ danh sách model của key (lưu cache 6 giờ). */
function mbGeminiFallbacks_(key, primary) {
  var p = String(PropertiesService.getScriptProperties().getProperty('GEMINI_FALLBACK') || '').trim();
  if (p) return p.split(/[,;\s]+/).filter(function (x) { return x && x !== primary; }).slice(0, 3);
  var c = CacheService.getScriptCache(), hit = c.get('mb_gemini_fb');
  var names = null;
  if (hit) { try { names = JSON.parse(hit); } catch (e) { } }
  if (!names) {
    names = [];
    try {
      var res = UrlFetchApp.fetch(MB_GEMINI.URL + '?pageSize=200', { muteHttpExceptions: true, headers: { 'x-goog-api-key': key } });
      if (res.getResponseCode() === 200) {
        (JSON.parse(res.getContentText()).models || []).forEach(function (m) {
          var id = String(m.name || '').replace(/^models\//, '');
          if ((m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && /^gemini-[\d.]+-flash(-lite)?$/.test(id)) names.push(id);
        });
      }
    } catch (e) { }
    var ver = function (id) { return parseFloat((id.match(/^gemini-([\d.]+)/) || [0, 0])[1]) || 0; };
    names.sort(function (a, b) { return (ver(b) - ver(a)) || ((/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0)); });
    c.put('mb_gemini_fb', JSON.stringify(names), 21600);
  }
  return names.filter(function (x) { return x !== primary; }).slice(0, 2);
}

function mbGeminiFail_(r, model) {
  var code = r ? r.code : 0, json = r ? r.json : null;
  var m = (json && json.error && json.error.message ? json.error.message : 'không rõ nguyên nhân') + ' (HTTP ' + code + ')';
  if (code === 400 && /API key/i.test(m)) m = 'API key không hợp lệ. Kiểm tra lại GEMINI_API_KEY.';
  if (code === 401 || code === 403) m = 'API key không hợp lệ hoặc chưa bật Gemini API (' + code + '). Kiểm tra lại GEMINI_API_KEY.';
  if (code === 404) m = 'Không có model "' + model + '" (404). Sửa Script property GEMINI_MODEL hoặc GEMINI_FALLBACK.';
  if (code === 429) m = 'hết hạn mức (429), kể cả model dự phòng. Gói miễn phí có giới hạn lượt mỗi phút và mỗi ngày: thử lại sau, hoặc bật thanh toán trong AI Studio.';
  if (code === 500 || code === 503) m = 'máy chủ Gemini đang quá tải (' + code + '), đã tự thử lại và thử model dự phòng. Thử lại sau ít phút.';
  throw apiError_('Gemini báo lỗi: ' + String(m).slice(0, 300), 'claude_error');
}

function mbGeminiParse_(json) {
  if (json.promptFeedback && json.promptFeedback.blockReason) throw apiError_('Gemini từ chối rà nội dung này (' + json.promptFeedback.blockReason + '). Thử lại hoặc rà tay.', 'claude_error');
  var cand = (json.candidates || [])[0];
  if (!cand) throw apiError_('Gemini không trả kết quả, vui lòng thử lại.', 'claude_error');
  if (cand.finishReason === 'MAX_TOKENS') throw apiError_('Kết quả quá dài và bị cắt. Chia nhỏ bài rồi thử lại.', 'claude_error');
  if (cand.finishReason && cand.finishReason !== 'STOP') throw apiError_('Gemini dừng giữa chừng (' + cand.finishReason + '). Thử lại hoặc rà tay.', 'claude_error');
  var txt = ((cand.content || {}).parts || []).filter(function (p) { return !p.thought && typeof p.text === 'string'; })
    .map(function (p) { return p.text; }).join('').trim();
  txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(txt); }
  catch (e) { throw apiError_('Không đọc được kết quả của Gemini, vui lòng thử lại.', 'claude_error'); }
}

/** 'gemini-3.5-flash-lite' → 'Gemini 3.5 Flash Lite', để người dùng biết bản nào viết. */
function mbTenModel_(conf) { return conf.modelUsed ? conf.modelUsed.split('-').map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join(' ') : conf.name; }
