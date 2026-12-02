import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock } from "lucide-react";

import api from "../../../services/api.js";
import { useAuth } from "../hooks/useAuth.js";

import AuthLayout from "../components/AuthLayout.jsx";
import HeroContent from "../components/HeroContent.jsx";
import AuthCard from "../components/AuthCard.jsx";
import AuthInput from "../components/AuthInput.jsx";
import AuthSubmitButton from "../components/AuthSubmitButton.jsx";
import AuthAlert from "../components/AuthAlert.jsx";

import { loginMarketing } from "../data/authMarketing.js";

function LoginPage() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await api.post("/user/login", form);

      login(response.data.token);

      navigate("/dashboard", {
        replace: true,
      });
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message || "Invalid credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout hero={<HeroContent content={loginMarketing} />}>
      <AuthCard
        title="Welcome Back"
        subtitle="Continue learning from where you left off."
        footer={
          <p className="text-sm text-slate-500">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-bold text-violet-700 transition hover:text-violet-800"
            >
              Create an account
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthInput
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="alex@example.com"
            icon={<Mail size={18} />}
            required
          />

          <AuthInput
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Enter your password"
            icon={<Lock size={18} />}
            required
          />

          <AuthAlert error={error} />

          <AuthSubmitButton loading={submitting}>
            Login to Dashboard
          </AuthSubmitButton>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export default LoginPage;