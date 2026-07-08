#!/usr/bin/env bash
# 测试 NVIDIA Chat Completions API（与后端调用方式一致）
set -e
cd "$(dirname "$0")/.."
source .env 2>/dev/null || true
if [ -z "$OPENAI_API_KEY" ]; then
  echo "请在项目根目录 .env 中配置 OPENAI_API_KEY"
  exit 1
fi
echo "请求 NVIDIA API: $OPENAI_BASE_URL/chat/completions"
echo "模型: ${OPENAI_MODEL:-deepseek-ai/deepseek-v3.2}"
echo "---"
curl -sS -X POST "${OPENAI_BASE_URL:-https://integrate.api.nvidia.com/v1}/chat/completions" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"${OPENAI_MODEL:-deepseek-ai/deepseek-v3.2}"'",
    "messages": [{"role": "user", "content": "只说一句话：你好"}],
    "max_tokens": 50,
    "temperature": 0.4
  }' | head -c 800
echo ""
echo "--- done"
