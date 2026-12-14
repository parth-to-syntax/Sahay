import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Lock, Mail, Sparkles } from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { useSaas } from "../context/SaasContext";

export function Login() {
  const navigate = useNavigate();
  const { loginUser, switchOrganization, pushToast } = useSaas();

  const [username, setUsername] = useState("emp1");
  const [password, setPassword] = useState("emp123");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const id = username.trim();
    const pwd = password.trim();

    if (!id || !pwd) {
      setError("Enter your workspace identifier and password.");
      return;
    }

    if (id === "emp1" && pwd === "emp123") {
      switchOrganization("org-live");
      loginUser({
        name: "Parth Srivastava",
        email: "parth.srivastava660@gmail.com",
        role: "CHRO / Admin",
      });
      pushToast({ title: "Signed in to Primary Organization", variant: "success" });
      navigate("/dashboard");
      return;
    }

    if (id.includes("@") && pwd.length >= 6) {
      switchOrganization("org-live");
      loginUser({
        name: id.split("@")[0].replace(/[._-]/g, " "),
        email: id,
        role: "Workspace Member",
      });
      pushToast({ title: "Signed in", variant: "success" });
      navigate("/dashboard");
      return;
    }

    setError("Invalid credentials. Use workspace credentials (demo login: emp1 / emp123) or open the Demo Workspace.");
  }

  function handleDemoAccess() {
    switchOrganization("demo");
    loginUser({ name: "Demo Previewer", email: "demo@northstar.demo", role: "CHRO Preview" });
    navigate("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)]">
      <PublicNavbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-5">
          <div className="sahay-card p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-primary)]">
                Workspace Access
              </span>
              <h1 className="text-[24px] font-semibold text-[var(--sahay-heading)] mt-1">
                Sign in to SAHAY
              </h1>
              <p className="text-[13px] text-[var(--sahay-muted)] mt-1">
                Start immediately with our preloaded Demo Account or sign in to your organization tenant.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDemoAccess}
              className="sahay-btn-primary w-full py-2.5 inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Continue with Sample Demo Account
            </button>

            <div className="relative py-1">
              <div className="border-t border-[var(--sahay-border)]" />
              <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[var(--sahay-surface)] px-2.5 text-[11px] uppercase tracking-wider text-[var(--sahay-muted)]">
                Or sign in with organization ID
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--sahay-danger)]/35 bg-[var(--sahay-danger-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--sahay-danger)] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-[12.5px] font-medium text-[var(--sahay-heading)] mb-1.5">
                  Work email or workspace ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--sahay-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-id"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError("");
                    }}
                    placeholder="emp1 or name@company.com"
                    className="sahay-input w-full pl-9 pr-3 py-2.5"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-[12.5px] font-medium text-[var(--sahay-heading)] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--sahay-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    className="sahay-input w-full pl-9 pr-3 py-2.5"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="sahay-btn-secondary w-full py-2.5 inline-flex items-center justify-center gap-2"
              >
                Sign in to Live Organization <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <p className="text-center text-[13px] text-[var(--sahay-muted)]">
            New organization?{" "}
            <Link to="/signup" className="font-medium text-[var(--sahay-primary)] hover:underline">
              Start Free Trial &amp; Onboarding
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
