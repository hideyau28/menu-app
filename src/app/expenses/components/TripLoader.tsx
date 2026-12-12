import { useTranslation } from "@/contexts/LanguageContext";

// 載入中畫面（旅程查詢期間）
export function TripLoader() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-night-asphalt text-cloud-white flex items-center justify-center">
      <div role="status" className="rounded-2xl bg-midnight-platform p-8 text-center">
        <div className="mb-4 text-6xl motion-safe:animate-bounce">✈️</div>
        <div className="text-lg font-bold mb-2">{t.appTitle}</div>
        <div className="flex items-center justify-center gap-2 text-mist-blue">
          {t.loading}
          <div className="w-1.5 h-1.5 rounded-full bg-route-cyan motion-safe:animate-pulse" />
          <div className="w-1.5 h-1.5 rounded-full bg-route-cyan motion-safe:animate-pulse" style={{ animationDelay: '0.2s' }} />
          <div className="w-1.5 h-1.5 rounded-full bg-route-cyan motion-safe:animate-pulse" style={{ animationDelay: '0.4s' }} />
        </div>
      </div>
    </div>
  );
}
