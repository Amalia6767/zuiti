import { useState, useCallback, useRef } from 'react';
import ReactMarkdown from 'react-markdown';

const PERSONA_OPTIONS = [
  { value: 'novice', label: '🌱 职场萌新', desc: '谦逊、好学、多用请教、感谢指点' },
  { value: 'expert', label: '⚡ 资深专家', desc: '干练、自信、结果导向、复盘、ROI' },
  { value: 'veteran', label: '🛡️ 摸鱼老油条', desc: '圆滑、太极、收到、明白、再看看' },
  { value: 'aggressive', label: '⚔️ 阴阳怪气', desc: '防御、暗讽、回怼不合理需求' },
  { value: 'custom', label: '✏️ 自定义人设', desc: '按你的身份描述' },
];

const STYLE_OPTIONS = [
  { value: 'formal', label: '正式得体', desc: '用词规范，适合正式汇报' },
  { value: 'humble', label: '谦逊尊重', desc: '委婉、尊重上级' },
  { value: 'concise', label: '简洁直接', desc: '少客套，快速响应' },
  { value: 'warm', label: '温和礼貌', desc: '亲和又不失尊重' },
  { value: 'custom', label: '自定义', desc: '按你的习惯描述' },
];

const API_BASE = '/api';
const STREAM_TIMEOUT_MS = 90 * 1000;

/** 解析内容中的 <think>...</think> 块，返回片段列表。已闭合的 think 默认收起，未闭合的（流式）展开 */
function parseThinkSegments(text) {
  if (!text || typeof text !== 'string') return [{ type: 'markdown', content: text }];
  const segments = [];
  const openTag = '<think>';
  const closeTag = '</think>';
  let rest = text;
  while (rest.length > 0) {
    const i = rest.toLowerCase().indexOf(openTag.toLowerCase());
    if (i === -1) {
      if (rest.trim()) segments.push({ type: 'markdown', content: rest });
      break;
    }
    if (i > 0) segments.push({ type: 'markdown', content: rest.slice(0, i) });
    const afterOpen = rest.slice(i + openTag.length);
    const j = afterOpen.toLowerCase().indexOf(closeTag.toLowerCase());
    if (j === -1) {
      segments.push({ type: 'think', content: afterOpen, closed: false });
      break;
    }
    segments.push({ type: 'think', content: afterOpen.slice(0, j), closed: true });
    rest = afterOpen.slice(j + closeTag.length);
  }
  return segments.filter((s) => s.type === 'think' || (s.content && s.content.trim()));
}

function ContentWithThink({ text, className = '' }) {
  const segments = parseThinkSegments(text);
  return (
    <div className={className}>
      {segments.map((seg, idx) =>
        seg.type === 'markdown' ? (
          <ReactMarkdown key={idx}>{seg.content}</ReactMarkdown>
        ) : (
          <details
            key={idx}
            open={!seg.closed}
            className="mt-2 rounded-lg border border-glass-border bg-glass-bg/50 overflow-hidden [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="cursor-pointer py-2 px-3 text-slate-500 text-sm select-none list-none flex items-center gap-2">
              <span className="text-slate-600">{seg.closed ? '▸' : '▾'}</span>
              <span>思考过程</span>
              {seg.closed ? <span className="text-slate-600 text-xs">(点击展开)</span> : <span className="text-slate-600 text-xs">(生成中…)</span>}
            </summary>
            <div className="px-3 pb-3 pt-0 text-slate-500 text-sm leading-relaxed whitespace-pre-wrap border-t border-glass-border">
              {seg.content.trim()}
            </div>
          </details>
        )
      )}
    </div>
  );
}

export default function App() {
  const [message, setMessage] = useState('');
  const [analysis, setAnalysis] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [persona, setPersona] = useState(() => localStorage.getItem('replyPersona') || 'novice');
  const [personaCustom, setPersonaCustom] = useState(() => localStorage.getItem('replyPersonaCustom') || '');
  const [style, setStyle] = useState(() => localStorage.getItem('replyStyle') || 'formal');
  const [styleCustom, setStyleCustom] = useState(() => localStorage.getItem('replyStyleCustom') || '');
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(null);

  const savePersona = useCallback((p, c) => {
    setPersona(p);
    setPersonaCustom(c ?? personaCustom);
    if (p !== 'custom') localStorage.setItem('replyPersona', p);
    if (c != null) localStorage.setItem('replyPersonaCustom', c);
  }, [personaCustom]);

  const saveStyle = useCallback((s, c) => {
    setStyle(s);
    setStyleCustom(c ?? styleCustom);
    if (s !== 'custom') localStorage.setItem('replyStyle', s);
    if (c != null) localStorage.setItem('replyStyleCustom', c);
  }, [styleCustom]);

  const personaText = persona === 'custom' ? personaCustom : PERSONA_OPTIONS.find((o) => o.value === persona)?.label ?? persona;

  const streamFetch = async (url, body, onChunk, onDone, onError) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);
    const finish = (fn) => {
      clearTimeout(timeoutId);
      try { fn(); } catch (e) { onError(e?.message || '未知错误'); }
    };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        finish(() => {});
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `请求失败 ${res.status}`);
      }
      const reader = res.body.getReader();
      controller.signal.addEventListener('abort', () => reader.cancel(), { once: true });
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.error) { finish(() => onError(data.error)); return; }
              if (data.content) onChunk(data.content);
              if (data.done) { finish(onDone); return; }
            } catch (_) {}
          }
        }
      }
      finish(onDone);
    } catch (e) {
      clearTimeout(timeoutId);
      if (e?.name === 'AbortError') onError('请求超时，请稍后重试');
      else onError(e?.message || '网络或服务异常');
    }
  };

  const handleAnalyze = async () => {
    if (!message.trim()) { setError('请先输入或上传对方发来的消息'); return; }
    setError('');
    setLoading('analyze');
    setAnalysis('');
    try {
      await streamFetch(
        `${API_BASE}/analyze`,
        { message: message.trim(), persona: personaText || undefined },
        (chunk) => setAnalysis((prev) => prev + chunk),
        () => setLoading(''),
        (err) => { setError(err); setLoading(''); }
      );
    } catch (e) { setError(e?.message || '网络或服务异常'); setLoading(''); }
  };

  const handleSuggest = async () => {
    if (!message.trim()) { setError('请先输入或上传对方发来的消息'); return; }
    setError('');
    setLoading('suggest');
    setSuggestions('');
    try {
      await streamFetch(
        `${API_BASE}/suggest`,
        { message: message.trim(), analysis: analysis || undefined, persona: personaText || undefined, style, styleCustom: style === 'custom' ? styleCustom : undefined },
        (chunk) => setSuggestions((prev) => prev + chunk),
        () => setLoading(''),
        (err) => { setError(err); setLoading(''); }
      );
    } catch (e) { setError(e?.message || '网络或服务异常'); setLoading(''); }
  };

  const ocrInputRef = useRef(null);

  const onOcrUpload = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const formData = new FormData();
    formData.append('image', file);
    setLoading('ocr');
    setError('');
    try {
      const res = await fetch(`${API_BASE}/ocr`, { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && data.text) setMessage(data.text);
      else setError(data.error || 'OCR 识别失败');
    } catch (err) { setError(err?.message || '识别失败'); }
    finally { setLoading(''); }
    e.target.value = '';
  };

  const copyText = (text, section) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => { setCopied(section); setTimeout(() => setCopied(null), 1500); });
  };

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100">嘴替 ZuiTi</h1>
          <p className="mt-1 text-slate-500 text-sm sm:text-base">听懂言外之意 · 回得恰到好处</p>
        </header>

        <section className="glass-card rounded-xl p-5 sm:p-6 mb-6">
          <label className="block text-sm font-medium text-slate-400 mb-2">对方发来的消息</label>
          <textarea className="input-field min-h-[120px] resize-y" placeholder="粘贴聊天内容，或上传截图识别…" value={message} onChange={(e) => setMessage(e.target.value)} disabled={!!loading} />
          <div className="mt-2 flex items-center gap-2">
            <input ref={ocrInputRef} type="file" accept="image/*" className="hidden" onChange={onOcrUpload} />
            <button type="button" className="btn-secondary text-sm px-3 py-1.5" onClick={() => ocrInputRef.current?.click()} disabled={!!loading}>
              {loading === 'ocr' ? '识别中…' : '📸 上传截图'}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-primary disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleAnalyze} disabled={!!loading}>
              {loading === 'analyze' ? '解码中…' : '深度解码'}
            </button>
            <button type="button" className="btn-secondary disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleSuggest} disabled={!!loading}>
              {loading === 'suggest' ? '生成中…' : '生成神回复'}
            </button>
          </div>
        </section>

        <section className="glass-card rounded-xl p-5 sm:p-6 mb-6">
          <h2 className="text-sm font-medium text-slate-400 mb-3">动态人设</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {PERSONA_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" onClick={() => savePersona(opt.value)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${persona === opt.value ? 'bg-electric-500 text-white' : 'bg-glass-bg border border-glass-border text-slate-400 hover:text-slate-300'}`}>
                {opt.label}
              </button>
            ))}
          </div>
          {persona === 'custom' && (
            <input type="text" className="input-field text-sm" placeholder="例如：性格火爆的设计总监" value={personaCustom} onChange={(e) => { setPersonaCustom(e.target.value); localStorage.setItem('replyPersonaCustom', e.target.value); }} />
          )}
          {persona !== 'custom' && <p className="text-slate-500 text-xs mt-1">{PERSONA_OPTIONS.find((o) => o.value === persona)?.desc}</p>}
        </section>

        <section className="glass-card rounded-xl p-5 sm:p-6 mb-6">
          <h2 className="text-sm font-medium text-slate-400 mb-3">回复风格</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {STYLE_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" onClick={() => saveStyle(opt.value)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${style === opt.value ? 'bg-electric-500 text-white' : 'bg-glass-bg border border-glass-border text-slate-400 hover:text-slate-300'}`}>
                {opt.label}
              </button>
            ))}
          </div>
          {style === 'custom' && (
            <input type="text" className="input-field text-sm" placeholder="例如：我习惯用「好的 X 总」「收到，马上办」" value={styleCustom} onChange={(e) => { setStyleCustom(e.target.value); localStorage.setItem('replyStyleCustom', e.target.value); }} />
          )}
          {style !== 'custom' && <p className="text-slate-500 text-xs mt-1">{STYLE_OPTIONS.find((o) => o.value === style)?.desc}</p>}
        </section>

        {error && <div className="mb-6 py-3 px-4 rounded-lg bg-signal/10 border border-signal/30 text-signal text-sm">{error}</div>}

        {analysis && (
          <section className="glass-card rounded-xl p-5 sm:p-6 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-medium text-slate-400">意图解码</h2>
              <button type="button" className="text-xs text-electric-400 hover:text-electric-300" onClick={() => copyText(analysis, 'analysis')}>{copied === 'analysis' ? '已复制' : '复制'}</button>
            </div>
            <div className="text-slate-300 text-sm leading-relaxed prose prose-sm prose-neutral max-w-none">
              <ContentWithThink text={analysis} />
            </div>
          </section>
        )}

        {suggestions && (
          <section className="glass-card rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-medium text-slate-400">策略回复</h2>
              <button type="button" className="text-xs text-electric-400 hover:text-electric-300" onClick={() => copyText(suggestions, 'suggestions')}>{copied === 'suggestions' ? '已复制' : '复制全部'}</button>
            </div>
            <div className="text-slate-300 text-sm leading-relaxed prose prose-sm prose-neutral max-w-none">
              <ContentWithThink text={suggestions} />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
