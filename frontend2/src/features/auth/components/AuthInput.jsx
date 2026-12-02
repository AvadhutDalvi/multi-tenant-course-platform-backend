import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";



// AuthInput provides one shared styled input for auth forms.
// It owns presentation details only, including password visibility UI.
function AuthInput({
  label,
  placeholder,
  name,
  type = "text",
  value,
  onChange,
  required = false,
  icon,
  disabled = false,
  helperText,
  error,
  className = "",
  ...props
}) {
  
  const generatedId = useId();
  const inputId = name ? `auth-${name}` : generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;
  const describedBy = [error ? errorId : null, helperText && !error ? helperId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={["space-y-2", className].filter(Boolean).join(" ")}>
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-xs font-bold uppercase tracking-[0.16em] text-slate-500"
        >
          {label}
        </label>
      ) : null}

      <div
        className={[
          "group flex items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 shadow-sm transition duration-200",
          error
            ? "border-red-300 shadow-red-100 focus-within:border-red-400 focus-within:ring-red-100"
            : "border-slate-200 shadow-violet-100/40 focus-within:border-violet-400 focus-within:ring-violet-100",
          disabled ? "bg-slate-50 opacity-70" : "focus-within:ring-4",
        ].join(" ")}
      >
        {icon ? (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center text-slate-400 transition group-focus-within:text-violet-600">
            {icon}
          </span>
        ) : null}

        <input
          id={inputId}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={describedBy || undefined}
          autoComplete={ type === "password" ? "current-password" : type === "email" ? "email": undefined}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
          {...props}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            disabled={disabled}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-violet-50 hover:text-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-200 disabled:cursor-not-allowed"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs font-medium text-slate-500">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export default AuthInput;
