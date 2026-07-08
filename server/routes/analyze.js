/**
 * 领导消息意图分析
 * 结合用户人设，解读权力动态、潜台词与注意事项
 */
function buildAnalyzeSystem(persona) {
  const personaDesc = persona
    ? `用户身份/人设：${persona}。请结合此人设分析权力位差与回复注意点。`
    : '用户未填写身份，按一般下属场景分析。';

  return `你是职场沟通与情商专家，擅长解读上级消息的言外之意。用户会发来「领导发给下属的一条或几条消息」。
${personaDesc}

请用中文完成以下分析（不编造，只根据文本推断），用语自然、像人话，不要机器翻译感：

## 深度意图解码

1. **情绪温差**：对方当下的情绪状态（如平和、着急、不满、鼓励、试探等）。
2. **表面意思**：消息字面表达的内容。
3. **潜台词**：领导可能真正想表达或暗示的意思（催促、不满、期待、试探等）。
4. **权力位差**：结合用户人设，简述对方与「我」的权力关系（如：强势上位者 vs 平级甩锅）。
5. **危险指数**：⚠️ 1～5 星，表示此消息需谨慎对待的程度。
6. **回复注意**：下属回复时建议注意的要点（表态、时间节点、避免的措辞等）。

请用清晰的 Markdown 条目呈现，便于快速理解。`;
}

import express from 'express';

export function analyzeRouter(openai) {
  const router = express.Router();

  router.post('/sync', async (req, res) => {
    console.log(`[${new Date().toISOString()}] /api/analyze/sync 收到，开始调 LLM...`);
    try {
      if (!openai) {
        return res.status(503).json({ error: '请先在 .env 中配置 OPENAI_API_KEY 后重启服务' });
      }
      const { message, persona } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: '请提供 message 文本' });
      }
      const systemContent = buildAnalyzeSystem(
        persona && typeof persona === 'string' ? persona.trim() : ''
      );
      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemContent },
          { role: 'user', content: `请分析以下领导消息：\n\n${message.trim()}` },
        ],
        temperature: 0.4,
        stream: false,
      });
      const content = completion.choices[0]?.message?.content?.trim() || '';
      if (!content) return res.status(502).json({ error: '分析结果为空' });
      console.log(`[${new Date().toISOString()}] /api/analyze/sync LLM 返回成功`);
      res.json({ analysis: content });
    } catch (err) {
      console.error(`[${new Date().toISOString()}] analyze sync error`, err);
      res.status(err.status || 500).json({ error: err.message || '分析失败' });
    }
  });

  router.post('/', async (req, res) => {
    const t0 = Date.now();
    const log = (label) => console.log(`[analyze stream] +${Date.now() - t0}ms ${label}`);
    try {
      if (!openai) {
        return res.status(503).json({ error: '请先在 .env 中配置 OPENAI_API_KEY 后重启服务' });
      }
      const { message, persona } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: '请提供 message 文本' });
      }
      log('body 校验通过，拼 system');
      const systemContent = buildAnalyzeSystem(
        persona && typeof persona === 'string' ? persona.trim() : ''
      );

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      log('SSE 头已发，调 openai.chat.completions.create(stream=true)');

      const stream = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemContent },
          { role: 'user', content: `请分析以下领导消息：\n\n${message.trim()}` },
        ],
        temperature: 0.4,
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
      console.error('analyze error', err);
      const msg = err.message || '分析失败';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  });

  return router;
}
