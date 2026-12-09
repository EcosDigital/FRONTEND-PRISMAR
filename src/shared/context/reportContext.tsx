import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ActiveConnection {
  id:           number;
  name:         string;
  base_url:     string;
  api_key:      string;
  connected_at: string; // ISO timestamp — shown in the manager UI
}

export interface SelectedFolder {
  id:     number;
  nombre: string;
  path:   string;
}

interface ReportStore {
  connection:    ActiveConnection | null;
  folder:        SelectedFolder  | null;
  setConnection: (c: ActiveConnection | null) => void;
  setFolder:     (f: SelectedFolder  | null) => void;
  clear:         () => void;
}

// ── Storage key ───────────────────────────────────────────────────────────────

const STORAGE_KEY = "prismar_report_connection";

function loadFromStorage(): ActiveConnection | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveConnection;
  } catch {
    return null;
  }
}

function saveToStorage(c: ActiveConnection | null) {
  try {
    if (c) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(c));
    else    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // sessionStorage not available (private mode etc.) — silently continue
  }
}

// ── Context ───────────────────────────────────────────────────────────────────

const Ctx = createContext<ReportStore | null>(null);

export function ReportStoreProvider({ children }: { children: ReactNode }) {
  // Initialize from sessionStorage so the connection survives navigation
  // and page refreshes within the same browser tab.
  const [connection, setConnectionState] = useState<ActiveConnection | null>(loadFromStorage);
  const [folder,     setFolderState]     = useState<SelectedFolder   | null>(null);

  const setConnection = useCallback((c: ActiveConnection | null) => {
    saveToStorage(c);
    setConnectionState(c);
    setFolderState(null); // reset folder when server changes
  }, []);

  const setFolder = useCallback((f: SelectedFolder | null) => {
    setFolderState(f);
  }, []);

  const clear = useCallback(() => {
    saveToStorage(null);
    setConnectionState(null);
    setFolderState(null);
  }, []);

  return (
    <Ctx.Provider value={{ connection, folder, setConnection, setFolder, clear }}>
      {children}
    </Ctx.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useReportStore(): ReportStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useReportStore must be used inside <ReportStoreProvider>");
  return ctx;
}

// ── Fetch helper ──────────────────────────────────────────────────────────────

export async function serverFetch(
  conn: ActiveConnection,
  path: string,
  options: RequestInit = {},
  tenant = "__default__"
): Promise<Response> {
  const url = `${conn.base_url.replace(/\/$/, "")}${path}`;

  const headers = new Headers(options.headers);
  headers.set("Authorization", `ApiKey ${conn.api_key}`);
  headers.set("X-Tenant", tenant);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  try {
    return await fetch(url, { ...options, headers });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
      throw new Error(`No se pudo conectar a "${conn.base_url}". Verifica que el servidor esté activo.`);
    }
    throw new Error(`Error de red: ${msg}`);
  }
}