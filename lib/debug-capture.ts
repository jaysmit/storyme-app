/**
 * Debug capture utilities for bug reports
 * Only captures data when user explicitly consents
 */

interface DebugInfo {
  // Browser/Device info
  userAgent: string;
  platform: string;
  language: string;
  screenSize: string;
  viewportSize: string;
  colorDepth: number;
  pixelRatio: number;

  // Page context
  url: string;
  referrer: string;
  timestamp: string;
  timezone: string;

  // Performance
  memoryUsage?: string;
  connectionType?: string;

  // Console logs (if captured)
  consoleLogs?: string[];

  // Local storage keys (names only, not values for privacy)
  localStorageKeys?: string[];
}

// Store for captured console logs
let capturedLogs: string[] = [];
let isCapturing = false;
let originalConsole: {
  log: typeof console.log;
  warn: typeof console.warn;
  error: typeof console.error;
} | null = null;

/**
 * Start capturing console logs
 * Call this when user consents to debug data collection
 */
export function startLogCapture(): void {
  if (isCapturing || typeof window === "undefined") return;

  isCapturing = true;
  capturedLogs = [];

  originalConsole = {
    log: console.log,
    warn: console.warn,
    error: console.error,
  };

  const captureLog = (level: string) => (...args: unknown[]) => {
    const message = args.map(arg => {
      try {
        if (typeof arg === "object") {
          return JSON.stringify(arg, null, 2).slice(0, 500); // Limit size
        }
        return String(arg).slice(0, 500);
      } catch {
        return "[Unable to serialize]";
      }
    }).join(" ");

    capturedLogs.push(`[${level}] ${new Date().toISOString()}: ${message}`);

    // Keep only last 50 logs
    if (capturedLogs.length > 50) {
      capturedLogs = capturedLogs.slice(-50);
    }

    // Call original
    originalConsole?.[level as "log" | "warn" | "error"]?.(...args);
  };

  console.log = captureLog("LOG");
  console.warn = captureLog("WARN");
  console.error = captureLog("ERROR");
}

/**
 * Stop capturing console logs
 */
export function stopLogCapture(): void {
  if (!isCapturing || !originalConsole) return;

  console.log = originalConsole.log;
  console.warn = originalConsole.warn;
  console.error = originalConsole.error;

  isCapturing = false;
  originalConsole = null;
}

/**
 * Get captured logs
 */
export function getCapturedLogs(): string[] {
  return [...capturedLogs];
}

/**
 * Clear captured logs
 */
export function clearCapturedLogs(): void {
  capturedLogs = [];
}

/**
 * Collect debug information
 * Only collects what user has consented to
 */
export function collectDebugInfo(options: {
  includeConsoleLogs?: boolean;
  includeStorageKeys?: boolean;
}): DebugInfo {
  if (typeof window === "undefined") {
    return {
      userAgent: "SSR",
      platform: "SSR",
      language: "SSR",
      screenSize: "SSR",
      viewportSize: "SSR",
      colorDepth: 0,
      pixelRatio: 1,
      url: "SSR",
      referrer: "",
      timestamp: new Date().toISOString(),
      timezone: "UTC",
    };
  }

  const nav = navigator as Navigator & {
    connection?: { effectiveType?: string };
    deviceMemory?: number;
  };

  const info: DebugInfo = {
    // Basic browser info
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    language: navigator.language,
    screenSize: `${screen.width}x${screen.height}`,
    viewportSize: `${window.innerWidth}x${window.innerHeight}`,
    colorDepth: screen.colorDepth,
    pixelRatio: window.devicePixelRatio,

    // Page context
    url: window.location.href,
    referrer: document.referrer,
    timestamp: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,

    // Optional performance info
    memoryUsage: nav.deviceMemory ? `${nav.deviceMemory}GB` : undefined,
    connectionType: nav.connection?.effectiveType,
  };

  // Add console logs if consented and captured
  if (options.includeConsoleLogs && capturedLogs.length > 0) {
    info.consoleLogs = getCapturedLogs();
  }

  // Add localStorage keys (not values) if consented
  if (options.includeStorageKeys) {
    try {
      info.localStorageKeys = Object.keys(localStorage);
    } catch {
      // localStorage not available
    }
  }

  return info;
}

/**
 * Format debug info as a string for sending
 */
export function formatDebugInfo(info: DebugInfo): string {
  const lines: string[] = [
    "--- DEBUG INFO (Auto-collected with consent) ---",
    "",
    "DEVICE:",
    `  User Agent: ${info.userAgent}`,
    `  Platform: ${info.platform}`,
    `  Screen: ${info.screenSize} (viewport: ${info.viewportSize})`,
    `  Pixel Ratio: ${info.pixelRatio}`,
    `  Language: ${info.language}`,
    "",
    "PAGE:",
    `  URL: ${info.url}`,
    `  Referrer: ${info.referrer || "(none)"}`,
    `  Time: ${info.timestamp}`,
    `  Timezone: ${info.timezone}`,
  ];

  if (info.memoryUsage || info.connectionType) {
    lines.push("", "PERFORMANCE:");
    if (info.memoryUsage) lines.push(`  Memory: ${info.memoryUsage}`);
    if (info.connectionType) lines.push(`  Connection: ${info.connectionType}`);
  }

  if (info.localStorageKeys && info.localStorageKeys.length > 0) {
    lines.push("", "STORAGE KEYS:");
    lines.push(`  ${info.localStorageKeys.join(", ")}`);
  }

  if (info.consoleLogs && info.consoleLogs.length > 0) {
    lines.push("", "RECENT CONSOLE LOGS:", ...info.consoleLogs.map(l => `  ${l}`));
  }

  lines.push("", "--- END DEBUG INFO ---");

  return lines.join("\n");
}
