# 嘴替 ZuiTi

**听懂言外之意 · 回得恰到好处**

职场智能沟通辅助工具 —— 解决职场人的「沟通失语症」和「情绪内耗」。粘贴（或截图 OCR）领导发来的消息，AI 帮你解码潜台词，并按你选的人设生成三档策略回复。

> ZuiTi ("mouthpiece") is an LLM-powered workplace communication assistant: it decodes the subtext of your boss's messages and drafts persona-aware replies. Available as a web app (React) and a WeChat Mini Program.

![嘴替 ZuiTi 首页 — Deep Glass 暗黑玻璃界面](docs/screenshot-home.png)

## 核心功能

- **📸 语境瞬时提取**：上传微信/钉钉聊天截图，Tesseract OCR 秒级识别文字
- **🔍 意图解码引擎**：分析情绪温差、表面意思、潜台词、权力位差、危险指数（⚠️ 1～5 星）
- **🎭 动态人设引擎**：职场萌新 / 资深专家 / 摸鱼老油条 / 阴阳怪气 / 自定义
- **💬 三档策略回复**：A 安全得体版 / B 进取亮点版 / C 高情商太极版，每条附策略解析
- **⚡ 流式输出**：SSE 流式返回，支持展示模型 `<think>` 思考过程（可折叠）

## 技术栈

| 层 | 技术 |
|----|------|
| H5 前端 | React 18 + Vite + Tailwind CSS（Deep Glass 暗黑玻璃设计语言） |
| 小程序 | 微信小程序原生（`miniprogram/`） |
| 后端 | Express + OpenAI SDK（兼容 OpenAI / DeepSeek / NVIDIA NIM 等任意 OpenAI-compatible API） |
| OCR | Tesseract.js（中英混合识别，纯本地推理） |

## 快速开始

需要 Node.js 18+ 和一个大模型 API Key（OpenAI 或任意兼容服务）。

```bash
npm install
cp .env.example .env
# 编辑 .env：填入 OPENAI_API_KEY / OPENAI_BASE_URL / OPENAI_MODEL
npm run dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:3001（健康检查 `/api/health`）

### API 接口

| 接口 | 说明 |
|------|------|
| `POST /api/analyze` | 意图解码（SSE 流式）；`/api/analyze/sync` 为同步版 |
| `POST /api/suggest` | 生成三档策略回复（SSE 流式）；`/api/suggest/sync` 为同步版 |
| `POST /api/ocr` | 截图 OCR（multipart，≤5MB，内存处理不落盘） |

## 微信小程序

小程序版位于 `miniprogram/`，三步走流程：预设人设 → 截图识别与语境确认 → 三档回复结果页。

1. 用[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)打开 `miniprogram/` 目录（填入你自己的 AppID）
2. 本地开发勾选「不校验合法域名」
3. 修改 `miniprogram/config.js` 的 `API_BASE`（真机调试用电脑局域网 IP）
4. 启动后端 `npm run dev`

详见 [miniprogram/README.md](miniprogram/README.md)。

## 项目结构

```
├── src/                  # H5 前端（React + Vite）
├── server/               # Express 后端
│   └── routes/           # analyze / suggest / ocr 三个路由
├── miniprogram/          # 微信小程序原生版
│   ├── pages/            # onboarding / index / context / result
│   └── utils/            # 人设映射、markdown 渲染、think 块解析
└── scripts/              # API 连通性测试脚本
```

## 数据隐私

**无痕模式**：截图和聊天文本仅在内存中处理，处理完即销毁——不落库、不写盘，服务端日志也不记录消息内容。

## 部署提示

当前后端按本地/演示场景配置。公网部署前建议：

- 将 `cors()` 收紧为你的前端域名白名单
- 给 `/api/*` 增加限流（如 `express-rate-limit`），避免 API Key 被刷
- API Key 永远只放服务端 `.env`，前端/小程序不接触 Key

## 免责声明

AI 生成的分析与回复仅供参考，不构成任何职场决策建议。「阴阳怪气」等人设请自行斟酌使用场景与后果。🙂

## License

[MIT](LICENSE) © 斗转Xingyi
