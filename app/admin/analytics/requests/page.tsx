"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";

type SortField = "created_at" | "estimated_cost_usd" | "duration_ms" | "event_type" | "status" | "book_id" | "page_number" | "image_size" | "is_regenerate";
type SortOrder = "asc" | "desc";

interface RequestLog {
  id: string;
  book_id: string | null;
  user_id: string;
  event_type: string;
  page_number: number | null;
  status: string;
  estimated_cost_usd: number | null;
  pricing_version: string | null;
  cost_calculation_method: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  image_size: string | null;
  model_used: string | null;
  is_regenerate: boolean;
  duration_ms: number | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

interface Summary {
  totalRequests: number;
  totalCost: number;
  byEventType: Record<string, { count: number; cost: number }>;
  byStatus: Record<string, number>;
  avgDurationMs: number;
  regenerationCount: number;
  regenerationCost: number;
}

export default function RequestsAnalytics() {
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookIdFilter, setBookIdFilter] = useState("");
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  // Sorting
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("all");
  const [regenFilter, setRegenFilter] = useState<string>("all");

  const fetchLogs = async (bookId?: string) => {
    setLoading(true);
    try {
      const url = bookId
        ? `/api/admin/analytics/requests?bookId=${bookId}&limit=200`
        : `/api/admin/analytics/requests?limit=200`;
      const res = await fetch(url);
      const data = await res.json();
      setLogs(data.logs || []);
      setSummary(data.summary || null);
    } catch (error) {
      console.error("Error fetching logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleFilter = () => {
    fetchLogs(bookIdFilter || undefined);
  };

  const formatCost = (cost: number | null) => {
    if (cost === null) return "-";
    return `$${cost.toFixed(4)}`;
  };

  const formatDuration = (ms: number | null) => {
    if (ms === null) return "-";
    return `${(ms / 1000).toFixed(1)}s`;
  };

  // Get unique event types for filter dropdown
  const eventTypes = useMemo(() => {
    const types = new Set(logs.map(log => log.event_type));
    return Array.from(types).sort();
  }, [logs]);

  // Filtered and sorted logs
  const filteredLogs = useMemo(() => {
    let result = [...logs];

    // Apply filters
    if (statusFilter !== "all") {
      result = result.filter(log => log.status === statusFilter);
    }
    if (eventTypeFilter !== "all") {
      result = result.filter(log => log.event_type === eventTypeFilter);
    }
    if (regenFilter !== "all") {
      const isRegen = regenFilter === "yes";
      result = result.filter(log => log.is_regenerate === isRegen);
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal: number | string = 0;
      let bVal: number | string = 0;

      switch (sortField) {
        case "created_at":
          aVal = new Date(a.created_at).getTime();
          bVal = new Date(b.created_at).getTime();
          break;
        case "estimated_cost_usd":
          aVal = a.estimated_cost_usd || 0;
          bVal = b.estimated_cost_usd || 0;
          break;
        case "duration_ms":
          aVal = a.duration_ms || 0;
          bVal = b.duration_ms || 0;
          break;
        case "event_type":
          aVal = a.event_type;
          bVal = b.event_type;
          break;
        case "status":
          aVal = a.status;
          bVal = b.status;
          break;
        case "book_id":
          aVal = a.book_id || "";
          bVal = b.book_id || "";
          break;
        case "page_number":
          aVal = a.page_number ?? -1;
          bVal = b.page_number ?? -1;
          break;
        case "image_size":
          aVal = a.image_size || "";
          bVal = b.image_size || "";
          break;
        case "is_regenerate":
          aVal = a.is_regenerate ? 1 : 0;
          bVal = b.is_regenerate ? 1 : 0;
          break;
      }

      if (typeof aVal === "string") {
        return sortOrder === "asc" ? aVal.localeCompare(bVal as string) : (bVal as string).localeCompare(aVal);
      }
      return sortOrder === "asc" ? aVal - (bVal as number) : (bVal as number) - aVal;
    });

    return result;
  }, [logs, statusFilter, eventTypeFilter, regenFilter, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className="text-text-muted ml-1">↕</span>;
    return <span className="text-accent-gold ml-1">{sortOrder === "asc" ? "↑" : "↓"}</span>;
  };

  const exportCSV = () => {
    if (!logs.length) return;

    const headers = [
      "ID", "Book ID", "User ID", "Event Type", "Page Number", "Status",
      "Cost USD", "Pricing Version", "Method", "Input Tokens", "Output Tokens",
      "Image Size", "Model", "Is Regenerate", "Duration MS", "Error", "Created At"
    ];

    const rows = logs.map(log => [
      log.id,
      log.book_id || "",
      log.user_id,
      log.event_type,
      log.page_number ?? "",
      log.status,
      log.estimated_cost_usd ?? "",
      log.pricing_version || "",
      log.cost_calculation_method || "",
      log.input_tokens ?? "",
      log.output_tokens ?? "",
      log.image_size || "",
      log.model_used || "",
      log.is_regenerate,
      log.duration_ms ?? "",
      log.error_message || "",
      log.created_at
    ]);

    const csv = [headers, ...rows].map(row =>
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `api-usage-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-brand-dark p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link href="/admin/analytics" className="text-accent-teal hover:underline text-sm mb-2 block">
              ← Back to Analytics
            </Link>
            <h1 className="text-3xl font-black text-white">Request-Level Analysis</h1>
            <p className="text-text-muted mt-1">Detailed view of every API request for cost optimization</p>
          </div>
          <button
            onClick={exportCSV}
            disabled={logs.length === 0}
            className="px-4 py-2 bg-accent-gold text-brand-dark font-bold rounded-lg hover:bg-accent-gold/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Book ID Filter */}
            <div className="lg:col-span-2">
              <label className="block text-white text-sm font-medium mb-1">Book ID</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={bookIdFilter}
                  onChange={(e) => setBookIdFilter(e.target.value)}
                  placeholder="Enter book UUID..."
                  className="flex-1 px-3 py-2 rounded-lg bg-brand-dark border border-brand-purple-muted text-white text-sm"
                />
                <button
                  onClick={handleFilter}
                  className="px-4 py-2 bg-accent-teal text-brand-dark font-bold rounded-lg hover:bg-accent-teal/90 text-sm"
                >
                  Go
                </button>
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-white text-sm font-medium mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-brand-dark border border-brand-purple-muted text-white text-sm"
              >
                <option value="all">All</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="started">Started</option>
              </select>
            </div>

            {/* Event Type Filter */}
            <div>
              <label className="block text-white text-sm font-medium mb-1">Event Type</label>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-brand-dark border border-brand-purple-muted text-white text-sm"
              >
                <option value="all">All</option>
                {eventTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Regeneration Filter */}
            <div>
              <label className="block text-white text-sm font-medium mb-1">Regenerations</label>
              <select
                value={regenFilter}
                onChange={(e) => setRegenFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-brand-dark border border-brand-purple-muted text-white text-sm"
              >
                <option value="all">All</option>
                <option value="yes">Only Regens</option>
                <option value="no">No Regens</option>
              </select>
            </div>

            {/* Clear All */}
            <div className="flex items-end">
              <button
                onClick={() => {
                  setBookIdFilter("");
                  setStatusFilter("all");
                  setEventTypeFilter("all");
                  setRegenFilter("all");
                  fetchLogs();
                }}
                className="w-full px-4 py-2 bg-brand-purple-muted text-white font-bold rounded-lg hover:bg-brand-purple-muted/80 text-sm"
              >
                Clear All
              </button>
            </div>
          </div>

          {/* Results count */}
          <div className="mt-3 text-sm text-text-muted">
            Showing {filteredLogs.length} of {logs.length} requests
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-text-muted text-sm">Total Requests</p>
              <p className="text-2xl font-black text-white">{summary.totalRequests}</p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-text-muted text-sm">Total Cost</p>
              <p className="text-2xl font-black text-accent-gold">${summary.totalCost.toFixed(4)}</p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-text-muted text-sm">Regenerations</p>
              <p className="text-2xl font-black text-orange-400">{summary.regenerationCount}</p>
              <p className="text-xs text-text-muted">{formatCost(summary.regenerationCost)} spent</p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-text-muted text-sm">Avg Duration</p>
              <p className="text-2xl font-black text-white">{formatDuration(summary.avgDurationMs)}</p>
            </div>
          </div>
        )}

        {/* Cost by Event Type */}
        {summary && (
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 mb-6">
            <h3 className="text-white font-bold mb-3">Cost by Event Type</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(summary.byEventType).map(([type, data]) => (
                <div key={type} className="bg-brand-dark rounded-lg p-3">
                  <p className="text-xs text-text-muted">{type}</p>
                  <p className="text-lg font-bold text-white">{data.count} requests</p>
                  <p className="text-sm text-accent-gold">{formatCost(data.cost)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Request Table */}
        <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-brand-dark">
                <tr>
                  <th
                    onClick={() => toggleSort("created_at")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Time <SortIcon field="created_at" />
                  </th>
                  <th
                    onClick={() => toggleSort("book_id")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Book ID <SortIcon field="book_id" />
                  </th>
                  <th
                    onClick={() => toggleSort("event_type")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Event <SortIcon field="event_type" />
                  </th>
                  <th
                    onClick={() => toggleSort("page_number")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Page <SortIcon field="page_number" />
                  </th>
                  <th
                    onClick={() => toggleSort("status")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Status <SortIcon field="status" />
                  </th>
                  <th
                    onClick={() => toggleSort("estimated_cost_usd")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Cost <SortIcon field="estimated_cost_usd" />
                  </th>
                  <th
                    onClick={() => toggleSort("duration_ms")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Duration <SortIcon field="duration_ms" />
                  </th>
                  <th
                    onClick={() => toggleSort("image_size")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Size <SortIcon field="image_size" />
                  </th>
                  <th
                    onClick={() => toggleSort("is_regenerate")}
                    className="text-left p-3 text-text-muted text-sm font-medium cursor-pointer hover:text-white whitespace-nowrap"
                  >
                    Regen? <SortIcon field="is_regenerate" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-text-muted">Loading...</td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-text-muted">No requests found</td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <>
                      <tr
                        key={log.id}
                        onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                        className="border-t border-brand-purple-muted hover:bg-brand-dark/50 cursor-pointer"
                      >
                        <td className="p-3 text-white text-sm">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="p-3 text-sm">
                          {log.book_id ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setBookIdFilter(log.book_id!);
                                handleFilter();
                              }}
                              className="text-accent-teal hover:underline font-mono text-xs"
                              title={log.book_id}
                            >
                              {log.book_id.substring(0, 8)}...
                            </button>
                          ) : (
                            <span className="text-text-muted">-</span>
                          )}
                        </td>
                        <td className="p-3 text-white text-sm">{log.event_type}</td>
                        <td className="p-3 text-white text-sm">{log.page_number ?? "-"}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            log.status === "completed" ? "bg-green-500/20 text-green-400" :
                            log.status === "failed" ? "bg-red-500/20 text-red-400" :
                            "bg-yellow-500/20 text-yellow-400"
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="p-3 text-accent-gold text-sm font-mono">
                          {formatCost(log.estimated_cost_usd)}
                        </td>
                        <td className="p-3 text-white text-sm">{formatDuration(log.duration_ms)}</td>
                        <td className="p-3 text-text-muted text-sm">{log.image_size || "-"}</td>
                        <td className="p-3">
                          {log.is_regenerate && (
                            <span className="px-2 py-1 rounded bg-orange-500/20 text-orange-400 text-xs">
                              Regen
                            </span>
                          )}
                        </td>
                      </tr>
                      {expandedLog === log.id && (
                        <tr key={`${log.id}-expanded`} className="bg-brand-dark/30">
                          <td colSpan={9} className="p-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-text-muted">Book ID</p>
                                <p className="text-white font-mono text-xs">{log.book_id || "-"}</p>
                              </div>
                              <div>
                                <p className="text-text-muted">User ID</p>
                                <p className="text-white font-mono text-xs">{log.user_id}</p>
                              </div>
                              <div>
                                <p className="text-text-muted">Model</p>
                                <p className="text-white">{log.model_used || "-"}</p>
                              </div>
                              <div>
                                <p className="text-text-muted">Pricing</p>
                                <p className="text-white">{log.pricing_version} ({log.cost_calculation_method})</p>
                              </div>
                              <div>
                                <p className="text-text-muted">Input Tokens</p>
                                <p className="text-white">{log.input_tokens?.toLocaleString() || "-"}</p>
                              </div>
                              <div>
                                <p className="text-text-muted">Output Tokens</p>
                                <p className="text-white">{log.output_tokens?.toLocaleString() || "-"}</p>
                              </div>
                              {log.error_message && (
                                <div className="col-span-2">
                                  <p className="text-text-muted">Error</p>
                                  <p className="text-red-400 text-xs">{log.error_message}</p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
