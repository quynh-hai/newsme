const ENTITY_MAP: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  acirc: 'â', ecirc: 'ê', ocirc: 'ô',
  agrave: 'à', aacute: 'á', atilde: 'ã', aring: 'å',
  egrave: 'è', eacute: 'é',
  igrave: 'ì', iacute: 'í',
  ograve: 'ò', oacute: 'ó', otilde: 'õ',
  ugrave: 'ù', uacute: 'ú',
  yacute: 'ý',
  Acirc: 'Â', Ecirc: 'Ê', Ocirc: 'Ô',
  Agrave: 'À', Aacute: 'Á', Atilde: 'Ã',
  Egrave: 'È', Eacute: 'É',
  Igrave: 'Ì', Iacute: 'Í',
  Ograve: 'Ò', Oacute: 'Ó', Otilde: 'Õ',
  Ugrave: 'Ù', Uacute: 'Ú',
  Yacute: 'Ý',
  hellip: '…', ndash: '–', mdash: '—',
  ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  ccedil: 'ç', Ccedil: 'Ç',
};

export function decodeHtmlEntities(str: string): string {
  if (!str) return '';

  // 1. Dùng DOMParser chuẩn của trình duyệt giải mã toàn bộ entity HTML5
  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(str, 'text/html');
      let decoded = doc.documentElement.textContent || str;
      // Xử lý trường hợp double encoding (vd: &amp;aacute;)
      if (decoded.includes('&') && (decoded.includes('&#') || decoded.includes('&amp;') || decoded.includes('&acirc;') || decoded.includes('&ecirc;'))) {
        const doc2 = new DOMParser().parseFromString(decoded, 'text/html');
        decoded = doc2.documentElement.textContent || decoded;
      }
      return decoded;
    } catch {
      // Fallback nếu DOMParser gặp lỗi
    }
  }

  // 2. Fallback regex nếu môi trường không có DOMParser
  return str
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&([a-zA-Z]+);/g, (match, entity) => ENTITY_MAP[entity] || match);
}

export function cleanHtmlText(html: string): string {
  if (!html) return '';
  // Xóa các thẻ HTML
  const withoutTags = html.replace(/<[^>]*>?/gm, ' ');
  // Giải mã toàn bộ HTML entities tiếng Việt
  const decoded = decodeHtmlEntities(withoutTags);
  // Xóa khoảng trắng thừa
  return decoded.replace(/\s+/g, ' ').trim();
}

export function timeAgo(date: Date | string | number): string {
  const now = new Date();
  const past = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

  if (isNaN(diffInSeconds) || diffInSeconds < 0) return 'Vừa xong';
  if (diffInSeconds < 60) return `${diffInSeconds}s trước`;
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m trước`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h trước`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} ngày trước`;
  
  return past.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}
