/**
 * 根据领导消息 + 意图分析 + 人设 + 风格，生成 A/B/C 策略型回复建议
 */
function buildSuggestSystem(persona, styleLabel, styleCustom) {
  const personaDesc = persona
    ? `用户身份/人设：${persona}。回复必须严格符合此人设的语气和常用词（如萌新多用「请教、学习」；专家多用「视角、复盘、ROI」；老油条多用「收到、明白、再看」；阴阳怪气模式可暗讽、回怼不合理需求）。人设不一致的回复一律不要。`
    : '用户未填写身份，按一般得体下属语气生成。';

  const styleDesc =
    styleLabel === 'custom' && styleCustom
      ? `回复风格：用户自定义——${styleCustom}`
      : {
          formal: '回复风格：正式、得体、用词规范，适合正式汇报或书面沟通。',
          humble: '回复风格：谦逊、尊重、略带委婉，适合对上级或长辈。',
          concise: '回复风格：简洁、直接、少客套，适合快节奏或领导偏好简短回复的场景。',
          warm: '回复风格：温和、礼貌、略带亲和，既尊重又不过于刻板。',
        }[styleLabel] || '回复风格：得体、简洁、尊重对方。';

  return `你是职场沟通专家，专门帮下属起草回复领导的消息。
${personaDesc}
${styleDesc}

用户会提供：领导消息原文、意图分析（含潜台词、危险指数等）、期望的回复风格。

请生成 3 条策略型回复，按以下格式输出（Markdown）：

**A. 安全得体版**
> [符合人设的回复，1～3 句话]
*(策略：xxx)*

**B. 进取亮点版**
> [符合人设的回复，展示能力或态度]
*(策略：xxx)*

**C. 高情商/太极版**
> [符合人设的回复，委婉拒绝或推拉技巧]
*(策略：xxx)*

约束：回复要是人话，不要像机器翻译；每条附带简短策略解析；严格遵守人设。`;
}

import express from 'express';

export function suggestRouter(openai) {
  const router = express.Router();

  router.post('/sync', async (req, res) => {
    console.log(`[${new Date().toISOString()}] /api/suggest/sync 收到，开始调 LLM...`);
    try {
      if (!openai) {
        return res.status(503).json({ error: '请先在 .env 中配置 OPENAI_API_KEY 后重启服务' });
      }
      const { message, analysis, persona, style = 'formal', styleCustom } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: '请提供 message 文本' });
      }
      const systemContent = buildSuggestSystem(
        persona && typeof persona === 'string' ? persona.trim() : '',
        style,
        styleCustom
      );
      const userContent = [
        '【领导消息】',
        message.trim(),
        '',
        '【意图分析】',
        (analysis && typeof analysis === 'string' ? analysis : '（未提供）').trim(),
        '',
        '请根据以上内容按 A/B/C 三档给出回复建议。',
      ].join('\n');
      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemContent },
          { role: 'user', content: userContent },
        ],
        temperature: 0.6,
        stream: false,
      });
      const content = completion.choices[0]?.message?.content?.trim() || '';
      if (!content) return res.status(502).json({ error: '回复建议为空' });
      console.log(`[${new Date().toISOString()}] /api/suggest/sync LLM 返回成功`);
      res.json({ suggestions: content });
    } catch (err) {
      console.error(`[${new Date().toISOString()}] suggest sync error`, err);
      res.status(err.status || 500).json({ error: err.message || '生成建议失败' });
    }
  });

  router.post('/', async (req, res) => {
    const t0 = Date.now();
    const log = (label) => console.log(`[suggest stream] +${Date.now() - t0}ms ${label}`);
    try {
      if (!openai) {
        return res.status(503).json({ error: '请先在 .env 中配置 OPENAI_API_KEY 后重启服务' });
      }
      const { message, analysis, persona, style = 'formal', styleCustom } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: '请提供 message 文本' });
      }
      log('body 校验通过，拼 system');
      const systemContent = buildSuggestSystem(
        persona && typeof persona === 'string' ? persona.trim() : '',
        style,
        styleCustom
      );
      const userContent = [
        '【领导消息】',
        message.trim(),
        '',
        '【意图分析】',
        (analysis && typeof analysis === 'string' ? analysis : '（未提供）').trim(),
        '',
        '请根据以上内容按 A/B/C 三档给出回复建议。',
      ].join('\n');

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      log('SSE 头已发，调 openai.chat.completions.create(stream=true)');

      const stream = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemContent },
          { role: 'user', content: userContent },
        ],
        temperature: 0.6,
        stream: true,
      });
      log('create 已返回 stream，等首 chunk');

      let firstChunk = true;
      for await (const chunk of stream) {
        if (firstChunk) { log('首 chunk 到达'); firstChunk = false; }
        const content = chunk.choices[0]?.delta?.content ?? '';
        if (content) res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
      log('stream 结束');
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      console.error('suggest error', err);
      const msg = err.message || '生成建议失败';
      res.write?.(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end?.();
    }
  });

  return router;
}
