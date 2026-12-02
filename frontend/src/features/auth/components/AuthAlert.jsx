import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

const alertConfig = {
  error: {
    Icon: AlertCircle,
    classes: "border-red-200 bg-red-50 text-red-700",
  },
  success: {
    Icon: CheckCircle2,
    classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  info: {
    Icon: Info,
    classes: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  warning: {
    Icon: TriangleAlert,
    classes: "border-amber-200 bg-amber-50 text-amber-800",
  },
};

// AuthAlert renders reusable auth feedback messages.
// Pages own the message state; this component only presents it.
function AuthAlert({ error, success, info, warning, className = "" }) {
  const type = error
    ? "error"
    : success
      ? "success"
      : warning
        ? "warning"
        : info
          ? "info"
          : null;

  if (!type) {
    return null;
  }

  const message = { error, success, warning, info }[type];
  const { Icon, classes } = alertConfig[type];

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={[
        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium",
        classes,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

export default AuthAlert;
