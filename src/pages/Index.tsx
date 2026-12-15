import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Menu, X, Radio, ChevronDown, ChevronLeft, Play, Clock3 } from "lucide-react";
import { useArticles, type DBArticle } from "@/hooks/useArticles";
import { useSiteConfig, useLiveCoverage } from "@/hooks/useSiteConfig";
import SafeImage from "@/components/SafeImage";
import ErrorBoundary from "@/components/ErrorBoundary";
import SiteFooter from "@/components/SiteFooter";

const BLUE = "#0075ff";

const relativeTime = (value: string | null) => {
  if (!value) return "منذ قليل";
  const ts = Date.parse(value);
  if (!Number.isFinite(ts)) return "منذ قليل";
  const minutes = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (minutes < 1) return "منذ قليل";
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours === 1 ? "ساعة" : `${hours} ساعة`}`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
};

const slugOf = (a: DBArticle) => `/article/${a.slug || a.id}`;
const withImage = (a: DBArticle) => (a.image_url?.trim() ? a : null);

/* ---------------- Header ---------------- */
const AJHeader = ({ categories, ticker: tickerEnabled }: { categories: string[]; ticker: boolean }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { articles } = useArticlesPublic();
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return articles.filter((a) => `${a.title} ${a.description || ""}`.toLowerCase().includes(needle)).slice(0, 8);
  }, [articles, query]);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm" dir="rtl">
      <div className="mx-auto max-w-[1290px] px-4">
        <div className="flex h-16 items-center justify-between gap-2">
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label="القائمة" className="rounded p-2 hover:bg-gray-100 lg:hidden">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
            {categories.slice(0, 8).map((c) => (
              <Link key={c} to={`/section?category=${encodeURIComponent(c)}`} className="flex items-center gap-0.5 whitespace-nowrap rounded px-2.5 py-2 text-[15px] font-bold text-gray-800 hover:text-[#0075ff]">
                {c}
                <ChevronDown size={14} className="text-gray-400" />
              </Link>
            ))}
          </nav>
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="القيادة 24 الرئيسية">
            <img src="/assets/alqiyada24-logo.png" alt="القيادة 24" className="h-11 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-1">
            <button aria-label="بحث" onClick={() => setSearchOpen(!searchOpen)} className="rounded p-2 text-gray-700 hover:bg-gray-100">
              <Search size={20} />
            </button>
            <span className="hidden items-center gap-1.5 rounded-full bg-gray-900 px-3.5 py-1.5 text-xs font-bold text-white sm:flex">
              <Radio size={13} /> البث المباشر
            </span>
          </div>
        </div>
        {menuOpen && (
          <nav className="flex flex-col border-t py-2 lg:hidden">
            {categories.map((c) => (
              <Link key={c} to={`/section?category=${encodeURIComponent(c)}`} onClick={() => setMenuOpen(false)} className="rounded px-3 py-2.5 text-sm font-bold hover:bg-gray-50">{c}</Link>
            ))}
          </nav>
        )}
        {searchOpen && (
          <div className="relative border-t py-3">
            <div className="flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2.5">
              <Search size={18} className="text-gray-400" />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في القيادة 24..." className="w-full bg-transparent text-sm outline-none" />
              <button aria-label="إغلاق البحث" onClick={() => { setSearchOpen(false); setQuery(""); }}><X size={17} className="text-gray-400" /></button>
            </div>
            {query && (
              <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-xl border bg-white p-2 shadow-2xl">
                {results.length ? results.map((a) => (
                  <Link key={a.id} to={slugOf(a)} onClick={() => setSearchOpen(false)} className="flex gap-3 rounded-lg p-2 hover:bg-gray-50">
                    {a.image_url && <SafeImage src={a.image_url} alt={a.title} className="h-14 w-20 shrink-0 rounded object-cover" />}
                    <span className="text-sm font-bold leading-6">{a.title}</span>
                  </Link>
                )) : <div className="p-4 text-center text-sm text-gray-500">لا توجد نتائج</div>}
              </div>
            )}
          </div>
        )}
      </div>
      {tickerEnabled && <div className="h-0.5 bg-gray-100" />}
    </header>
  );
};

// tiny hook wrapper to reuse same cached subscription inside header
import { useArticles as useArticlesBase } from "@/hooks/useArticles";
function useArticlesPublic() { return useArticlesBase("ar", 1); }

/* ---------------- Breaking ticker ---------------- */
const BreakingTicker = ({ label, items, articles }: { label: string; items: string[]; articles: DBArticle[] }) => {
  const links = items.length ? items.map((text) => ({ text, url: "" })) : articles.slice(0, 8).map((a) => ({ text: a.title, url: slugOf(a) }));
  if (!links.length) return null;
  return (
    <div className="border-b bg-white" dir="rtl">
      <div className="mx-auto flex max-w-[1290px] items-center gap-3 px-4 py-2">
        <span className="flex shrink-0 items-center gap-1.5 bg-[#e2001a] px-2.5 py-1 text-xs font-black text-white">{label}</span>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="ticker-track flex w-max items-center gap-8 whitespace-nowrap hover:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-8" aria-hidden={copy === 1}>
                {links.map((l, i) => l.url
                  ? <Link key={i} to={l.url} className="text-sm font-bold text-gray-800 hover:text-[#e2001a]">{l.text}</Link>
                  : <span key={i} className="text-sm font-bold text-gray-800">{l.text}</span>)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Tab pills ---------------- */
const TabPills = ({ active, onChange }: { active: string; onChange: (v: string) => void }) => (
  <div className="flex justify-center gap-2 py-4" dir="rtl">
    {[{ k: "main", label: "أهم الأخبار" }, { k: "latest", label: "الأحدث" }, { k: "live", label: "عاجل", dot: true }].map((t) => (
      <button key={t.k} onClick={() => onChange(t.k)} className={`flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold transition ${active === t.k ? "text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`} style={active === t.k ? { background: BLUE } : undefined}>
        {t.dot && <span className="h-2 w-2 rounded-full bg-[#e2001a]" />}
        {t.label}
      </button>
    ))}
  </div>
);

/* ---------------- Building blocks ---------------- */
const LiveBadge = () => <span className="absolute right-3 top-3 z-10 rounded bg-[#e2001a] px-2 py-0.5 text-xs font-black text-white">مباشر</span>;

const SectionHeader = ({ title, href }: { title: string; href?: string }) => (
  <div className="mb-5 flex items-center justify-between border-b-2 border-gray-900 pb-2" dir="rtl">
    <h2 className="text-xl font-black text-gray-900 sm:text-2xl">{title}</h2>
    {href && <Link to={href} className="flex items-center gap-1 text-sm font-bold" style={{ color: BLUE }}>المزيد <ChevronLeft size={16} /></Link>}
  </div>
);

const SideCard = ({ a, small }: { a: DBArticle; small?: boolean }) => (
  <Link to={slugOf(a)} className="group flex gap-3" dir="rtl">
    {a.image_url && <div className={`${small ? "h-16 w-24" : "h-20 w-28"} shrink-0 overflow-hidden rounded`}>
      <SafeImage src={a.image_url} alt={a.title} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
    </div>}
    <div className="min-w-0">
      <h3 className={`font-bold leading-6 text-gray-900 group-hover:text-[#0075ff] ${small ? "line-clamp-2 text-sm" : "line-clamp-3 text-[15px]"}`}>{a.title}</h3>
      <span className="mt-1 flex items-center gap-1 text-xs text-gray-500"><Clock3 size={12} />{relativeTime(a.published_at)}</span>
    </div>
  </Link>
);

const GridCard = ({ a }: { a: DBArticle }) => (
  <Link to={slugOf(a)} className="group block" dir="rtl">
    <div className="relative aspect-video overflow-hidden rounded bg-gray-100">
      <SafeImage src={a.image_url!} alt={a.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
      {a.video_url && <span className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white"><Play size={18} /></span>}
    </div>
    <h3 className="mt-2 line-clamp-2 text-[15px] font-bold leading-6 text-gray-900 group-hover:text-[#0075ff]">{a.title}</h3>
    <span className="text-xs text-gray-500">{relativeTime(a.published_at)}</span>
  </Link>
);

const NumberedList = ({ items }: { items: DBArticle[] }) => (
  <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2" dir="rtl">
    {items.map((a, i) => (
      <Link key={a.id} to={slugOf(a)} className="group flex items-start gap-3">
        <span className="text-3xl font-black leading-none text-gray-300 group-hover:text-[#e2001a]">{i + 1}</span>
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-sm font-bold leading-6 text-gray-900 group-hover:text-[#0075ff]">{a.title}</h3>
          {a.image_url && <div className="mt-1 h-16 w-full overflow-hidden rounded sm:h-20"><SafeImage src={a.image_url} alt={a.title} className="h-full w-full object-cover" loading="lazy" /></div>}
        </div>
      </Link>
    ))}
  </div>
);

/* ---------------- Main page ---------------- */
const Index = () => {
  const { articles, loading } = useArticles("ar", 1);
  const config = useSiteConfig();
  const live = useLiveCoverage(config.liveEnabled);
  const [tab, setTab] = useState("main");
  const blockOrder = config.blockOrder;

  const hero = articles[0];
  const heroSide = articles.slice(1, 3);
  const latest = articles.filter(withImage).slice(0, 6);
  const mostRead = articles.slice(3, 11);
  const byCategory = useMemo(() => {
    const map = new Map<string, DBArticle[]>();
    articles.forEach((a) => { const c = a.category || "منوعات"; if (!map.has(c)) map.set(c, []); map.get(c)!.push(a); });
    return [...map.entries()].filter(([, list]) => list.length >= 3).slice(0, 3);
  }, [articles]);
  const opinion = articles.filter((a) => (a.category || "").includes("رأي") || (a.category || "").toLowerCase().includes("opinion")).slice(0, 4);
  const media = articles.filter((a) => a.video_url).slice(0, 4);
  const special = articles.slice(11, 15);

  const blocks: Record<string, React.ReactNode> = {
    hero: !loading && hero && (
      <section key="hero" className="mx-auto max-w-[1290px] px-4 py-2" dir="rtl">
        <div className="grid gap-6 lg:grid-cols-[300px_1fr_300px]">
          <aside className="order-2 space-y-5 lg:order-1">
            <div className="border-b-2 border-gray-900 pb-2 text-lg font-black">آخر الأخبار</div>
            {latest.slice(0, 4).map((a) => <SideCard key={a.id} a={a} small />)}
          </aside>
          <div className="order-1 space-y-5 lg:order-2">
            {config.liveEnabled && live.length > 0 && (
              <div className="rounded border border-red-100 bg-red-50 p-4">
                <div className="mb-2 flex items-center gap-2"><span className="rounded bg-[#e2001a] px-2 py-0.5 text-xs font-black text-white">مباشر</span><span className="text-sm font-black text-gray-900">التغطية المباشرة</span></div>
                <ul className="space-y-1.5">{live.slice(0, 4).map((u) => <li key={u.id} className="flex gap-2 text-sm text-gray-800"><span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#e2001a] mt-1.5" /><span>{u.text}</span></li>)}</ul>
              </div>
            )}
            <Link to={slugOf(hero)} className="group relative block">
              <div className="relative aspect-[16/9] overflow-hidden rounded bg-gray-100">
                {hero.image_url && <SafeImage src={hero.image_url} alt={hero.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5">
                  <h1 className="text-2xl font-black leading-9 text-white sm:text-3xl">{hero.title}</h1>
                  {hero.description && <p className="mt-2 line-clamp-2 text-sm text-gray-200">{hero.description}</p>}
                </div>
              </div>
            </Link>
            {heroSide.filter(Boolean).map((a) => <SideCard key={a!.id} a={a!} />)}
          </div>
          <aside className="order-3 space-y-5">
            <div className="border-b-2 border-gray-900 pb-2 text-lg font-black">مقالات الرأي</div>
            {(opinion.length ? opinion : latest.slice(4)).slice(0, 4).map((a) => (
              <Link key={a.id} to={slugOf(a)} className="group block" dir="rtl">
                {a.image_url && <div className="mb-2 aspect-[16/9] overflow-hidden rounded"><SafeImage src={a.image_url} alt={a.title} className="h-full w-full object-cover group-hover:scale-105 transition" loading="lazy" /></div>}
                <h3 className="line-clamp-2 text-[15px] font-bold leading-6 group-hover:text-[#0075ff]">{a.title}</h3>
                <span className="text-xs text-gray-500">{a.author || "رأي"}</span>
              </Link>
            ))}
          </aside>
        </div>
      </section>
    ),
    latest: !loading && latest.length > 0 && (
      <section key="latest" className="mx-auto max-w-[1290px] px-4 py-8" dir="rtl">
        <SectionHeader title="الأحدث" href="/archive" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{latest.slice(0, 8).filter(withImage).map((a) => <GridCard key={a.id} a={a} />)}</div>
      </section>
    ),
    sections: !loading && byCategory.map(([category, list]) => (
      <section key={category} className="mx-auto max-w-[1290px] px-4 py-8" dir="rtl">
        <SectionHeader title={category} href={`/section?category=${encodeURIComponent(category)}`} />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          {list[0] && <GridCard a={list[0]} />}
          <div className="space-y-4">{list.slice(1, 4).map((a) => <SideCard key={a.id} a={a} small />)}</div>
        </div>
      </section>
    )),
    mostRead: !loading && mostRead.length > 0 && (
      <section key="mostRead" className="bg-gray-50 py-8" dir="rtl">
        <div className="mx-auto max-w-[1290px] px-4">
          <SectionHeader title="الأكثر قراءة" />
          <NumberedList items={mostRead} />
        </div>
      </section>
    ),
    opinion: !loading && opinion.length > 0 && (
      <section key="opinion" className="mx-auto max-w-[1290px] px-4 py-8" dir="rtl">
        <SectionHeader title="كتاب وزعماء" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{opinion.map((a) => <GridCard key={a.id} a={a} />)}</div>
      </section>
    ),
    special: !loading && special.length > 0 && (
      <section key="special" className="bg-[#0d0d0d] py-10 text-white" dir="rtl">
        <div className="mx-auto max-w-[1290px] px-4">
          <div className="mb-5 flex items-center justify-between border-b border-gray-700 pb-2"><h2 className="text-xl font-black sm:text-2xl">تغطيات خاصة</h2></div>
          <div className="grid gap-6 lg:grid-cols-2">
            {special[0] && (
              <Link to={slugOf(special[0])} className="group">
                {special[0].image_url && <div className="aspect-video overflow-hidden rounded"><SafeImage src={special[0].image_url} alt={special[0].title} className="h-full w-full object-cover group-hover:scale-105 transition" loading="lazy" /></div>}
                <h3 className="mt-3 text-lg font-black leading-8 group-hover:text-[#e5b761]">{special[0].title}</h3>
                {special[0].description && <p className="mt-1 line-clamp-2 text-sm text-gray-400">{special[0].description}</p>}
              </Link>
            )}
            <div className="grid grid-cols-2 gap-4">{special.slice(1).filter(withImage).map((a) => (
              <Link key={a.id} to={slugOf(a)} className="group">
                <div className="aspect-video overflow-hidden rounded"><SafeImage src={a.image_url!} alt={a.title} className="h-full w-full object-cover group-hover:scale-105 transition" loading="lazy" /></div>
                <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-6 group-hover:text-[#e5b761]">{a.title}</h3>
              </Link>
            ))}</div>
          </div>
        </div>
      </section>
    ),
    media: !loading && media.length > 0 && (
      <section key="media" className="mx-auto max-w-[1290px] px-4 py-8" dir="rtl">
        <SectionHeader title="فيديو وصوت" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{media.map((a) => <GridCard key={a.id} a={a} />)}</div>
      </section>
    ),
    appBanner: (
      <section key="appBanner" className="my-8" dir="rtl">
        <div className="mx-auto max-w-[1290px] px-4">
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl p-8 text-white sm:flex-row" style={{ background: "linear-gradient(135deg,#0052cc,#003399)" }}>
            <div>
              <h2 className="text-2xl font-black">حمّل تطبيق القيادة 24</h2>
              <p className="mt-2 text-sm text-blue-100">الأخبار العاجلة والتغطيات المباشرة على هاتفك أولاً بأول.</p>
            </div>
            <div className="flex gap-3">
              <span className="rounded-lg bg-black px-4 py-2 text-xs font-bold">App Store</span>
              <span className="rounded-lg bg-black px-4 py-2 text-xs font-bold">Google Play</span>
            </div>
          </div>
        </div>
      </section>
    ),
  };

  const liveTabContent = (
    <section className="mx-auto max-w-[1290px] px-4 py-6" dir="rtl">
      <div className="rounded border border-red-100 bg-red-50 p-5">
        <div className="mb-3 flex items-center gap-2"><span className="rounded bg-[#e2001a] px-2 py-0.5 text-xs font-black text-white">مباشر</span><span className="font-black">التغطيات المباشرة</span></div>
        {live.length ? <ul className="space-y-3">{live.map((u) => <li key={u.id} className="flex gap-2 border-b border-red-100 pb-2 text-sm text-gray-800"><span className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#e2001a]" /><span>{u.text}</span></li>)}</ul> : <p className="text-sm text-gray-500">لا توجد تغطية مباشرة حالياً.</p>}
      </div>
    </section>
  );

  return (
    <ErrorBoundary>
      <div dir="rtl" className="min-h-screen bg-white text-gray-900">
        <AJHeader categories={config.navCategories} tickerEnabled={config.ticker.enabled} />
        <BreakingTicker label={config.ticker.label} items={config.ticker.items} articles={articles} />
        <TabPills active={tab} onChange={setTab} />
        {loading ? (
          <div className="mx-auto max-w-[1290px] px-4 py-10"><div className="aspect-[16/7] animate-pulse rounded bg-gray-100" /></div>
        ) : tab === "live" ? liveTabContent : <div>{blockOrder.map((key) => blocks[key] ?? null)}</div>}
        <SiteFooter />
        <style>{`
          @keyframes tickerScroll { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); } }
          .ticker-track { animation: tickerScroll 45s linear infinite; }
        `}</style>
      </div>
    </ErrorBoundary>
  );
};

export default Index;
