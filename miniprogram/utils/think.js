/**
 * 解析 <think>...</think> 块，与 H5 一致。返回正文（去掉 think）和 think 块列表。
 */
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
  return segments.filter(function (s) { return s.type === 'think' || (s.content && s.content.trim()); });
}

/** 仅去掉 think，返回用于展示的正文 */
function stripThink(text) {
  const segs = parseThinkSegments(text);
  return segs.filter(function (s) { return s.type === 'markdown'; }).map(function (s) { return s.content; }).join('').trim();
}

/** 返回 { bodyText, thinkBlocks } 供结果页使用 */
function getBodyAndThink(text) {
  const segs = parseThinkSegments(text);
  const bodyParts = [];
  const thinkBlocks = [];
  segs.forEach(function (s) {
    if (s.type === 'markdown') bodyParts.push(s.content);
    else thinkBlocks.push({ content: s.content.trim() });
  });
  return { bodyText: bodyParts.join('').trim(), thinkBlocks };
}

module.exports = {
  parseThinkSegments: parseThinkSegments,
  stripThink: stripThink,
  getBodyAndThink: getBodyAndThink,
};
