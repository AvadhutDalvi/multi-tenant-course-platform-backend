import { GraduationCap, Presentation } from "lucide-react";

const roles = [
  { value: "student", label: "Student", Icon: GraduationCap },
  { value: "educator", label: "Educator", Icon: Presentation },
];

// RoleToggle provides the visual student/educator segmented control.
// It returns only the existing role values: "student" or "educator".
function RoleToggle({ value = "student", onChange, disabled = false, className = "" }) {
  return (
    <div className={["space-y-2", className].filter(Boolean).join(" ")}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
        I am joining as a...
      </p>

      <div
        role="radiogroup"
        aria-label="Account role"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm shadow-violet-100/40"
      >
        {roles.map((role) => {
          const selected = value === role.value;

          return (
            <button
              key={role.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange?.(role.value)}
              className={[
                "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-violet-200 disabled:cursor-not-allowed disabled:opacity-60",
                selected
                  ? "border-violet-600 bg-violet-600 text-white shadow-md shadow-violet-500/25"
                  : "border-transparent bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700",
              ].join(" ")}
            >
              <role.Icon size={17} />
              {role.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default RoleToggle;
