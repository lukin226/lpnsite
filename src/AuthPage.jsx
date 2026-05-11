import { useEffect, useState } from "react";
import "./AuthPage.css";
import logoPng from "./assets/lpn-logo.png";
import { loginUser, registerUser } from "./api";

const initialLoginState = { email: "", password: "" };
const initialRegisterState = {
  email: "",
  password: "",
  confirmPassword: "",
};

export default function AuthPage({ onAuthSuccess, onBack, initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode);
  const [loginForm, setLoginForm] = useState(initialLoginState);
  const [registerForm, setRegisterForm] = useState(initialRegisterState);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  function updateLoginField(field, value) {
    setLoginForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateRegisterField(field, value) {
    setRegisterForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await loginUser(loginForm);
      onAuthSuccess(data);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(event) {
    event.preventDefault();
    setError("");

    if (registerForm.password !== registerForm.confirmPassword) {
      setError("Пароли не совпадают");
      return;
    }

    setLoading(true);

    try {
      const data = await registerUser({
        email: registerForm.email,
        password: registerForm.password,
      });
      onAuthSuccess(data);
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-glow"></div>

      <div className="auth-shell">
        <div className="auth-left">
          <div className="auth-brand">
            <img src={logoPng} alt="LPN logo" className="auth-logo" />
            <div>
              <div className="auth-brand-title">LPN</div>
              <div className="auth-brand-subtitle">Private Network</div>
            </div>
          </div>

          <div className="auth-copy">
            <div className="auth-label">Access portal</div>
            <h1>
              Sign in.
              <br />
              Or create your access.
            </h1>
            <p>Подключено к твоему реальному backend без временных заглушек.</p>
          </div>

          <div className="auth-points">
            <div className="auth-point">Private access</div>
            <div className="auth-point">Fast setup</div>
            <div className="auth-point">Device control</div>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-card-topline">
            <button className="auth-back-btn" type="button" onClick={onBack}>
              ← Back
            </button>
          </div>

          <div className="auth-tabs">
            <button
              className={mode === "login" ? "auth-tab active" : "auth-tab"}
              onClick={() => switchMode("login")}
              type="button"
            >
              Login
            </button>
            <button
              className={mode === "register" ? "auth-tab active" : "auth-tab"}
              onClick={() => switchMode("register")}
              type="button"
            >
              Register
            </button>
          </div>

          {mode === "login" ? (
            <form className="auth-form" onSubmit={handleLoginSubmit}>
              <div className="auth-form-top">
                <h2>Welcome back</h2>
                <p>Войди в аккаунт и открой доступ к управлению подпиской.</p>
              </div>

              <label className="auth-field">
                <span>Email</span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={loginForm.email}
                  onChange={(e) => updateLoginField("email", e.target.value)}
                  required
                />
              </label>

              <label className="auth-field">
                <span>Password</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={loginForm.password}
                  onChange={(e) => updateLoginField("password", e.target.value)}
                  required
                />
              </label>

              {error ? <div className="auth-error">{error}</div> : null}

              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegisterSubmit}>
              <div className="auth-form-top">
                <h2>Create account</h2>
                <p>Твой backend ждёт только email и password.</p>
              </div>

              <label className="auth-field">
                <span>Email</span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={registerForm.email}
                  onChange={(e) => updateRegisterField("email", e.target.value)}
                  required
                />
              </label>

              <label className="auth-field">
                <span>Password</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={registerForm.password}
                  onChange={(e) => updateRegisterField("password", e.target.value)}
                  required
                />
              </label>

              <label className="auth-field">
                <span>Confirm password</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={registerForm.confirmPassword}
                  onChange={(e) => updateRegisterField("confirmPassword", e.target.value)}
                  required
                />
              </label>

              {error ? <div className="auth-error">{error}</div> : null}

              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
