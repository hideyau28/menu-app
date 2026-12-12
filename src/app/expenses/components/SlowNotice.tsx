import { useEffect, useState } from "react";
import { useTranslation } from "@/contexts/LanguageContext";

const SLOW_SUBMIT_MS = 15_000;

// Mount only while pending. Unmounting clears the timer without touching the request.
export function SlowNotice() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), SLOW_SUBMIT_MS);
    return () => clearTimeout(timer);
  }, []);
  return visible ? <p role="status" className="text-sm text-signal-amber">{t.slow}</p> : null;
}
