import { useState, useEffect, useCallback } from "react";
import { collection, getDocs, limit, onSnapshot, orderBy, query, type QuerySnapshot, type DocumentData } from "firebase/firestore";
import { firestore } from "@/integrations/firebase/client";

export interface DBArticle {
  id: string; title: string; description: string | null; content: string | null; url: string;
  image_url: string | null; author: string | null; category: string | null; language: string;
  published_at: string | null; source_id: string | null; is_published: boolean;
  is_ai_generated: boolean; created_at: string; slug: string | null; video_url?: string | null;
  images?: string[] | string | null; videos?: string[] | string | null; hashtags?: string[] | null;
}

const PAGE_SIZE = 30;
const LIVE_ARTICLES_LIMIT = 120;
const articlesCollection = collection(firestore, "articles");
const latestArticlesQuery = query(articlesCollection, orderBy("published_at", "desc"), limit(LIVE_ARTICLES_LIMIT));
const cacheKey = (language: string) => `alqiyada24:articles:${language}:v2`;

const asArticle = (id: string, value: Record<string, any>): DBArticle => ({
  id, title: value.title || "", description: value.description ?? null, content: value.content ?? null,
  url: value.url || "", image_url: value.image_url || value.imageUrl || null, author: value.author ?? null,
  category: value.category ?? null, language: value.language || "ar",
  published_at: value.published_at || value.publishedAt || value.created_at || null,
  source_id: value.source_id || value.sourceId || null, is_published: value.is_published !== false,
  is_ai_generated: Boolean(value.is_ai_generated), created_at: value.created_at || value.createdAt || new Date().toISOString(),
  slug: value.slug || null, video_url: value.video_url || null, images: value.images || null,
  videos: value.videos || null, hashtags: value.hashtags || null,
});

const uniqueArticles = (items: DBArticle[]) => {
  const urls = new Set<string>(); const titles = new Set<string>();
  return items.filter((a) => {
    const url = a.url.trim().toLowerCase().replace(/\/$/, "");
    const title = a.title.trim().toLowerCase().replace(/[\s\u064B-\u065F]+/g, " ");
    if ((url && urls.has(url)) || (title && titles.has(title))) return false;
    if (url) urls.add(url); if (title) titles.add(title); return true;
  });
};

const articleTime = (article: DBArticle) => {
  const timestamp = Date.parse(article.published_at || article.created_at || "");
  return Number.isFinite(timestamp) ? timestamp : 0;
};

const fromSnapshot = (snapshot: QuerySnapshot<DocumentData>, language: string) => uniqueArticles(
  snapshot.docs.map((d) => asArticle(d.id, d.data())).filter((article) => article.is_published && article.language === language),
).sort((a, b) => articleTime(b) - articleTime(a));

const readArticles = async (language: string) => {
  const snapshot = await getDocs(latestArticlesQuery);
  return fromSnapshot(snapshot, language);
};

const readCache = (language: string): DBArticle[] => {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(cacheKey(language));
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.is_published !== false) : [];
  } catch {
    return [];
  }
};

const writeCache = (language: string, articles: DBArticle[]) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(cacheKey(language), JSON.stringify(articles.slice(0, 100)));
  } catch {
    // Storage can be unavailable in private browsing; live Firestore remains the source of truth.
  }
};

export function useArticles(language = "ar", page = 1) {
  const initialCache = readCache(language);
  const [articles, setArticles] = useState<DBArticle[]>(() => initialCache.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
  const [totalCount, setTotalCount] = useState(() => initialCache.length);
  const [loading, setLoading] = useState(() => initialCache.length === 0);

  const applyArticles = useCallback((all: DBArticle[]) => {
    writeCache(language, all);
    setTotalCount(all.length);
    setArticles(all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    setLoading(false);
  }, [language, page]);

  const fetchArticles = useCallback(async () => {
    try {
      applyArticles(await readArticles(language));
    } catch (error) {
      console.error("Firebase articles fallback error:", error);
      // Keep cached articles visible instead of replacing the page with an empty state.
      setLoading(false);
    }
  }, [applyArticles, language]);

  useEffect(() => {
    const cached = readCache(language);
    setTotalCount(cached.length);
    setArticles(cached.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    setLoading(cached.length === 0);

    const unsubscribe = onSnapshot(latestArticlesQuery, (snapshot) => {
      applyArticles(fromSnapshot(snapshot, language));
    }, (error) => {
      console.error("Firebase realtime error:", error);
      void fetchArticles();
    });
    return unsubscribe;
  }, [applyArticles, fetchArticles, language, page]);

  return { articles, totalCount, loading, totalPages: Math.ceil(totalCount / PAGE_SIZE), refetch: fetchArticles };
}

export function useBreakingNews(language = "ar") {
  const [articles, setArticles] = useState<DBArticle[]>(() => readCache(language).slice(0, 10));
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try { const all = await readArticles(language); if (!cancelled) { writeCache(language, all); setArticles(all.slice(0, 10)); } }
      catch (e) { console.error("Firebase breaking news error:", e); }
    };
    void load();
    const unsubscribe = onSnapshot(latestArticlesQuery, (snapshot) => {
      if (!cancelled) { const all = fromSnapshot(snapshot, language); writeCache(language, all); setArticles(all.slice(0, 10)); }
    }, (e) => console.error("Firebase breaking realtime error:", e));
    return () => { cancelled = true; unsubscribe(); };
  }, [language]);
  return articles;
}
