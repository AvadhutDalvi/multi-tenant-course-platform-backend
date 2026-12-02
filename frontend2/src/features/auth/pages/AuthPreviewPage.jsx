import { Mail, Lock, UserRound } from "lucide-react";
import { useState } from "react";
import AuthAlert from "../components/AuthAlert.jsx";
import AuthCard from "../components/AuthCard.jsx";
import AuthInput from "../components/AuthInput.jsx";
import AuthLayout from "../components/AuthLayout.jsx";
import AuthSubmitButton from "../components/AuthSubmitButton.jsx";
import HeroContent from "../components/HeroContent.jsx";
import RoleToggle from "../components/RoleToggle.jsx";
import { loginMarketing, registerMarketing } from "../data/authMarketing.js";

// Temporary visual preview for the redesigned authentication UI.
// This page intentionally uses mock values and does not connect auth logic,
// routing, API calls, token storage, or real page state.
function AuthPreviewPage() {
  const mockLogin = {
    email: "alex@example.com",
    password: "password123",
  };

  const [mockRegister, setMockRegister] = useState({
    firstname: "Alex",
    lastname: "Rivers",
    email: "alex@edusphere.edu",
    password: "password123",
    role: "student",
  });

  return (
    <div className="space-y-0">
      <AuthLayout
        hero={<HeroContent content={loginMarketing} />}
      >
        <AuthCard
          title="Welcome Back"
          subtitle="Continue learning from where you left off."
          footer={
            <p className="text-sm text-slate-500">
              Don't have an account?{" "}
              <span className="font-bold text-violet-700">Create an account</span>
            </p>
          }
        >
          <div className="space-y-4">
            <AuthInput
              label="Email address"
              name="email"
              type="email"
              value={mockLogin.email}
              onChange={() => { }}
              placeholder="alex@example.com"
              icon={<Mail size={18} />}
              required
            />
            <AuthInput
              label="Password"
              name="password"
              type="password"
              value={mockLogin.password}
              onChange={() => { }}
              placeholder="Enter your password"
              icon={<Lock size={18} />}
              required
            />
            <AuthAlert info="Preview mode only. Authentication is not connected." />
            <AuthSubmitButton>Login to Dashboard</AuthSubmitButton>
          </div>
        </AuthCard>
      </AuthLayout>

      <AuthLayout
        hero={<HeroContent content={registerMarketing} />}
      >
        <AuthCard
          title="Get Started"
          subtitle="Experience excellence in digital education."
          footer={
            <div className="space-y-3 text-sm text-slate-500">
              <p>
                Already have an account?{" "}
                <span className="font-bold text-violet-700">Sign in</span>
              </p>
              <p className="text-xs leading-5">
                By creating an account, you agree to our{" "}
                <span className="font-bold text-violet-700">Terms of Service</span>{" "}
                and{" "}
                <span className="font-bold text-violet-700">Privacy Policy</span>.
              </p>
            </div>
          }
        >
          <div className="space-y-4">
            <RoleToggle
              value={mockRegister.role}
              onChange={(role) =>
                setMockRegister((current) => ({
                  ...current,
                  role,
                }))
              }
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <AuthInput
                label="First name"
                name="firstname"
                type="text"
                value={mockRegister.firstname}
                onChange={() => { }}
                placeholder="e.g. Alex"
                icon={<UserRound size={18} />}
                required
              />
              <AuthInput
                label="Last name"
                name="lastname"
                type="text"
                value={mockRegister.lastname}
                onChange={() => { }}
                placeholder="e.g. Rivers"
                required
              />
            </div>

            <AuthInput
              label="Email address"
              name="register-email"
              type="email"
              value={mockRegister.email}
              onChange={() => { }}
              placeholder="alex@edusphere.edu"
              icon={<Mail size={18} />}
              required
            />
            <AuthInput
              label="Password"
              name="register-password"
              type="password"
              value={mockRegister.password}
              onChange={() => { }}
              placeholder="Create a password"
              icon={<Lock size={18} />}
              helperText="At least 8 characters with a mix of letters, numbers, and symbols."
              required
            />
            <AuthSubmitButton>Create Account</AuthSubmitButton>
          </div>
        </AuthCard>
      </AuthLayout>
    </div>
  );
}

export default AuthPreviewPage;
