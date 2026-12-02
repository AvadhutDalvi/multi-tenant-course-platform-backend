// AuthLayout owns the shared responsive shell for authentication screens.
// It receives visual content only; page-level auth behavior stays in the pages.
function AuthLayout({ hero, children }) {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-950">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(124,58,237,0.16),transparent_32%),radial-gradient(circle_at_82%_16%,rgba(79,70,229,0.14),transparent_30%),linear-gradient(135deg,#ffffff_0%,#f8f7ff_48%,#eef2ff_100%)]" />

      <div className="pointer-events-none absolute -left-28 top-24 h-72 w-72 rounded-full bg-violet-200/35 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 right-0 h-80 w-80 rounded-full bg-indigo-200/35 blur-3xl" />

      {/* Desktop Divider */}
      <div className="pointer-events-none absolute left-1/2 top-0 hidden h-full w-px bg-gradient-to-b from-transparent via-violet-200/70 to-transparent lg:block" />

      {/* Main Layout */}
      <div className="relative mx-auto grid h-full w-full max-w-[1500px] grid-cols-1 px-5 py-6 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8 lg:px-8 lg:py-2">

        {/* Hero Section */}
        <section className="flex min-w-0 items-center py-4 lg:justify-start lg:py-2">
          {hero}
        </section>

        {/* Authentication Card */}
        <section className="flex min-w-0 justify-start py-5 lg:items-start lg:pt-6 lg:pb-2">
          <div className="w-full max-w-lg pt-4 lg:pt-6">
            {children}
          </div>
        </section>

      </div>
    </main>
  );
}

export default AuthLayout;