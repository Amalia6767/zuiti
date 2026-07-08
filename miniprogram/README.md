# 嘴替 ZuiTi - 微信小程序版

听懂言外之意·回得恰到好处

## 三步走流程

1. **预设**：首次进入选择默认人设（职场萌新 / 资深专家 / 摸鱼老油条 / 阴阳怪气）
2. **识别与确认**：首页粘贴或上传截图 OCR → 语境确认页调整回话姿态 → 生成
3. **结果与微调**：展示 3 条策略回复，可复制；点击人设标签可返回重新调整

## 预览方式

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开 `miniprogram` 目录
3. 勾选「不校验合法域名」（本地开发）
4. 修改 `config.js` 的 `API_BASE`：本机 `http://localhost:3001/api`，真机用局域网 IP
5. 启动后端：`npm run dev`

## 后端接口

- `/api/ocr` - 截图 OCR 识别
- `/api/analyze/sync`、`/api/suggest/sync` - 意图解码与回复建议
