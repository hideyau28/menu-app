'use client';

export default function ErrorPage({ reset }: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-midnight-platform px-6 text-center text-cloud-white">
      <h1 className="text-2xl font-bold">出咗少少問題</h1>
      <p className="text-mist-blue">頁面遇到錯誤，你嘅記錄冇受影響。</p>
      <button
        type="button"
        className="min-h-11 rounded-xl bg-signal-amber px-6 font-semibold text-night-asphalt"
        onClick={reset}
      >
        再試一次
      </button>
    </main>
  );
}
