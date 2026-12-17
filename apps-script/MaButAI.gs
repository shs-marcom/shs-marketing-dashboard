/**
 * SHS Marketing Dashboard — Ma Bút: chọn AI cho phần rà nâng cao (Claude hoặc Gemini)
 * TT.Marcom SHS
 *
 * Chỉ Ma Bút dùng file này (rà nâng cao + đề xuất định kỳ). Ma Số / Nhận định vẫn gọi Claude như cũ (MarcomTong.gs).
 *
 * Script properties:
 *  - GEMINI_API_KEY : key lấy ở Google AI Studio (aistudio.google.com → Get API key).
 *  - MABUT_AI       : 'gemini' hoặc 'claude'. Bỏ trống: có GEMINI_API_KEY thì dùng Gemini, không thì Claude.
 *  - GEMINI_MODEL   : mặc định MB_GEMINI.MODEL. Đổi được, không cần sửa code.
 *
 * Lưu ý dữ liệu: ở gói Gemini miễn phí, Google được dùng nội dung gửi lên để cải thiện sản phẩm và người của Google
 * có thể đọc (điều khoản Gemini API). Bật thanh toán cho project AI Studio thì không còn điều này.
 *
 * "Dạy" Gemini: không huấn luyện lại model. Cả hai AI nhận cùng một bộ chỉ dẫn (MB_SYSTEM), checklist tiêu chí,
 * chuẩn kênh và sổ tay văn phong học từ bài Fanpage / YouTube đã đăng (MaButHoc.gs). Sửa các phần đó là sửa cho cả hai.
 */

var MB_GEMINI = {
  MODEL: 'gemini-3.8-flash',
  URL: 'https://generativelanguage.googleapis.com/v1beta/models/',
  MAX_TOKENS: 16000
};

/** Cấu hình AI của Ma Bút cho lượt này: {ok, provider, name, key, model}. */
function mbAIConf_() {
  var p = PropertiesService.getScriptProperties();
  var gKey = String(p.getProperty('GEMINI_API_KEY') || '').trim();
  var cKey = String(p.getProperty('ANTHROPIC_API_KEY') || '').trim();
  var pick = String(p.getProperty('MABUT_AI') || '').trim().toLowerCase();
  if (pick !== 'gemini' && pick !== 'claude') pick = gKey ? 'gemini' : 'claude';
  if (pick === 'gemini') {
    return { ok: !!gKey, provider: 'gemini', name: 'Gemini', key: gKey, keyName: 'GEMINI_API_KEY',
      model: String(p.getProperty('GEMINI_MODEL') || MB_GEMINI.MODEL).trim() };
  }
  return { ok: !!cKey, provider: 'claude', name: 'Claude', key: cKey, keyName: 'ANTHROPIC_API_KEY',
    model: String(p.getProperty('CLAUDE_MODEL') || CLAUDE.MODEL).trim() };
}

/** Gọi AI đã chọn, trả về object JSON theo schema. effort chỉ dùng cho Claude. */
function mbAI_(conf, effort, userText, system, schema) {
  if (conf.provider === 'gemini') return mbGemini_(conf.key, conf.model, userText, system, schema);
  return mbClaude_(conf.key, conf.model, effort, userText, system, schema);
}

/** Gemini generateContent, đầu ra JSON theo schema. Thử dạng responseFormat trước, máy chủ không nhận thì dùng responseJsonSchema. */
function mbGemini_(key, model, userText, system, schema) {
  var base = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: userText }] }]
  };
  var forms = [
    { maxOutputTokens: MB_GEMINI.MAX_TOKENS, responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: schema } } },
    { maxOutputTokens: MB_GEMINI.MAX_TOKENS, responseMimeType: 'application/json', responseJsonSchema: schema }
  ];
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
    if (code === 400 && i === 0 && /responseFormat|Unknown name|Invalid JSON payload/i.test(msg)) continue;
    break;
  }
  if (code !== 200 || !json) {
    var m = (json && json.error && json.error.message ? json.error.message : 'không rõ nguyên nhân') + ' (HTTP ' + code + ')';
    if (code === 400 && /API key/i.test(m)) m = 'API key không hợp lệ. Kiểm tra lại GEMINI_API_KEY.';
    if (code === 401 || code === 403) m = 'API key không hợp lệ hoặc chưa bật Gemini API (' + code + '). Kiểm tra lại GEMINI_API_KEY.';
    if (code === 404) m = 'Không có model "' + model + '" (404). Sửa Script property GEMINI_MODEL.';
    if (code === 429) m = 'hết hạn mức (429). Gói miễn phí có giới hạn lượt mỗi phút và mỗi ngày: thử lại sau, hoặc bật thanh toán trong AI Studio.';
    if (code === 500 || code === 503) m = 'máy chủ Gemini đang quá tải (' + code + '). Thử lại sau ít phút.';
    throw apiError_('Gemini báo lỗi: ' + String(m).slice(0, 300), 'claude_error');
  }
  if (json.promptFeedback && json.promptFeedback.blockReason) throw apiError_('Gemini từ chối rà nội dung này (' + json.promptFeedback.blockReason + '). Thử lại hoặc rà tay.', 'claude_error');
  var cand = (json.candidates || [])[0];
  if (!cand) throw apiError_('Gemini không trả kết quả, vui lòng thử lại.', 'claude_error');
  if (cand.finishReason === 'MAX_TOKENS') throw apiError_('Kết quả quá dài và bị cắt. Bỏ chọn "Kèm bản sửa đầy đủ" hoặc chia nhỏ bài rồi thử lại.', 'claude_error');
  if (cand.finishReason && cand.finishReason !== 'STOP') throw apiError_('Gemini dừng giữa chừng (' + cand.finishReason + '). Thử lại hoặc rà tay.', 'claude_error');
  var txt = ((cand.content || {}).parts || []).filter(function (p) { return !p.thought && typeof p.text === 'string'; })
    .map(function (p) { return p.text; }).join('').trim();
  txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(txt); }
  catch (e) { throw apiError_('Không đọc được kết quả của Gemini, vui lòng thử lại.', 'claude_error'); }
}
