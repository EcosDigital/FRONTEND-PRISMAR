import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Connection {
  id:      string;
  name:    string;
  baseUrl: string;
  apiKey:  string;
}

interface ConnectionState {
  connections: Connection[];
  active:      Connection | null;
  setActive:   (id: string) => void;
  add:         (c: Omit<Connection, "id">) => Connection;
  update:      (c: Connection) => void;
  remove:      (id: string) => void;
}

// ── Storage key ───────────────────────────────────────────────────────────────

const STORAGE_KEY    = "prismar:connections";
const STORAGE_ACTIVE = "prismar:active_connection";

// ── Helpers ───────────────────────────────────────────────────────────────────

function load(): { connections: Connection[]; activeId: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const connections: Connection[] = raw ? JSON.parse(raw) : [];
    const activeId = localStorage.getItem(STORAGE_ACTIVE);
    return { connections, activeId };
  } catch {
    return { connections: [], activeId: null };
  }
}

function save(connections: Connection[], activeId: string | null) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(connections));
    if (activeId) localStorage.setItem(STORAGE_ACTIVE, activeId);
    else          localStorage.removeItem(STORAGE_ACTIVE);
  } catch { /* ignore storage errors */ }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ── Context ───────────────────────────────────────────────────────────────────

const Ctx = createContext<ConnectionState | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const init = load();

  const [connections, setConnections] = useState<Connection[]>(init.connections);
  const [activeId,    setActiveId]    = useState<string | null>(init.activeId);

  const active = connections.find(c => c.id === activeId) ?? null;

  // Persist on every change
  useEffect(() => { save(connections, activeId); }, [connections, activeId]);

  const setActive = useCallback((id: string) => setActiveId(id), []);

  const add = useCallback((data: Omit<Connection, "id">): Connection => {
    const c: Connection = { ...data, id: uid() };
    setConnections(prev => [...prev, c]);
    return c;
  }, []);

  const update = useCallback((c: Connection) => {
    setConnections(prev => prev.map(x => x.id === c.id ? c : x));
  }, []);

  const remove = useCallback((id: string) => {
    setConnections(prev => prev.filter(x => x.id !== id));
    setActiveId(prev => prev === id ? null : prev);
  }, []);

  return (
    <Ctx.Provider value={{ connections, active, setActive, add, update, remove }}>
      {children}
    </Ctx.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useConnection(): ConnectionState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useConnection must be used inside <ConnectionProvider>");
  return ctx;
}

// ── Fetch helper ──────────────────────────────────────────────────────────────

/**
 * connectionFetch wraps fetch with the active connection's baseUrl and headers.
 * Throws a descriptive error instead of the generic "Failed to fetch".
 */
export async function connectionFetch(
  conn: Connection,
  path: string,
  options: RequestInit = {},
  tenant?: string        // optional — passed per-request, not stored in connection
): Promise<Response> {
  const url = `${conn.baseUrl.replace(/\/$/, "")}${path}`;

  const headers = new Headers(options.headers);
  headers.set("Authorization", `ApiKey ${conn.apiKey}`);
  if (tenant) headers.set("X-Tenant", tenant);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    return await fetch(url, { ...options, headers });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
      throw new Error(`No se pudo conectar a "${conn.baseUrl}". Verifica que el servidor esté activo.`);
    }
    throw new Error(`Error de red: ${msg}`);
  }
}