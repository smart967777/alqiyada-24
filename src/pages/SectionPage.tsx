import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Clock3 } from "lucide-react";
import { useArticles, type DBArticle } from "@/hooks/useArticles";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import SafeImage from "@/components/SafeImage";
import SiteFooter from "@/components/SiteFooter";

const relativeTime = (value: string | null) => {
  if (!value) return "منذ قليل";
  const ts = Date.parse(value);
  if (!Number.isFinite(ts)) return "منذ قليل";
  const minutes = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours === 1 ? "ساعة" : `${hours} ساعة`}`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
};

const SectionPage = () => {
  const [params] = useSearchParams();
  const category = params.get("category") || "الرئيسية";
  const { articles, loading } = useArticles("ar", 1);
  const config = useSiteConfig();
  const [now] = useState(() => Date.now());

  const list = useMemo(() => (category === "الرئيسية"
    ? articles
    : articles.filter((a) => a.category === category)), [articles, category]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [category]);

  const lead: DBArticle | undefined = list[0];
  const rest = list.slice(1);

  return (
    <div dir="rtl" className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-[1290px] items-center justify-between px-4">
          <div className="hidden gap-1 lg:flex">
            {config.navCategories.slice(0, 8).map((c) => (
              <Link key={c} to={`/section?category=${encodeURIComponent(c)}`} className={`rounded px-2.5 py-2 text-[15px] font-bold ${c === category ? "text-[#0075ff]" : "text-gray-800 hover:text-[#0075ff]"}`}>{c}</Link>
            ))}
          </div>
          <Link to="/" aria-label="القيادة 24 الرئيسية"><img src="/assets/alqiyada24-logo.png" alt="القيادة 24" className="h-11 w-auto object-contain" /></Link>
          <Link to="/" className="rounded bg-gray-900 px-3.5 py-1.5 text-xs font-bold text-white">الرئيسية</Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1290px] px-4 py-6">
        <h1 className="mb-6 border-b-2 border-gray-900 pb-2 text-2xl font-black">{category === "الرئيسية" ? "كل الأخبار" : category}</h1>
        {loading ? (
          <div className="space-y-4"><div className="aspect-[16/7] animate-pulse rounded bg-gray-100" /><div className="h-24 animate-pulse rounded bg-gray-100" /></div>
        ) : list.length === 0 ? (
          <p className="py-16 text-center text-gray-500">لا توجد أخبار في هذا القسم حالياً.</p>
        ) : (
          <>
            {lead && (
              <Link to={`/article/${lead.slug || lead.id}`} className="group mb-8 block">
                {lead.image_url && <div className="aspect-[16/7] overflow-hidden rounded bg-gray-100"><SafeImage src={lead.image_url} alt={lead.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" /></div>}
                <h2 className="mt-3 text-2xl font-black leading-9 group-hover:text-[#0075ff]">{lead.title}</h2>
                {lead.description && <p className="mt-2 line-clamp-2 text-gray-600">{lead.description}</p>}
              </Link>
            )}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((a) => (
                <Link key={a.id} to={`/article/${a.slug || a.id}`} className="group block">
                  {a.image_url && <div className="aspect-video overflow-hidden rounded bg-gray-100"><SafeImage src={a.image_url} alt={a.title} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" /></div>}
                  <h3 className="mt-2 line-clamp-2 text-[15px] font-bold leading-6 group-hover:text-[#0075ff]">{a.title}</h3>
                  <span className="mt-1 flex items-center gap-1 text-xs text-gray-500"><Clock3 size={12} />{relativeTime(a.published_at)}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
};

export default SectionPage;
