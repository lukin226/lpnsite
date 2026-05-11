import { useEffect, useMemo, useState } from "react";
import "./AdminPage.css";
import logoPng from "./assets/lpn-logo.png";
import {
  adminBlockUser,
  adminCancelSubscription,
  adminCreateSubscription,
  adminDeleteDevice,
  adminFetchPayments,
  adminFetchSubscriptions,
  adminFetchUserDetail,
  adminFetchUsers,
  adminMakeUserAdmin,
  adminRemoveAdmin,
  adminUnblockUser,
  fetchProfile,
  normalizeProfile,
} from "./api";

export default function AdminPage({
  token,
  user,
  onUserLoaded,
  onLogout,
  onGoHome,
  onOpenDashboard,
}) {
  const [profile, setProfile] = useState(user || null);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadAdminData(searchValue = "") {
    setLoading(true);
    setError("");

    try {
      const [profileData, usersData, paymentsData, subscriptionsData] = await Promise.all([
        fetchProfile(token),
        adminFetchUsers(token, searchValue),
        adminFetchPayments(token),
        adminFetchSubscriptions(token),
      ]);

      const nextProfile = normalizeProfile(profileData);
      setProfile(nextProfile);
      onUserLoaded(nextProfile);

      setUsers(Array.isArray(usersData) ? usersData : []);
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
      setSubscriptions(Array.isArray(subscriptionsData) ? subscriptionsData : []);
    } catch (err) {
      const text = String(err.message || "");
      if (text.includes("401") || text.includes("403")) {
        onLogout();
        return;
      }
      setError(err.message || "Не удалось загрузить админ-панель");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData(query);
  }, []);

  async function refreshUsersOnly(searchValue = query) {
    try {
      const usersData = await adminFetchUsers(token, searchValue);
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch (err) {
      setError(err.message || "Не удалось обновить пользователей");
    }
  }

  async function refreshDetail(userId) {
    try {
      const detail = await adminFetchUserDetail(token, userId);
      setSelectedUser(detail);
    } catch (err) {
      setError(err.message || "Не удалось загрузить пользователя");
    }
  }

  async function handleSearchSubmit(event) {
    event.preventDefault();
    await loadAdminData(query);
  }

  async function handleSelectUser(userId) {
    setNotice("");
    await refreshDetail(userId);
  }

  async function runUserAction(key, fn, successText) {
    setActionLoading(key);
    setError("");
    setNotice("");

    try {
      await fn();
      setNotice(successText);
      await refreshUsersOnly();
      if (selectedUser?.id) {
        await refreshDetail(selectedUser.id);
      }

      const [paymentsData, subscriptionsData] = await Promise.all([
        adminFetchPayments(token),
        adminFetchSubscriptions(token),
      ]);

      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
      setSubscriptions(Array.isArray(subscriptionsData) ? subscriptionsData : []);
    } catch (err) {
      setError(err.message || "Админ-действие не выполнено");
    } finally {
      setActionLoading("");
    }
  }

  const activeUsers = useMemo(
    () => users.filter((item) => item.is_active).length,
    [users]
  );

  const activeSubscriptions = useMemo(
    () => subscriptions.filter((item) => item.status === "active").length,
    [subscriptions]
  );

  const successfulPayments = useMemo(
    () => payments.filter((item) => item.status === "succeeded").length,
    [payments]
  );

  const activeDevices = useMemo(() => {
    const fromDetail = selectedUser?.devices || [];
    return fromDetail.filter((item) => String(item.status).toLowerCase() === "active").length;
  }, [selectedUser]);

  const displayName = profile?.name || "Admin";

  return (
    <div className="admin-page">
      <div className="admin-glow admin-glow-a"></div>
      <div className="admin-glow admin-glow-b"></div>
      <div className="admin-grid-overlay"></div>

      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <button className="admin-brand admin-brand-button" type="button" onClick={onGoHome}>
            <img src={logoPng} alt="LPN logo" className="admin-brand-logo" />
            <div>
              <div className="admin-brand-title">LPN</div>
              <div className="admin-brand-subtitle">Admin Panel</div>
            </div>
          </button>

          <nav className="admin-nav">
            <a href="#overview">Overview</a>
            <a href="#users">Users</a>
            <a href="#billing">Billing</a>
            <a href="#detail">Detail</a>
          </nav>

          <div className="admin-header-actions">
            <button className="admin-header-btn" type="button" onClick={onGoHome}>
              Home
            </button>
            <button className="admin-header-btn" type="button" onClick={onOpenDashboard}>
              Dashboard
            </button>
            <div className="admin-user-chip">{displayName}</div>
            <button className="admin-header-btn" type="button" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-container">
          {error ? <div className="admin-error">{error}</div> : null}
          {notice ? <div className="admin-notice">{notice}</div> : null}

          <section className="admin-hero admin-surface" id="overview">
            <div className="admin-pill">Restricted • Admin only</div>
            <h1 className="admin-title">
              Command center
              <br />
              for LPN operations.
            </h1>
            <p className="admin-subtext">
              Живой экран админ-панели: пользователи, подписки, платежи и детали аккаунта.
              Здесь уже можно выдавать подписку, менять роль и блокировать пользователей.
            </p>

            <div className="admin-stats-grid">
              <div className="admin-stat-card">
                <div className="admin-stat-value">{loading ? "..." : users.length}</div>
                <div className="admin-stat-label">users</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-value">{loading ? "..." : activeUsers}</div>
                <div className="admin-stat-label">active users</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-value">{loading ? "..." : activeSubscriptions}</div>
                <div className="admin-stat-label">active subscriptions</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-value">{loading ? "..." : successfulPayments}</div>
                <div className="admin-stat-label">successful payments</div>
              </div>
            </div>
          </section>

          <section className="admin-content-grid">
            <div className="admin-panel admin-panel-large admin-surface" id="users">
              <div className="admin-panel-top">
                <div>
                  <div className="admin-section-label">Users</div>
                  <h2>User search</h2>
                </div>

                <form className="admin-search" onSubmit={handleSearchSubmit}>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by email / telegram / id"
                  />
                </form>
              </div>

              <div className="admin-table">
                <div className="admin-table-head">
                  <span>ID</span>
                  <span>Email</span>
                  <span>Role</span>
                  <span>Status</span>
                </div>

                {users.map((item) => (
                  <button
                    className={`admin-table-row admin-table-row-button ${
                      selectedUser?.id === item.id ? "is-selected" : ""
                    }`}
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectUser(item.id)}
                  >
                    <span>#{item.id}</span>
                    <strong>{item.email}</strong>
                    <span>{item.role}</span>
                    <span className={`admin-status-chip ${item.is_active ? "is-active" : "is-inactive"}`}>
                      {item.is_active ? "active" : "blocked"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-panel admin-surface" id="billing">
              <div className="admin-section-label">Billing</div>
              <h2>Recent payments</h2>

              <div className="admin-payment-list">
                {payments.slice(0, 6).map((payment) => (
                  <div className="admin-payment-item" key={payment.id}>
                    <div>
                      <div className="admin-payment-title">Payment #{payment.id}</div>
                      <div className="admin-payment-subtitle">
                        user #{payment.user_id} • {payment.plan_code}
                      </div>
                    </div>

                    <div className="admin-payment-right">
                      <span
                        className={`admin-status-chip ${
                          payment.status === "succeeded"
                            ? "is-active"
                            : payment.status === "pending"
                            ? "is-pending"
                            : "is-inactive"
                        }`}
                      >
                        {payment.status}
                      </span>
                      <strong>
                        {payment.amount} {payment.currency}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              <div className="admin-subscription-block">
                <div className="admin-section-label">Subscriptions</div>
                <h3>Latest active / recent</h3>

                <div className="admin-mini-list">
                  {subscriptions.slice(0, 6).map((sub) => (
                    <div className="admin-mini-item" key={sub.id}>
                      <span>#{sub.id}</span>
                      <strong>{sub.plan_code}</strong>
                      <span
                        className={`admin-status-chip ${
                          sub.status === "active" ? "is-active" : "is-inactive"
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="admin-panel admin-panel-large admin-surface" id="detail">
              <div className="admin-panel-top">
                <div>
                  <div className="admin-section-label">Selected user</div>
                  <h2>{selectedUser ? selectedUser.email : "Choose user from the left"}</h2>
                </div>
              </div>

              {selectedUser ? (
                <>
                  <div className="admin-detail-grid">
                    <div className="admin-detail-card">
                      <div className="admin-detail-label">User info</div>
                      <div className="admin-detail-row">
                        <span>ID</span>
                        <strong>#{selectedUser.id}</strong>
                      </div>
                      <div className="admin-detail-row">
                        <span>Email</span>
                        <strong>{selectedUser.email}</strong>
                      </div>
                      <div className="admin-detail-row">
                        <span>Role</span>
                        <strong>{selectedUser.role}</strong>
                      </div>
                      <div className="admin-detail-row">
                        <span>Status</span>
                        <strong>{selectedUser.is_active ? "active" : "blocked"}</strong>
                      </div>
                      <div className="admin-detail-row">
                        <span>Active devices</span>
                        <strong>{activeDevices}</strong>
                      </div>
                    </div>

                    <div className="admin-detail-card">
                      <div className="admin-detail-label">Quick actions</div>
                      <div className="admin-actions-grid">
                        <button
                          className="admin-primary-btn"
                          type="button"
                          disabled={actionLoading === "grant-sub"}
                          onClick={() =>
                            runUserAction(
                              "grant-sub",
                              () => adminCreateSubscription(token, selectedUser.id, "basic_30d"),
                              "Подписка успешно выдана"
                            )
                          }
                        >
                          Grant basic_30d
                        </button>

                        {selectedUser.is_active ? (
                          <button
                            className="admin-secondary-btn"
                            type="button"
                            disabled={actionLoading === "block-user"}
                            onClick={() =>
                              runUserAction(
                                "block-user",
                                () => adminBlockUser(token, selectedUser.id),
                                "Пользователь заблокирован"
                              )
                            }
                          >
                            Block user
                          </button>
                        ) : (
                          <button
                            className="admin-secondary-btn"
                            type="button"
                            disabled={actionLoading === "unblock-user"}
                            onClick={() =>
                              runUserAction(
                                "unblock-user",
                                () => adminUnblockUser(token, selectedUser.id),
                                "Пользователь разблокирован"
                              )
                            }
                          >
                            Unblock user
                          </button>
                        )}

                        {selectedUser.role === "admin" ? (
                          <button
                            className="admin-secondary-btn"
                            type="button"
                            disabled={actionLoading === "remove-admin"}
                            onClick={() =>
                              runUserAction(
                                "remove-admin",
                                () => adminRemoveAdmin(token, selectedUser.id),
                                "Роль admin снята"
                              )
                            }
                          >
                            Remove admin
                          </button>
                        ) : (
                          <button
                            className="admin-secondary-btn"
                            type="button"
                            disabled={actionLoading === "make-admin"}
                            onClick={() =>
                              runUserAction(
                                "make-admin",
                                () => adminMakeUserAdmin(token, selectedUser.id),
                                "Пользователь стал админом"
                              )
                            }
                          >
                            Make admin
                          </button>
                        )}

                        {selectedUser.subscriptions?.find((item) => item.status === "active") ? (
                          <button
                            className="admin-secondary-btn"
                            type="button"
                            disabled={actionLoading === "cancel-sub"}
                            onClick={() => {
                              const active = selectedUser.subscriptions.find(
                                (item) => item.status === "active"
                              );
                              if (!active) return;

                              runUserAction(
                                "cancel-sub",
                                () => adminCancelSubscription(token, active.id),
                                "Подписка отменена"
                              );
                            }}
                          >
                            Cancel active subscription
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="admin-detail-columns">
                    <div className="admin-detail-card">
                      <div className="admin-detail-label">Subscriptions</div>
                      <div className="admin-mini-list">
                        {selectedUser.subscriptions?.length ? (
                          selectedUser.subscriptions.map((sub) => (
                            <div className="admin-mini-item" key={sub.id}>
                              <span>#{sub.id}</span>
                              <strong>{sub.plan_code}</strong>
                              <span
                                className={`admin-status-chip ${
                                  sub.status === "active" ? "is-active" : "is-inactive"
                                }`}
                              >
                                {sub.status}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="admin-empty-state">No subscriptions</div>
                        )}
                      </div>
                    </div>

                    <div className="admin-detail-card">
                      <div className="admin-detail-label">Devices</div>
                      <div className="admin-mini-list">
                        {selectedUser.devices?.length ? (
                          selectedUser.devices.map((device) => (
                            <div className="admin-mini-item" key={device.id}>
                              <span>#{device.id}</span>
                              <strong>{device.device_name}</strong>
                              <div className="admin-inline-actions">
                                <span
                                  className={`admin-status-chip ${
                                    device.status === "active" ? "is-active" : "is-inactive"
                                  }`}
                                >
                                  {device.status}
                                </span>

                                {device.status !== "deleted" ? (
                                  <button
                                    className="admin-inline-btn"
                                    type="button"
                                    disabled={actionLoading === `delete-device-${device.id}`}
                                    onClick={() =>
                                      runUserAction(
                                        `delete-device-${device.id}`,
                                        () => adminDeleteDevice(token, device.id),
                                        "Устройство удалено"
                                      )
                                    }
                                  >
                                    Delete
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="admin-empty-state">No devices</div>
                        )}
                      </div>
                    </div>

                    <div className="admin-detail-card">
                      <div className="admin-detail-label">Payments</div>
                      <div className="admin-mini-list">
                        {selectedUser.payments?.length ? (
                          selectedUser.payments.map((payment) => (
                            <div className="admin-mini-item" key={payment.id}>
                              <span>#{payment.id}</span>
                              <strong>
                                {payment.amount} {payment.currency}
                              </strong>
                              <span
                                className={`admin-status-chip ${
                                  payment.status === "succeeded"
                                    ? "is-active"
                                    : payment.status === "pending"
                                    ? "is-pending"
                                    : "is-inactive"
                                }`}
                              >
                                {payment.status}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="admin-empty-state">No payments</div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="admin-empty-state">
                  Выбери пользователя слева. После этого здесь появятся подписки, устройства,
                  платежи и быстрые действия.
                </div>
              )}
            </div>
          </section>

          <div className="admin-bottom-bar">
            <div className="admin-bottom-left">
              <div className="admin-bottom-title">LPN Control Layer</div>
              <div className="admin-bottom-text">
                Admin surface for subscriptions, billing, devices and manual actions.
              </div>
            </div>

            <div className="admin-bottom-actions">
              <button className="admin-header-btn" type="button" onClick={onGoHome}>
                Home
              </button>
              <button className="admin-header-btn" type="button" onClick={onOpenDashboard}>
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}