import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Clock3, Menu, Search, Sparkles, TrendingUp, X } from "lucide-react";
import { useArticles } from "@/hooks/useArticles";
import ThemeToggle from "@/components/ThemeToggle";
import ErrorBoundary from "@/components/ErrorBoundary";
import SafeImage from "@/components/SafeImage";
import NewsSlider from "@/components/NewsSlider";

const arCategories = ["الرئيسية", "سياسة", "اقتصاد", "تكنولوجيا", "رياضة", "ثقافة", "صحة", "علوم", "منوعات"];
const enCategories = ["All", "Politics", "Economy", "Technology", "Sports", "Culture", "Health", "Science", "Entertainment"];

const formatDate = (value?: string | null) => value
  ? new Intl.DateTimeFormat("ar", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value))
  : "منذ قليل";

const relativeTime = (value: string | null, now: Date) => {
  if (!value) return "منذ قليل";
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "منذ قليل";
  const minutes = Math.max(0, Math.floor((now.getTime() - timestamp) / 60000));
  if (minutes < 1) return "منذ قليل";
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours === 1 ? "ساعة" : `${hours} ساعة`}`;
  const days = Math.floor(hours / 24);
  return `منذ ${days === 1 ? "يوم" : `${days} أيام`}`;
};

const formatDay = (date: Date) => new Intl.DateTimeFormat("ar", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
}).format(date);

const formatTime = (date: Date) => new Intl.DateTimeFormat("ar", {
  hour: "2-digit", minute: "2-digit", second: "2-digit",
}).format(date);

const Index = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(() => new Date());
  const initialSection = (searchParams.get("section") || "ar") as "ar" | "en";
  const [activeSection, setActiveSection] = useState<"ar" | "en">(initialSection);
  const [activeCategory, setActiveCategory] = useState(initialSection === "ar" ? "الرئيسية" : "All");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const isAr = activeSection === "ar";
  const { articles, loading, totalPages } = useArticles(activeSection, page);
  const categories = isAr ? arCategories : enCategories;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const filtered = useMemo(() => activeCategory === "الرئيسية" || activeCategory === "All"
    ? articles
    : articles.filter((item) => item.category === activeCategory), [activeCategory, articles]);
  const searchResults = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return [];
    return articles.filter((item) => [item.title, item.description, item.content]
      .some((value) => String(value || "").toLocaleLowerCase().includes(needle))).slice(0, 8);
  }, [articles, query]);
  const feed = filtered;
  const tickerArticles = articles.slice(0, 10);
  const sliderArticles = articles.filter((item) => item.image_url?.trim()).slice(0, 10);
  const categoryHighlights = useMemo(() => Object.entries(articles.reduce<Record<string, number>>((counts, article) => {
    const category = article.category || "منوعات";
    counts[category] = (counts[category] || 0) + 1;
    return counts;
  }, {})).sort(([, first], [, second]) => second - first).slice(0, 5), [articles]);

  const latestContentUpdate = articles.reduce<string | null>((latest, item) => {
    if (!item.published_at) return latest;
    if (!latest || new Date(item.published_at) > new Date(latest)) return item.published_at;
    return latest;
  }, null);

  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setMenuOpen(false);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("page");
    setSearchParams(nextParams, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage > 1) nextParams.set("page", String(nextPage));
    else nextParams.delete("page");
    setSearchParams(nextParams, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pageNumbers = (() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
    const numbers: (number | "ellipsis")[] = [1];
    if (page > 3) numbers.push("ellipsis");
    for (let number = Math.max(2, page - 1); number <= Math.min(totalPages - 1, page + 1); number++) numbers.push(number);
    if (page < totalPages - 2) numbers.push("ellipsis");
    numbers.push(totalPages);
    return numbers;
  })();

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#f5f7fb] text-[#142235] dark:bg-[#08111f] dark:text-slate-100" dir={isAr ? "rtl" : "ltr"}>
        <div className="relative overflow-hidden bg-[#081b35] text-white">
          <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(#6da4d9_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-[#c9943e]/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-[11px] text-slate-200 lg:px-8">
            <span className="font-bold">{formatDay(now)}</span>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline">آخر تحديث للمحتوى: {latestContentUpdate ? formatDate(latestContentUpdate) : "بانتظار الأخبار"}</span>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono">{formatTime(now)}</span>
            </div>
          </div>
        </div>

        <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-[#0b1728]/95">
          <div className="mx-auto max-w-7xl px-4 lg:px-8">
            <div className="flex min-h-[76px] items-center justify-between gap-3">
              <button aria-label="فتح القائمة" className="order-1 rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800" onClick={() => setMenuOpen(!menuOpen)}>
                {menuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
              <Link to="/" className="order-2 flex shrink-0 items-center rounded-2xl bg-white px-2 py-1 shadow-[0_8px_28px_rgba(16,35,60,0.12)] transition hover:-translate-y-0.5 lg:order-1" aria-label="القيادة 24 - الرئيسية">
                <img src="/assets/alqiyada24-logo.png" alt="القيادة 24" className="h-12 w-auto object-contain sm:h-14" />
              </Link>
              <nav className={`${menuOpen ? "absolute inset-x-4 top-[82px] flex" : "hidden"} order-3 flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl lg:static lg:order-2 lg:flex lg:flex-1 lg:flex-row lg:items-center lg:justify-center lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none dark:border-slate-700 dark:bg-[#111c2c] lg:dark:bg-transparent`} aria-label="التنقل الرئيسي">
                {categories.slice(0, 6).map((category) => <button key={category} onClick={() => selectCategory(category)} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${activeCategory === category ? "bg-[#10233c] text-white dark:bg-[#c9943e]" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}>{category}</button>)}
                <Link to="/archive" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">الأرشيف</Link>
              </nav>
              <div className="order-4 flex items-center gap-1.5 lg:order-3">
                <button aria-label="بحث" className={`rounded-xl p-2.5 transition ${searchOpen ? "bg-[#10233c] text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`} onClick={() => { setSearchOpen(!searchOpen); setQuery(""); }}><Search size={19} /></button>
                <ThemeToggle />
              </div>
            </div>
            {searchOpen && <div className="relative border-t border-slate-100 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 focus-within:border-[#c9943e] dark:border-slate-700 dark:bg-[#111c2c]"><Search size={18} className="shrink-0 text-slate-400" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في أخبار القيادة 24..." className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" /><button aria-label="إغلاق البحث" onClick={() => { setSearchOpen(false); setQuery(""); }}><X size={17} className="text-slate-400" /></button></div>
              {query && <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-[#111c2c]">{searchResults.length ? searchResults.map((item) => <Link key={item.id} to={`/article/${item.slug || item.id}`} onClick={() => setSearchOpen(false)} className="block rounded-xl p-3 hover:bg-slate-50 dark:hover:bg-slate-800"><span className="text-[11px] font-bold text-[#c9943e]">{item.category || "خبر"}</span><div className="mt-1 text-sm font-black">{item.title}</div></Link>) : <div className="p-4 text-center text-sm text-slate-500">لا توجد نتائج مطابقة</div>}</div>}
            </div>}
          </div>
          <div className="border-t border-slate-100 dark:border-slate-800"><div className="mx-auto flex max-w-7xl items-center gap-3 overflow-hidden px-4 py-2.5 lg:px-8"><span className="flex shrink-0 items-center gap-2 text-xs font-black text-[#c14532]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#c14532]" /> عاجل</span><span className="h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />{tickerArticles.length > 0 && <div className="min-w-0 flex-1 overflow-hidden" aria-label="آخر الأخبار العاجلة"><div className="urgent-ticker-track flex w-max items-center whitespace-nowrap hover:[animation-play-state:paused]">{[0, 1].map((copy) => <div key={copy} className="flex shrink-0 items-center gap-6 pe-6" dir="rtl" aria-hidden={copy === 1}>{tickerArticles.map((item, index) => <span key={`${copy}-${item.id}`} className="inline-flex shrink-0 items-center gap-6"><Link to={`/article/${item.slug || item.id}`} className="text-xs font-bold text-slate-600 transition-colors hover:text-[#c9943e] dark:text-slate-300">{item.title}</Link>{index < tickerArticles.length - 1 && <span className="text-[#c9943e]" aria-hidden="true">◆</span>}</span>)}</div>)}</div></div>}</div></div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
          <NewsSlider articles={sliderArticles} now={now} />
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-[#c14532]"><TrendingUp size={15} /> الأكثر متابعة</div><h2 className="text-2xl font-black sm:text-3xl">آخر الأخبار</h2></div><div className="flex gap-2 overflow-x-auto pb-1">{categories.map((category) => <button key={category} onClick={() => setActiveCategory(category)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${activeCategory === category ? "border-[#10233c] bg-[#10233c] text-white dark:border-[#c9943e] dark:bg-[#c9943e]" : "border-slate-200 bg-white text-slate-500 hover:border-[#c9943e] dark:border-slate-700 dark:bg-[#111c2c]"}`}>{category}</button>)}</div></div>
          {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" /><div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" /><div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" /></div> : feed.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{feed.map((item, index) => <Link key={item.id} to={`/article/${item.slug || item.id}`} className={`group overflow-hidden rounded-3xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 dark:border-slate-800 dark:bg-[#111c2c] ${item.image_url ? "sm:col-span-1" : ""}`}>{item.image_url && <div className="relative aspect-[16/9] overflow-hidden"><SafeImage src={item.image_url} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-black text-[#10233c]">{item.category || "عام"}</span></div>}<div className="p-5"><div className="mb-3 flex items-center gap-2 text-xs text-slate-400"><Clock3 size={13} /> {relativeTime(item.published_at, now)}</div><h3 className="line-clamp-3 text-lg font-black leading-7">{item.title}</h3><p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.description || "تغطية خاصة وتحليل موجز لأبرز تفاصيل الخبر."}</p><span className="mt-5 inline-flex items-center gap-2 text-xs font-black text-[#c9943e]">اقرأ القصة <ArrowLeft size={14} /></span></div></Link>)}</div> : <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111c2c]"><div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#c9943e] dark:bg-amber-950/30"><Sparkles /></div><h3 className="text-xl font-black">المنصة جاهزة لاستقبال الأخبار</h3><p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">ستظهر القصص الجديدة تلقائيًا عند وصولها من المصادر.</p></div>}
          {!loading && totalPages > 1 && <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="ترقيم صفحات الأخبار"><button onClick={() => setPage(page - 1)} disabled={page <= 1} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 transition hover:border-[#c9943e] disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-700 dark:bg-[#111c2c] dark:text-slate-300">السابق</button>{pageNumbers.map((number, index) => number === "ellipsis" ? <span key={`ellipsis-${index}`} className="px-1 text-slate-400">…</span> : <button key={number} onClick={() => setPage(number)} aria-current={number === page ? "page" : undefined} className={`h-10 min-w-10 rounded-xl px-3 text-sm font-black transition ${number === page ? "bg-[#10233c] text-white dark:bg-[#c9943e]" : "border border-slate-200 bg-white text-slate-600 hover:border-[#c9943e] dark:border-slate-700 dark:bg-[#111c2c] dark:text-slate-300"}`}>{number}</button>)}<button onClick={() => setPage(page + 1)} disabled={page >= totalPages} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 transition hover:border-[#c9943e] disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-700 dark:bg-[#111c2c] dark:text-slate-300">التالي</button></nav>}
          <section className="mt-12 grid gap-5 border-y border-slate-200 py-8 md:grid-cols-[1.2fr_1fr_0.8fr] dark:border-slate-800">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c2c]">
              <div className="mb-4 flex items-center justify-between"><div><div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#c14532]">متابعة التحرير</div><h2 className="mt-1 text-lg font-black">أحدث القصص</h2></div><TrendingUp size={18} className="text-[#c9943e]" /></div>
              <div className="space-y-3">{articles.slice(0, 3).map((item, index) => <Link key={item.id} to={`/article/${item.slug || item.id}`} className="flex items-start gap-3 rounded-2xl p-2 transition hover:bg-slate-50 dark:hover:bg-slate-800"><span className="font-mono text-lg font-black text-[#c9943e]">0{index + 1}</span><span className="line-clamp-2 text-sm font-bold leading-6">{item.title}</span></Link>)}</div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c2c]"><div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#c14532]">خريطة التغطية</div><h2 className="mt-1 text-lg font-black">الأقسام النشطة</h2><div className="mt-4 space-y-3">{categoryHighlights.map(([category, count]) => <button key={category} onClick={() => selectCategory(category)} className="flex w-full items-center justify-between text-sm font-bold text-slate-600 transition hover:text-[#c9943e] dark:text-slate-300"><span>{category}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 dark:bg-slate-800">{count}</span></button>)}</div></div>
            <div className="rounded-3xl bg-[#10233c] p-5 text-white shadow-xl shadow-[#10233c]/10"><div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#e5b761]">القيادة 24</div><h2 className="mt-1 text-lg font-black">استكشف المزيد</h2><p className="mt-3 text-sm leading-7 text-slate-300">انتقل بين الصفحات للوصول إلى التغطية الأقدم، أو افتح الأرشيف لمشاهدة الأخبار مرتبة زمنيًا.</p><div className="mt-5 flex flex-wrap gap-2"><Link to="/archive" className="rounded-xl bg-[#c9943e] px-3 py-2 text-xs font-black text-[#10233c] transition hover:bg-[#e5b761]">فتح الأرشيف</Link>{page < totalPages && <button onClick={() => setPage(page + 1)} className="rounded-xl border border-white/20 px-3 py-2 text-xs font-black text-white transition hover:bg-white/10">الأخبار الأقدم</button>}</div></div>
          </section>
        </main>
        <footer className="bg-[#081b35] px-4 py-10 text-white"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 sm:flex-row sm:items-end"><div className="flex items-center gap-4"><img src="/assets/alqiyada24-logo.png" alt="القيادة 24" className="h-12 w-auto rounded-lg bg-white p-1" /><p className="max-w-sm text-sm leading-7 text-slate-400">نحو صحافة عربية أكثر وضوحًا، وأقرب إلى القارئ، وأبعد عن ضجيج العناوين.</p></div><div className="flex gap-5 text-sm font-bold text-slate-300"><Link to="/archive" className="hover:text-amber-300">الأرشيف</Link><a href="mailto:hello@nawaqes7.github.io/shibam" className="hover:text-amber-300">تواصل معنا</a></div></div><div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-5 text-xs text-slate-500">© {now.getFullYear()} القيادة 24. جميع الحقوق محفوظة.</div></footer>
      </div>
    </ErrorBoundary>
  );
};

export default Index;
