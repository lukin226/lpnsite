import { useEffect, useMemo, useState } from "react";
import "./Dashboard.css";
import logoPng from "./assets/lpn-logo.png";
import PaymentGate from "./PaymentGate";
import DeviceCreateModal from "./DeviceCreateModal";
import DeviceConfigModal from "./DeviceConfigModal";
import {
  fetchCurrentSubscription,
  fetchDevices,
  fetchProfile,
  normalizeDevices,
  normalizeProfile,
  normalizeSubscription,
  deleteDevice,
} from "./api";

export default function Dashboard({
  token,
  user,
  onUserLoaded,
  onLogout,
  onGoHome,
  onOpenAdmin,
}) {
  const [profile, setProfile] = useState(user || null);
  const [subscription, setSubscription] = useState(normalizeSubscription(null));
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPaymentGate, setShowPaymentGate] = useState(false);
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [selectedConfigDevice, setSelectedConfigDevice] = useState(null);
  const [deviceActionLoadingId, setDeviceActionLoadingId] = useState(null);

  async function loadDashboard({ silent = false } = {}) {
    if (!silent) {
      setLoading(true);
    }

    setError("");

    const results = await Promise.allSettled([
      fetchProfile(token),
      fetchCurrentSubscription(token),
      fetchDevices(token),
    ]);

    const isUnauthorized = results.some((result) => {
      if (result.status !== "rejected") return false;

      const msg = String(result.reason?.message || "").toLowerCase();

      return (
        msg.includes("401") ||
        msg.includes("unauthorized") ||
        msg.includes("not authenticated") ||
        msg.includes("could not validate credentials")
      );
    });

    if (isUnauthorized) {
      onLogout();
      return;
    }

    const [profileResult, subscriptionResult, devicesResult] = results;

    if (profileResult.status === "fulfilled" && profileResult.value) {
      const nextProfile = normalizeProfile(profileResult.value);
      setProfile(nextProfile);
      onUserLoaded(nextProfile);
    }

    let nextDevices = [];
    if (devicesResult.status === "fulfilled") {
      nextDevices = normalizeDevices(devicesResult.value);
      setDevices(nextDevices);
    } else {
      setDevices([]);
    }

    let nextSubscription = normalizeSubscription(null);
    if (subscriptionResult.status === "fulfilled") {
      nextSubscription = normalizeSubscription(subscriptionResult.value);
    }

    nextSubscription.deviceCount = nextDevices.filter(
      (device) => String(device.status).toLowerCase() === "active"
    ).length;

    setSubscription(nextSubscription);

    const failedParts = [];
    if (subscriptionResult.status === "rejected") failedParts.push("subscription");
    if (devicesResult.status === "rejected") failedParts.push("devices");

    setError(failedParts.length ? "Часть данных кабинета не загрузилась." : "");
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;
    const shouldForceRefresh =
      localStorage.getItem("lpn_force_dashboard_refresh") === "1";

    async function run() {
      try {
        await loadDashboard();
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Не удалось загрузить кабинет");
          setLoading(false);
        }
      } finally {
        if (!cancelled && shouldForceRefresh) {
          localStorage.removeItem("lpn_force_dashboard_refresh");
        }
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [token, onLogout, onUserLoaded]);

  const displayName = useMemo(() => profile?.name || "User", [profile]);
  const headerLetters = displayName.slice(0, 2).toUpperCase() || "US";
  const isAdmin = profile?.role === "admin";
  const hasSubscription = subscription?.hasSubscription ?? false;
  const planName = subscription?.planName || "LPN Access";
  const priceText = subscription?.priceText || "150₽";
  const periodText = subscription?.periodText || "/ 30 days";
  const expiresAt = subscription?.expiresAt || "—";
  const daysLeft = subscription?.daysLeft ?? 0;
  const region = subscription?.region || "Select on device creation";
  const deviceLimit = subscription?.deviceLimit ?? 2;
  const deviceCount = subscription?.deviceCount ?? devices.length;
  const statusText = subscription?.status || "inactive";
  const canCreateDevice = hasSubscription && deviceCount < deviceLimit;

  const paymentButtonText = hasSubscription ? "Продлить подписку" : "Оформить подписку";
  const paymentCardButtonText = hasSubscription ? "Продлить на 30 дней" : "Оформить подписку";

  async function handleDeviceCreated() {
    setShowDeviceModal(false);
    await loadDashboard({ silent: true });
  }

  async function handleDeleteDevice(deviceId) {
    const ok = window.confirm("Удалить это устройство?");
    if (!ok) return;

    try {
      setDeviceActionLoadingId(deviceId);
      await deleteDevice(token, deviceId);
      await loadDashboard({ silent: true });
    } catch (err) {
      alert(err.message || "Не удалось удалить устройство");
    } finally {
      setDeviceActionLoadingId(null);
    }
  }

  if (showPaymentGate) {
    return (
      <PaymentGate
        user={profile}
        token={token}
        subscription={subscription}
        onBack={() => setShowPaymentGate(false)}
        onLogout={onLogout}
      />
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-glow dashboard-glow-a"></div>
      <div className="dashboard-glow dashboard-glow-b"></div>
      <div className="dashboard-grid-overlay"></div>

      {showDeviceModal ? (
        <DeviceCreateModal
          token={token}
          onClose={() => setShowDeviceModal(false)}
          onCreated={handleDeviceCreated}
        />
      ) : null}

      {selectedConfigDevice ? (
        <DeviceConfigModal
          token={token}
          device={selectedConfigDevice}
          onClose={() => setSelectedConfigDevice(null)}
        />
      ) : null}

      <header className="dashboard-header">
        <div className="dashboard-container dashboard-header-inner">
          <button
            className="dashboard-brand dashboard-brand-button"
            type="button"
            onClick={onGoHome}
          >
            <img src={logoPng} alt="LPN logo" className="dashboard-brand-logo" />
            <div>
              <div className="dashboard-brand-title">LPN</div>
              <div className="dashboard-brand-subtitle">Private Network</div>
            </div>
          </button>

          <nav className="dashboard-nav">
            <a href="#overview">Overview</a>
            <a href="#devices">Devices</a>
            <a href="#subscription">Subscription</a>
          </nav>

          <div className="dashboard-user-area">
            <button className="dashboard-header-btn" onClick={onGoHome} type="button">
              Home
            </button>

            {isAdmin && onOpenAdmin ? (
              <button className="dashboard-header-btn" onClick={onOpenAdmin} type="button">
                Admin
              </button>
            ) : null}

            <div className="dashboard-user">
              <div className="dashboard-user-badge">{headerLetters}</div>
              <div>
                <div className="dashboard-user-name">{displayName}</div>
                <div className="dashboard-user-plan">
                  {hasSubscription ? planName : "No active subscription"}
                </div>
              </div>
            </div>

            <button className="dashboard-logout-btn" onClick={onLogout} type="button">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-container">
          {error ? <div className="dashboard-error">{error}</div> : null}

          <section className="dashboard-hero" id="overview">
            <div className="dashboard-hero-left dashboard-surface">
              <div className="dashboard-label">Personal cabinet</div>
              <h1 className="dashboard-title">
                {hasSubscription ? (
                  <>
                    Clean control.
                    <br />
                    Premium access.
                  </>
                ) : (
                  <>
                    Your access starts
                    <br />
                    from subscription.
                  </>
                )}
              </h1>

              <p className="dashboard-subtext">
                {hasSubscription
                  ? "Управление подпиской, устройствами и доступом в одном аккуратном пространстве без визуального шума."
                  : "Сначала пользователь попадает в личный кабинет, а красивый экран оплаты открывается только после нажатия на кнопку оформления подписки."}
              </p>

              <div className="dashboard-hero-actions">
                {hasSubscription ? (
                  <>
                    <button
                      className="dashboard-btn dashboard-btn-secondary"
                      type="button"
                      onClick={() => setShowDeviceModal(true)}
                      disabled={!canCreateDevice}
                    >
                      Create device
                    </button>

                    <button
                      className="dashboard-btn dashboard-btn-primary dashboard-btn-glow"
                      type="button"
                      onClick={() => setShowPaymentGate(true)}
                    >
                      {paymentButtonText}
                    </button>
                  </>
                ) : (
                  <button
                    className="dashboard-btn dashboard-btn-primary dashboard-btn-glow"
                    type="button"
                    onClick={() => setShowPaymentGate(true)}
                  >
                    {paymentButtonText}
                  </button>
                )}
              </div>

              {!hasSubscription ? (
                <div className="dashboard-inline-note">
                  После оплаты пользователь вернётся в личный кабинет уже с активным доступом.
                </div>
              ) : !canCreateDevice ? (
                <div className="dashboard-inline-note">
                  Лимит устройств уже достигнут. Подписку можно продлить без пересоздания устройств.
                </div>
              ) : (
                <div className="dashboard-inline-note">
                  Продление добавит +30 дней к текущей активной подписке.
                </div>
              )}
            </div>

            <div className="dashboard-status-card dashboard-surface">
              <div className="dashboard-status-top">
                <span>Subscription status</span>
                <span className={`dashboard-status-badge ${hasSubscription ? "is-active" : "is-inactive"}`}>
                  {loading ? "..." : statusText}
                </span>
              </div>

              <div className="dashboard-status-grid">
                <div className="dashboard-stat">
                  <div className="dashboard-stat-value">{loading ? "..." : daysLeft}</div>
                  <div className="dashboard-stat-label">days left</div>
                </div>
                <div className="dashboard-stat">
                  <div className="dashboard-stat-value">{loading ? "..." : `${deviceCount} / ${deviceLimit}`}</div>
                  <div className="dashboard-stat-label">devices used</div>
                </div>
                <div className="dashboard-stat">
                  <div className="dashboard-stat-value dashboard-stat-region">{loading ? "..." : region}</div>
                  <div className="dashboard-stat-label">region</div>
                </div>
              </div>
            </div>
          </section>

          <section className="dashboard-grid">
            <div className="dashboard-panel dashboard-panel-large dashboard-surface" id="subscription">
              <div className="dashboard-panel-label">Subscription</div>
              <h2>{planName}</h2>

              <div className="subscription-row">
                <div>
                  <div className="subscription-price">{loading ? "..." : priceText}</div>
                  <div className="subscription-period">{loading ? "" : periodText}</div>
                </div>

                <div className="subscription-chip">
                  {loading
                    ? "Loading..."
                    : hasSubscription
                    ? `Active until ${expiresAt}`
                    : "No active plan yet"}
                </div>
              </div>

              <div className="subscription-features">
                <div className="subscription-feature">Private network access</div>
                <div className="subscription-feature">Up to {deviceLimit} devices</div>
                <div className="subscription-feature">Region selected on device creation</div>
                <div className="subscription-feature">Status: {statusText}</div>
              </div>

              <div className="dashboard-subscription-actions">
                <button
                  className="dashboard-btn dashboard-btn-primary dashboard-btn-glow"
                  type="button"
                  onClick={() => setShowPaymentGate(true)}
                >
                  {paymentCardButtonText}
                </button>
              </div>
            </div>

            <div className="dashboard-panel dashboard-surface">
              <div className="dashboard-panel-label">Account</div>
              <h2>Profile details</h2>

              <div className="info-stack">
                <div className="info-row">
                  <span>Email</span>
                  <strong>{profile?.email || "—"}</strong>
                </div>
                <div className="info-row">
                  <span>Telegram</span>
                  <strong>{profile?.telegramUsername || "Not linked"}</strong>
                </div>
                <div className="info-row">
                  <span>Role</span>
                  <strong>{profile?.role || "user"}</strong>
                </div>
              </div>
            </div>

            <div className="dashboard-panel dashboard-panel-wide dashboard-surface" id="devices">
              <div className="dashboard-panel-top">
                <div>
                  <div className="dashboard-panel-label">Devices</div>
                  <h2>Your connected devices</h2>
                </div>

                {hasSubscription ? (
                  <button
                    className="dashboard-btn dashboard-btn-primary"
                    type="button"
                    onClick={() => setShowDeviceModal(true)}
                    disabled={!canCreateDevice}
                  >
                    Create device
                  </button>
                ) : null}
              </div>

              <div className="device-list">
                {loading ? (
                  <div className="device-item">
                    <div className="device-main">
                      <div className="device-name">Loading devices...</div>
                    </div>
                  </div>
                ) : devices.length > 0 ? (
                  devices.map((device) => (
                    <div className="device-item" key={device.id}>
                      <div className="device-main">
                        <div className="device-name">{device.name}</div>
                        <div className="device-meta">
                          {device.region} • {device.status} • {device.assignedIp || "no ip"} • Added {device.createdAt}
                        </div>
                      </div>

                      <div className="device-actions device-actions-row">
                        <button
                          className="device-btn"
                          type="button"
                          onClick={() => setSelectedConfigDevice(device)}
                        >
                          Config
                        </button>
                        <button
                          className="device-btn device-btn-danger"
                          type="button"
                          onClick={() => handleDeleteDevice(device.id)}
                          disabled={deviceActionLoadingId === device.id}
                        >
                          {deviceActionLoadingId === device.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="device-item device-item-empty">
                    <div className="device-main">
                      <div className="device-name">No devices yet</div>
                      <div className="device-meta">
                        {hasSubscription
                          ? "Создай первое устройство и скачай готовый WireGuard config."
                          : "Сначала оформи подписку, затем можно будет создавать устройства."}
                      </div>
                    </div>

                    {hasSubscription ? (
                      <button
                        className="device-btn device-btn-primary"
                        type="button"
                        onClick={() => setShowDeviceModal(true)}
                        disabled={!canCreateDevice}
                      >
                        Create device
                      </button>
                    ) : (
                      <button
                        className="device-btn device-btn-primary"
                        type="button"
                        onClick={() => setShowPaymentGate(true)}
                      >
                        Get subscription
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
