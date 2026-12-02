// AuthCard provides the reusable visual shell for login and registration forms.
// It accepts form content from pages and does not own auth state or submission.
function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="w-full max-w-full rounded-[2rem] border border-white/80 bg-white/90 p-6 shadow-2xl shadow-violet-200/40 backdrop-blur sm:p-8 lg:p-8">
      <div className="mb-6 text-center">
        <h2 className="text-3xl font-black tracking-tight text-slate-950">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
            {subtitle}
          </p>
        ) : null}
      </div>

      <div>{children}</div>

      {footer ? (
        <div className="mt-6 border-t border-slate-100 pt-6 text-center">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export default AuthCard;
