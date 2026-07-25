"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 px-4 text-white">
      <section className="signal-card max-w-md rounded-md p-5 text-center">
        <h1 className="mb-2 text-xl font-bold">BasePulse needs a refresh</h1>
        <p className="mb-4 text-sm text-slate-300">A client error was caught before it could break the whole app.</p>
        <button className="rounded-md bg-cyan-300 px-4 py-2 text-sm font-bold text-slate-950" onClick={reset}>
          Reload app
        </button>
      </section>
    </main>
  );
}
