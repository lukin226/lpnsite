import { useCallback, useEffect, useMemo, useState } from "react";
import LandingPage from "./LandingPage";
import AuthPage from "./AuthPage";
import Dashboard from "./Dashboard";
import PaymentReturn from "./PaymentReturn";
import AdminPage from "./AdminPage";
import MaintenanceGate from "./MaintenanceGate";

const STORAGE_KEYS = {
  token: "lpn_token",
  user: "lpn_user",
  authMode: "lpn_auth_mode",
  siteAccess: "lpn_site_access",
};

function normalizePath(pathname) {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/auth") return "auth";
  if (clean === "/dashboard") return "dashboard";
  if (clean === "/admin") return "admin";
  if (clean === "/payment-return") return "payment-return";
  return "landing";
}

function pathForScreen(screen) {
  if (screen === "auth") return "/auth";
  if (screen === "dashboard") return "/dashboard";
  if (screen === "admin") return "/admin";
  if (screen === "payment-return") return "/payment-return";
  return "/";
}

export default function App() {
  const initialToken = useMemo(() => localStorage.getItem(STORAGE_KEYS.token) || "", []);
  const initialUser = useMemo(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, []);
  const initialAuthMode = useMemo(
    () => localStorage.getItem(STORAGE_KEYS.authMode) || "login",
    []
  );
  const initialSiteAccess = useMemo(
    () => sessionStorage.getItem(STORAGE_KEYS.siteAccess) === "granted",
    []
  );
  const initialScreen = useMemo(() => normalizePath(window.location.pathname), []);

  const [token, setToken] = useState(initialToken);
  const [user, setUser] = useState(initialUser);
  const [authMode, setAuthMode] = useState(initialAuthMode);
  const [siteUnlocked, setSiteUnlocked] = useState(initialSiteAccess);
  const [screen, setScreen] = useState(initialScreen);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.authMode, authMode);
  }, [authMode]);

  const setScreenWithPath = useCallback((nextScreen) => {
    const nextPath = pathForScreen(nextScreen);
    window.history.replaceState({}, "", nextPath);
    setScreen(nextScreen);
  }, []);

  const handleUnlockSite = useCallback(() => {
    sessionStorage.setItem(STORAGE_KEYS.siteAccess, "granted");
    setSiteUnlocked(true);
  }, []);

  const handleOpenAuth = useCallback((mode = "login") => {
    setAuthMode(mode);
    setScreenWithPath("auth");
  }, [setScreenWithPath]);

  const handleBackHome = useCallback(() => {
    setScreenWithPath("landing");
  }, [setScreenWithPath]);

  const handleOpenDashboard = useCallback(() => {
    if (!token) {
      setAuthMode("login");
      setScreenWithPath("auth");
      return;
    }
    setScreenWithPath("dashboard");
  }, [token, setScreenWithPath]);

  const handleOpenAdmin = useCallback(() => {
    if (!token) {
      setAuthMode("login");
      setScreenWithPath("auth");
      return;
    }
    if (user?.role === "admin") {
      setScreenWithPath("admin");
      return;
    }
    setScreenWithPath("dashboard");
  }, [token, user, setScreenWithPath]);

  const handleAuthSuccess = useCallback((payload) => {
    const nextToken = payload?.token || "";
    const nextUser = payload?.user || null;

    localStorage.setItem(STORAGE_KEYS.token, nextToken);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser));

    setToken(nextToken);
    setUser(nextUser);

    const current = normalizePath(window.location.pathname);
    if (current === "payment-return") {
      setScreen("payment-return");
      return;
    }
    if (current === "admin" && nextUser?.role === "admin") {
      setScreen("admin");
      return;
    }
    setScreenWithPath("dashboard");
  }, [setScreenWithPath]);

  const handleUserLoaded = useCallback((nextUser) => {
    if (!nextUser) return;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser));
    setUser(nextUser);

    if (screen === "admin" && nextUser?.role !== "admin") {
      setScreenWithPath("dashboard");
    }
  }, [screen, setScreenWithPath]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem("lpn_pending_payment_id");
    localStorage.removeItem("lpn_force_dashboard_refresh");
    setToken("");
    setUser(null);
    setScreenWithPath("landing");
  }, [setScreenWithPath]);

  if (!siteUnlocked) {
    return <MaintenanceGate onUnlock={handleUnlockSite} />;
  }

  if (screen === "auth") {
    return (
      <AuthPage
        initialMode={authMode}
        onAuthSuccess={handleAuthSuccess}
        onBack={handleBackHome}
      />
    );
  }

  if (screen === "payment-return") {
    return (
      <PaymentReturn
        token={token}
        user={user}
        onNeedAuth={() => {
          setAuthMode("login");
          setScreenWithPath("auth");
        }}
        onOpenDashboard={handleOpenDashboard}
        onBackHome={handleBackHome}
        onLogout={handleLogout}
      />
    );
  }

  if (screen === "admin") {
    if (!token) {
      return (
        <AuthPage
          initialMode="login"
          onAuthSuccess={handleAuthSuccess}
          onBack={handleBackHome}
        />
      );
    }

    if (user?.role !== "admin") {
      return (
        <Dashboard
          token={token}
          user={user}
          onUserLoaded={handleUserLoaded}
          onLogout={handleLogout}
          onGoHome={handleBackHome}
          onOpenAdmin={handleOpenAdmin}
        />
      );
    }

    return (
      <AdminPage
        token={token}
        user={user}
        onUserLoaded={handleUserLoaded}
        onLogout={handleLogout}
        onGoHome={handleBackHome}
        onOpenDashboard={handleOpenDashboard}
      />
    );
  }

  if (screen === "dashboard" && token) {
    return (
      <Dashboard
        token={token}
        user={user}
        onUserLoaded={handleUserLoaded}
        onLogout={handleLogout}
        onGoHome={handleBackHome}
        onOpenAdmin={handleOpenAdmin}
      />
    );
  }

  return (
    <LandingPage
      token={token}
      user={user}
      onOpenAuth={handleOpenAuth}
      onOpenDashboard={handleOpenDashboard}
      onLogout={handleLogout}
    />
  );
}
