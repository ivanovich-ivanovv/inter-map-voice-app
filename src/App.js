import React, { useState, useEffect, useCallback, useRef } from "react";
import CommunityMap from "./components/CommunityMap";
import DeviceList from "./components/DeviceList";
import EventLog from "./components/EventLog";
import SelfTracking from "./components/SelfTracking";
import { getDevices, getServerLocation, getAudioUrl, resetSessions } from "./services/api";
import { connectWebSocket, disconnectWebSocket } from "./services/websocket";

/**
 * App — Smart Campus Proximity Detection Dashboard
 * --------------------------------------------------
 * Main application component with community-friendly map and device tracking.
 */
export default function App() {
  const [serverLocation, setServerLocation] = useState(null);
  const [devices, setDevices] = useState([]);
  const [events, setEvents] = useState([]);
  const [welcomeDevice, setWelcomeDevice] = useState(null);
  const [connected, setConnected] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const welcomeTimeoutRef = useRef(null);
  const audioContextRef = useRef(null);
  const welcomedDevicesRef = useRef(new Set());

  const syncDevicesFromApi = useCallback(async () => {
    try {
      const data = await getDevices();
      if (Array.isArray(data.devices)) {
        setDevices(data.devices);
      }
      if (data.serverLocation) {
        setServerLocation(data.serverLocation);
      }
    } catch (err) {
      console.warn("Failed to fetch device snapshot:", err.message);
    }
  }, []);

  // Fetch server location on mount
  useEffect(() => {
    getServerLocation()
      .then(setServerLocation)
      .catch((err) => {
        console.warn("Failed to fetch server location, using default:", err);
        setServerLocation({
          latitude: 10.0130682,
          longitude: 105.7308913,
          name: "Đại học FPT phân hiệu Cần Thơ",
        });
      });
  }, []);

  // Fetch initial device state and keep a polling fallback in case websocket events are missed
  useEffect(() => {
    syncDevicesFromApi();

    const interval = setInterval(() => {
      syncDevicesFromApi();
    }, 5000);

    return () => clearInterval(interval);
  }, [syncDevicesFromApi]);

  // Play welcome audio
  const playWelcomeAudio = useCallback((data) => {
    if (!data?.deviceId) return;

    if (welcomedDevicesRef.current.has(data.deviceId)) {
      console.log("[Audio] Duplicate welcome ignored:", data.deviceId);
      return;
    }

    welcomedDevicesRef.current.add(data.deviceId);

    console.log("[Audio] Welcome event received:", data);
    if (data.audioUrl) {
      const fullUrl = getAudioUrl(data.audioUrl);
      console.log("[Audio] Audio URL:", fullUrl);
      console.log("[Audio] Audio enabled:", audioEnabled);
    }

    // Show welcome toast for 10 seconds
    setWelcomeDevice(data);
    if (welcomeTimeoutRef.current) clearTimeout(welcomeTimeoutRef.current);
    welcomeTimeoutRef.current = setTimeout(() => setWelcomeDevice(null), 10000);
  }, [audioEnabled]);

  // Connect WebSocket
  useEffect(() => {
    const socket = connectWebSocket({
      onConnect: () => {
        setConnected(true);
        syncDevicesFromApi();
      },
      onDisconnect: () => setConnected(false),

      onSnapshot: (deviceList) => {
        setDevices(deviceList);
      },

      onDeviceUpdate: (updatedDevice) => {
        setDevices((prev) => {
          const idx = prev.findIndex(
            (d) => d.deviceId === updatedDevice.deviceId
          );
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = updatedDevice;
            return next;
          }
          return [...prev, updatedDevice];
        });
      },

      onDeviceArrived: (device) => {
        addEvent({
          event: "arrived",
          message: `${device.userName} arrived (${device.gpsDistance}m)`,
          timestamp: Date.now(),
        });
      },

      onWelcome: (data) => {
        playWelcomeAudio(data);
        addEvent({
          event: "welcomed",
          message: `Welcome message played for ${data.userName}`,
          timestamp: Date.now(),
        });
      },

      onDeviceRemoved: (device) => {
        setDevices((prev) =>
          prev.filter((d) => d.deviceId !== device.deviceId)
        );
      },

      onEventLog: (entry) => {
        addEvent(entry);
      },

      onReset: () => {
        setDevices([]);
        setEvents([]);
        welcomedDevicesRef.current.clear();
      },
    });

    return () => {
      disconnectWebSocket();
      if (welcomeTimeoutRef.current) clearTimeout(welcomeTimeoutRef.current);
    };
  }, [playWelcomeAudio, syncDevicesFromApi]);

  // Add event to log (keep last 200)
  function addEvent(evt) {
    setEvents((prev) => [...prev.slice(-199), evt]);
  }

  // Stats
  const stats = {
    total: devices.length,
    moving: devices.filter(
      (d) => d.status === "moving" || d.status === "detected"
    ).length,
    arrived: devices.filter((d) => d.status === "arrived").length,
    welcomed: devices.filter((d) => d.status === "welcomed").length,
  };

  return (
    <>
      {/* Community Map Display (left) */}
      <div className="map-container" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <CommunityMap
          serverLocation={serverLocation}
          devices={devices}
        />
        {/* <SelfTracking onTrackingChange={(active) => console.log("Self tracking:", active)} /> */}
      </div>

      {/* Welcome Toast Notification */}
      {welcomeDevice && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "linear-gradient(135deg, rgba(102, 126, 234, 0.95), rgba(118, 75, 162, 0.95))",
            backdropFilter: "blur(10px)",
            borderRadius: "16px",
            padding: "24px 36px",
            zIndex: 10000,
            boxShadow: "0 8px 32px rgba(102, 126, 234, 0.3), 0 2px 8px rgba(0, 0, 0, 0.1)",
            animation: "slideDown 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
            minWidth: "380px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>🎉</div>
          <div style={{ fontSize: "18px", fontWeight: "600", color: "#ffffff", marginBottom: "8px", letterSpacing: "0.5px" }}>
            Chào mừng bạn!
          </div>
          <div style={{ fontSize: "16px", color: "#ffffff", marginBottom: "16px", fontWeight: "500", opacity: 0.95 }}>
            {welcomeDevice.userName}
          </div>
          {welcomeDevice.audioUrl && (
            <div style={{ marginTop: "12px" }}>
              <audio
                key={welcomeDevice.audioUrl}
                controls
                autoPlay
                preload="auto"
                crossOrigin="anonymous"
                src={getAudioUrl(welcomeDevice.audioUrl)}
                ref={(audio) => {
                  if (audio && audioEnabled) {
                    // Force play on mount
                    audio.play().catch(err => {
                      console.warn("[Audio] Autoplay prevented:", err.message);
                    });
                  }
                }}
                onLoadedMetadata={(e) => {
                  console.log("[Audio] Loaded metadata, duration:", e.target.duration);
                  // Force play when loaded
                  if (audioEnabled) {
                    e.target.play().then(() => {
                      console.log("[Audio] ▶️ Playing successfully");
                    }).catch(err => {
                      console.warn("[Audio] Play failed:", err.message);
                    });
                  }
                }}
                onError={(e) => {
                  console.error("[Audio] Load error:", e.target.error);
                  console.error("[Audio] URL:", getAudioUrl(welcomeDevice.audioUrl));
                }}
                onCanPlay={() => {
                  console.log("[Audio] Can play");
                }}
                onPlay={() => {
                  console.log("[Audio] ▶️ Playing started");
                }}
                onPause={() => {
                  console.log("[Audio] ⏸️ Paused");
                }}
                style={{
                  width: "100%",
                  height: "36px",
                  borderRadius: "8px",
                  outline: "none",
                }}
              />
              {!audioEnabled && (
                <div style={{ 
                  fontSize: "12px", 
                  color: "rgba(255, 255, 255, 0.9)", 
                  marginTop: "12px",
                  background: "rgba(255, 255, 255, 0.1)",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  backdropFilter: "blur(10px)"
                }}>
                  💡 Nhấn nút 🔇 Tắt để bật âm thanh tự động
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sidebar (right) */}
      <div className="sidebar">
        {/* Header */}
        <div className="sidebar-header">
          <div className="radar-icon" />
          <h1>Smart Campus</h1>
          
          {/* Audio Enable Button */}
          <button
            onClick={() => {
              setAudioEnabled(!audioEnabled);
              if (!audioEnabled) {
                // Play a test beep to unlock audio
                const testAudio = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=");
                testAudio.play().catch(() => {});
              }
            }}
            style={{
              marginLeft: "8px",
              padding: "6px 12px",
              background: audioEnabled ? "linear-gradient(135deg, #667eea, #764ba2)" : "rgba(0, 0, 0, 0.05)",
              border: "none",
              borderRadius: "8px",
              color: audioEnabled ? "#ffffff" : "#666",
              cursor: "pointer",
              fontSize: "11px",
              fontWeight: "500",
              boxShadow: audioEnabled ? "0 2px 8px rgba(102, 126, 234, 0.3)" : "none",
              transition: "all 0.2s ease",
            }}
            title={audioEnabled ? "Audio enabled" : "Click to enable audio"}
          >
            {audioEnabled ? "🔊 Bật" : "🔇 Tắt"}
          </button>
          
          <div
            style={{
              marginLeft: "auto",
              fontSize: "11px",
              color: connected ? "#00ff88" : "#ff4444",
            }}
          >
            {connected ? "● LIVE" : "● OFFLINE"}
          </div>
        </div>

        {/* Stats */}
        <div className="stats-bar">
          <div className="stat-item">
            <div className="stat-value green">{stats.total}</div>
            <div className="stat-label">Tổng số</div>
          </div>
          <div className="stat-item">
            <div className="stat-value red">{stats.moving}</div>
            <div className="stat-label">Di chuyển</div>
          </div>
          <div className="stat-item">
            <div className="stat-value yellow">{stats.arrived}</div>
            <div className="stat-label">Đã tới</div>
          </div>
          <div className="stat-item">
            <div className="stat-value blue">{stats.welcomed}</div>
            <div className="stat-label">Đã chào</div>
          </div>
        </div>

        {/* Device list */}
        <DeviceList devices={devices} />

        {/* Event log */}
        <EventLog events={events} />

        {/* Reset button */}
        <div
          style={{
            padding: "20px",
            borderTop: "1px solid #ececec",
            background: "#ffffff",
          }}
        >
          <button
            onClick={() => {
              if (window.confirm('Bạn có chắc muốn xóa tất cả phiên làm việc?')) {
                resetSessions();
                setDevices([]);
                setEvents([]);
                welcomedDevicesRef.current.clear();
              }
            }}
            style={{
              width: "100%",
              padding: "12px 16px",
              background: "#ffffff",
              border: "1px solid #e0e0e0",
              color: "#718096",
              borderRadius: "10px",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "500",
              transition: "all 0.25s ease",
            }}
            onMouseEnter={(e) => {
              e.target.style.background = "#f56565";
              e.target.style.color = "#ffffff";
              e.target.style.borderColor = "#f56565";
              e.target.style.transform = "translateY(-2px)";
              e.target.style.boxShadow = "0 4px 12px rgba(245, 101, 101, 0.25)";
            }}
            onMouseLeave={(e) => {
              e.target.style.background = "#ffffff";
              e.target.style.color = "#718096";
              e.target.style.borderColor = "#e0e0e0";
              e.target.style.transform = "translateY(0)";
              e.target.style.boxShadow = "none";
            }}
          >
            🗑️ Đặt lại tất cả
          </button>
        </div>
      </div>
    </>
  );
}
