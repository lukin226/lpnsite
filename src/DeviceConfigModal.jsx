import { useEffect, useMemo, useState } from "react";
import "./DeviceConfigModal.css";
import { downloadTextFile, fetchDeviceConfig } from "./api";

export default function DeviceConfigModal({ token, device, onClose }) {
  const [configText, setConfigText] = useState("");
  const [loading, setLoading] = useState(true);
  const [copyText, setCopyText] = useState("Copy");
  const [error, setError] = useState("");

  const filename = useMemo(() => {
    const base = device?.safeName || device?.name || `lpn-device-${device?.id || ""}`;
    return `${base}.conf`;
  }, [device]);

  useEffect(() => {
    let cancelled = false;

    async function loadConfig() {
      setLoading(true);
      setError("");

      try {
        const text = await fetchDeviceConfig(token, device.id);

        if (!cancelled) {
          setConfigText(text);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Не удалось загрузить конфиг");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (device?.id) {
      loadConfig();
    }

    return () => {
      cancelled = true;
    };
  }, [token, device]);

  async function handleCopy() {
    if (!configText) return;

    try {
      await navigator.clipboard.writeText(configText);
      setCopyText("Copied");
      window.setTimeout(() => setCopyText("Copy"), 1200);
    } catch {
      setCopyText("Failed");
      window.setTimeout(() => setCopyText("Copy"), 1200);
    }
  }

  function handleDownload() {
    if (!configText) return;
    downloadTextFile(filename, configText);
  }

  return (
    <div className="config-modal-overlay" onClick={onClose}>
      <div className="config-modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="config-modal-top">
          <div>
            <div className="config-modal-label">WireGuard config</div>
            <h2 className="config-modal-title">{device?.name || "Device"}</h2>
            <p className="config-modal-subtitle">
              {device?.region || "—"} • {device?.assignedIp || "IP не указан"}
            </p>
          </div>

          <button className="config-modal-close" type="button" onClick={onClose}>
            ×
          </button>
        </div>

        {loading ? (
          <div className="config-modal-loading">Loading config...</div>
        ) : error ? (
          <div className="config-modal-error">{error}</div>
        ) : (
          <>
            <div className="config-modal-preview-wrap">
              <pre className="config-modal-preview">{configText}</pre>
            </div>

            <div className="config-modal-actions">
              <button className="config-modal-secondary" type="button" onClick={handleCopy}>
                {copyText}
              </button>

              <button className="config-modal-primary" type="button" onClick={handleDownload}>
                Download .conf
              </button>
            </div>

            <div className="config-modal-note">
              Импортируй файл в WireGuard. На телефоне позже добавим QR-код для быстрого подключения.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
