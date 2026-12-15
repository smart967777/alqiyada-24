import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Menu, X, Radio, ChevronLeft, Play, Clock3, ArrowLeft, Flame } from "lucide-react";
import { useArticles, type DBArticle } from "@/hooks/useArticles";
import { useSiteConfig, useLiveCoverage } from "@/hooks/useSiteConfig";
import SafeImage from "@/components/SafeImage";
import ErrorBoundary from "@/components/ErrorBoundary";
import SiteFooter from "@/components/SiteFooter";

const BLUE = "#0667d9";
const RED = "#df1f2d";

const slugOf = (a: DBArticle) => `/article/${a.slug || a.id}`;
const hasImage = (a: DBArticle) => Boolean(a.image_url?.trim());
const decode = (value: string | null | undefined) => (value || "").replace(/<[^>]*>/g, "").trim();
const relativeTime = (value: string | null) => {
  if (!value) return "منذ قليل";
  const ts = Date.parse(value);
  if (!Number.isFinite(ts)) return "منذ قليل";
  const minutes = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (minutes < 1) return "منذ قليل";
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
};

function Header({ categories }: { categories: string[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { articles } = useArticles("ar", 1);
  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return [];
    return articles.filter((a) => `${a.title} ${a.description || ""}`.toLocaleLowerCase().includes(needle)).slice(0, 8);
  }, [articles, query]);
  const nav = ["الرئيسية", ...categories.filter((c) => c !== "الرئيسية")].slice(0, 10);

  return <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur" dir="rtl">
    <div className="mx-auto max-w-[1360px] px-4">
      <div className="flex min-h-[62px] items-center justify-between gap-3">
        <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label="القائمة" onClick={() => setMenuOpen((v) => !v)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
        <Link to="/" className="order-2 flex shrink-0 items-center lg:order-1"><img src="/assets/alqiyada24-logo.png" alt="القيادة 24" className="h-12 w-auto object-contain" /></Link>
        <nav className="order-1 hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:order-2 lg:flex" aria-label="التنقل الرئيسي">
          {nav.map((item) => <Link key={item} to={item === "الرئيسية" ? "/" : `/section?category=${encodeURIComponent(item)}`} className="whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-bold text-slate-700 transition hover:bg-blue-50 hover:text-[#0667d9]">{item}</Link>)}
        </nav>
        <div className="order-3 flex items-center gap-1">
          <span className="hidden items-center gap-1 rounded-full bg-slate-950 px-3 py-1.5 text-xs font-bold text-white sm:flex"><Radio size={13} /> بث مباشر</span>
          <button aria-label="بحث" onClick={() => setSearchOpen((v) => !v)} className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"><Search size={20} /></button>
        </div>
      </div>
      {menuOpen && <nav className="flex flex-col border-t border-slate-100 py-2 lg:hidden">{nav.map((item) => <Link key={item} to={item === "الرئيسية" ? "/" : `/section?category=${encodeURIComponent(item)}`} onClick={() => setMenuOpen(false)} className="rounded px-3 py-2.5 text-sm font-bold hover:bg-slate-50">{item}</Link>)}</nav>}
      {searchOpen && <div className="relative border-t border-slate-100 py-3"><div className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2.5"><Search size={18} className="text-slate-400" /><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في القيادة 24..." className="w-full bg-transparent text-sm outline-none" /><button aria-label="إغلاق البحث" onClick={() => { setSearchOpen(false); setQuery(""); }}><X size={17} className="text-slate-400" /></button></div>{query && <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-xl border bg-white p-2 shadow-2xl">{results.length ? results.map((a) => <Link key={a.id} to={slugOf(a)} onClick={() => setSearchOpen(false)} className="flex gap-3 rounded-lg p-2 hover:bg-slate-50">{hasImage(a) && <SafeImage src={a.image_url!} alt={a.title} className="h-14 w-20 shrink-0 rounded object-cover" />}<span className="text-sm font-bold leading-6">{a.title}</span></Link>) : <div className="p-4 text-center text-sm text-slate-500">لا توجد نتائج</div>}</div>}</div>}
    </div>
  </header>;
}

function BreakingTicker({ articles, label }: { articles: DBArticle[]; label: string }) {
  const links = articles.slice(0, 12);
  if (!links.length) return null;
  return <div className="border-b bg-white" dir="rtl"><div className="mx-auto flex max-w-[1360px] items-center gap-3 px-4 py-2"><span className="flex shrink-0 items-center gap-1.5 rounded-sm bg-[#df1f2d] px-2.5 py-1 text-xs font-black text-white"><Flame size={13} />{label}</span><div className="min-w-0 flex-1 overflow-hidden"><div className="ticker-track flex w-max items-center gap-10 whitespace-nowrap hover:[animation-play-state:paused]">{[0, 1].map((copy) => <div key={copy} className="flex shrink-0 items-center gap-10" aria-hidden={copy === 1}>{links.map((a) => <Link key={`${copy}-${a.id}`} to={slugOf(a)} className="text-sm font-bold text-slate-700 hover:text-[#df1f2d]">{a.title}</Link>)}</div>)}</div></div></div></div>;
}

function SectionHeading({ title, href, dark = false }: { title: string; href?: string; dark?: boolean }) {
  return <div className={`mb-5 flex items-center justify-between border-b ${dark ? "border-white/20" : "border-slate-200"} pb-2`} dir="rtl"><h2 className={`flex items-center gap-2 text-xl font-black sm:text-2xl ${dark ? "text-white" : "text-slate-950"}`}><span className="h-2 w-2 rounded-full bg-[#0667d9]" />{title}</h2>{href && <Link to={href} className={`flex items-center gap-1 text-sm font-bold ${dark ? "text-blue-300" : "text-[#0667d9]"}`}>المزيد <ChevronLeft size={16} /></Link>}</div>;
}

function SideStory({ article, compact = false }: { article: DBArticle; compact?: boolean }) {
  return <Link to={slugOf(article)} className="group flex gap-3" dir="rtl">{hasImage(article) && <div className={`${compact ? "h-16 w-24" : "h-20 w-28"} shrink-0 overflow-hidden rounded-lg bg-slate-100`}><SafeImage src={article.image_url!} alt={article.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" /></div>}<div className="min-w-0"><span className="text-[11px] font-bold text-[#0667d9]">{article.category || "أخبار"}</span><h3 className={`${compact ? "line-clamp-2 text-sm" : "line-clamp-3 text-[15px]"} font-bold leading-6 text-slate-900 group-hover:text-[#0667d9]`}>{article.title}</h3><span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400"><Clock3 size={11} />{relativeTime(article.published_at)}</span></div></Link>;
}

function ImageCard({ article, dark = false, horizontal = false }: { article: DBArticle; dark?: boolean; horizontal?: boolean }) {
  return <Link to={slugOf(article)} className={`group ${horizontal ? "flex gap-3" : "block"}`} dir="rtl">{hasImage(article) && <div className={`${horizontal ? "h-20 w-28 shrink-0" : "aspect-[16/9] w-full"} relative overflow-hidden rounded-lg bg-slate-100`}><SafeImage src={article.image_url!} alt={article.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />{article.video_url && <span className="absolute inset-0 m-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white"><Play size={15} /></span>}</div>}<div className={horizontal ? "min-w-0" : ""}><span className={`mt-2 block text-[11px] font-bold ${dark ? "text-blue-300" : "text-[#0667d9]"}`}>{article.category || "أخبار"}</span><h3 className={`${horizontal ? "line-clamp-2" : "line-clamp-2"} text-[15px] font-black leading-6 ${dark ? "text-white group-hover:text-blue-300" : "text-slate-900 group-hover:text-[#0667d9]"}`}>{article.title}</h3>{!horizontal && <span className={`text-[11px] ${dark ? "text-slate-400" : "text-slate-400"}`}>{relativeTime(article.published_at)}</span>}</div></Link>;
}

function CategorySection({ category, articles }: { category: string; articles: DBArticle[] }) {
  const visual = articles.filter(hasImage).slice(0, 5);
  const text = articles.filter((a) => !visual.some((v) => v.id === a.id)).slice(0, 4);
  if (!visual.length && !text.length) return null;
  const lead = visual[0] || articles[0];
  return <section className="mx-auto max-w-[1360px] px-4 py-8" dir="rtl"><SectionHeading title={category} href={`/section?category=${encodeURIComponent(category)}`} /><div className="grid gap-6 lg:grid-cols-[1.25fr_1fr_0.85fr]"><div>{hasImage(lead) ? <Link to={slugOf(lead)} className="group block"><div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-slate-100"><SafeImage src={lead.image_url!} alt={lead.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-14"><h3 className="text-lg font-black leading-8 text-white">{lead.title}</h3></div></div></Link> : <SideStory article={lead} />}</div><div className="grid grid-cols-2 gap-4">{visual.slice(1, 5).map((a) => <ImageCard key={a.id} article={a} />)}</div><div className="space-y-4 rounded-xl bg-slate-50 p-4">{text.length ? text.map((a) => <SideStory key={a.id} article={a} compact />) : articles.slice(1, 5).map((a) => <SideStory key={a.id} article={a} compact />)}</div></div></section>;
}

function Homepage() {
  const { articles, loading } = useArticles("ar", 1);
  const config = useSiteConfig();
  const live = useLiveCoverage(config.liveEnabled);
  const [tab, setTab] = useState("latest");
  const visual = articles.filter(hasImage);
  const hero = visual[0] || articles[0];
  const heroSide = visual.slice(1, 5);
  const latest = articles.slice(0, 12);
  const categories = useMemo(() => {
    const map = new Map<string, DBArticle[]>();
    articles.forEach((a) => { const key = (a.category || "منوعات").trim() || "منوعات"; if (!map.has(key)) map.set(key, []); map.get(key)!.push(a); });
    return [...map.entries()].filter(([, list]) => list.length >= 3).slice(0, 8);
  }, [articles]);
  const mostRead = articles.slice(4, 12);
  const media = articles.filter((a) => a.video_url && hasImage(a)).slice(0, 5);
  const archivePages = Math.ceil(articles.length / 30);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("alqiada24-theme", "light");
  }, []);

  const heroBlock = !loading && hero && <section className="mx-auto max-w-[1360px] px-4 pb-8 pt-5" dir="rtl"><div className="mb-4 flex justify-center gap-2"><button onClick={() => setTab("latest")} className={`rounded-full px-5 py-2 text-xs font-black ${tab === "latest" ? "bg-[#0667d9] text-white" : "bg-slate-100 text-slate-600"}`}>أهم الأخبار</button><button onClick={() => setTab("new") } className={`rounded-full px-5 py-2 text-xs font-black ${tab === "new" ? "bg-[#0667d9] text-white" : "bg-slate-100 text-slate-600"}`}>الأحدث</button></div><div className="grid gap-6 lg:grid-cols-[280px_1fr_280px]"><aside className="order-2 space-y-4 lg:order-1"><SectionHeading title="آخر الأخبار" href="/archive" />{latest.slice(0, 5).map((a) => <SideStory key={a.id} article={a} compact />)}</aside><div className="order-1 lg:order-2"><Link to={slugOf(hero)} className="group block"><div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">{hasImage(hero) && <SafeImage src={hero.image_url!} alt={hero.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" loading="eager" />}<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-5 pt-20"><span className="mb-2 inline-flex rounded bg-[#df1f2d] px-2 py-1 text-xs font-black text-white">عاجل</span><h1 className="text-xl font-black leading-8 text-white sm:text-3xl">{hero.title}</h1>{hero.description && <p className="mt-2 line-clamp-2 text-sm text-slate-200">{decode(hero.description)}</p>}</div></div></Link><div className="mt-4 grid gap-3 sm:grid-cols-2">{heroSide.slice(0, 4).map((a) => <SideStory key={a.id} article={a} compact />)}</div></div><aside className="order-3 space-y-4"><SectionHeading title="مختارات" /><div className="space-y-4">{heroSide.slice(4, 8).length ? heroSide.slice(4, 8).map((a) => <ImageCard key={a.id} article={a} horizontal />) : latest.slice(5, 9).map((a) => <SideStory key={a.id} article={a} compact />)}</div></aside></div></section>;

  return <ErrorBoundary><div dir="rtl" className="min-h-screen bg-white text-slate-900"><Header categories={config.navCategories} /><BreakingTicker articles={articles} label={config.ticker.label || "عاجل"} />{loading ? <div className="mx-auto max-w-[1360px] px-4 py-12"><div className="aspect-[16/7] animate-pulse rounded-xl bg-slate-100" /></div> : <>{heroBlock}<section className="border-y border-slate-100 bg-slate-50 py-8"><div className="mx-auto max-w-[1360px] px-4"><SectionHeading title="الأخبار العاجلة والأحدث" href="/archive" /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{latest.slice(0, 8).map((a) => <ImageCard key={a.id} article={a} />)}</div></div></section>{live.length > 0 && <section className="mx-auto max-w-[1360px] px-4 pt-8"><div className="rounded-xl border border-red-100 bg-red-50 p-4"><div className="mb-3 flex items-center gap-2"><span className="rounded bg-[#df1f2d] px-2 py-1 text-xs font-black text-white">مباشر</span><h2 className="font-black">التغطية المباشرة</h2></div><div className="grid gap-2 sm:grid-cols-2">{live.slice(0, 6).map((item) => <div key={item.id} className="flex gap-2 text-sm font-bold"><span className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#df1f2d]" />{item.text}</div>)}</div></div></section>}{categories.map(([category, list]) => <CategorySection key={category} category={category} articles={list} />)}<section className="bg-slate-50 py-10"><div className="mx-auto max-w-[1360px] px-4"><SectionHeading title="مختارات القيادة" href="/archive" /><div className="grid gap-4 md:grid-cols-2">{mostRead.map((a, i) => <Link key={a.id} to={slugOf(a)} className="flex items-start gap-3 rounded-xl bg-white p-3 shadow-sm transition hover:-translate-y-0.5" dir="rtl"><span className="text-3xl font-black leading-none text-slate-200">{i + 1}</span>{hasImage(a) && <SafeImage src={a.image_url!} alt={a.title} className="h-16 w-24 shrink-0 rounded-lg object-cover" loading="lazy" />}<div><h3 className="line-clamp-2 text-sm font-black leading-6">{a.title}</h3><span className="text-[11px] text-slate-400">{relativeTime(a.published_at)}</span></div></Link>)}</div></div></section>{media.length > 0 && <section className="bg-[#101114] py-10 text-white"><div className="mx-auto max-w-[1360px] px-4"><SectionHeading title="فيديو" href="/archive" dark /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">{media.map((a) => <ImageCard key={a.id} article={a} dark />)}</div></div></section>}{archivePages > 1 && <section className="mx-auto max-w-[1360px] px-4 py-8"><div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm"><h2 className="mb-4 text-lg font-black">الأخبار الأقدم</h2><div className="flex flex-wrap items-center justify-center gap-2">{Array.from({ length: archivePages }, (_, i) => i + 1).map((page) => <Link key={page} to={`/archive${page === 1 ? "" : `?page=${page}`}`} className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-3 text-sm font-black transition ${page === 1 ? "bg-[#0667d9] text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#0667d9]"}`}>{page}</Link>)}<Link to={`/archive?page=${archivePages}`} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-black text-white">الأقدم ←</Link></div></div></section>}<section className="mx-auto max-w-[1360px] px-4 py-8"><div className="flex items-center justify-between rounded-xl bg-gradient-to-l from-[#075ed0] to-[#123b86] p-6 text-white"><div><h2 className="text-xl font-black">تابع القيادة 24 أولًا بأول</h2><p className="mt-1 text-sm text-blue-100">أخبار عربية متجددة، تغطيات خاصة، وتحليلات واضحة.</p></div><Link to="/archive" className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-black text-[#075ed0]">كل الأخبار <ArrowLeft size={16} /></Link></div></section></>}</div><SiteFooter /><style>{`@keyframes tickerScroll {0%{transform:translateX(-50%)}100%{transform:translateX(0)}} .ticker-track{animation:tickerScroll 55s linear infinite}`}</style></ErrorBoundary>;
}

export default Homepage;
