import { useMemo, useState } from "react";
import "./PaymentGate.css";
import { createPayment } from "./api";

export default function PaymentGate({
  user,
  token,
  subscription,
  onBack,
  onLogout,
}) {
  const [promoCode, setPromoCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasActiveSubscription = Boolean(subscription?.hasSubscription);

  const modeTitle = hasActiveSubscription ? "Extend LPN Access" : "Activate LPN Access";
  const modeSubtitle = hasActiveSubscription
    ? "Продли текущую подписку ещё на 30 дней. Устройства останутся привязаны к твоему аккаунту."
    : "Оформи подписку на 30 дней и создай до двух WireGuard устройств.";

  const buttonText = hasActiveSubscription ? "Extend subscription" : "Activate subscription";
  const priceText = subscription?.priceText || "150₽";

  const activeUntil = useMemo(() => {
    if (!hasActiveSubscription || !subscription?.expiresAt || subscription.expiresAt === "—") {
      return null;
    }

    return subscription.expiresAt;
  }, [hasActiveSubscription, subscription]);

  async function handleCreatePayment() {
    setLoading(true);
    setError("");

    try {
      const payment = await createPayment(token, promoCode.trim() || null);

      if (!payment?.payment_url) {
        throw new Error("Сервер не вернул ссылку на оплату");
      }

      localStorage.setItem("lpn_last_payment_id", String(payment.payment_id));
      localStorage.setItem("lpn_force_dashboard_refresh", "1");

      window.location.href = payment.payment_url;
    } catch (err) {
      setError(err.message || "Не удалось создать оплату");
      setLoading(false);
    }
  }

  return (
    <div className="payment-page">
      <div className="payment-bg-grid"></div>
      <div className="payment-glow payment-glow-left"></div>
      <div className="payment-glow payment-glow-right"></div>

      <main className="payment-shell">
        <div className="payment-topbar">
          <button className="payment-back" type="button" onClick={onBack}>
            ← Back
          </button>

          <div className="payment-user">
            <span>{user?.email || "Account"}</span>
            <button type="button" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>

        <section className="payment-card">
          <div className="payment-card-left">
            <div className="payment-label">
              {hasActiveSubscription ? "Subscription extension" : "Private access"}
            </div>

            <h1>{modeTitle}</h1>

            <p className="payment-subtitle">{modeSubtitle}</p>

            {activeUntil ? (
              <div className="payment-current-plan">
                <span>Current access until</span>
                <strong>{activeUntil}</strong>
              </div>
            ) : null}

            <div className="payment-plan">
              <div>
                <div className="payment-plan-name">LPN Access</div>
                <div className="payment-plan-desc">
                  {hasActiveSubscription
                    ? "+30 days to current subscription"
                    : "30 days of private network access"}
                </div>
              </div>

              <div className="payment-price">
                <strong>{priceText}</strong>
                <span>/ 30 days</span>
              </div>
            </div>

            <div className="payment-features">
              <div>WireGuard config generation</div>
              <div>Up to 2 devices</div>
              <div>Germany and Sweden regions</div>
              <div>Automatic expiry protection</div>
            </div>
          </div>

          <div className="payment-card-right">
            <div className="payment-summary-label">Checkout</div>

            <div className="payment-summary-box">
              <div className="payment-summary-row">
                <span>Plan</span>
                <strong>basic_30d</strong>
              </div>

              <div className="payment-summary-row">
                <span>Action</span>
                <strong>{hasActiveSubscription ? "Extend" : "New access"}</strong>
              </div>

              <div className="payment-summary-row">
                <span>Period</span>
                <strong>30 days</strong>
              </div>

              <div className="payment-summary-row payment-summary-total">
                <span>Total</span>
                <strong>{priceText}</strong>
              </div>
            </div>

            <label className="payment-promo">
              <span>Promo code</span>
              <input
                value={promoCode}
                onChange={(event) => setPromoCode(event.target.value)}
                placeholder="WELCOME"
                disabled={loading}
              />
            </label>

            {error ? <div className="payment-error">{error}</div> : null}

            <button
              className="payment-submit"
              type="button"
              onClick={handleCreatePayment}
              disabled={loading}
            >
              {loading ? "Creating payment..." : buttonText}
            </button>

            <p className="payment-note">
              После оплаты ты вернёшься в кабинет. Если подписка уже активна, дата окончания будет продлена на 30 дней.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
