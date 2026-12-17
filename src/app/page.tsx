export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <section className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="mb-6 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Crystal People
        </p>

        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Performance, made simple.
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          A monthly performance management platform designed to make employee feedback clear,
          consistent and actionable.
        </p>

        <div className="mt-8 flex items-center gap-2 border-t border-slate-200 pt-5">
          <span className="size-2 rounded-full bg-emerald-500" />

          <span className="text-sm font-medium text-slate-600">
            Application foundation initialized
          </span>
        </div>
      </section>
    </main>
  );
}
