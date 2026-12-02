import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, UserRound } from "lucide-react";

import api from "../../../services/api.js";

import AuthLayout from "../components/AuthLayout.jsx";
import HeroContent from "../components/HeroContent.jsx";
import AuthCard from "../components/AuthCard.jsx";
import AuthInput from "../components/AuthInput.jsx";
import AuthSubmitButton from "../components/AuthSubmitButton.jsx";
import AuthAlert from "../components/AuthAlert.jsx";
import RoleToggle from "../components/RoleToggle.jsx";

import { registerMarketing } from "../data/authMarketing.js";

const initialForm = {
  firstname: "",
  lastname: "",
  email: "",
  password: "",
  role: "student",
};

function RegisterPage() {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/user/signup", form);
      setSuccess("Account created successfully. Redirecting to login...");
      setTimeout(() => navigate("/login", { replace: true }), 800);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
  <AuthLayout hero={<HeroContent content={registerMarketing} />}>
    <AuthCard
      title="Get Started"
      subtitle="Experience excellence in digital education."
      footer={
        <div className="space-y-3 text-sm text-slate-500">
          <p>
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-violet-700 transition hover:text-violet-800"
            >
              Sign in
            </Link>
          </p>

          <p className="text-xs leading-5">
            By creating an account, you agree to our{" "}
            <span className="font-bold text-violet-700">
              Terms of Service
            </span>{" "}
            and{" "}
            <span className="font-bold text-violet-700">
              Privacy Policy
            </span>.
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">

        <RoleToggle
          value={form.role}
          onChange={(role) =>
            setForm((current) => ({
              ...current,
              role,
            }))
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <AuthInput
            label="First Name"
            name="firstname"
            value={form.firstname}
            onChange={handleChange}
            placeholder="e.g. Alex"
            icon={<UserRound size={18} />}
            required
          />

          <AuthInput
            label="Last Name"
            name="lastname"
            value={form.lastname}
            onChange={handleChange}
            placeholder="e.g. Rivers"
            required
          />
        </div>

        <AuthInput
          label="Email Address"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="alex@edusphere.edu"
          icon={<Mail size={18} />}
          required
        />

        <AuthInput
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Create a password"
          helperText="At least 8 characters with a mix of letters, numbers, and symbols."
          icon={<Lock size={18} />}
          required
          minLength={8}
        />

        <AuthAlert error={error} />
        <AuthAlert success={success} />

        <AuthSubmitButton loading={submitting}>
          Create Account
        </AuthSubmitButton>

      </form>
    </AuthCard>
  </AuthLayout>
);
}

export default RegisterPage;
