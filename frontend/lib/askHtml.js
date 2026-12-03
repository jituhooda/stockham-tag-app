const ALLOWED = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'a', 'code', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span', 'hr', 'blockquote', 'small', 'sub', 'sup', 'img']);
const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'form', 'input', 'button', 'textarea', 'select', 'svg', 'math', 'video', 'audio']);

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function cleanNode(node, doc) {
  Array.from(node.childNodes).forEach((child) => {
    if (child.nodeType === 3) return;
    if (child.nodeType !== 1) { child.remove(); return; }
    const tag = child.tagName.toLowerCase();
    if (DROP.has(tag)) { child.remove(); return; }
    cleanNode(child, doc);
    if (!ALLOWED.has(tag)) {
      while (child.firstChild) node.insertBefore(child.firstChild, child);
      child.remove();
      return;
    }
    Array.from(child.attributes).forEach((a) => {
      if (tag === 'a' && a.name === 'data-href') return;
      if (tag === 'img' && (a.name === 'data-src' || a.name === 'data-alt')) return;
      child.removeAttribute(a.name);
    });
  });
}

function sanitize(html) {
  if (typeof DOMParser === 'undefined') return escapeHtml(html);
  const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  // keep hrefs on links (http/https/mailto only)
  doc.body.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href') || '';
    a.setAttribute('data-href', /^(https?:|mailto:)/i.test(href.trim()) ? href.trim() : '');
  });
  // images: https or inline base64 images only
  doc.body.querySelectorAll('img').forEach((img) => {
    const src = (img.getAttribute('src') || '').trim();
    const ok = /^https:\/\//i.test(src) || /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]+$/i.test(src);
    img.setAttribute('data-src', ok ? src : '');
    img.setAttribute('data-alt', img.getAttribute('alt') || 'Chart');
  });
  cleanNode(doc.body, doc);
  doc.body.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('data-href');
    a.removeAttribute('data-href');
    if (href) {
      a.setAttribute('href', href);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });
  doc.body.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('data-src');
    const alt = img.getAttribute('data-alt') || 'Chart';
    img.removeAttribute('data-src');
    img.removeAttribute('data-alt');
    if (!src) { img.remove(); return; }
    img.setAttribute('src', src);
    img.setAttribute('alt', alt);
    img.setAttribute('loading', 'lazy');
    img.setAttribute('referrerpolicy', 'no-referrer');
    if (!img.closest('a')) {
      const wrap = doc.createElement('a');
      wrap.setAttribute('target', '_blank');
      wrap.setAttribute('rel', 'noopener noreferrer');
      if (/^https:/i.test(src)) wrap.setAttribute('href', src);
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);
    }
  });
  return doc.body.innerHTML;
}

function inline(s) {
  let out = escapeHtml(s);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)/g, '<img src="$2" alt="$1">');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  out = out.replace(/(^|[\s(])(https?:\/\/[^\s<>"')]+)/g, (m, pre, url) => {
    const trail = (url.match(/[.,;:!?]+$/) || [''])[0];
    const u = trail ? url.slice(0, -trail.length) : url;
    const isImg = /^https:\/\//i.test(u) && /quickchart\.io\/chart|chart\.googleapis\.com|\.(png|jpe?g|gif|webp|svg)(\?|#|$)/i.test(u);
    return pre + (isImg ? '<img src="' + u + '" alt="Chart">' : '<a href="' + u + '">' + u + '</a>') + trail;
  });
  return out;
}

const isSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l || '') && (l || '').includes('-');
const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

function markdownToHtml(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    if (line.includes('|') && isSep(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) { rows.push(cells(lines[i])); i += 1; }
      out.push('<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
      continue;
    }
    if (/^\s*[-*\u2022]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*\u2022]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*\u2022]\s+/, '')); i += 1; }
      out.push('<ul>' + items.map((t) => '<li>' + inline(t) + '</li>').join('') + '</ul>');
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i += 1; }
      out.push('<ol>' + items.map((t) => '<li>' + inline(t) + '</li>').join('') + '</ol>');
      continue;
    }
    const h = line.match(/^\s*#{1,4}\s+(.*)$/);
    if (h) { out.push('<h4>' + inline(h[1]) + '</h4>'); i += 1; continue; }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^\s*([-*\u2022]|\d+[.)])\s+/.test(lines[i]) && !/^\s*#{1,4}\s+/.test(lines[i]) && !(lines[i].includes('|') && isSep(lines[i + 1]))) {
      para.push(inline(lines[i]));
      i += 1;
    }
    out.push('<p>' + para.join('<br>') + '</p>');
  }
  return out.join('');
}

export function toSafeHtml(raw) {
  let text = typeof raw === 'string' ? raw : String(raw == null ? '' : raw);
  const fence = text.match(/^\s*```(?:html)?\s*\n([\s\S]*?)\n?```\s*$/i);
  if (fence) text = fence[1];
  const looksHtml = /<\/?(p|br|b|strong|i|em|ul|ol|li|table|thead|tbody|tr|th|td|a|h[1-6]|div|span|code|pre|img)(\s[^>]*)?\/?>/i.test(text);
  return sanitize(looksHtml ? text : markdownToHtml(text));
}
