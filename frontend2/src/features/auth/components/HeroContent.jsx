import { loginMarketing } from "../data/authMarketing.js";
import FloatingWidget from "./FloatingWidget.jsx";

// HeroContent renders the marketing side of auth pages from authMarketing data.
// It remains presentation-only and does not know about auth state or routing.
function HeroContent({ content = loginMarketing }) {
  const {
    brand,
    badge,
    heading,
    accent,
    description,
    features = [],
    widgets = [],
    illustration,
  } = content;

  return (
    <div className="mx-auto flex w-[calc(100vw-2.5rem)] min-w-0 max-w-full flex-col gap-6 sm:w-full lg:mx-0 lg:max-w-2xl">
      <div className="inline-flex items-center gap-3 self-start">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-black text-white shadow-lg shadow-violet-500/25">
          {brand?.mark}
        </div>
        <div>
          <p className="text-lg font-extrabold tracking-tight text-slate-950">
            {brand?.name}
          </p>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-600">
            {brand?.tagline}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <div className="inline-flex rounded-full border border-violet-200 bg-white/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-violet-700 shadow-sm shadow-violet-100/70 backdrop-blur">
          {badge}
        </div>

        <div className="space-y-3">
          <h1 className="max-w-full text-4xl font-black leading-[1.05] tracking-tight text-slate-950 sm:text-5xl lg:max-w-xl lg:text-5xl">
            {heading}{" "}
            <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
              {accent}
            </span>
          </h1>

          <p className="max-w-full break-words text-base leading-6 text-slate-600 sm:text-lg lg:max-w-xl">
            {description}
          </p>
        </div>
      </div>

      <div className="grid max-w-full gap-3 sm:grid-cols-2">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/80 bg-white/65 p-3.5 shadow-sm shadow-violet-100/70 backdrop-blur"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-lg text-violet-700">
              {feature.icon}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">
                {feature.title}
              </p>

              <p className="mt-1 break-words text-sm leading-5 text-slate-500">
                {feature.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* <div className="relative mt-2 min-h-[250px] max-w-full sm:min-h-[300px]">
        <div className="absolute inset-x-6 bottom-0 h-32 rounded-full bg-violet-300/25 blur-3xl" />

        <div className="relative mx-auto max-w-full rounded-[2rem] border border-white/80 bg-white/70 p-3 shadow-2xl shadow-violet-200/50 backdrop-blur sm:max-w-xl">
          <div className="rounded-[1.5rem] border border-violet-100 bg-gradient-to-br from-white to-indigo-50 p-3">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-500">
                  {illustration?.eyebrow}
                </p>

                <p className="mt-1 text-lg font-extrabold text-slate-950">
                  {illustration?.title}
                </p>
              </div>

              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1.15fr_0.85fr]">
              <div className="rounded-2xl bg-slate-950 p-4 text-white shadow-lg shadow-slate-900/20">
                <div className="mb-8 h-2 w-24 rounded-full bg-violet-400" />

                <div className="space-y-2">
                  <div className="h-3 w-4/5 rounded-full bg-white/35" />
                  <div className="h-3 w-3/5 rounded-full bg-white/25" />
                  <div className="h-3 w-2/3 rounded-full bg-white/20" />
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-violet-100 bg-white p-4">
                  <div className="h-2 w-16 rounded-full bg-violet-200" />

                  <div className="mt-3 h-20 rounded-xl bg-gradient-to-br from-violet-100 to-indigo-100" />
                </div>

                <div className="rounded-2xl border border-violet-100 bg-white p-4">
                  <div className="h-2 w-20 rounded-full bg-indigo-200" />

                  <div className="mt-3 flex items-end gap-2">
                    <span className="h-8 flex-1 rounded-t-lg bg-violet-300" />
                    <span className="h-12 flex-1 rounded-t-lg bg-indigo-400" />
                    <span className="h-6 flex-1 rounded-t-lg bg-violet-200" />
                    <span className="h-14 flex-1 rounded-t-lg bg-indigo-300" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {widgets.map((widget) => (
          <FloatingWidget
            key={widget.label}
            icon={widget.icon}
            title={widget.label}
            value={widget.value}
            variant={widget.variant || "indigo"}
            className={`absolute hidden sm:block ${widget.position}`}
          />
        ))}
      </div> */}
    </div>
  );
}

export default HeroContent;