import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { collection, doc, getDoc, getDocs, limit, query, where } from "firebase/firestore";
import { firestore } from "@/integrations/firebase/client";
import { DBArticle } from "@/hooks/useArticles";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ShareButtons from "@/components/ShareButtons";
import { ArrowRight, Clock, Loader2, ExternalLink, User, Play, ChevronLeft, ChevronRight, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { Helmet } from "react-helmet-async";
import { decodeHtmlEntities, formatArticleBlocks } from "@/lib/htmlUtils";

interface SourceInfo {
  hide_original_source?: boolean;
  alt_source_name?: string;
  alt_source_url?: string;
}

const readCachedArticles = (): DBArticle[] => {
  if (typeof window === "undefined") return [];
  return ["ar", "en"].flatMap((language) => {
    try {
      const cached = JSON.parse(window.localStorage.getItem(`alqiyada24:articles:${language}:v3`) || "[]");
      return Array.isArray(cached) ? cached : [];
    } catch { return []; }
  });
};

const ArticlePage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState<DBArticle | null>(null);
  const [related, setRelated] = useState<DBArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceInfo, setSourceInfo] = useState<SourceInfo | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("alqiada24-theme", "light");
  }, []);

  useEffect(() => {
    const fetchArticle = async () => {
      if (!slug) return;
      const cachedArticles = readCachedArticles();
      let data: any = cachedArticles.find((item) => item.slug === slug || item.id === slug) || null;
      if (data) {
        setArticle(data as DBArticle);
        setLoading(false);
        const immediateRelated = cachedArticles
          .filter((item: any) => item.is_published !== false && item.id !== data.id && item.language === data.language)
          .sort((a: any, b: any) => (a.category === data.category ? -1 : 0) - (b.category === data.category ? -1 : 0))
          .slice(0, 6);
        setRelated(immediateRelated as DBArticle[]);
      }
      if (navigator.onLine !== false) try {
        const bySlug = await getDocs(query(collection(firestore, "articles"), where("slug", "==", slug)));
        data = bySlug.docs[0]?.data() ? { id: bySlug.docs[0].id, ...bySlug.docs[0].data() } : data;
        if (!data) { const byId = await getDoc(doc(firestore, "articles", slug)); data = byId.exists() ? { id: byId.id, ...byId.data() } : null; }
      } catch {
        // Keep the locally cached article available when the network is unavailable.
      }
      setArticle(data as DBArticle | null);
      setLoading(false);
      if (data?.source_id) {
        try {
          const src = await getDoc(doc(firestore, "news_sources", data.source_id));
          if (src.exists()) setSourceInfo(src.data() as SourceInfo);
        } catch {
          // Source metadata is optional for public readers; the article remains readable.
          setSourceInfo(null);
        }
      }
      if (data) {
        let relatedData: any[] = cachedArticles.filter((item: any) => item.is_published !== false && item.id !== data.id && item.language === data.language).slice(0, 6);
        try {
          const relatedSnapshot = await getDocs(query(collection(firestore, "articles"), where("language", "==", data.language), limit(200)));
          relatedData = relatedSnapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .filter((item: any) => item.is_published !== false && item.id !== data.id)
            .sort((a: any, b: any) => (a.category === data.category ? -1 : 0) - (b.category === data.category ? -1 : 0))
            .slice(0, 6);
        } catch {
          // Cached related stories are enough for offline reading.
        }
        setRelated(relatedData as DBArticle[]);
      }
    };
    fetchArticle();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container mx-auto py-20 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">المقال غير موجود</h1>
          <Link to="/" className="text-urgent hover:underline">العودة للرئيسية</Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const isAr = article.language === "ar";
  const timeAgo = article.published_at
    ? formatDistanceToNow(new Date(article.published_at), { addSuffix: true, locale: isAr ? ar : undefined })
    : "";

  const articleSlug = article.slug || article.id;
  const siteUrl = `${window.location.origin}/article/${articleSlug}`;
  const cleanTitle = decodeHtmlEntities(article.title);
  const cleanDesc = decodeHtmlEntities(article.description);
  const contentBlocks = formatArticleBlocks(article.content);

  const hideSource = sourceInfo?.hide_original_source;
  const showAltSource = hideSource && sourceInfo?.alt_source_name;
  const videoUrl = (article as any).video_url;

  // Extra media from arrays
  const extraImages: string[] = (() => {
    try {
      const imgs = (article as any).images;
      if (Array.isArray(imgs)) return imgs.filter((u: string) => u && u.trim() !== '');
      if (typeof imgs === 'string') return JSON.parse(imgs).filter((u: string) => u && u.trim() !== '');
      return [];
    } catch { return []; }
  })();

  const extraVideos: string[] = (() => {
    try {
      const vids = (article as any).videos;
      if (Array.isArray(vids)) return vids.filter((u: string) => u && u.trim() !== '');
      if (typeof vids === 'string') return JSON.parse(vids).filter((u: string) => u && u.trim() !== '');
      return [];
    } catch { return []; }
  })();

  // All images for gallery (primary + extras, deduplicated)
  const allImages = [article.image_url, ...extraImages].filter((u, i, arr) => u && u.trim() !== '' && arr.indexOf(u) === i);
  const allVideos = [videoUrl, ...extraVideos].filter((u, i, arr) => u && u.trim() !== '' && arr.indexOf(u) === i);

  const isYouTubeUrl = (url: string) => url.includes('youtube.com') || url.includes('youtu.be');
  const isDirectVideo = (url: string) => /\.(mp4|webm|ogg|mov)(?:\?|$)/i.test(url);
  const getYouTubeEmbed = (url: string) => {
    const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1` : url;
  };

  return (
    <div className="min-h-screen bg-background" dir={isAr ? "rtl" : "ltr"}>
      <Helmet>
        <title>{cleanTitle} | القيادة 24</title>
        <meta name="description" content={cleanDesc || cleanTitle} />
        <meta property="og:title" content={cleanTitle} />
        <meta property="og:description" content={cleanDesc || cleanTitle} />
        <meta property="og:url" content={siteUrl} />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="القيادة 24 - Alqiada 24" />
        {allImages[0] && <meta property="og:image" content={allImages[0]} />}
        {article.author && <meta property="article:author" content={article.author} />}
        <meta name="twitter:card" content={allImages[0] ? "summary_large_image" : "summary"} />
        <meta name="twitter:title" content={cleanTitle} />
        <meta name="twitter:description" content={cleanDesc || cleanTitle} />
        {allImages[0] && <meta name="twitter:image" content={allImages[0]} />}
      </Helmet>

      <SiteHeader />
      <main className="container mx-auto max-w-5xl px-4 py-6 md:py-10">
        <button onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
          <ArrowRight className="w-4 h-4" />
          {isAr ? "العودة للسابق" : "Go Back"}
        </button>

        <article className="mx-auto max-w-4xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm">
          <header className="border-b border-border px-5 pb-7 pt-7 md:px-10 md:pb-9 md:pt-10">
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-primary/10 px-3 py-1.5 text-primary">{article.category || "أخبار"}</span>
              <span className="text-muted-foreground">القيادة 24</span>
            </div>
            <h1 className="max-w-3xl text-3xl font-black leading-[1.35] tracking-tight text-foreground md:text-5xl">{cleanTitle}</h1>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
            {article.author && (
              <span className="flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
                {article.author}
              </span>
            )}
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{timeAgo}</span>
            </div>
          </header>

          {/* Primary Video (autoplay) */}
          {allVideos.length > 0 && (
            <div className="border-b border-border bg-black p-3 md:p-5">
              {allVideos.map((vid, idx) => (
                <div key={idx} className="rounded-lg overflow-hidden bg-black">
                  {isYouTubeUrl(vid) ? (
                    <iframe
                      src={getYouTubeEmbed(vid)}
                      className="w-full aspect-video"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={`video-${idx}`}
                    />
                  ) : isDirectVideo(vid) ? (
                    <video
                      src={vid}
                      controls
                      playsInline
                      className="w-full max-h-[500px] bg-black"
                      preload="metadata"
                      poster={allImages[0] || undefined}
                    />
                  ) : (
                    <a href={vid} target="_blank" rel="noopener noreferrer" className="block p-6 text-center text-white underline">
                      فتح الفيديو من المصدر
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Primary Image */}
          {allImages[0] && !allVideos.length && (
            <img
              src={allImages[0]}
              alt={cleanTitle}
              className="max-h-[560px] w-full object-cover md:px-10 md:pt-8"
              onClick={() => setLightboxIndex(0)}
              onError={(e) => { e.currentTarget.src = "/assets/hero-news.jpg"; e.currentTarget.onerror = null; }}
            />
          )}

          {/* Extra Images Gallery */}
          {allImages.length > 1 && (
            <div className="grid grid-cols-2 gap-2 px-5 pt-5 md:grid-cols-3 md:px-10">
              {allImages.slice(allVideos.length > 0 ? 0 : 1).map((img, idx) => (
                <img
                  key={idx}
                  src={img}
                  alt={`${cleanTitle} - ${idx + 2}`}
                  className="w-full h-32 md:h-40 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                  loading="lazy"
                  onClick={() => setLightboxIndex(allVideos.length > 0 ? idx : idx + 1)}
                  onError={(e) => { e.currentTarget.src = "/assets/hero-news.jpg"; e.currentTarget.onerror = null; }}
                />
              ))}
            </div>
          )}

          {cleanDesc && (
            <p className="mx-5 mt-8 border-s-4 border-primary/40 ps-5 text-lg font-semibold leading-9 text-muted-foreground md:mx-10">{cleanDesc}</p>
          )}

          {contentBlocks.length > 0 && (
            <div className="article-copy px-5 pb-8 pt-8 md:px-10 md:pt-10">
              {contentBlocks.map((block, index) => {
                if (block.type === "heading") return <h2 key={index} className="article-subheading">{block.text}</h2>;
                if (block.type === "question") return <p key={index} className="article-question">{block.text}</p>;
                if (block.type === "quote") return <blockquote key={index} className="article-quote">{block.text}</blockquote>;
                if (block.type === "ordered") return <p key={index} className="article-list-item"><strong>{index + 1}.</strong> {block.text}</p>;
                if (block.type === "unordered") return <p key={index} className="article-list-item"><strong>•</strong> {block.text}</p>;
                return <p key={index}>{block.text}</p>;
              })}
            </div>
          )}

          {/* Hashtags */}
          {(article as any).hashtags && ((article as any).hashtags as string[]).length > 0 && (
            <div className="flex flex-wrap gap-2 mt-6">
              {((article as any).hashtags as string[]).map((tag, i) => (
                <span key={i} className="inline-block px-3 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-default">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Source section */}
          <div className="mx-5 mt-2 border-t border-border px-0 py-6 md:mx-10">
            {/* Alternative source button */}
            {showAltSource && sourceInfo?.alt_source_url && (
              <a
                href={sourceInfo.alt_source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
              >
                <ExternalLink className="w-4 h-4" />
                المصدر الرسمي
              </a>
            )}

            {/* Original source (only if not hidden) */}
            {!hideSource && article.url && !article.url.startsWith("manual-") && (
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-sm font-medium text-foreground hover:bg-secondary/80 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                {isAr ? "عرض المصدر الأصلي" : "View Original Source"}
              </a>
            )}
          </div>

          <div className="mx-5 flex items-center gap-3 border-t border-border py-6 md:mx-10">
            <span className="text-sm text-muted-foreground">{isAr ? "مشاركة:" : "Share:"}</span>
            <ShareButtons title={cleanTitle} articleId={article.id} slug={articleSlug} author={article.author} description={cleanDesc} />
          </div>

          {/* Site branding footer */}
          {isAr && (
            <div className="mx-5 mt-2 border-t border-border px-5 py-6 text-center md:mx-10">
              <p className="text-sm font-semibold text-foreground">تابع الأخبار عبر موقع القيادة 24</p>
              <p className="text-xs text-muted-foreground mt-1">#القيادة_24</p>
            </div>
          )}
        </article>

        {/* Related Articles */}
        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xl font-bold text-foreground mb-6">{isAr ? "مقالات ذات صلة" : "Related Articles"}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((r) => (
                <Link key={r.id} to={`/article/${r.slug || r.id}`} className="news-card overflow-hidden group">
                  {r.image_url && r.image_url.trim() !== "" && (
                    <img src={r.image_url} alt="" className="w-full h-36 object-cover" loading="lazy" onError={(e) => { e.currentTarget.src = "/assets/hero-news.jpg"; e.currentTarget.onerror = null; }} />
                  )}
                  <div className="p-3">
                    <span className="text-xs text-urgent font-semibold">{r.category}</span>
                    <h3 className="text-sm font-bold text-foreground line-clamp-2 mt-1 group-hover:text-urgent transition-colors">
                      {decodeHtmlEntities(r.title)}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Image Lightbox */}
      {lightboxIndex !== null && allImages[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white z-10"
          >
            <X className="w-6 h-6" />
          </button>

          {allImages.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + allImages.length) % allImages.length); }}
                className="absolute left-4 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % allImages.length); }}
                className="absolute right-4 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <img
            src={allImages[lightboxIndex]}
            alt=""
            className="max-w-[90vw] max-h-[90vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          {allImages.length > 1 && (
            <div className="absolute bottom-4 text-white/60 text-sm">
              {lightboxIndex + 1} / {allImages.length}
            </div>
          )}
        </div>
      )}

      <SiteFooter />
    </div>
  );
};

export default ArticlePage;
