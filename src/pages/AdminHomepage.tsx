import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Save } from "lucide-react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { firestore } from "@/integrations/firebase/client";
import { useSiteConfig, DEFAULT_BLOCK_ORDER, BLOCK_LABELS } from "@/hooks/useSiteConfig";

const AdminHomepage = () => {
  const current = useSiteConfig();
  const [blockOrder, setBlockOrder] = useState<string[]>(DEFAULT_BLOCK_ORDER);
  const [navCategories, setNavCategories] = useState("");
  const [tickerEnabled, setTickerEnabled] = useState(true);
  const [tickerLabel, setTickerLabel] = useState("عاجل");
  const [tickerItems, setTickerItems] = useState("");
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getDoc(doc(firestore, "site_config", "homepage")).then((snap) => {
      const v = snap.data() as any;
      if (!v) return;
      if (Array.isArray(v.blockOrder)) setBlockOrder(v.blockOrder);
      if (Array.isArray(v.navCategories)) setNavCategories(v.navCategories.join("، "));
      if (v.ticker) {
        setTickerEnabled(v.ticker.enabled !== false);
        setTickerLabel(v.ticker.label || "عاجل");
        setTickerItems(Array.isArray(v.ticker.items) ? v.ticker.items.join("\n") : "");
      }
      setLiveEnabled(v.liveEnabled !== false);
    }).catch((e) => console.error(e));
  }, []);

  // keep in sync when realtime config updates arrive (e.g. edited elsewhere)
  useEffect(() => {
    setBlockOrder(current.blockOrder);
    setNavCategories(current.navCategories.join("، "));
    setTickerEnabled(current.ticker.enabled);
    setTickerLabel(current.ticker.label);
    setLiveEnabled(current.liveEnabled);
  }, [current]);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...blockOrder];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBlockOrder(next);
  };

  const save = async () => {
    setSaving(true); setSaved(false); setError("");
    try {
      await setDoc(doc(firestore, "site_config", "homepage"), {
        blockOrder,
        navCategories: navCategories.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        ticker: { enabled: tickerEnabled, label: tickerLabel.trim() || "عاجل", items: tickerItems.split("\n").map((s) => s.trim()).filter(Boolean) },
        liveEnabled,
        updated_at: new Date().toISOString(),
      });
      setSaved(true);
    } catch (e: any) {
      setError(e?.message || "تعذر الحفظ");
    } finally { setSaving(false); }
  };

  const toggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} className="h-4 w-4" /> {label}
    </label>
  );

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">إدارة الصفحة الرئيسية</h1>
        <button onClick={save} disabled={saving} className="btn-admin-primary flex items-center gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          حفظ ونشر
        </button>
      </div>
      {saved && <p className="rounded bg-green-50 p-3 text-sm text-green-700">تم الحفظ — التغييرات تظهر مباشرة على الموقع.</p>}
      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <section className="admin-surface p-5">
        <h2 className="mb-3 font-bold">ترتيب مكونات الصفحة الرئيسية</h2>
        <p className="mb-3 text-xs text-muted">استخدم الأسهم لتغيير ظهور المكونات في الصفحة الرئيسية. ينعكس فوراً بعد الحفظ.</p>
        <ul className="space-y-2">
          {blockOrder.map((key, i) => (
            <li key={key} className="flex items-center justify-between rounded border px-3 py-2" style={{ borderColor: "hsl(var(--admin-border))" }}>
              <span className="text-sm font-medium">{i + 1}. {BLOCK_LABELS[key] || key}</span>
              <span className="flex gap-1">
                <button onClick={() => move(i, -1)} className="rounded p-1 hover:bg-gray-100" aria-label="أعلى"><ArrowUp className="h-4 w-4" /></button>
                <button onClick={() => move(i, 1)} className="rounded p-1 hover:bg-gray-100" aria-label="أسفل"><ArrowDown className="h-4 w-4" /></button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="admin-surface p-5">
        <h2 className="mb-3 font-bold">شريط الأخبار العاجلة</h2>
        <div className="mb-3">{toggle("تشغيل الشريط", tickerEnabled, setTickerEnabled)}</div>
        <label className="mb-1 block text-sm">تسمية الشريط</label>
        <input value={tickerLabel} onChange={(e) => setTickerLabel(e.target.value)} className="admin-input mb-3" dir="rtl" />
        <label className="mb-1 block text-sm">عناوين الشريط (عنوان في كل سطر — يُستخدم مكانها آخر الأخبار عند تركه فارغاً)</label>
        <textarea value={tickerItems} onChange={(e) => setTickerItems(e.target.value)} rows={4} className="admin-input" dir="rtl" />
      </section>

      <section className="admin-surface p-5">
        <h2 className="mb-3 font-bold">التغطيات المباشرة</h2>
        {toggle("عرض قسم التغطيات المباشرة في الصفحة الرئيسية", liveEnabled, setLiveEnabled)}
        <p className="mt-2 text-xs text-muted">تُدار تحديثات التغطية المباشرة من مجموعة live_coverage في قاعدة البيانات.</p>
      </section>

      <section className="admin-surface p-5">
        <h2 className="mb-3 font-bold">قائمة التنقل الرئيسية</h2>
        <label className="mb-1 block text-sm">الأقسام (مفصولة بفاصلة)</label>
        <input value={navCategories} onChange={(e) => setNavCategories(e.target.value)} className="admin-input" dir="rtl" />
      </section>
    </div>
  );
};

export default AdminHomepage;
