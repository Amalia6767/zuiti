import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import { analyzeRouter } from './routes/analyze.js';
import { suggestRouter } from './routes/suggest.js';
import { ocrRouter } from './routes/ocr.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
// 只记录方法与路径，不记录消息内容（无痕模式：用户文本不进日志）
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] >>> ${req.method} ${req.url}`);
  next();
});
app.use(express.json());

// 使用 Node 18+ 原生 fetch（undici），避免 node-fetch 导致的 ECONNRESET/socket hang up
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || undefined,
      fetch: typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined,
    })
  : null;

app.use('/api/analyze', analyzeRouter(openai));
app.use('/api/suggest', suggestRouter(openai));
app.use('/api/ocr', ocrRouter());

app.get('/api/health', (_, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`服务已启动: http://localhost:${PORT}`);
});
