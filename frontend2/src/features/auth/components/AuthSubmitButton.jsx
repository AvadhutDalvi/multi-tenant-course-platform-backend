import { ArrowRight, Loader2 } from "lucide-react";

// AuthSubmitButton provides the shared primary action styling for auth forms.
// Pages still own loading state, disabled state, and submit behavior.
function AuthSubmitButton({
  children,
  loading = false,
  disabled = false,
  type = "submit",
  className = "",
}) {
  const isDisabled = loading || disabled;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      className={[
        "group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 text-[15px] font-extrabold text-white shadow-lg shadow-violet-500/25 transition duration-200",
        "hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/30 focus:outline-none focus:ring-4 focus:ring-violet-200",
        "disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:shadow-violet-500/15",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="inline-flex min-h-5 items-center justify-center">
        {loading ? <Loader2 size={18} className="animate-spin" /> : null}
      </span>
      <span>{children}</span>
      <ArrowRight
        size={18}
        className="transition group-hover:translate-x-0.5 group-disabled:translate-x-0"
      />
    </button>
  );
}

export default AuthSubmitButton;
