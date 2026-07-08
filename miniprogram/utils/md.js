/**
 * 简单 Markdown 转 HTML，供 rich-text 渲染。支持：标题、粗体、斜体、列表、引用、换行。
 */
function escapeHtml(s) {
  if (typeof s !== 'string') return '';
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function mdToHtml(md) {
  if (!md || typeof md !== 'string') return '';
  var html = [];
  var lines = md.split(/\n/);
  var inList = false;
  var inBlockquote = false;
  var i = 0;
  while (i < lines.length) {
    var line = lines[i];
    var trimmed = line.trim();
    if (!trimmed) {
      if (inList) { html.push('</ul>'); inList = false; }
      if (inBlockquote) { html.push('</blockquote>'); inBlockquote = false; }
      html.push('<br/>');
      i++;
      continue;
    }
    if (/^#{1,3}\s/.test(trimmed)) {
      if (inList) { html.push('</ul>'); inList = false; }
      if (inBlockquote) { html.push('</blockquote>'); inBlockquote = false; }
      var level = (trimmed.match(/^(#{1,3})/) || [])[1].length;
      var title = trimmed.replace(/^#+\s*/, '');
      html.push('<h' + level + ' class="md-h' + level + '">' + escapeHtml(title) + '</h' + level + '>');
      i++;
      continue;
    }
    if (/^>\s*/.test(trimmed)) {
      if (inList) { html.push('</ul>'); inList = false; }
      if (!inBlockquote) { html.push('<blockquote class="md-blockquote">'); inBlockquote = true; }
      html.push(inlineMd(trimmed.replace(/^>\s*/, '')) + '<br/>');
      i++;
      continue;
    }
    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      if (inBlockquote) { html.push('</blockquote>'); inBlockquote = false; }
      if (!inList) { html.push('<ul class="md-ul">'); inList = true; }
      var bullet = trimmed.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '');
      html.push('<li class="md-li">' + inlineMd(bullet) + '</li>');
      i++;
      continue;
    }
    if (inList) { html.push('</ul>'); inList = false; }
    if (inBlockquote) { html.push('</blockquote>'); inBlockquote = false; }
    html.push('<p class="md-p">' + inlineMd(trimmed) + '</p>');
    i++;
  }
  if (inList) html.push('</ul>');
  if (inBlockquote) html.push('</blockquote>');
  return html.join('');
}

function inlineMd(s) {
  if (!s) return '';
  var out = escapeHtml(s);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/`([^`]+)`/g, '<code class="md-code">$1</code>');
  out = out.replace(/\n/g, '<br/>');
  return out;
}

module.exports = {
  mdToHtml: mdToHtml,
};
