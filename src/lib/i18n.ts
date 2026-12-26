'use client';

import { useEffect, useState, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { AppLanguage } from '@/types';

export const SUPPORTED_LANGUAGES: { code: AppLanguage; label: string; nativeName: string; flag: string }[] = [
  { code: 'vi', label: 'Tiếng Việt', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'en', label: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'fr', label: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'es', label: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'zh', label: 'Simplified Chinese', nativeName: '简体中文', flag: '🇨🇳' },
];

export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  vi: {
    // Nav
    'nav.feed': 'Bảng tin',
    'nav.sources': 'Nguồn báo',
    'nav.bookmarks': 'Đã lưu',
    'nav.settings': 'Cài đặt',

    // Feed
    'feed.title': 'Newme',
    'feed.subtitle': 'Bảng tin cá nhân hóa',
    'feed.refresh': 'Làm mới',
    'feed.refreshing': 'Đang tải...',
    'feed.allTopics': 'Tất cả',
    'feed.noArticles': 'Chưa có bài viết nào',
    'feed.noArticlesDesc': 'Hãy bấm "Làm mới" hoặc vào "Nguồn báo" để bật thêm các kênh yêu thích.',
    'feed.refreshNow': 'Làm mới ngay',
    'feed.exploreSources': 'Quản lý nguồn',
    'feed.preparing': 'Đang chuẩn bị bảng tin...',
    'feed.regionAll': 'Tất cả nguồn',
    'feed.regionDomestic': 'Trong nước',
    'feed.regionInternational': 'Quốc tế',
    'feed.manageTopics': 'Tùy chỉnh chủ đề',

    // Sources
    'sources.title': 'Quản Lý Nguồn Báo',
    'sources.subtitle': 'Khám phá & cá nhân hóa luồng tin',
    'sources.tabDiscover': 'Khám phá theo chủ đề',
    'sources.tabMySources': 'Đang theo dõi',
    'sources.tabTopics': 'Quản lý chủ đề',
    'sources.discoverRss': 'Dò tìm & gợi ý kênh RSS',
    'sources.discoverRssDesc': 'Nhập URL website, tên miền hoặc từ khóa bất kỳ (AI, chứng khoán, startup...) để gợi ý kênh RSS.',
    'sources.discoverInputPlaceholder': 'URL website hoặc từ khóa (vd: AI, chứng khoán)...',
    'sources.discovering': 'Đang dò...',
    'sources.discoverBtn': 'Dò tìm',
    'sources.searchPlaceholder': 'Tìm theo tên báo, chủ đề (bóng đá, tech, BBC...)...',
    'sources.following': 'Đang theo dõi',
    'sources.disabled': 'Đang tắt',
    'sources.follow': 'Theo dõi',
    'sources.filterRegionAll': 'Tất cả vùng',
    'sources.filterRegionDomestic': 'Trong nước (VN)',
    'sources.filterRegionInternational': 'Quốc tế (Toàn cầu)',
    'sources.addCustom': 'Thêm nguồn thủ công',
    'sources.legalNotice': 'Các nguồn tin đều sử dụng giao thức cấp tin RSS công khai chính thức từ tòa soạn, tuân thủ tác quyền và luôn dẫn link về trang gốc.',

    // Topic Manager
    'topics.title': 'Chủ Đề Của Bạn',
    'topics.subtitle': 'Bật/tắt các chủ đề hoặc tự tạo chủ đề riêng theo sở thích',
    'topics.createBtn': '+ Tạo chủ đề mới',
    'topics.createModalTitle': 'Tạo chủ đề tùy chỉnh',
    'topics.nameLabel': 'Tên chủ đề',
    'topics.namePlaceholder': 'Vd: Trí tuệ nhân tạo (AI), Xe điện, Crypto...',
    'topics.keywordsLabel': 'Từ khóa nhận diện bài viết (cách nhau bởi dấu phẩy)',
    'topics.keywordsPlaceholder': 'ai, chatgpt, openai, nvidia, robot, llm...',
    'topics.saveTopic': 'Lưu chủ đề',
    'topics.cancel': 'Hủy',
    'topics.defaultCategory': 'Mặc định',
    'topics.customCategory': 'Tùy chỉnh',
    'topics.deleteConfirm': 'Bạn có chắc chắn muốn xóa chủ đề này?',

    // Reader
    'reader.back': 'Quay lại',
    'reader.tabSummary': 'Tóm tắt chi tiết (~500 từ)',
    'reader.tabFull': 'Toàn văn bài viết',
    'reader.extracting': 'Đang tải và tổng hợp nội dung...',
    'reader.extractingDesc': 'Hệ thống đang trích xuất bài viết gốc và tạo bản tóm tắt khoảng 500 từ.',
    'reader.originalSource': 'Trang gốc',
    'reader.readingTime': 'Độ dài: {words} từ (~{minutes} phút đọc)',
    'reader.copySummary': 'Chép',
    'reader.copied': 'Đã chép',
    'reader.refreshExtract': 'Làm mới',
    'reader.openOriginalBtn': 'Mở toàn bộ bài viết trên trang báo gốc',
    'reader.publishedBy': 'Bài viết gốc được xuất bản bởi',
    'reader.extractError': 'Không thể tải toàn văn từ nguồn này',

    // Bookmarks
    'bookmarks.title': 'Đã Lưu',
    'bookmarks.subtitle': 'Các bài viết bạn muốn đọc lại',
    'bookmarks.clearAll': 'Xóa hết',
    'bookmarks.empty': 'Chưa có bài viết nào được lưu',
    'bookmarks.emptyDesc': 'Nhấn nút lưu ở mỗi bài viết để đọc lại offline bất cứ lúc nào.',

    // Settings
    'settings.title': 'Cài Đặt',
    'settings.subtitle': 'Ngôn ngữ, lưu trữ & cá nhân hóa',
    'settings.language': 'Ngôn ngữ ứng dụng (Language)',
    'settings.languageAuto': 'Tự động nhận diện theo thiết bị',
    'settings.storage': 'Bộ nhớ cục bộ (IndexedDB)',
    'settings.totalArticles': 'Tổng bài viết',
    'settings.bookmarked': 'Bài đã lưu',
    'settings.sourcesCount': 'Nguồn theo dõi',
    'settings.storageUsage': 'Dung lượng ước tính',
    'settings.cleanOld': 'Dọn dẹp bài cũ (Giữ lại bài đã lưu)',
    'settings.aiSection': 'Trí tuệ nhân tạo (AI On-Device)',
    'settings.aiRecommend': 'Gợi ý tin theo sở thích',
    'settings.aiDesc': 'Tự động học gu đọc cục bộ qua Web Worker',
    'settings.aiPrivacy': 'Mọi dữ liệu đọc và sở thích được lưu 100% trong máy bạn, không gửi đi bất kỳ đâu.',
    'settings.theme': 'Giao diện Tối (Dark / OLED)',
    'settings.themeOn': 'Đang bật',
    'settings.themeOff': 'Đang tắt',
    'settings.resetApp': 'Khôi phục cài đặt gốc ứng dụng',
    'settings.retentionLabel': 'Tự động dọn bài cũ sau',
    'settings.daysUnit': 'ngày',
    'settings.transCache': 'Cache dịch thuật',
    'settings.clearTransCache': 'Xóa cache dịch',
    'settings.backupTitle': 'Sao lưu & Khôi phục dữ liệu',
    'settings.backupDesc': 'Xuất hoặc nhập nguồn báo, chủ đề tùy chỉnh và bài đã lưu dưới dạng tệp JSON cục bộ.',
    'settings.exportBtn': 'Xuất JSON',
    'settings.importBtn': 'Nhập JSON',
    'settings.translateTitle': 'Dịch thuật tin quốc tế',
    'settings.translateDesc': 'Tự động dịch tiêu đề và tóm tắt bài từ nguồn quốc tế sang ngôn ngữ bạn chọn khi tải về. Nội dung gốc luôn được giữ lại.',
    'settings.translateNote': 'Dịch qua MyMemory API (miễn phí, không lưu dữ liệu người dùng). Áp dụng cho bài mới tải hoặc khi bấm dịch trong trình đọc.',
    'settings.proxyTitle': 'Mạng & CORS Proxy',
    'settings.proxyDesc': 'Ứng dụng tự động kết nối qua Proxy cục bộ (http://localhost:3031). Bạn có thể cấu hình proxy Cloudflare Worker riêng nếu muốn.',
    'settings.proxyTest': 'Kiểm tra kết nối Proxy',
    'settings.proxyTesting': 'Đang kiểm tra...',
    'settings.saveBtn': 'Lưu',
    'settings.privacyLink': 'Chính sách quyền riêng tư (Privacy Policy)',
    'settings.licensesLink': 'Giấy phép nguồn mở (Open Source Licenses)',
    'settings.viewLink': 'Xem',
  },

  en: {
    // Nav
    'nav.feed': 'Feed',
    'nav.sources': 'Sources',
    'nav.bookmarks': 'Saved',
    'nav.settings': 'Settings',

    // Feed
    'feed.title': 'Newme',
    'feed.subtitle': 'Personalized News',
    'feed.refresh': 'Refresh',
    'feed.refreshing': 'Updating...',
    'feed.allTopics': 'All',
    'feed.noArticles': 'No articles yet',
    'feed.noArticlesDesc': 'Tap "Refresh" or visit "Sources" to follow channels you like.',
    'feed.refreshNow': 'Refresh now',
    'feed.exploreSources': 'Manage sources',
    'feed.preparing': 'Preparing your feed...',
    'feed.regionAll': 'All Regions',
    'feed.regionDomestic': 'Domestic',
    'feed.regionInternational': 'International',
    'feed.manageTopics': 'Customize topics',

    // Sources
    'sources.title': 'News Sources',
    'sources.subtitle': 'Discover & customize your news streams',
    'sources.tabDiscover': 'Discover Topics',
    'sources.tabMySources': 'Following',
    'sources.tabTopics': 'Topics',
    'sources.discoverRss': 'Auto-detect RSS from any website',
    'sources.discoverRssDesc': 'Paste any publication or blog URL to discover its public RSS feed.',
    'sources.discoverInputPlaceholder': 'https://example.com or domain...',
    'sources.discovering': 'Scanning...',
    'sources.discoverBtn': 'Detect',
    'sources.searchPlaceholder': 'Search by publisher, topic (sports, AI, BBC...)...',
    'sources.following': 'Following',
    'sources.disabled': 'Off',
    'sources.follow': 'Follow',
    'sources.filterRegionAll': 'All Regions',
    'sources.filterRegionDomestic': 'Domestic',
    'sources.filterRegionInternational': 'Global / International',
    'sources.addCustom': 'Add Custom Feed',
    'sources.legalNotice': 'All sources use official public syndicated RSS feeds, strictly respecting copyright and linking back to the original article.',

    // Topic Manager
    'topics.title': 'Your Topics',
    'topics.subtitle': 'Toggle built-in topics or create your own custom topics',
    'topics.createBtn': '+ Create custom topic',
    'topics.createModalTitle': 'New Custom Topic',
    'topics.nameLabel': 'Topic Name',
    'topics.namePlaceholder': 'e.g. Artificial Intelligence, Electric Vehicles, Crypto...',
    'topics.keywordsLabel': 'Matching keywords (separated by commas)',
    'topics.keywordsPlaceholder': 'ai, chatgpt, openai, nvidia, robotics, llm...',
    'topics.saveTopic': 'Save Topic',
    'topics.cancel': 'Cancel',
    'topics.defaultCategory': 'Default',
    'topics.customCategory': 'Custom',
    'topics.deleteConfirm': 'Are you sure you want to delete this custom topic?',

    // Reader
    'reader.back': 'Back',
    'reader.tabSummary': 'Summary (~500 words)',
    'reader.tabFull': 'Full Article',
    'reader.extracting': 'Extracting & generating summary...',
    'reader.extractingDesc': 'Parsing original content and creating a concise ~500-word brief.',
    'reader.originalSource': 'Original source',
    'reader.readingTime': 'Length: {words} words (~{minutes} min read)',
    'reader.copySummary': 'Copy',
    'reader.copied': 'Copied',
    'reader.refreshExtract': 'Re-extract',
    'reader.openOriginalBtn': 'Open full story on publisher website',
    'reader.publishedBy': 'Original article published by',
    'reader.extractError': 'Could not extract full text from this source',

    // Bookmarks
    'bookmarks.title': 'Saved Articles',
    'bookmarks.subtitle': 'Articles saved for offline reading',
    'bookmarks.clearAll': 'Clear all',
    'bookmarks.empty': 'No saved articles yet',
    'bookmarks.emptyDesc': 'Bookmark stories on your feed to read offline anytime.',

    // Settings
    'settings.title': 'Settings',
    'settings.subtitle': 'Language, storage & personalization',
    'settings.language': 'App Language',
    'settings.languageAuto': 'Auto-detect from device',
    'settings.storage': 'Local Storage (IndexedDB)',
    'settings.totalArticles': 'Total Articles',
    'settings.bookmarked': 'Saved Articles',
    'settings.sourcesCount': 'Followed Sources',
    'settings.storageUsage': 'Estimated Size',
    'settings.cleanOld': 'Prune old articles (Keeps bookmarks)',
    'settings.aiSection': 'On-Device AI',
    'settings.aiRecommend': 'Interest-based recommendations',
    'settings.aiDesc': 'Learns your reading preferences locally via Web Worker',
    'settings.aiPrivacy': 'All data remains 100% on your device, never sent to any external server.',
    'settings.theme': 'Dark / OLED pure black mode',
    'settings.themeOn': 'Enabled',
    'settings.themeOff': 'Disabled',
    'settings.resetApp': 'Reset application data',
    'settings.retentionLabel': 'Auto-clean old articles after',
    'settings.daysUnit': 'days',
    'settings.transCache': 'Translation cache',
    'settings.clearTransCache': 'Clear cache',
    'settings.backupTitle': 'Backup & Restore',
    'settings.backupDesc': 'Export or import your sources, custom topics, and bookmarks as a local JSON file.',
    'settings.exportBtn': 'Export JSON',
    'settings.importBtn': 'Import JSON',
    'settings.translateTitle': 'International News Translation',
    'settings.translateDesc': 'Automatically translate titles and summaries from international sources when fetching. Originals are always preserved.',
    'settings.translateNote': 'Powered by MyMemory API (free, stateless). Applies to newly fetched articles or on-demand in the reader.',
    'settings.proxyTitle': 'Network & CORS Proxy',
    'settings.proxyDesc': 'Automatically connects via local proxy (http://localhost:3031). You can configure your own Cloudflare Worker proxy.',
    'settings.proxyTest': 'Test Proxy Connection',
    'settings.proxyTesting': 'Testing...',
    'settings.saveBtn': 'Save',
    'settings.privacyLink': 'Privacy Policy',
    'settings.licensesLink': 'Open Source Licenses',
    'settings.viewLink': 'View',
  },

  fr: {
    // Nav
    'nav.feed': 'Actualités',
    'nav.sources': 'Sources',
    'nav.bookmarks': 'Enregistrés',
    'nav.settings': 'Paramètres',

    // Feed
    'feed.title': 'Newme',
    'feed.subtitle': 'Actualités personnalisées',
    'feed.refresh': 'Actualiser',
    'feed.refreshing': 'Mise à jour...',
    'feed.allTopics': 'Tout',
    'feed.noArticles': 'Aucun article',
    'feed.noArticlesDesc': 'Appuyez sur "Actualiser" ou explorez "Sources" pour suivre des flux.',
    'feed.refreshNow': 'Actualiser maintenant',
    'feed.exploreSources': 'Gérer les sources',
    'feed.preparing': 'Préparation du flux...',
    'feed.regionAll': 'Toutes les régions',
    'feed.regionDomestic': 'National',
    'feed.regionInternational': 'International',
    'feed.manageTopics': 'Personnaliser les thèmes',

    // Sources
    'sources.title': 'Sources d\'informations',
    'sources.subtitle': 'Découvrez et personnalisez vos flux',
    'sources.tabDiscover': 'Découvrir',
    'sources.tabMySources': 'Abonnements',
    'sources.tabTopics': 'Thèmes',
    'sources.discoverRss': 'Détecter un flux RSS depuis un site',
    'sources.discoverRssDesc': 'Collez l\'URL d\'un journal ou d\'un blog pour scanner son flux RSS public.',
    'sources.discoverInputPlaceholder': 'https://example.com ou domaine...',
    'sources.discovering': 'Recherche...',
    'sources.discoverBtn': 'Détecter',
    'sources.searchPlaceholder': 'Rechercher par nom, thème (sport, IA, Le Monde...)...',
    'sources.following': 'Abonné',
    'sources.disabled': 'Désactivé',
    'sources.follow': 'Suivre',
    'sources.filterRegionAll': 'Toutes les régions',
    'sources.filterRegionDomestic': 'National',
    'sources.filterRegionInternational': 'International',
    'sources.addCustom': 'Ajouter un flux manuel',
    'sources.legalNotice': 'Toutes les sources utilisent des flux RSS publics officiels, respectant le droit d\'auteur et renvoyant vers l\'article original.',

    // Topic Manager
    'topics.title': 'Vos Thèmes',
    'topics.subtitle': 'Activez/désactivez des thèmes ou créez vos propres sujets',
    'topics.createBtn': '+ Créer un thème personnalisé',
    'topics.createModalTitle': 'Nouveau thème personnalisé',
    'topics.nameLabel': 'Nom du thème',
    'topics.namePlaceholder': 'Ex: Intelligence Artificielle, Véhicules Électriques...',
    'topics.keywordsLabel': 'Mots-clés de correspondance (séparés par des virgules)',
    'topics.keywordsPlaceholder': 'ia, chatgpt, openai, nvidia, robotique...',
    'topics.saveTopic': 'Enregistrer',
    'topics.cancel': 'Annuler',
    'topics.defaultCategory': 'Par défaut',
    'topics.customCategory': 'Personnalisé',
    'topics.deleteConfirm': 'Voulez-vous supprimer ce thème personnalisé ?',

    // Reader
    'reader.back': 'Retour',
    'reader.tabSummary': 'Résumé (~500 mots)',
    'reader.tabFull': 'Article complet',
    'reader.extracting': 'Extraction et résumé...',
    'reader.extractingDesc': 'Traitement de l\'article original et génération d\'un résumé de 500 mots.',
    'reader.originalSource': 'Source originale',
    'reader.readingTime': 'Longueur: {words} mots (~{minutes} min)',
    'reader.copySummary': 'Copier',
    'reader.copied': 'Copié',
    'reader.refreshExtract': 'Ré-extraire',
    'reader.openOriginalBtn': 'Lire l\'article complet sur le site de l\'éditeur',
    'reader.publishedBy': 'Article original publié par',
    'reader.extractError': 'Impossible d\'extraire le texte intégral',

    // Bookmarks
    'bookmarks.title': 'Articles enregistrés',
    'bookmarks.subtitle': 'À lire hors ligne',
    'bookmarks.clearAll': 'Tout effacer',
    'bookmarks.empty': 'Aucun article enregistré',
    'bookmarks.emptyDesc': 'Enregistrez des articles pour les lire hors connexion.',

    // Settings
    'settings.title': 'Paramètres',
    'settings.subtitle': 'Langue, stockage et personnalisation',
    'settings.language': 'Langue de l\'application',
    'settings.languageAuto': 'Détection automatique de l\'appareil',
    'settings.storage': 'Stockage local (IndexedDB)',
    'settings.totalArticles': 'Total articles',
    'settings.bookmarked': 'Articles enregistrés',
    'settings.sourcesCount': 'Sources suivies',
    'settings.storageUsage': 'Espace estimé',
    'settings.cleanOld': 'Nettoyer les anciens articles (conserve les favoris)',
    'settings.aiSection': 'Intelligence Artificielle Locale',
    'settings.aiRecommend': 'Recommandations intelligentes',
    'settings.aiDesc': 'Apprentissage local des centres d\'intérêt via Web Worker',
    'settings.aiPrivacy': 'Toutes vos données restent 100% sur votre appareil.',
    'settings.theme': 'Mode sombre (OLED)',
    'settings.themeOn': 'Activé',
    'settings.themeOff': 'Désactivé',
    'settings.resetApp': 'Réinitialiser l\'application',
    'settings.retentionLabel': 'Nettoyer les anciens articles après',
    'settings.daysUnit': 'jours',
    'settings.transCache': 'Cache de traduction',
    'settings.clearTransCache': 'Vider le cache',
    'settings.backupTitle': 'Sauvegarde & Restauration',
    'settings.backupDesc': 'Exportez ou importez vos sources, thèmes et favoris au format JSON local.',
    'settings.exportBtn': 'Exporter JSON',
    'settings.importBtn': 'Importer JSON',
    'settings.translateTitle': 'Traduction internationale',
    'settings.translateDesc': 'Traduit automatiquement les titres et résumés des sources internationales. Les originaux sont toujours conservés.',
    'settings.translateNote': 'Via MyMemory API (gratuit, sans suivi). S\'applique aux nouveaux articles ou à la demande dans le lecteur.',
    'settings.proxyTitle': 'Réseau & Proxy CORS',
    'settings.proxyDesc': 'Connexion automatique via le proxy local (http://localhost:3031) ou votre propre Cloudflare Worker.',
    'settings.proxyTest': 'Tester le Proxy',
    'settings.proxyTesting': 'Test en cours...',
    'settings.saveBtn': 'Enregistrer',
    'settings.privacyLink': 'Politique de confidentialité',
    'settings.licensesLink': 'Licences open source',
    'settings.viewLink': 'Voir',
  },

  es: {
    // Nav
    'nav.feed': 'Noticias',
    'nav.sources': 'Fuentes',
    'nav.bookmarks': 'Guardados',
    'nav.settings': 'Ajustes',

    // Feed
    'feed.title': 'Newme',
    'feed.subtitle': 'Noticias personalizadas',
    'feed.refresh': 'Actualizar',
    'feed.refreshing': 'Cargando...',
    'feed.allTopics': 'Todo',
    'feed.noArticles': 'Sin artículos',
    'feed.noArticlesDesc': 'Pulsa "Actualizar" o entra en "Fuentes" para activar canales.',
    'feed.refreshNow': 'Actualizar ahora',
    'feed.exploreSources': 'Gestionar fuentes',
    'feed.preparing': 'Preparando feed...',
    'feed.regionAll': 'Todas las regiones',
    'feed.regionDomestic': 'Nacional',
    'feed.regionInternational': 'Internacional',
    'feed.manageTopics': 'Personalizar temas',

    // Sources
    'sources.title': 'Fuentes de Noticias',
    'sources.subtitle': 'Descubre y personaliza tus flujos de información',
    'sources.tabDiscover': 'Descubrir',
    'sources.tabMySources': 'Siguiendo',
    'sources.tabTopics': 'Temas',
    'sources.discoverRss': 'Detectar RSS desde cualquier web',
    'sources.discoverRssDesc': 'Pega la URL de un periódico o blog para escanear su canal RSS público.',
    'sources.discoverInputPlaceholder': 'https://ejemplo.com o dominio...',
    'sources.discovering': 'Buscando...',
    'sources.discoverBtn': 'Detectar',
    'sources.searchPlaceholder': 'Buscar por nombre, tema (fútbol, IA, El País...)...',
    'sources.following': 'Siguiendo',
    'sources.disabled': 'Desactivado',
    'sources.follow': 'Seguir',
    'sources.filterRegionAll': 'Todas las regiones',
    'sources.filterRegionDomestic': 'Nacional',
    'sources.filterRegionInternational': 'Global / Internacional',
    'sources.addCustom': 'Añadir fuente manual',
    'sources.legalNotice': 'Todas las fuentes utilizan canales RSS públicos oficiales, respetando los derechos de autor y enlazando a la fuente original.',

    // Topic Manager
    'topics.title': 'Tus Temas',
    'topics.subtitle': 'Activa/desactiva temas o crea tus propios temas personalizados',
    'topics.createBtn': '+ Crear tema propio',
    'topics.createModalTitle': 'Nuevo tema personalizado',
    'topics.nameLabel': 'Nombre del tema',
    'topics.namePlaceholder': 'Ej: Inteligencia Artificial, Vehículos Eléctricos...',
    'topics.keywordsLabel': 'Palabras clave coincidentes (separadas por comas)',
    'topics.keywordsPlaceholder': 'ia, chatgpt, openai, nvidia, robótica...',
    'topics.saveTopic': 'Guardar tema',
    'topics.cancel': 'Cancelar',
    'topics.defaultCategory': 'Predeterminado',
    'topics.customCategory': 'Personalizado',
    'topics.deleteConfirm': '¿Seguro que deseas eliminar este tema personalizado?',

    // Reader
    'reader.back': 'Volver',
    'reader.tabSummary': 'Resumen (~500 palabras)',
    'reader.tabFull': 'Artículo completo',
    'reader.extracting': 'Extrayendo y resumiendo...',
    'reader.extractingDesc': 'Procesando el artículo original y generando un resumen de 500 palabras.',
    'reader.originalSource': 'Fuente original',
    'reader.readingTime': 'Extensión: {words} palabras (~{minutes} min de lectura)',
    'reader.copySummary': 'Copiar',
    'reader.copied': 'Copiado',
    'reader.refreshExtract': 'Reintentar',
    'reader.openOriginalBtn': 'Abrir artículo completo en la web del editor',
    'reader.publishedBy': 'Artículo original publicado por',
    'reader.extractError': 'No se pudo extraer el texto completo',

    // Bookmarks
    'bookmarks.title': 'Artículos Guardados',
    'bookmarks.subtitle': 'Lectura sin conexión',
    'bookmarks.clearAll': 'Borrar todo',
    'bookmarks.empty': 'No hay artículos guardados',
    'bookmarks.emptyDesc': 'Guarda noticias en tu feed para leerlas sin conexión.',

    // Settings
    'settings.title': 'Ajustes',
    'settings.subtitle': 'Idioma, almacenamiento y personalización',
    'settings.language': 'Idioma de la aplicación',
    'settings.languageAuto': 'Detección automática del dispositivo',
    'settings.storage': 'Almacenamiento local (IndexedDB)',
    'settings.totalArticles': 'Total de artículos',
    'settings.bookmarked': 'Artículos guardados',
    'settings.sourcesCount': 'Fuentes seguidas',
    'settings.storageUsage': 'Tamaño estimado',
    'settings.cleanOld': 'Limpiar artículos antiguos (conserva guardados)',
    'settings.aiSection': 'Inteligencia Artificial Local',
    'settings.aiRecommend': 'Recomendaciones inteligentes',
    'settings.aiDesc': 'Aprende tus intereses localmente mediante Web Worker',
    'settings.aiPrivacy': 'Tus datos permanecen 100% en tu dispositivo.',
    'settings.theme': 'Modo oscuro (OLED)',
    'settings.themeOn': 'Activado',
    'settings.themeOff': 'Desactivado',
    'settings.resetApp': 'Restablecer aplicación',
    'settings.retentionLabel': 'Limpiar artículos antiguos tras',
    'settings.daysUnit': 'días',
    'settings.transCache': 'Caché de traducción',
    'settings.clearTransCache': 'Limpiar caché',
    'settings.backupTitle': 'Copia de seguridad',
    'settings.backupDesc': 'Exporta o importa tus fuentes, temas y guardados en un archivo JSON local.',
    'settings.exportBtn': 'Exportar JSON',
    'settings.importBtn': 'Importar JSON',
    'settings.translateTitle': 'Traducción internacional',
    'settings.translateDesc': 'Traduce automáticamente títulos y resúmenes de fuentes internacionales. El original siempre se conserva.',
    'settings.translateNote': 'Mediante MyMemory API (gratuita, sin rastreo). Aplica a artículos nuevos o bajo demanda en el lector.',
    'settings.proxyTitle': 'Red y Proxy CORS',
    'settings.proxyDesc': 'Se conecta automáticamente al proxy local (http://localhost:3031) o a tu propio Cloudflare Worker.',
    'settings.proxyTest': 'Probar conexión Proxy',
    'settings.proxyTesting': 'Probando...',
    'settings.saveBtn': 'Guardar',
    'settings.privacyLink': 'Política de privacidad',
    'settings.licensesLink': 'Licencias de código abierto',
    'settings.viewLink': 'Ver',
  },

  zh: {
    // Nav
    'nav.feed': '信息流',
    'nav.sources': '媒体源',
    'nav.bookmarks': '收藏',
    'nav.settings': '设置',

    // Feed
    'feed.title': 'Newme',
    'feed.subtitle': '个性化新闻聚合',
    'feed.refresh': '刷新',
    'feed.refreshing': '更新中...',
    'feed.allTopics': '全部',
    'feed.noArticles': '暂无文章',
    'feed.noArticlesDesc': '请点击“刷新”或进入“媒体源”关注您喜爱的频道。',
    'feed.refreshNow': '立即刷新',
    'feed.exploreSources': '管理媒体源',
    'feed.preparing': '正在准备信息流...',
    'feed.regionAll': '全部地区',
    'feed.regionDomestic': '国内源',
    'feed.regionInternational': '国际源',
    'feed.manageTopics': '自定义主题',

    // Sources
    'sources.title': '媒体源管理',
    'sources.subtitle': '发现并定制您的新闻订阅',
    'sources.tabDiscover': '按主题发现',
    'sources.tabMySources': '已关注',
    'sources.tabTopics': '主题管理',
    'sources.discoverRss': '自动嗅探任意网站的 RSS 源',
    'sources.discoverRssDesc': '粘贴任何新闻机构或博客网址，应用将自动扫描其公开 RSS 订阅。',
    'sources.discoverInputPlaceholder': 'https://example.com 或域名...',
    'sources.discovering': '嗅探中...',
    'sources.discoverBtn': '探测',
    'sources.searchPlaceholder': '按媒体名称、主题（科技、AI、早报...）搜索...',
    'sources.following': '已关注',
    'sources.disabled': '已关闭',
    'sources.follow': '关注',
    'sources.filterRegionAll': '全部地区',
    'sources.filterRegionDomestic': '国内源',
    'sources.filterRegionInternational': '国际源 / 全球',
    'sources.addCustom': '手动添加订阅',
    'sources.legalNotice': '所有媒体源均采用各媒体机构公开官方 RSS 订阅协议，严格遵循版权规范并始终链接至原始出处。',

    // Topic Manager
    'topics.title': '新闻主题',
    'topics.subtitle': '开启/关闭内置主题，或根据兴趣创建专属主题',
    'topics.createBtn': '+ 创建新主题',
    'topics.createModalTitle': '新建专属主题',
    'topics.nameLabel': '主题名称',
    'topics.namePlaceholder': '例如：人工智能 (AI)、电动汽车、区块链...',
    'topics.keywordsLabel': '匹配关键词（英文逗号隔开）',
    'topics.keywordsPlaceholder': 'ai, chatgpt, openai, nvidia, 机器人, llm...',
    'topics.saveTopic': '保存主题',
    'topics.cancel': '取消',
    'topics.defaultCategory': '默认分类',
    'topics.customCategory': '自定义分类',
    'topics.deleteConfirm': '确定要删除此专属主题吗？',

    // Reader
    'reader.back': '返回',
    'reader.tabSummary': '深度精简摘要 (~500字)',
    'reader.tabFull': '全文阅读',
    'reader.extracting': '正在提取并生成摘要...',
    'reader.extractingDesc': '正在解析原文内容并提炼 500 字核心要点。',
    'reader.originalSource': '原始出处',
    'reader.readingTime': '篇幅：{words} 词 (~{minutes} 分钟阅读)',
    'reader.copySummary': '复制摘要',
    'reader.copied': '已复制',
    'reader.refreshExtract': '重新提取',
    'reader.openOriginalBtn': '前往原媒体网站查看全文与评论',
    'reader.publishedBy': '文章原载于',
    'reader.extractError': '暂无法从该源解析正文，请直接阅读原网页',

    // Bookmarks
    'bookmarks.title': '已收藏文章',
    'bookmarks.subtitle': '随时离线查阅',
    'bookmarks.clearAll': '清空全部',
    'bookmarks.empty': '暂无收藏文章',
    'bookmarks.emptyDesc': '在信息流中点击收藏按钮，即可随时离线阅读。',

    // Settings
    'settings.title': '系统设置',
    'settings.subtitle': '语言、本地存储与个性化',
    'settings.language': '应用语言 (Language)',
    'settings.languageAuto': '根据设备系统自动识别',
    'settings.storage': '本地离线数据库 (IndexedDB)',
    'settings.totalArticles': '文章总数',
    'settings.bookmarked': '已收藏文章',
    'settings.sourcesCount': '关注媒体源',
    'settings.storageUsage': '占用空间预估',
    'settings.cleanOld': '清理陈旧资讯（保留已收藏）',
    'settings.aiSection': '端侧本地人工智能 (On-Device AI)',
    'settings.aiRecommend': '依据阅读兴趣个性化推荐',
    'settings.aiDesc': '通过后台 Web Worker 在本地学习阅读喜好',
    'settings.aiPrivacy': '所有阅读习惯及向量数据均 100% 留存于您本机设备，绝不上传任何外部服务器。',
    'settings.theme': '深色护眼模式 (OLED纯黑)',
    'settings.themeOn': '已开启',
    'settings.themeOff': '已关闭',
    'settings.resetApp': '恢复应用出厂设置',
    'settings.retentionLabel': '自动清理旧文章周期',
    'settings.daysUnit': '天',
    'settings.transCache': '翻译缓存',
    'settings.clearTransCache': '清除缓存',
    'settings.backupTitle': '备份与恢复',
    'settings.backupDesc': '将订阅源、自定义主题和收藏文章导出/导入为本地 JSON 文件。',
    'settings.exportBtn': '导出 JSON',
    'settings.importBtn': '导入 JSON',
    'settings.translateTitle': '国际新闻翻译',
    'settings.translateDesc': '抓取国际新闻时自动翻译标题和摘要，始终保留原文。',
    'settings.translateNote': '通过 MyMemory API 免费翻译，不追踪用户数据。适用于新抓取或阅读器内手动翻译的文章。',
    'settings.proxyTitle': '网络与 CORS 代理',
    'settings.proxyDesc': '默认通过本地代理 (http://localhost:3031) 连接，也可配置自定义 Cloudflare Worker。',
    'settings.proxyTest': '测试代理连接',
    'settings.proxyTesting': '正在测试...',
    'settings.saveBtn': '保存',
    'settings.privacyLink': '隐私政策 (Privacy Policy)',
    'settings.licensesLink': '开源许可 (Open Source Licenses)',
    'settings.viewLink': '查看',
  },
};

/**
 * Tự động phát hiện ngôn ngữ người dùng theo thiết bị/trình duyệt
 */
export function detectDeviceLanguage(): AppLanguage {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'vi';
  }

  const navLang = (navigator.language || (navigator as any).userLanguage || '').toLowerCase();

  if (navLang.startsWith('vi')) return 'vi';
  if (navLang.startsWith('fr')) return 'fr';
  if (navLang.startsWith('es')) return 'es';
  if (navLang.startsWith('zh')) return 'zh';
  if (navLang.startsWith('en')) return 'en';

  return 'en';
}

/**
 * Hook i18n phản hồi thời gian thực
 */
export function useI18n() {
  const [lang, setLang] = useState<AppLanguage>('vi');

  // Lắng nghe thay đổi từ IndexedDB
  const langPref = useLiveQuery(() => db.preferences.get('language'));

  useEffect(() => {
    if (langPref && langPref.value) {
      setLang(langPref.value as AppLanguage);
    } else {
      const detected = detectDeviceLanguage();
      setLang(detected);
    }
  }, [langPref]);

  const changeLanguage = useCallback(async (newLang: AppLanguage) => {
    setLang(newLang);
    await db.preferences.put({
      key: 'language',
      value: newLang,
    });
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en || TRANSLATIONS.vi;
      let text = dict[key] || TRANSLATIONS.en[key] || TRANSLATIONS.vi[key] || key;

      if (params) {
        Object.entries(params).forEach(([paramKey, val]) => {
          text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
        });
      }
      return text;
    },
    [lang]
  );

  return {
    language: lang,
    setLanguage: changeLanguage,
    t,
    languages: SUPPORTED_LANGUAGES,
  };
}
