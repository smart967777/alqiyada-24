import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Clock3, Menu, Search, Sparkles, TrendingUp, X } from "lucide-react";
import { useArticles } from "@/hooks/useArticles";
import ThemeToggle from "@/components/ThemeToggle";
import ErrorBoundary from "@/components/ErrorBoundary";
import SafeImage from "@/components/SafeImage";

const arCategories = ["الرئيسية", "سياسة", "اقتصاد", "تكنولوجيا", "رياضة", "ثقافة", "صحة", "علوم", "منوعات"];
const enCategories = ["All", "Politics", "Economy", "Technology", "Sports", "Culture", "Health", "Science", "Entertainment"];
const fallbackImages = ["/assets/hero-news.jpg", "/assets/politics-news.jpg", "/assets/economy-news.jpg", "/assets/tech-news.jpg", "/assets/sports-news.jpg"];

const formatDate = (value?: string | null) => value
  ? new Intl.DateTimeFormat("ar", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value))
  : "منذ قليل";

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
  const [page] = useState(Number(searchParams.get("page") || 1));
  const isAr = activeSection === "ar";
  const { articles, loading, totalCount } = useArticles(activeSection, page);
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
  const lead = filtered[0];
  const secondary = filtered.slice(1, 5);
  const feed = filtered.slice(5);
  const latestContentUpdate = articles.reduce<string | null>((latest, item) => {
    if (!item.published_at) return latest;
    if (!latest || new Date(item.published_at) > new Date(latest)) return item.published_at;
    return latest;
  }, null);

  const changeSection = (section: "ar" | "en") => {
    setActiveSection(section);
    setActiveCategory(section === "ar" ? "الرئيسية" : "All");
    const params = new URLSearchParams(searchParams);
    params.set("section", section);
    setSearchParams(params, { replace: true });
  };

  const imageFor = (index: number, url?: string | null) => url || fallbackImages[index % fallbackImages.length];
  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
          <div className="border-t border-slate-100 dark:border-slate-800"><div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-2.5 lg:px-8"><span className="flex shrink-0 items-center gap-2 text-xs font-black text-[#c14532]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#c14532]" /> عاجل</span><span className="h-4 w-px bg-slate-200 dark:bg-slate-700" /><span className="whitespace-nowrap text-xs font-semibold text-slate-500">متابعة مستمرة لأهم التطورات المحلية والعالمية لحظة بلحظة</span><button onClick={() => changeSection(isAr ? "en" : "ar")} className="mr-auto shrink-0 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">{isAr ? "English Edition" : "النسخة العربية"}</button></div></div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-7 lg:px-8 lg:py-10">
          <section className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800"><div><p className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-[#c9943e]"><Sparkles size={14} /> نبض الأخبار</p><h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">نقرأ المشهد،<br /><span className="text-[#c9943e]">ونخبرك بما وراء الخبر.</span></h1></div><p className="max-w-xs text-sm leading-7 text-slate-500 dark:text-slate-400">منصة إخبارية عربية مستقلة تجمع الخبر العاجل مع القراءة الأعمق والتحليل الأكثر وضوحًا.</p></section>
          <section className="mb-10 grid gap-5 lg:grid-cols-12">
            {lead ? <Link to={`/article/${lead.slug || lead.id}`} className="group relative min-h-[390px] overflow-hidden rounded-[2rem] bg-[#12243c] lg:col-span-7"><SafeImage src={imageFor(0, lead.image_url)} alt={lead.title} fallbackLabel={lead.title} className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-[#08111f] via-[#08111f]/45 to-transparent" /><div className="relative flex h-full flex-col justify-end p-6 text-white sm:p-9"><span className="mb-4 w-fit rounded-full bg-[#c9943e] px-3 py-1 text-xs font-black">{lead.category || "الأبرز"}</span><h2 className="max-w-2xl text-2xl font-black leading-tight sm:text-4xl">{lead.title}</h2><div className="mt-4 flex items-center gap-3 text-xs text-slate-300"><Clock3 size={14} /> {formatDate(lead.published_at)} <span>•</span> قراءة في 4 دقائق</div></div></Link> : <div className="flex min-h-[390px] items-end rounded-[2rem] bg-gradient-to-br from-[#10233c] via-[#173a5d] to-[#c9943e] p-7 text-white lg:col-span-7"><div><span className="mb-4 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-black backdrop-blur">الواجهة الرئيسية</span><h2 className="max-w-xl text-3xl font-black leading-tight sm:text-5xl">أخبارك في مكان واحد.<br />بأسلوب يليق بك.</h2><p className="mt-4 max-w-md text-sm leading-7 text-slate-200">ستظهر أحدث الأخبار تلقائيًا عند وصولها من المصادر النشطة.</p></div></div>}
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-5">{secondary.length ? secondary.map((item, index) => <Link key={item.id} to={`/article/${item.slug || item.id}`} className="group relative min-h-[185px] overflow-hidden rounded-3xl bg-[#10233c]"><SafeImage src={imageFor(index + 1, item.image_url)} alt={item.title} fallbackLabel={item.title} className="absolute inset-0 h-full w-full object-cover opacity-65 transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-[#08111f] to-transparent" /><div className="relative flex h-full flex-col justify-end p-5 text-white"><span className="mb-2 text-[11px] font-black text-amber-300">{item.category || "خبر"}</span><h3 className="line-clamp-3 text-base font-black leading-6">{item.title}</h3></div></Link>) : ["قراءة سياسية هادئة وسط ضجيج العناوين", "اقتصاد جديد وفرص تتشكل الآن"].map((title) => <div key={title} className="flex min-h-[185px] flex-col justify-end rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111c2c]"><span className="mb-3 text-[11px] font-black text-[#c9943e]">قريبًا</span><h3 className="text-lg font-black leading-7">{title}</h3><p className="mt-2 text-xs text-slate-500">سيظهر المحتوى عند وصول الأخبار.</p></div>)}</div>
          </section>
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-[#c14532]"><TrendingUp size={15} /> الأكثر متابعة</div><h2 className="text-2xl font-black sm:text-3xl">آخر الأخبار</h2></div><div className="flex gap-2 overflow-x-auto pb-1">{categories.map((category) => <button key={category} onClick={() => setActiveCategory(category)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${activeCategory === category ? "border-[#10233c] bg-[#10233c] text-white dark:border-[#c9943e] dark:bg-[#c9943e]" : "border-slate-200 bg-white text-slate-500 hover:border-[#c9943e] dark:border-slate-700 dark:bg-[#111c2c]"}`}>{category}</button>)}</div></div>
          {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" /><div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" /><div className="h-72 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" /></div> : feed.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{feed.map((item, index) => <Link key={item.id} to={`/article/${item.slug || item.id}`} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 dark:border-slate-800 dark:bg-[#111c2c]"><div className="relative aspect-[16/9] overflow-hidden"><SafeImage src={imageFor(index + 2, item.image_url)} alt={item.title} fallbackLabel={item.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-black text-[#10233c]">{item.category || "عام"}</span></div><div className="p-5"><div className="mb-3 flex items-center gap-2 text-xs text-slate-400"><Clock3 size={13} /> {formatDate(item.published_at)}</div><h3 className="line-clamp-3 text-lg font-black leading-7">{item.title}</h3><p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.description || "تغطية خاصة وتحليل موجز لأبرز تفاصيل الخبر."}</p><span className="mt-5 inline-flex items-center gap-2 text-xs font-black text-[#c9943e]">اقرأ القصة <ArrowLeft size={14} /></span></div></Link>)}</div> : <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111c2c]"><div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#c9943e] dark:bg-amber-950/30"><Sparkles /></div><h3 className="text-xl font-black">المنصة جاهزة لاستقبال الأخبار</h3><p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">ستظهر القصص الجديدة تلقائيًا عند وصولها من المصادر.</p></div>}
          <section className="mt-12 grid gap-4 border-y border-slate-200 py-6 sm:grid-cols-3 dark:border-slate-800"><div><div className="text-2xl font-black text-[#10233c] dark:text-white">{totalCount || "—"}</div><div className="mt-1 text-xs font-bold text-slate-500">قصة في الأرشيف</div></div><div><div className="text-2xl font-black text-[#c9943e]">24/7</div><div className="mt-1 text-xs font-bold text-slate-500">تغطية مستمرة</div></div><div><div className="text-2xl font-black text-[#10233c] dark:text-white">عربي</div><div className="mt-1 text-xs font-bold text-slate-500">منصة مستقلة بصوت واضح</div></div></section>
        </main>
        <footer className="bg-[#081b35] px-4 py-10 text-white"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 sm:flex-row sm:items-end"><div className="flex items-center gap-4"><img src="/assets/alqiyada24-logo.png" alt="القيادة 24" className="h-12 w-auto rounded-lg bg-white p-1" /><p className="max-w-sm text-sm leading-7 text-slate-400">نحو صحافة عربية أكثر وضوحًا، وأقرب إلى القارئ، وأبعد عن ضجيج العناوين.</p></div><div className="flex gap-5 text-sm font-bold text-slate-300"><Link to="/archive" className="hover:text-amber-300">الأرشيف</Link><a href="mailto:hello@nawaqes7.github.io/shibam" className="hover:text-amber-300">تواصل معنا</a></div></div><div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-5 text-xs text-slate-500">© {now.getFullYear()} القيادة 24. جميع الحقوق محفوظة.</div></footer>
      </div>
    </ErrorBoundary>
  );
};

export default Index;
