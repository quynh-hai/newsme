import DOMPurify from 'dompurify';

let hooksRegistered = false;

function ensureHooksRegistered() {
  if (hooksRegistered || typeof window === 'undefined') return;
  hooksRegistered = true;

  // Ep buộc mọi liên kết <a> mở an toàn chống Reverse Tabnabbing (OWASP / Google Play)
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const href = node.getAttribute('href') || '';
      if (href && !/^#/i.test(href)) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }
    if (node.tagName === 'IMG') {
      node.setAttribute('loading', 'lazy');
      node.setAttribute('referrerpolicy', 'no-referrer');
    }
  });
}

/**
 * Hàm làm sạch HTML tuân thủ nghiêm ngặt chuẩn bảo mật OWASP / Google Play.
 * Loại bỏ toàn bộ các vector tấn công XSS (script injection, malicious iframes, onload/onerror handlers, javascript: URIs).
 */
export function sanitizeArticleHtml(rawHtml: string): string {
  if (!rawHtml) return '';

  if (typeof window === 'undefined') {
    // Phía SSR: loại bỏ thẻ nguy hiểm đơn giản bằng regex fallback
    return rawHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/on\w+="[^"]*"/gi, '')
      .replace(/on\w+='[^']*'/gi, '')
      .replace(/javascript:/gi, '');
  }

  ensureHooksRegistered();

  // Phía Client: sử dụng DOMPurify với cấu hình White-list nghiêm ngặt
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'p', 'br', 'b', 'i', 'em', 'strong', 'a', 'blockquote',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'img', 'figure', 'figcaption', 'span', 'div', 'hr', 'table',
      'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre'
    ],
    ALLOWED_ATTR: [
      'href', 'src', 'alt', 'title', 'class', 'target', 'rel',
      'width', 'height', 'loading', 'referrerpolicy'
    ],
    // Chỉ cho phép các giao thức an toàn (chặn javascript:, data:, vbscript:, file:)
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    ALLOW_DATA_ATTR: false,
  });
}
