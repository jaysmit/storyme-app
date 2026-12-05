"use client";

import { useState, useEffect, useRef } from "react";

interface LiveUserCounterProps {
  className?: string;
  showIcon?: boolean;
}

export default function LiveUserCounter({
  className = "",
  showIcon = true,
}: LiveUserCounterProps) {
  const [liveUsers, setLiveUsers] = useState<number | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  // Generate or retrieve session ID
  useEffect(() => {
    let sessionId = sessionStorage.getItem("fable_session_id");
    if (!sessionId) {
      sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem("fable_session_id", sessionId);
    }
    sessionIdRef.current = sessionId;
  }, []);

  // Heartbeat and fetch live count
  useEffect(() => {
    const sendHeartbeat = async () => {
      if (!sessionIdRef.current) return;

      try {
        // Send heartbeat
        await fetch("/api/stats/live", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            pagePath: window.location.pathname,
          }),
        });

        // Get live count
        const res = await fetch("/api/stats/live");
        if (res.ok) {
          const data = await res.json();
          setLiveUsers(data.liveUsers);
        }
      } catch (error) {
        console.error("Heartbeat error:", error);
      }
    };

    // Initial heartbeat
    sendHeartbeat();

    // Send heartbeat every 30 seconds
    const interval = setInterval(sendHeartbeat, 30000);

    return () => clearInterval(interval);
  }, []);

  if (liveUsers === null || liveUsers < 2) {
    return null; // Don't show if only 1 user or loading
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-medium ${className}`}
    >
      {showIcon && (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
        </span>
      )}
      <span>
        {liveUsers} {liveUsers === 1 ? "person" : "people"} online
      </span>
    </div>
  );
}
