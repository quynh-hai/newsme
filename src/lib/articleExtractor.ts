import { Readability } from '@mozilla/readability';
import { decodeHtmlEntities } from './utils';
import { fetchWithProxyFallback } from './proxy';

/**
 * Tải HTML của trang báo gốc qua CORS Proxy
 */
export function fetchArticleHtml(articleUrl: string): Promise<string> {
  return fetchWithProxyFallback(articleUrl, {
    accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    timeoutMs: 8000,
    validate: (text) => text.length > 500,
  });
}

/**
 * Đếm số từ (tiếng Việt / tiếng Anh)
 */
export function countWords(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Lọc sạch các đoạn rác phổ biến trong bài báo tiếng Việt
 */
function isNoiseParagraph(text: string): boolean {
  const lower = text.toLowerCase().trim();
  if (lower.length < 25) return true;

  const noisePatterns = [
    /^ảnh:/i,
    /^video:/i,
    /^nguồn:/i,
    /^theo /i,
    /^xem thêm/i,
    /^tin liên quan/i,
    /^đọc thêm/i,
    /^bình luận/i,
    /^chia sẻ bài viết/i,
    /^từ khóa:/i,
    /^tags:/i,
    /^chủ đề:/i,
    /bản quyền thuộc về/i,
    /mọi hình thức sao chép/i,
    /liên hệ quảng cáo/i,
  ];

  return noisePatterns.some((pattern) => pattern.test(lower));
}

/**
 * Thuật toán tổng hợp tóm tắt chất lượng cao khoảng 400 - 550 từ
 */
export function generate500WordSummary(
  paragraphs: string[],
  initialSapo: string = ''
): { summary500: string; wordCount: number } {
  // Lọc sạch các đoạn rác
  const cleanParagraphs = paragraphs
    .map((p) => decodeHtmlEntities(p.trim()))
    .filter((p) => p.length > 20 && !isNoiseParagraph(p));

  const totalWords = countWords(cleanParagraphs.join(' '));

  // Nếu bài viết gốc vốn ngắn (dưới 450 từ), giữ nguyên cấu trúc
  if (totalWords <= 450) {
    return {
      summary500: cleanParagraphs.join('\n\n'),
      wordCount: totalWords,
    };
  }

  // Nếu bài viết dài hơn 450 từ, thuật toán tính điểm chọn các đoạn trọng tâm
  // Đoạn mở đầu (Lead/Sapo) luôn được giữ lại
  const selected: string[] = [];
  let accumulatedWords = 0;

  if (initialSapo && initialSapo.trim().length > 30) {
    const cleanSapo = decodeHtmlEntities(initialSapo.trim());
    selected.push(cleanSapo);
    accumulatedWords += countWords(cleanSapo);
  } else if (cleanParagraphs.length > 0) {
    selected.push(cleanParagraphs[0]);
    accumulatedWords += countWords(cleanParagraphs[0]);
  }

  // Đánh giá điểm từng đoạn văn còn lại
  const candidates = cleanParagraphs.slice(selected.length > 0 ? 1 : 0);
  const scored = candidates.map((para, index) => {
    let score = 0;
    const len = countWords(para);

    // Ưu tiên đoạn có độ dài vừa vặn (40 - 120 từ)
    if (len >= 35 && len <= 120) score += 3;

    // Vị trí: Ưu tiên các đoạn đầu và đoạn kết
    if (index < 3) score += 4;
    if (index === candidates.length - 1) score += 3;

    // Yếu tố thông tin: Chứa số liệu, phần trăm, tiền tệ (tỷ, triệu, USD, đồng, %)
    if (/\d+([.,]\d+)?\s*(%|tỷ|triệu|nghìn|đô|usd|đồng|km|m|ha)/i.test(para)) {
      score += 5;
    }

    // Yếu tố trích dẫn / phát biểu (ngoặc kép hoặc cho biết, nhấn mạnh)
    if (/[“"][^”"]+[”"]|cho biết|khẳng định|nhấn mạnh|nêu rõ/i.test(para)) {
      score += 3;
    }

    // Yếu tố nguyên nhân / kết quả / giải pháp
    if (/nguyên nhân|kết quả|dự kiến|quyết định|biện pháp|kế hoạch|thời gian tới/i.test(para)) {
      score += 2;
    }

    return { para, score, len, origIndex: index };
  });

  // Sắp xếp theo điểm số giảm dần
  scored.sort((a, b) => b.score - a.score);

  // Chọn các đoạn có điểm cao nhất sao cho tổng từ tiệm cận 400 - 550 từ
  const pickedParagraphs: { para: string; origIndex: number }[] = [];
  for (const item of scored) {
    if (accumulatedWords + item.len <= 520) {
      pickedParagraphs.push({ para: item.para, origIndex: item.origIndex });
      accumulatedWords += item.len;
    }
    if (accumulatedWords >= 400) break;
  }

  // Sắp xếp lại theo thứ tự ban đầu để mạch văn logic, tự nhiên
  pickedParagraphs.sort((a, b) => a.origIndex - b.origIndex);

  for (const item of pickedParagraphs) {
    selected.push(item.para);
  }

  return {
    summary500: selected.join('\n\n'),
    wordCount: accumulatedWords,
  };
}

export interface ExtractedArticleResult {
  title: string;
  sapo: string;
  summary500: string;
  contentHtml: string;
  textContent: string;
  wordCount: number;
}

/**
 * Trích xuất toàn bộ bài viết và tạo bản tóm tắt ~500 từ
 */
export async function extractAndSummarizeArticle(
  articleUrl: string,
  fallbackTitle: string = '',
  fallbackSummary: string = ''
): Promise<ExtractedArticleResult> {
  const html = await fetchArticleHtml(articleUrl);

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    throw new Error('Chỉ hỗ trợ trích xuất trên môi trường trình duyệt');
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');

  // Thử dùng thư viện Readability trước
  let parsedArticle: any = null;
  try {
    const reader = new Readability(doc);
    parsedArticle = reader.parse();
  } catch (e) {
    console.warn('Readability parse error:', e);
  }

  let finalTitle = parsedArticle?.title || fallbackTitle;
  let contentHtml = parsedArticle?.content || '';
  let textContent = parsedArticle?.textContent || '';
  let sapo = parsedArticle?.excerpt || fallbackSummary || '';

  // Thu thập các đoạn văn bản (paragraphs)
  let rawParagraphs: string[] = [];

  if (parsedArticle && parsedArticle.content) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = parsedArticle.content;
    const pElements = tempDiv.querySelectorAll('p');
    if (pElements.length > 0) {
      rawParagraphs = Array.from(pElements).map((p) => p.textContent || '');
    }
  }

  // Nếu Readability không lấy được đoạn văn hoặc quá ít, dùng bộ trích xuất dự phòng cho báo VN
  if (rawParagraphs.length < 2) {
    const fallbackSelectors = [
      'article',
      '.fck_detail',
      '.detail-content',
      '.content-detail',
      '.article-content',
      '.post-content',
      '.entry-content',
      '#main-detail-body',
      '.detail__content',
      '.cms-body',
    ];

    let mainContainer: Element | null = null;
    for (const sel of fallbackSelectors) {
      const el = doc.querySelector(sel);
      if (el && (el.textContent || '').length > 300) {
        mainContainer = el;
        break;
      }
    }

    if (mainContainer) {
      contentHtml = mainContainer.innerHTML;
      textContent = mainContainer.textContent || '';
      const pElements = mainContainer.querySelectorAll('p');
      rawParagraphs = Array.from(pElements).map((p) => p.textContent || '');
    } else {
      // Quét toàn bộ thẻ <p> trong trang
      const allPs = doc.querySelectorAll('p');
      rawParagraphs = Array.from(allPs)
        .map((p) => p.textContent || '')
        .filter((t) => t.trim().length > 35);
      textContent = rawParagraphs.join('\n\n');
      contentHtml = rawParagraphs.map((p) => `<p>${p}</p>`).join('');
    }
  }

  // Tạo tóm tắt ~500 từ
  const { summary500, wordCount } = generate500WordSummary(rawParagraphs, sapo);

  return {
    title: decodeHtmlEntities(finalTitle),
    sapo: decodeHtmlEntities(sapo),
    summary500,
    contentHtml,
    textContent,
    wordCount: countWords(textContent),
  };
}
