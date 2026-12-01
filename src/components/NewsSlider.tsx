import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import { DBArticle } from "@/hooks/useArticles";
import { decodeHtmlEntities } from "@/lib/htmlUtils";

interface Props { articles: DBArticle[]; now: Date; }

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

const NewsSlider = ({ articles, now }: Props) => {
  const [current, setCurrent] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const touchStart = useRef<number | null>(null);
  const items = useMemo(() => articles.filter((article) => article.image_url?.trim() && !broken.includes(article.id)).slice(0, 10), [articles, broken]);

  useEffect(() => {
    if (current >= items.length) setCurrent(0);
  }, [current, items.length]);

  const next = useCallback(() => setCurrent((value) => items.length ? (value + 1) % items.length : 0), [items.length]);
  const previous = useCallback(() => setCurrent((value) => items.length ? (value - 1 + items.length) % items.length : 0), [items.length]);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(next, 6000);
    return () => window.clearInterval(timer);
  }, [items.length, next]);

  if (!items.length) return null;
  const article = items[current];

  return (
    <section aria-label="أحدث الأخبار المصورة" className="mb-7">
      <div
        className="group relative min-h-[340px] overflow-hidden rounded-[1.75rem] bg-[#0b213d] shadow-xl shadow-slate-900/10 sm:min-h-[430px]"
        onTouchStart={(event) => { touchStart.current = event.changedTouches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const distance = event.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(distance) > 45) distance > 0 ? previous() : next();
          touchStart.current = null;
        }}
      >
        <img src={article.image_url!} alt={decodeHtmlEntities(article.title)} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.02]" onError={() => setBroken((value) => value.includes(article.id) ? value : [...value, article.id])} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061325] via-[#061325]/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-9">
          <div className="mb-3 flex items-center gap-3 text-xs font-bold text-amber-300"><span className="rounded-full bg-[#c9943e] px-3 py-1">{article.category || "أخبار"}</span><span className="flex items-center gap-1 text-slate-200"><Clock3 size={14} />{relativeTime(article.published_at, now)}</span></div>
          <Link to={`/article/${article.slug || article.id}`} className="block max-w-4xl text-2xl font-black leading-tight hover:text-amber-200 sm:text-4xl">{decodeHtmlEntities(article.title)}</Link>
          {article.description && <p className="mt-3 hidden max-w-2xl line-clamp-2 text-sm leading-7 text-slate-200 sm:block">{decodeHtmlEntities(article.description)}</p>}
        </div>
        {items.length > 1 && <>
          <button aria-label="الخبر السابق" onClick={previous} className="absolute left-3 top-1/2 rounded-full bg-black/35 p-2.5 text-white opacity-80 transition hover:bg-black/60 sm:opacity-0 sm:group-hover:opacity-100"><ChevronLeft size={20} /></button>
          <button aria-label="الخبر التالي" onClick={next} className="absolute right-3 top-1/2 rounded-full bg-black/35 p-2.5 text-white opacity-80 transition hover:bg-black/60 sm:opacity-0 sm:group-hover:opacity-100"><ChevronRight size={20} /></button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/20 px-2.5 py-1.5 backdrop-blur-sm" aria-label="مؤشر الشرائح">{items.map((item, index) => <button key={item.id} aria-label={`الشريحة ${index + 1}`} onClick={() => setCurrent(index)} className={`h-1.5 rounded-full transition-all ${index === current ? "w-6 bg-white" : "w-1.5 bg-white/50"}`} />)}</div>
        </>}
      </div>
    </section>
  );
};

export default NewsSlider;
