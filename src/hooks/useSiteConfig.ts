import { useEffect, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { firestore } from "@/integrations/firebase/client";

export interface TickerConfig {
  enabled: boolean;
  label: string;
  items: string[];
}

export interface SiteConfig {
  blockOrder: string[];
  ticker: TickerConfig;
  liveEnabled: boolean;
  navCategories: string[];
}

export const DEFAULT_BLOCK_ORDER = [
  "hero",
  "latest",
  "sections",
  "mostRead",
  "opinion",
  "special",
  "media",
  "appBanner",
];

export const BLOCK_LABELS: Record<string, string> = {
  hero: "منطقة الأخبار الرئيسية",
  latest: "أحدث الأخبار",
  sections: "الأخبار حسب الأقسام",
  mostRead: "الأكثر قراءة",
  opinion: "مقالات الرأي",
  special: "تغطيات خاصة",
  media: "الفيديوهات والمواد المرئية",
  appBanner: "بانر التطبيق",
};

const DEFAULT_CONFIG: SiteConfig = {
  blockOrder: [...DEFAULT_BLOCK_ORDER],
  ticker: { enabled: true, label: "عاجل", items: [] },
  liveEnabled: true,
  navCategories: ["الرئيسية", "سياسة", "اقتصاد", "رياضة", "ثقافة", "منوعات"],
};

const normalize = (value: Record<string, any> | undefined): SiteConfig => ({
  blockOrder: Array.isArray(value?.blockOrder) && value.blockOrder.length
    ? value.blockOrder.filter((b: string) => DEFAULT_BLOCK_ORDER.includes(b))
    : [...DEFAULT_BLOCK_ORDER],
  ticker: {
    enabled: value?.ticker?.enabled !== false,
    label: value?.ticker?.label || "عاجل",
    items: Array.isArray(value?.ticker?.items) ? value.ticker.items.filter(Boolean) : [],
  },
  liveEnabled: value?.liveEnabled !== false,
  navCategories: Array.isArray(value?.navCategories) && value.navCategories.length
    ? value.navCategories
    : [...DEFAULT_CONFIG.navCategories],
});

export function useSiteConfig(): SiteConfig {
  const [config, setConfig] = useState<SiteConfig>(() => normalize(undefined));
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(firestore, "site_config", "homepage"),
      (snap) => setConfig(normalize(snap.data() as Record<string, any> | undefined)),
      (error) => console.error("site_config realtime error:", error),
    );
    return unsubscribe;
  }, []);
  return config;
}

export interface LiveUpdate {
  id: string;
  text: string;
  created_at: string;
}

export function useLiveCoverage(enabled = true): LiveUpdate[] {
  const [updates, setUpdates] = useState<LiveUpdate[]>([]);
  useEffect(() => {
    if (!enabled) { setUpdates([]); return; }
    const unsubscribe = onSnapshot(
      collection(firestore, "live_coverage"),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, text: d.data().text || "", created_at: d.data().created_at || "" }))
          .filter((i) => i.text)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
          .slice(0, 12);
        setUpdates(items);
      },
      (error) => console.error("live_coverage realtime error:", error),
    );
    return unsubscribe;
  }, [enabled]);
  return updates;
}
