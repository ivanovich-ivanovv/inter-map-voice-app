import React from "react";

/**
 * DeviceList Component
 * --------------------
 * Displays all tracked devices in the sidebar with status and distance.
 */
export default function DeviceList({ devices }) {
  const sorted = [...devices].sort((a, b) => a.gpsDistance - b.gpsDistance);

  const getStatusEmoji = (status) => {
    switch(status) {
      case 'welcomed': return '✅';
      case 'arrived': return '👋';
      case 'moving':
      case 'detected': return '🚶';
      default: return '📍';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'welcomed': return 'Đã chào';
      case 'arrived': return 'Đã tới';
      case 'moving': return 'Di chuyển';
      case 'detected': return 'Phát hiện';
      default: return status;
    }
  };

  return (
    <div className="device-list-section">
      <div className="section-title">
        👥 Thiết bị được phát hiện ({devices.length})
      </div>
      {sorted.length === 0 && (
        <div style={{ padding: "24px", color: "#a0aec0", fontSize: "13px", textAlign: "center" }}>
          Chưa phát hiện thiết bị nào. <br/>
          <span style={{ fontSize: "11px", marginTop: "8px", display: "block" }}>
            Hãy khởi động ứng dụng di động hoặc simulator.
          </span>
        </div>
      )}
      {sorted.map((device) => (
        <div className="device-item" key={device.deviceId}>
          <div className={`device-dot ${device.status}`} />
          <div className="device-info">
            <div className="device-name">
              {getStatusEmoji(device.status)} {device.userName}
            </div>
            <div className="device-meta">
              📏 {device.gpsDistance}m · 📡 {device.rssi} dBm
            </div>
          </div>
          <div className={`device-status ${device.status}`}>
            {getStatusText(device.status)}
          </div>
        </div>
      ))}
    </div>
  );
}
