const variantStyles = {
  violet: "bg-violet-100 text-violet-700",
  indigo: "bg-indigo-100 text-indigo-700",
  emerald: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  slate: "bg-slate-100 text-slate-700",
};

// FloatingWidget renders a generic decorative metric card.
// HeroContent supplies all text and placement so this stays reusable.
function FloatingWidget({
  icon,
  title,
  value,
  variant = "violet",
  className = "",
}) {
  const iconStyle = variantStyles[variant] || variantStyles.violet;

  return (
    <div
      className={[
        "rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-xl shadow-violet-200/45 backdrop-blur",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-center gap-3">
        {icon ? (
          <div
            className={[
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold",
              iconStyle,
            ].join(" ")}
          >
            {icon}
          </div>
        ) : null}

        <div className="min-w-0">
          <p className="truncate text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            {title}
          </p>
          <p className="mt-1 truncate text-sm font-extrabold text-slate-950">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

export default FloatingWidget;
