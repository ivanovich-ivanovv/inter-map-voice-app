import React from "react";

/**
 * DeviceRadarOverlay Component
 * ----------------------------
 * Shows radar-style animated rings on the map overlay area.
 * Pure CSS animation, no canvas needed.
 */
export default function DeviceRadarOverlay() {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 5,
      }}
    >
      {/* Scanning line sweep effect */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: "200vmax",
          height: "200vmax",
          transform: "translate(-50%, -50%)",
          background:
            "conic-gradient(from 0deg, transparent 0deg, transparent 350deg, rgba(0,255,136,0.04) 355deg, rgba(0,255,136,0.08) 360deg)",
          animation: "radar-sweep 4s linear infinite",
          borderRadius: "50%",
        }}
      />

      {/* Grid overlay */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundImage:
            "linear-gradient(rgba(0,255,136,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,136,0.03) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />

      <style>{`
        @keyframes radar-sweep {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
