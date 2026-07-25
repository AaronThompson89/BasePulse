"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  console.error(error);

  return (
    <html lang="en">
      <body>
        <main className="grid min-h-screen place-items-center bg-slate-950 px-4 text-white">
          <section className="max-w-md rounded-md border border-cyan-300/20 bg-slate-900 p-5 text-center">
            <h1 className="mb-2 text-xl font-bold">BasePulse encountered an error</h1>
            <p className="mb-4 text-sm text-slate-300">The error was isolated so the app can be reloaded cleanly.</p>
            <button className="rounded-md bg-cyan-300 px-4 py-2 text-sm font-bold text-slate-950" onClick={reset}>
              Reload app
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
