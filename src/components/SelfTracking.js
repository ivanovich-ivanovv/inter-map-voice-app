import React, { useState, useEffect } from "react";
import useGeolocation from "../hooks/useGeolocation";
import { updateDevice } from "../services/api";

/**
 * SelfTracking Component
 * ----------------------
 * Allows the user to track their own device by sending GPS position.
 * Displays in a floating panel on the map.
 */
export default function SelfTracking({ onTrackingChange }) {
  const [enabled, setEnabled] = useState(false);
  const [userName, setUserName] = useState(
    localStorage.getItem("userName") || ""
  );
  const [deviceId] = useState(
    () => localStorage.getItem("deviceId") || generateDeviceId()
  );
  const [showPanel, setShowPanel] = useState(true);

  const { position, error, loading } = useGeolocation(enabled, 3000);

  // Save userName to localStorage
  useEffect(() => {
    if (userName) {
      localStorage.setItem("userName", userName);
    }
  }, [userName]);

  // Save deviceId to localStorage
  useEffect(() => {
    localStorage.setItem("deviceId", deviceId);
  }, [deviceId]);

  // Send position to backend when it updates
  useEffect(() => {
    if (!enabled || !position || !userName.trim()) return;

    const payload = {
      deviceId,
      userName: userName.trim(),
      latitude: position.latitude,
      longitude: position.longitude,
      rssi: -50, // simulated RSSI for browser-based tracking
      timestamp: Date.now(),
    };

    updateDevice(payload).catch((err) => {
      console.error("Failed to send position:", err);
    });
  }, [position, enabled, userName, deviceId]);

  // Notify parent of tracking state
  useEffect(() => {
    onTrackingChange?.(enabled);
  }, [enabled, onTrackingChange]);

  function handleToggle() {
    if (!userName.trim()) {
      alert("Vui lòng nhập tên của bạn trước!");
      return;
    }
    setEnabled(!enabled);
  }

  function generateDeviceId() {
    return `WEB-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
  }

  if (!showPanel) {
    return (
      <button
        onClick={() => setShowPanel(true)}
        style={{
          position: "absolute",
          top: "80px",
          left: "20px",
          padding: "10px 16px",
          background: "#161b22ee",
          border: "1px solid #00ff8844",
          borderRadius: "8px",
          color: "#00ff88",
          cursor: "pointer",
          fontFamily: "Courier New, monospace",
          fontSize: "12px",
          zIndex: 10,
        }}
      >
        📍 MY TRACKING
      </button>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: "80px",
        left: "20px",
        width: "280px",
        background: "#0d1117ee",
        border: "1px solid #00ff8844",
        borderRadius: "8px",
        padding: "16px",
        color: "#e6edf3",
        fontFamily: "Courier New, monospace",
        fontSize: "12px",
        zIndex: 10,
        backdropFilter: "blur(10px)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "12px",
        }}
      >
        <div
          style={{
            fontSize: "14px",
            color: "#00ff88",
            fontWeight: "bold",
            letterSpacing: "1px",
          }}
        >
          📍 MY TRACKING
        </div>
        <button
          onClick={() => setShowPanel(false)}
          style={{
            background: "transparent",
            border: "none",
            color: "#7d8590",
            cursor: "pointer",
            fontSize: "16px",
          }}
        >
          ✕
        </button>
      </div>

      {/* Name Input */}
      <div style={{ marginBottom: "12px" }}>
        <label
          style={{
            display: "block",
            marginBottom: "4px",
            color: "#7d8590",
            fontSize: "11px",
          }}
        >
          Tên của bạn:
        </label>
        <input
          type="text"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          placeholder="Nguyễn Văn A"
          disabled={enabled}
          style={{
            width: "100%",
            padding: "8px",
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: "6px",
            color: "#e6edf3",
            fontFamily: "Courier New, monospace",
            fontSize: "12px",
          }}
        />
      </div>

      {/* Device ID */}
      <div style={{ marginBottom: "12px", fontSize: "10px", color: "#7d8590" }}>
        Device ID: {deviceId}
      </div>

      {/* Status */}
      {enabled && (
        <div
          style={{
            marginBottom: "12px",
            padding: "8px",
            background: "#161b22",
            borderRadius: "6px",
            fontSize: "11px",
          }}
        >
          {loading && <div style={{ color: "#ffaa00" }}>⏳ Đang lấy GPS...</div>}
          {error && <div style={{ color: "#ff4444" }}>❌ {error}</div>}
          {position && (
            <div style={{ color: "#00ff88" }}>
              ✅ Tracking active
              <div style={{ marginTop: "4px", color: "#7d8590" }}>
                {position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}
              </div>
              <div style={{ color: "#7d8590" }}>
                Accuracy: {position.accuracy.toFixed(0)}m
              </div>
            </div>
          )}
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={handleToggle}
        disabled={!userName.trim()}
        style={{
          width: "100%",
          padding: "10px",
          background: enabled ? "#ff444422" : "#00ff8822",
          border: enabled ? "1px solid #ff4444" : "1px solid #00ff88",
          borderRadius: "6px",
          color: enabled ? "#ff4444" : "#00ff88",
          cursor: userName.trim() ? "pointer" : "not-allowed",
          fontFamily: "Courier New, monospace",
          fontSize: "12px",
          fontWeight: "bold",
          letterSpacing: "1px",
          textTransform: "uppercase",
          opacity: userName.trim() ? 1 : 0.5,
        }}
      >
        {enabled ? "⏸ TẮT TRACKING" : "▶ BẬT TRACKING"}
      </button>

      {!enabled && (
        <div
          style={{
            marginTop: "8px",
            fontSize: "10px",
            color: "#7d8590",
            textAlign: "center",
          }}
        >
          Bật để gửi vị trí GPS của bạn
        </div>
      )}
    </div>
  );
}
