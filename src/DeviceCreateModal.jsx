import { useState } from "react";
import "./DeviceCreateModal.css";
import { createDevice } from "./api";

const REGION_OPTIONS = [
  {
    code: "de",
    name: "Germany",
    description: "Основной регион. Максимально привычный маршрут.",
    badge: "DEFAULT",
  },
  {
    code: "se",
    name: "Sweden",
    description: "Хороший вариант, если Германия перегружена.",
    badge: "RECOMMENDED",
  },
];

export default function DeviceCreateModal({ token, onClose, onCreated }) {
  const [deviceName, setDeviceName] = useState("");
  const [regionCode, setRegionCode] = useState("de");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = deviceName.trim();

    if (!trimmedName) {
      setError("Введите название устройства");
      return;
    }

    if (!regionCode) {
      setError("Выберите регион");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await createDevice(token, {
        device_name: trimmedName,
        region_code: regionCode,
      });

      await onCreated();
    } catch (err) {
      setError(err.message || "Не удалось создать устройство");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="device-modal-overlay" onClick={onClose}>
      <div className="device-modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="device-modal-top">
          <div>
            <div className="device-modal-label">Create device</div>
            <h2 className="device-modal-title">New WireGuard device</h2>
          </div>

          <button className="device-modal-close" type="button" onClick={onClose}>
            ×
          </button>
        </div>

        <p className="device-modal-text">
          Выбери регион, укажи понятное название устройства, и сайт создаст готовый конфиг.
        </p>

        <form className="device-modal-form" onSubmit={handleSubmit}>
          <label className="device-modal-field">
            <span>Device name</span>
            <input
              type="text"
              placeholder="My iPhone"
              value={deviceName}
              onChange={(event) => setDeviceName(event.target.value)}
              maxLength={64}
              disabled={loading}
              autoFocus
            />
          </label>

          <div className="device-modal-field">
            <span>Region</span>

            <div className="device-region-grid">
              {REGION_OPTIONS.map((region) => (
                <button
                  key={region.code}
                  type="button"
                  className={`device-region-card ${regionCode === region.code ? "is-active" : ""}`}
                  onClick={() => setRegionCode(region.code)}
                  disabled={loading}
                >
                  <div className="device-region-top">
                    <strong>{region.name}</strong>
                    <span>{region.badge}</span>
                  </div>
                  <p>{region.description}</p>
                </button>
              ))}
            </div>
          </div>

          {error ? <div className="device-modal-error">{error}</div> : null}

          <div className="device-modal-actions">
            <button
              className="device-modal-secondary"
              type="button"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button className="device-modal-primary" type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create device"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
