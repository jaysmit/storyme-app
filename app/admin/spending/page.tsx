"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface SpendingStatus {
  controls: {
    generation_paused: boolean;
    daily_cap_usd: number;
    alert_threshold_percent: number;
    paused_at: string | null;
    paused_by: string | null;
  };
  todaySpend: number;
  todayRequests: number;
  percentOfCap: number;
  capReached: boolean;
  alertTriggered: boolean;
}

export default function SpendingControlsPage() {
  const router = useRouter();
  const [status, setStatus] = useState<SpendingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dailyCap, setDailyCap] = useState<string>("50");

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/spending");
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setStatus(data);
      setDailyCap(data.controls.daily_cap_usd.toString());
      setError(null);
    } catch {
      setError("Failed to load spending status");
    } finally {
      setLoading(false);
    }
  }, [router]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchStatus();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, [fetchStatus]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const toggleKillSwitch = async () => {
    if (!status) return;
    setUpdating(true);
    try {
      const res = await fetch("/api/admin/spending", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generation_paused: !status.controls.generation_paused,
        }),
      });
      if (!res.ok) throw new Error("Failed to update");
      await fetchStatus();
    } catch (err) {
      setError("Failed to toggle kill switch");
    } finally {
      setUpdating(false);
    }
  };

  const updateDailyCap = async () => {
    setUpdating(true);
    try {
      const res = await fetch("/api/admin/spending", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          daily_cap_usd: parseFloat(dailyCap) || 50,
        }),
      });
      if (!res.ok) throw new Error("Failed to update");
      await fetchStatus();
    } catch (err) {
      setError("Failed to update daily cap");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-8">Spending Controls</h1>
          <div className="animate-pulse">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">Spending Controls</h1>
          <button
            onClick={() => router.push("/admin/analytics")}
            className="text-sm text-gray-400 hover:text-white"
          >
            Back to Analytics
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 rounded-lg p-4 mb-6">
            {error}
          </div>
        )}

        {status && (
          <div className="space-y-6">
            {/* Kill Switch */}
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold mb-2">Kill Switch</h2>
                  <p className="text-gray-400 text-sm">
                    Immediately pause all image generation across the platform.
                  </p>
                  {status.controls.paused_at && (
                    <p className="text-red-400 text-sm mt-2">
                      Paused at: {new Date(status.controls.paused_at).toLocaleString()}
                    </p>
                  )}
                </div>
                <button
                  onClick={toggleKillSwitch}
                  disabled={updating}
                  className={`px-6 py-3 rounded-lg font-bold text-lg transition-colors ${
                    status.controls.generation_paused
                      ? "bg-green-600 hover:bg-green-700 text-white"
                      : "bg-red-600 hover:bg-red-700 text-white"
                  } ${updating ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {updating
                    ? "..."
                    : status.controls.generation_paused
                    ? "RESUME"
                    : "PAUSE ALL"}
                </button>
              </div>
              {status.controls.generation_paused && (
                <div className="mt-4 p-4 bg-red-900/30 border border-red-500 rounded-lg">
                  <p className="text-red-300 font-semibold">
                    Generation is currently PAUSED. Users cannot generate new images.
                  </p>
                </div>
              )}
            </div>

            {/* Today's Spend */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Today's Spend</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold text-green-400">
                    ${status.todaySpend.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-400">Spent today</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold">
                    {status.todayRequests}
                  </div>
                  <div className="text-sm text-gray-400">Requests</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4">
                  <div
                    className={`text-2xl font-bold ${
                      status.percentOfCap >= 80
                        ? "text-red-400"
                        : status.percentOfCap >= 50
                        ? "text-yellow-400"
                        : "text-green-400"
                    }`}
                  >
                    {status.percentOfCap.toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-400">Of daily cap</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold">
                    ${status.controls.daily_cap_usd.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-400">Daily cap</div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-4">
                <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      status.percentOfCap >= 100
                        ? "bg-red-500"
                        : status.percentOfCap >= 80
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                    style={{ width: `${Math.min(status.percentOfCap, 100)}%` }}
                  />
                </div>
              </div>

              {status.capReached && (
                <div className="mt-4 p-4 bg-red-900/30 border border-red-500 rounded-lg">
                  <p className="text-red-300 font-semibold">
                    Daily cap reached! Generation is blocked until tomorrow.
                  </p>
                </div>
              )}
            </div>

            {/* Daily Cap Setting */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Daily Cap Setting</h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">$</span>
                  <input
                    type="number"
                    value={dailyCap}
                    onChange={(e) => setDailyCap(e.target.value)}
                    className="w-32 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    min="0"
                    step="5"
                  />
                </div>
                <button
                  onClick={updateDailyCap}
                  disabled={updating}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium disabled:opacity-50"
                >
                  {updating ? "Saving..." : "Update Cap"}
                </button>
              </div>
              <p className="text-gray-400 text-sm mt-2">
                When spend reaches this amount, all generation is blocked until the next day.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={() => router.push("/admin/analytics")}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
                >
                  View Analytics
                </button>
                <button
                  onClick={() => router.push("/admin/generations")}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
                >
                  Generation Monitor
                </button>
                <button
                  onClick={() => router.push("/admin/all-books")}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
                >
                  All Books
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
