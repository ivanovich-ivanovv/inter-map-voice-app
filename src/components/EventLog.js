import React, { useRef, useEffect } from "react";

/**
 * EventLog Component
 * ------------------
 * Displays a scrollable event log with timestamps, military-style.
 */
export default function EventLog({ events }) {
  const listRef = useRef(null);

  // Auto-scroll to bottom when new events arrive
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [events]);

  function formatTime(ts) {
    const d = new Date(ts);
    return d.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }

  return (
    <div className="event-log-section">
      <div className="section-title">📋 Nhật ký sự kiện</div>
      <div className="event-log-list" ref={listRef}>
        {events.length === 0 && (
          <div className="event-item" style={{ justifyContent: "center" }}>
            <span className="event-message" style={{ color: "#a0aec0", textAlign: "center" }}>
              Đang chờ sự kiện...
            </span>
          </div>
        )}
        {events.map((evt, i) => (
          <div className={`event-item ${evt.event}`} key={i}>
            <span className="event-time">{formatTime(evt.timestamp)}</span>
            <span className="event-message">{evt.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
