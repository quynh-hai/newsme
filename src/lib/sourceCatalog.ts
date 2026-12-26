import { LocalSource, AppLanguage, TopicItem } from '@/types';

export interface CatalogSourceItem {
  id: string;
  name: string;
  siteName: string;
  rssUrl: string;
  category: 'tin-tuc' | 'cong-nghe' | 'kinh-doanh' | 'giai-tri' | 'the-thao' | 'doi-song';
  region: 'domestic' | 'international';
  language: AppLanguage;
  description: string;
  badge?: string;
  tags: string[];
}

export const DEFAULT_TOPICS: TopicItem[] = [
  { id: 'all', label: 'Tất cả', icon: 'Sparkles', enabled: true, isCustom: false, sortOrder: 0 },
  { id: 'kinh-doanh', label: 'Tài chính & Đầu tư', icon: 'TrendingUp', enabled: true, isCustom: false, sortOrder: 1 },
  { id: 'cong-nghe', label: 'Công nghệ & AI', icon: 'Cpu', enabled: true, isCustom: false, sortOrder: 2 },
  { id: 'tin-tuc', label: 'Thời sự & Vĩ mô', icon: 'Newspaper', enabled: true, isCustom: false, sortOrder: 3 },
  { id: 'doi-song', label: 'Sức khỏe & Lối sống', icon: 'Compass', enabled: true, isCustom: false, sortOrder: 4 },
  { id: 'giai-tri', label: 'Văn hóa & Đọc sâu', icon: 'Film', enabled: true, isCustom: false, sortOrder: 5 },
  { id: 'the-thao', label: 'Thể thao & Năng lượng', icon: 'Trophy', enabled: true, isCustom: false, sortOrder: 6 },
];

export const SOURCE_CATALOG: CatalogSourceItem[] = [
  // ========================================================
  // 🇻🇳 NGUỒN TRONG NƯỚC (DOMESTIC - VIỆT NAM)
  // Tuyển chọn cho người trưởng thành (25+): Tài chính, Vĩ mô, Công nghệ, Sức khỏe
  // ========================================================
  {
    id: 'cafef-home',
    name: 'CafeF - Tài chính & Chứng khoán',
    siteName: 'CafeF',
    rssUrl: 'https://cafef.vn/home.rss',
    category: 'kinh-doanh',
    region: 'domestic',
    language: 'vi',
    description: 'Bản tin tài chính doanh nghiệp, bất động sản, thị trường chứng khoán',
    badge: 'Đầu tư',
    tags: ['cafef', 'chứng khoán', 'cổ phiếu', 'bất động sản', 'ngân hàng'],
  },
  {
    id: 'vneconomy-chungkhoan',
    name: 'VnEconomy - Kinh tế & Đầu tư',
    siteName: 'VnEconomy',
    rssUrl: 'https://vneconomy.vn/rss/chung-khoan.rss',
    category: 'kinh-doanh',
    region: 'domestic',
    language: 'vi',
    description: 'Tạp chí kinh tế hàng đầu với góc nhìn chuyên sâu về chính sách và thị trường',
    badge: 'Chuyên sâu',
    tags: ['kinh tế', 'vĩ mô', 'chính sách', 'đầu tư', 'vneconomy'],
  },
  {
    id: 'vnexpress-kinh-doanh',
    name: 'VnExpress - Kinh Doanh',
    siteName: 'VnExpress',
    rssUrl: 'https://vnexpress.net/rss/kinh-doanh.rss',
    category: 'kinh-doanh',
    region: 'domestic',
    language: 'vi',
    description: 'Tin tức dòng tiền, thị trường quốc tế, ngân hàng và doanh nghiệp',
    badge: 'Hàng đầu',
    tags: ['kinh doanh', 'tài chính', 'thị trường', 'doanh nghiệp'],
  },
  {
    id: 'genk-home',
    name: 'GenK - Công nghệ & Khởi nghiệp',
    siteName: 'GenK',
    rssUrl: 'https://genk.vn/rss/home.rss',
    category: 'cong-nghe',
    region: 'domestic',
    language: 'vi',
    description: 'Chuyên trang công nghệ, khoa học đời sống, startup và trí tuệ nhân tạo',
    badge: 'Công nghệ',
    tags: ['genk', 'ai', 'startup', 'khoa học', 'thiết bị'],
  },
  {
    id: 'vnexpress-so-hoa',
    name: 'VnExpress - Số Hóa & AI',
    siteName: 'VnExpress',
    rssUrl: 'https://vnexpress.net/rss/so-hoa.rss',
    category: 'cong-nghe',
    region: 'domestic',
    language: 'vi',
    description: 'Cập nhật xu hướng AI thế giới, smartphone, thiết bị số và an ninh mạng',
    badge: 'AI & Tech',
    tags: ['công nghệ', 'ai', 'smartphone', 'apple', 'google', 'số hóa'],
  },
  {
    id: 'tinhte-rss',
    name: 'Tinh Tế - Đánh giá Công nghệ',
    siteName: 'Tinh Tế',
    rssUrl: 'https://tinhte.vn/rss',
    category: 'cong-nghe',
    region: 'domestic',
    language: 'vi',
    description: 'Cộng đồng công nghệ, trải nghiệm thiết bị, xe điện thông minh và mẹo sống số',
    badge: 'Cộng đồng',
    tags: ['tinhte', 'review', 'trên tay', 'xe điện', 'gadgets'],
  },
  {
    id: 'tuoitre-tin-moi',
    name: 'Tuổi Trẻ - Tin mới nhất',
    siteName: 'Tuổi Trẻ',
    rssUrl: 'https://tuoitre.vn/rss/tin-moi-nhat.rss',
    category: 'tin-tuc',
    region: 'domestic',
    language: 'vi',
    description: 'Thời sự chuẩn xác, phản ánh dòng chảy kinh tế - xã hội và văn hóa',
    tags: ['thời sự', 'xã hội', 'tuổi trẻ', 'vĩ mô'],
  },
  {
    id: 'tuoitre-suc-khoe',
    name: 'Tuổi Trẻ - Sức khỏe & Thể chất',
    siteName: 'Tuổi Trẻ',
    rssUrl: 'https://tuoitre.vn/rss/suc-khoe.rss',
    category: 'doi-song',
    region: 'domestic',
    language: 'vi',
    description: 'Bác sĩ tư vấn, phòng ngừa bệnh văn phòng, dinh dưỡng và tâm lý học',
    badge: 'Sức khỏe',
    tags: ['sức khỏe', 'y tế', 'dinh dưỡng', 'tâm lý', 'phòng bệnh'],
  },
  {
    id: 'vnexpress-tin-moi',
    name: 'VnExpress - Dòng thời sự',
    siteName: 'VnExpress',
    rssUrl: 'https://vnexpress.net/rss/tin-moi-nhat.rss',
    category: 'tin-tuc',
    region: 'domestic',
    language: 'vi',
    description: 'Dòng thời sự cập nhật liên tục 24/7 từ báo điện tử VnExpress',
    badge: 'Tin nóng',
    tags: ['thời sự', 'tin mới', 'xã hội', 'chính trị'],
  },
  {
    id: 'thanhnien-thoi-su',
    name: 'Thanh Niên - Thời sự & Nhịp sống',
    siteName: 'Thanh Niên',
    rssUrl: 'https://thanhnien.vn/rss/thoi-su.rss',
    category: 'tin-tuc',
    region: 'domestic',
    language: 'vi',
    description: 'Thông tin thời sự, phóng sự xã hội và góc nhìn bạn đọc',
    tags: ['thời sự', 'thanh niên', 'đời sống'],
  },
  {
    id: 'dantri-su-kien',
    name: 'Dân Trí - Tiêu điểm Sự kiện',
    siteName: 'Dân Trí',
    rssUrl: 'https://dantri.com.vn/rss/su-kien.rss',
    category: 'tin-tuc',
    region: 'domestic',
    language: 'vi',
    description: 'Tiêu điểm và dòng sự kiện đáng chú ý trong ngày',
    tags: ['dân trí', 'sự kiện', 'tiêu điểm'],
  },

  // ========================================================
  // 🌍 NGUỒN QUỐC TẾ - ENGLISH (INTERNATIONAL)
  // Curated for Professionals: Global Markets, Tech, Leadership
  // ========================================================
  {
    id: 'cnbc-business',
    name: 'CNBC - Global Markets & Finance',
    siteName: 'CNBC',
    rssUrl: 'https://www.cnbc.com/id/100003114/device/rss/rss.html',
    category: 'kinh-doanh',
    region: 'international',
    language: 'en',
    description: 'Live global market coverage, economic indicators and financial leadership',
    badge: 'Markets',
    tags: ['cnbc', 'markets', 'stocks', 'economy', 'investing'],
  },
  {
    id: 'bbc-business',
    name: 'BBC News - Global Business',
    siteName: 'BBC News',
    rssUrl: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    category: 'kinh-doanh',
    region: 'international',
    language: 'en',
    description: 'In-depth global market analysis, enterprise trends and macroeconomic policies',
    badge: 'Business',
    tags: ['business', 'finance', 'economy', 'macroeconomics'],
  },
  {
    id: 'bbc-world-news',
    name: 'BBC News - World Stories',
    siteName: 'BBC News',
    rssUrl: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'tin-tuc',
    region: 'international',
    language: 'en',
    description: 'Worldwide breaking news, foreign affairs and geopolitical investigations',
    badge: 'Global',
    tags: ['bbc', 'world', 'global', 'geopolitics'],
  },
  {
    id: 'techcrunch-rss',
    name: 'TechCrunch - Silicon Valley & AI Startups',
    siteName: 'TechCrunch',
    rssUrl: 'https://techcrunch.com/feed/',
    category: 'cong-nghe',
    region: 'international',
    language: 'en',
    description: 'Venture capital deals, generative AI breakthroughs and innovative tech companies',
    badge: 'Startups',
    tags: ['techcrunch', 'startups', 'venture capital', 'ai', 'silicon valley'],
  },
  {
    id: 'theverge-rss',
    name: 'The Verge - Tech & Future Society',
    siteName: 'The Verge',
    rssUrl: 'https://www.theverge.com/rss/index.xml',
    category: 'cong-nghe',
    region: 'international',
    language: 'en',
    description: 'Covers the intersection of technology, science, modern design, and digital society',
    tags: ['theverge', 'hardware', 'software', 'culture', 'ai'],
  },
  {
    id: 'guardian-world',
    name: 'The Guardian - World News',
    siteName: 'The Guardian',
    rssUrl: 'https://www.theguardian.com/world/rss',
    category: 'tin-tuc',
    region: 'international',
    language: 'en',
    description: 'Independent international journalism, in-depth investigations and thought leadership',
    tags: ['guardian', 'world', 'investigative', 'global affairs'],
  },

  // ========================================================
  // 🇫🇷 NGUỒN QUỐC TẾ - FRANÇAIS (FRENCH)
  // ========================================================
  {
    id: 'lemonde-une',
    name: 'Le Monde - À la une',
    siteName: 'Le Monde',
    rssUrl: 'https://www.lemonde.fr/rss/une.xml',
    category: 'tin-tuc',
    region: 'international',
    language: 'fr',
    description: 'Les grands titres de l\'actualité française et internationale en direct',
    badge: 'France',
    tags: ['france', 'international', 'politique', 'société'],
  },
  {
    id: 'france24-fr',
    name: 'France 24 - Monde & Économie',
    siteName: 'France 24',
    rssUrl: 'https://www.france24.com/fr/rss',
    category: 'tin-tuc',
    region: 'international',
    language: 'fr',
    description: 'L\'information internationale en continu, analyses et reportages économiques',
    tags: ['france24', 'actualités', 'monde', 'europe'],
  },

  // ========================================================
  // 🇪🇸 NGUỒN QUỐC TẾ - ESPAÑOL (SPANISH)
  // ========================================================
  {
    id: 'elpais-portada',
    name: 'El País - Portada Internacional',
    siteName: 'El País',
    rssUrl: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada',
    category: 'tin-tuc',
    region: 'international',
    language: 'es',
    description: 'El periódico global en español con noticias de última hora y análisis',
    badge: 'España',
    tags: ['españa', 'latinoamerica', 'internacional', 'economia'],
  },

  // ========================================================
  // 🇨🇳 NGUỒN QUỐC TẾ - 简体中文 (SIMPLIFIED CHINESE)
  // ========================================================
  {
    id: 'zaobao-realtime',
    name: '联合早报 - 即时国际焦点',
    siteName: 'Lianhe Zaobao',
    rssUrl: 'https://www.zaobao.com.sg/rss/realtime/world',
    category: 'tin-tuc',
    region: 'international',
    language: 'zh',
    description: '新加坡旗舰华文报刊，深度报道亚太与全球经贸与时政',
    badge: '国际焦点',
    tags: ['早报', '亚洲', '国际', '财经'],
  },
];
