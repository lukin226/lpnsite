const API_BASE = (import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/$/, "");

async function request(path, options = {}) {
  const token = options.token;

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    try {
      data = await response.text();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && (data.detail || data.message)) ||
      (typeof data === "string" && data) ||
      `Request failed: ${response.status}`;

    throw new Error(message);
  }

  return data;
}

async function requestText(path, options = {}) {
  const token = options.token;

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || `Request failed: ${response.status}`);
  }

  return text;
}

function emailToDisplayName(email) {
  if (!email) return "User";

  const raw = String(email).split("@")[0] || "User";
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("ru-RU");
}

function daysLeft(value) {
  if (!value) return 0;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  return Math.max(0, Math.ceil((date.getTime() - Date.now()) / 86400000));
}

function normalizeAuthResponse(data, fallbackEmail = "") {
  const token =
    data?.access_token ||
    data?.acces_token ||
    data?.token ||
    data?.accessToken ||
    "";

  if (!token) {
    throw new Error("В ответе от сервера нет access token");
  }

  return {
    token,
    user: {
      id: data?.user?.id ?? data?.id ?? null,
      name: emailToDisplayName(data?.user?.email || data?.email || fallbackEmail),
      email: data?.user?.email || data?.email || fallbackEmail,
      role: data?.user?.role || data?.role || "user",
    },
  };
}

/* -------------------- auth -------------------- */

export async function loginUser(payloadOrEmail, maybePassword) {
  const payload =
    typeof payloadOrEmail === "object"
      ? payloadOrEmail
      : {
          email: payloadOrEmail,
          password: maybePassword,
        };

  const data = await request("/auth/login", {
    method: "POST",
    body: {
      email: payload.email,
      password: payload.password,
    },
  });

  return normalizeAuthResponse(data, payload.email);
}

export async function registerUser(payloadOrEmail, maybePassword) {
  const payload =
    typeof payloadOrEmail === "object"
      ? payloadOrEmail
      : {
          email: payloadOrEmail,
          password: maybePassword,
        };

  const data = await request("/auth/register", {
    method: "POST",
    body: {
      email: payload.email,
      password: payload.password,
    },
  });

  return normalizeAuthResponse(data, payload.email);
}

export async function fetchProfile(token) {
  return request("/auth/me", { token });
}

/* -------------------- subscriptions -------------------- */

export async function fetchCurrentSubscription(token) {
  try {
    return await request("/subscriptions/me", { token });
  } catch (error) {
    const msg = String(error.message || "").toLowerCase();

    if (msg.includes("404") || msg.includes("not found")) {
      return null;
    }

    throw error;
  }
}

/* -------------------- devices -------------------- */

export async function fetchDevices(token) {
  return request("/devices/", { token });
}

export async function createDevice(token, payload) {
  return request("/devices/", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function deleteDevice(token, deviceId) {
  return request(`/devices/${deviceId}`, {
    method: "DELETE",
    token,
  });
}

export async function fetchDeviceConfig(token, deviceId) {
  return requestText(`/devices/${deviceId}/config`, { token });
}

export function downloadTextFile(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".conf") ? filename : `${filename}.conf`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
}

/* -------------------- payments -------------------- */

export async function createPayment(token, promoCode = null) {
  return request("/payments/create", {
    method: "POST",
    token,
    body: {
      plan_code: "basic_30d",
      promo_code: promoCode || null,
    },
  });
}

export async function checkPaymentStatus(token, paymentId) {
  return request(`/payments/check/${paymentId}`, {
    method: "POST",
    token,
  });
}

/* -------------------- admin -------------------- */

export async function adminFetchUsers(token, query = "") {
  const suffix = query ? `?q=${encodeURIComponent(query)}` : "";

  return request(`/admin/users${suffix}`, { token });
}

export async function adminFetchUserDetail(token, userId) {
  return request(`/admin/users/${userId}`, { token });
}

export async function adminFetchPayments(token) {
  return request("/admin/payments", { token });
}

export async function adminFetchSubscriptions(token) {
  return request("/admin/subscriptions", { token });
}

export async function adminBlockUser(token, userId) {
  return request(`/admin/users/${userId}/block`, {
    method: "POST",
    token,
  });
}

export async function adminUnblockUser(token, userId) {
  return request(`/admin/users/${userId}/unblock`, {
    method: "POST",
    token,
  });
}

export async function adminMakeUserAdmin(token, userId) {
  return request(`/admin/users/${userId}/make-admin`, {
    method: "POST",
    token,
  });
}

export async function adminRemoveAdmin(token, userId) {
  return request(`/admin/users/${userId}/remove-admin`, {
    method: "POST",
    token,
  });
}

export async function adminCreateSubscription(token, userId, planCode) {
  return request(`/admin/users/${userId}/subscriptions`, {
    method: "POST",
    token,
    body: {
      plan_code: planCode,
    },
  });
}

export async function adminCancelSubscription(token, subscriptionId) {
  return request(`/admin/subscriptions/${subscriptionId}/cancel`, {
    method: "POST",
    token,
  });
}

export async function adminDeleteDevice(token, deviceId) {
  return request(`/admin/devices/${deviceId}/delete`, {
    method: "POST",
    token,
  });
}

/* -------------------- normalizers -------------------- */

export function normalizeProfile(data) {
  const email = data?.email || "";

  return {
    id: data?.id ?? null,
    name: emailToDisplayName(email),
    email,
    telegramUsername: data?.telegram_username
      ? `@${String(data.telegram_username).replace(/^@/, "")}`
      : null,
    role: data?.role || "user",
    isActive: Boolean(data?.is_active ?? true),
    createdAt: formatDate(data?.created_at),
  };
}

export function normalizeSubscription(data) {
  if (!data) {
    return {
      hasSubscription: false,
      planName: "LPN Access",
      priceText: "150₽",
      periodText: "/ 30 days",
      expiresAt: "—",
      daysLeft: 0,
      region: "Select on device creation",
      deviceLimit: 2,
      deviceCount: 0,
      status: "inactive",
    };
  }

  return {
    hasSubscription: true,
    planName: "LPN Access",
    priceText: "150₽",
    periodText: "/ 30 days",
    expiresAt: formatDate(data?.expires_at),
    daysLeft: daysLeft(data?.expires_at),
    region: data?.region_code || "Select on device creation",
    deviceLimit: data?.device_limit ?? 2,
    deviceCount: 0,
    status: data?.status || "active",
  };
}

export function normalizeDevices(data) {
  if (!Array.isArray(data)) return [];

  return data
    .filter((device) => {
      const status = String(device?.status || "").toLowerCase();
      return status === "active";
    })
    .map((device) => ({
      id: device?.id,
      name: device?.device_name || "Unnamed device",
      safeName:
        String(device?.device_name || "lpn-device")
          .trim()
          .replace(/[^a-zA-Z0-9._-]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "") || "lpn-device",
      region: device?.region_code || "—",
      status: device?.status || "active",
      createdAt: formatDate(device?.created_at),
      assignedIp: device?.assigned_ip || "",
      publicKey: device?.public_key || "",
      subscriptionId: device?.subscription_id ?? null,
    }));
}

export { API_BASE };
