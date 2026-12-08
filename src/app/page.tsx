export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Factoría NUEVOS · Stack Certificado
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
          Starter Fullstack Listo
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Next.js 15, React 19, Tailwind CSS v4, TypeScript estricto, Zod,
          Supabase SSR, Vitest y Playwright configurados.
        </p>
      </div>
    </main>
  );
}
