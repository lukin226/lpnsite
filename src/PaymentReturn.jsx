import { useEffect, useMemo, useRef, useState } from "react";
import "./PaymentReturn.css";
import logoPng from "./assets/lpn-logo.png";
import {
  checkPaymentStatus,
  fetchCurrentSubscription,
  fetchProfile,
  normalizeProfile,
  normalizeSubscription,
} from "./api";

export default function PaymentReturn({
  token,
  user,
  onNeedAuth,
  onOpenDashboard,
  onBackHome,
  onLogout,
}) {
  const [status, setStatus] = useState(token ? "checking" : "auth_required");
  const [subscription, setSubscription] = useState(null);
  const [profile, setProfile] = useState(user || null);
  const [message, setMessage] = useState(
    token
      ? "Проверяем оплату и статус подписки. Обычно это занимает всего несколько секунд."
      : "Чтобы проверить оплату и открыть доступ, сначала войди в аккаунт."
  );
  const redirectTimerRef = useRef(null);

  const displayName = useMemo(() => profile?.name || user?.name || "User", [profile, user]);

  function goToDashboardSoon() {
    if (redirectTimerRef.current) {
      window.clearTimeout(redirectTimerRef.current);
    }

    redirectTimerRef.current = window.setTimeout(() => {
      localStorage.setItem("lpn_force_dashboard_refresh", "1");
      onOpenDashboard();
    }, 1200);
  }

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    const pendingPaymentId = localStorage.getItem("lpn_pending_payment_id");

    async function resolvePaymentReturn() {
      try {
        const profileData = await fetchProfile(token);
        if (cancelled) return;
        if (profileData) {
          setProfile(normalizeProfile(profileData));
        }

        if (pendingPaymentId) {
          const paymentData = await checkPaymentStatus(token, pendingPaymentId);
          if (cancelled) return;

          if (paymentData?.subscription_id) {
            const subscriptionData = await fetchCurrentSubscription(token);
            if (cancelled) return;

            const normalized = normalizeSubscription(subscriptionData);
            setSubscription(normalized);
            setStatus("success");
            setMessage("Оплата подтверждена. Перенаправляем в личный кабинет...");
            localStorage.removeItem("lpn_pending_payment_id");
            goToDashboardSoon();
            return;
          }
        }

        const subscriptionData = await fetchCurrentSubscription(token);
        if (cancelled) return;

        const normalized = normalizeSubscription(subscriptionData);
        if (normalized?.hasSubscription) {
          setSubscription(normalized);
          setStatus("success");
          setMessage("Подписка уже активна. Перенаправляем в личный кабинет...");
          localStorage.removeItem("lpn_pending_payment_id");
          goToDashboardSoon();
          return;
        }

        setStatus("pending");
        setMessage(
          "Подписка пока не активна. Если платёж только что завершился, попробуй повторную проверку через несколько секунд."
        );
      } catch (error) {
        if (cancelled) return;

        const text = String(error.message || "").toLowerCase();
        if (text.includes("401") || text.includes("unauthorized")) {
          setStatus("auth_required");
          setMessage("Сессия не найдена. Войди в аккаунт, чтобы проверить оплату.");
          return;
        }

        setStatus("pending");
        setMessage(error.message || "Не удалось сразу подтвердить оплату.");
      }
    }

    resolvePaymentReturn();

    return () => {
      cancelled = true;
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, [token]);

  async function handleCheckAgain() {
    if (!token) {
      onNeedAuth();
      return;
    }

    setStatus("checking");
    setMessage("Повторно запрашиваем статус подписки...");

    try {
      const pendingPaymentId = localStorage.getItem("lpn_pending_payment_id");

      if (pendingPaymentId) {
        const paymentData = await checkPaymentStatus(token, pendingPaymentId);

        if (paymentData?.subscription_id) {
          const subscriptionData = await fetchCurrentSubscription(token);
          const normalized = normalizeSubscription(subscriptionData);
          setSubscription(normalized);
          setStatus("success");
          setMessage("Оплата подтверждена. Перенаправляем в личный кабинет...");
          localStorage.removeItem("lpn_pending_payment_id");
          goToDashboardSoon();
          return;
        }
      }

      const subscriptionData = await fetchCurrentSubscription(token);
      const normalized = normalizeSubscription(subscriptionData);

      if (normalized?.hasSubscription) {
        setSubscription(normalized);
        setStatus("success");
        setMessage("Подписка активна. Перенаправляем в личный кабинет...");
        localStorage.removeItem("lpn_pending_payment_id");
        goToDashboardSoon();
        return;
      }

      setStatus("pending");
      setMessage("Подписка пока не активна. Если webhook ещё не дошёл, попробуй снова через несколько секунд.");
    } catch (error) {
      setStatus("pending");
      setMessage(error.message || "Не удалось обновить статус оплаты.");
    }
  }

  const headline =
    status === "success"
      ? "Access confirmed."
      : status === "checking"
      ? "Checking payment."
      : status === "auth_required"
      ? "Login required."
      : "Payment is processing.";

  const toneClass =
    status === "success"
      ? "is-success"
      : status === "auth_required"
      ? "is-auth"
      : status === "checking"
      ? "is-checking"
      : "is-pending";

  return (
    <div className="payment-return-page">
      <div className="payment-return-ambient payment-return-ambient-a"></div>
      <div className="payment-return-ambient payment-return-ambient-b"></div>
      <div className="payment-return-grid"></div>

      <header className="payment-return-header">
        <div className="payment-return-container payment-return-header-inner">
          <button className="payment-return-brand payment-return-brand-button" type="button" onClick={onBackHome}>
            <img src={logoPng} alt="LPN logo" className="payment-return-brand-logo" />
            <div>
              <div className="payment-return-brand-title">LPN</div>
              <div className="payment-return-brand-subtitle">Private Network</div>
            </div>
          </button>

          <div className="payment-return-header-actions">
            <div className="payment-return-user-chip">{displayName}</div>
            <button className="payment-return-ghost-btn" type="button" onClick={onBackHome}>
              Home
            </button>
            <button className="payment-return-ghost-btn" type="button" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="payment-return-main">
        <div className="payment-return-container">
          <section className="payment-return-shell">
            <div className="payment-return-copy">
              <div className="payment-return-pill">YooKassa return</div>
              <h1 className="payment-return-title">{headline}</h1>
              <p className="payment-return-text">{message}</p>

              <div className="payment-return-steps">
                <div className={`payment-return-step ${status !== "auth_required" ? "is-active" : ""}`}>
                  <span>01</span>
                  <div>
                    <strong>Return to LPN</strong>
                    <p>Пользователь возвращается на служебный экран после оплаты.</p>
                  </div>
                </div>
                <div
                  className={`payment-return-step ${
                    status === "checking" || status === "success" || status === "pending"
                      ? "is-active"
                      : ""
                  }`}
                >
                  <span>02</span>
                  <div>
                    <strong>Status check</strong>
                    <p>Backend повторно проверяет платёж и при успехе подтверждает подписку.</p>
                  </div>
                </div>
                <div className={`payment-return-step ${status === "success" ? "is-active" : ""}`}>
                  <span>03</span>
                  <div>
                    <strong>Open dashboard</strong>
                    <p>После активации кабинет принудительно обновится и покажет новую подписку.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="payment-return-card-wrap">
              <div className="payment-return-card-glow"></div>
              <div className={`payment-return-card ${toneClass}`}>
                <div className="payment-return-status-ring">
                  <div className="payment-return-status-core">
                    {status === "success"
                      ? "✓"
                      : status === "checking"
                      ? "..."
                      : status === "auth_required"
                      ? "↗"
                      : "!"}
                  </div>
                </div>

                <div className="payment-return-card-top">
                  <div className="payment-return-badge">Payment status</div>
                  <div className={`payment-return-state ${toneClass}`}>
                    {status === "success"
                      ? "Succeeded"
                      : status === "checking"
                      ? "Checking"
                      : status === "auth_required"
                      ? "Login required"
                      : "Pending"}
                  </div>
                </div>

                <div className="payment-return-summary">
                  <div className="payment-return-row">
                    <span>Plan</span>
                    <strong>{subscription?.planName || "LPN Access"}</strong>
                  </div>
                  <div className="payment-return-row">
                    <span>Billing</span>
                    <strong>{subscription?.periodText || "/ 30 days"}</strong>
                  </div>
                  <div className="payment-return-row">
                    <span>Expires</span>
                    <strong>{subscription?.expiresAt || "Waiting for activation"}</strong>
                  </div>
                </div>

                <div className="payment-return-actions">
                  {status === "success" ? (
                    <button
                      className="payment-return-primary-btn"
                      type="button"
                      onClick={() => {
                        localStorage.setItem("lpn_force_dashboard_refresh", "1");
                        onOpenDashboard();
                      }}
                    >
                      Open dashboard
                    </button>
                  ) : status === "auth_required" ? (
                    <button className="payment-return-primary-btn" type="button" onClick={onNeedAuth}>
                      Login to continue
                    </button>
                  ) : (
                    <button className="payment-return-primary-btn" type="button" onClick={handleCheckAgain}>
                      Check again
                    </button>
                  )}

                  <button className="payment-return-secondary-btn" type="button" onClick={onBackHome}>
                    Back to main page
                  </button>
                </div>

                <div className="payment-return-note">
                  Если webhook не дошёл, этот экран сам попробует подтвердить платёж по сохранённому payment_id.
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
