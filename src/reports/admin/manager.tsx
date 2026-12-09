import { useState, useEffect } from "react";
import {
  GetReportServerConnectionsApi,
  GetReportServerConnectionByIDApi,
  CreateReportServerConnectionApi,
  UpdateReportServerConnectionApi,
  DeleteReportServerConnectionApi,
  ReportServerConnectionResponse,
  ReportServerConnectionResponseFull,
  ReportServerConnectionRequest,
} from "./api";
import { useReportStore } from "../../shared/context/reportContext";

// ── CSS ───────────────────────────────────────────────────────────────────────

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  .cm {
    --blue:    #2563eb; --blue-h: #1d4ed8; --blue-s: #eff6ff; --blue-b: #bfdbfe;
    --bg:      #f0f4f8; --sur:    #ffffff; --sur2:   #f8fafc; --sur3:   #f1f5f9;
    --bdr:     #e2e8f0; --bdr2:   #cbd5e1;
    --tx:      #0f172a; --tx2:    #475569; --tx3:    #94a3b8;
    --green:   #10b981; --green-s:#f0fdf4; --green-b:#bbf7d0;
    --red:     #ef4444; --red-s:  #fef2f2; --red-b:  #fecaca;
    --amber:   #d97706; --amber-s:#fffbeb; --amber-b:#fde68a;
    --sh:      0 1px 3px rgba(0,0,0,.07), 0 1px 2px rgba(0,0,0,.04);
    --font:    'Plus Jakarta Sans', system-ui, sans-serif;

    font-family: var(--font);
    background: var(--bg);
    color: var(--tx);
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 40px 20px;
    gap: 20px;
  }

  .cm-header { width:100%; max-width:680px; display:flex; align-items:center; gap:10px; }
  .cm-logo-mark { width:28px; height:28px; border-radius:8px; background:var(--blue); display:flex; align-items:center; justify-content:center; color:#fff; }
  .cm-logo-name { font-size:15px; font-weight:700; }
  .cm-header-pill { font-size:11px; font-weight:600; color:var(--blue); background:var(--blue-s); border:1px solid var(--blue-b); padding:2px 8px; border-radius:20px; }

  .cm-card { width:100%; max-width:680px; background:var(--sur); border:1px solid var(--bdr); border-radius:12px; box-shadow:var(--sh); overflow:hidden; }
  .cm-card-head { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid var(--bdr); background:var(--sur2); }
  .cm-card-title { font-size:13px; font-weight:700; color:var(--tx); }
  .cm-card-body  { padding:20px; }

  .cm-form { display:flex; flex-direction:column; gap:14px; }
  .cm-field { display:flex; flex-direction:column; gap:4px; }
  .cm-label { font-size:11px; font-weight:600; color:var(--tx2); letter-spacing:.04em; text-transform:uppercase; }
  .cm-inp { height:36px; padding:0 12px; width:100%; background:var(--sur2); border:1px solid var(--bdr); border-radius:7px; font-family:var(--font); font-size:13px; color:var(--tx); outline:none; transition:border-color .15s,box-shadow .15s; }
  .cm-inp:focus { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-s); }
  .cm-inp::placeholder { color:var(--tx3); }
  .cm-inp-mono { font-family:'Courier New',monospace; font-size:12px; }
  .cm-inp-req  { border-color:#fca5a5 !important; background:var(--red-s) !important; }
  .cm-hint { font-size:11px; color:var(--tx3); margin-top:2px; }

  .cm-status { padding:10px 14px; border-radius:7px; font-size:12px; font-weight:500; display:flex; align-items:center; gap:8px; }
  .cm-status-ok  { background:var(--green-s); color:var(--green); border:1px solid var(--green-b); }
  .cm-status-err { background:var(--red-s);   color:var(--red);   border:1px solid var(--red-b);   }
  .cm-status-chk { background:var(--amber-s); color:var(--amber); border:1px solid var(--amber-b); }

  .cm-form-footer   { display:flex; gap:8px; align-items:center; padding-top:4px; }
  .cm-form-footer-r { margin-left:auto; display:flex; gap:8px; }

  .btn { display:inline-flex; align-items:center; gap:5px; padding:0 14px; height:34px; border-radius:7px; font-family:var(--font); font-size:13px; font-weight:600; cursor:pointer; border:none; transition:background .15s,transform .1s; white-space:nowrap; }
  .btn:active:not(:disabled) { transform:scale(.97); }
  .btn:disabled { opacity:.4; cursor:not-allowed; }
  .btn-primary { background:var(--blue); color:#fff; box-shadow:0 1px 3px rgba(37,99,235,.3); }
  .btn-primary:hover { background:var(--blue-h); }
  .btn-ghost   { background:transparent; color:var(--tx2); border:1px solid var(--bdr); }
  .btn-ghost:hover { background:var(--sur2); color:var(--tx); }
  .btn-green   { background:var(--green); color:#fff; }
  .btn-green:hover { background:#0d9e72; }
  .btn-danger  { background:var(--red-s); color:var(--red); border:1px solid var(--red-b); }
  .btn-danger:hover { background:var(--red-b); }
  .btn-sm { height:28px; padding:0 10px; font-size:12px; border-radius:6px; }

  .cm-list { display:flex; flex-direction:column; gap:2px; }
  .cm-conn-row { display:flex; align-items:center; gap:10px; padding:12px 14px; border-radius:8px; border:1px solid transparent; transition:background .12s; }
  .cm-conn-row:hover { background:var(--sur2); border-color:var(--bdr); }
  .cm-conn-row.active-conn { background:var(--blue-s); border-color:var(--blue-b); }

  .cm-conn-dot { width:8px; height:8px; border-radius:50%; background:var(--bdr2); flex-shrink:0; }
  .cm-conn-dot.on { background:var(--green); box-shadow:0 0 0 2px var(--green-s); }

  .cm-conn-info { flex:1; min-width:0; }
  .cm-conn-name { font-size:13px; font-weight:700; color:var(--tx); }
  .cm-conn-row.active-conn .cm-conn-name { color:var(--blue); }
  .cm-conn-url  { font-size:11px; color:var(--tx3); font-family:'Courier New',monospace; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .cm-conn-badge-active { font-size:10px; font-weight:700; color:var(--blue); background:var(--blue-s); border:1px solid var(--blue-b); padding:1px 7px; border-radius:10px; flex-shrink:0; }
  .cm-conn-actions { display:flex; gap:4px; }

  .cm-empty { display:flex; flex-direction:column; align-items:center; gap:8px; padding:32px; color:var(--tx3); font-size:13px; text-align:center; }
  .cm-empty-icon { font-size:28px; opacity:.3; }

  .cm-spin { width:14px; height:14px; border:2px solid currentColor; border-top-color:transparent; border-radius:50%; animation:cm-spin .65s linear infinite; opacity:.6; }
  @keyframes cm-spin { to { transform:rotate(360deg); } }

  .cm-divider { height:1px; background:var(--bdr); margin:4px 0; }

  .cm-loading { display:flex; align-items:center; justify-content:center; gap:8px; padding:32px; color:var(--tx3); font-size:13px; }

  .cm-form-wrap { margin-bottom:16px; padding:16px; background:var(--sur2); border:1px solid var(--bdr); border-radius:8px; }
  .cm-form-wrap.editing { background:var(--amber-s); border-color:var(--amber-b); }
  .cm-form-label { font-size:12px; font-weight:700; color:var(--tx2); margin-bottom:14px; text-transform:uppercase; letter-spacing:.04em; }
  .cm-form-label.editing { color:var(--amber); }
`;

// ── Form ──────────────────────────────────────────────────────────────────────

type TestStatus = "idle" | "checking" | "ok" | "error";

function ConnectionForm({
  initial,
  isEditing,
  saving,
  onSave,
  onCancel,
}: {
  initial?: Partial<ReportServerConnectionRequest>;
  isEditing?: boolean;
  saving?: boolean;
  onSave: (data: ReportServerConnectionRequest) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<ReportServerConnectionRequest>({
    name:    initial?.name    ?? "",
    base_url: initial?.base_url ?? "http://localhost:8080",
    api_key:  initial?.api_key  ?? "",
  });
  const [testStatus, setTestStatus] = useState<TestStatus>("idle");
  const [testMsg,    setTestMsg]    = useState("");

  const upd = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }));

  const canSave = form.name.trim() && form.base_url.trim() && form.api_key.trim();

  async function testConnection() {
    setTestStatus("checking"); setTestMsg("");
    try {
      const url = `${form.base_url.replace(/\/$/, "")}/folders`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        headers: {
          "Authorization": `ApiKey ${form.api_key}`,
          "X-Tenant": "__probe__",
        },
      });
      if (res.ok || res.status === 400) {
        setTestStatus("ok");
        setTestMsg("Servidor alcanzable y API Key válido ✓");
      } else if (res.status === 401) {
        setTestStatus("error");
        setTestMsg("API Key inválido — verifica el valor de API_KEY en el servidor");
      } else {
        setTestStatus("error");
        setTestMsg(`El servidor respondió HTTP ${res.status}`);
      }
    } catch (e: unknown) {
      setTestStatus("error");
      const msg = e instanceof Error ? e.message : String(e);
      setTestMsg(
        msg.includes("Failed to fetch") || msg.includes("NetworkError")
          ? `No se pudo alcanzar "${form.base_url}". Verifica que el servidor esté activo.`
          : `Error: ${msg}`
      );
    }
  }

  return (
    <div className={`cm-form-wrap${isEditing ? " editing" : ""}`}>
      <div className={`cm-form-label${isEditing ? " editing" : ""}`}>
        {isEditing ? `✏ Editando conexión` : "Nueva conexión"}
      </div>
      <div className="cm-form">
        <div className="cm-field">
          <span className="cm-label">Nombre de la conexión</span>
          <input className="cm-inp" value={form.name} onChange={upd("name")} placeholder="Servidor Local" />
        </div>

        <div className="cm-field">
          <span className="cm-label">URL del servidor</span>
          <input className="cm-inp cm-inp-mono" value={form.base_url} onChange={upd("base_url")} placeholder="http://192.168.1.10:8080" />
          <span className="cm-hint">Incluye el protocolo (http:// o https://)</span>
        </div>

        <div className="cm-field">
          <span className="cm-label">
            API Key <span style={{ color: "var(--red)" }}>*</span>
          </span>
          <input
            className={`cm-inp cm-inp-mono${!form.api_key.trim() ? " cm-inp-req" : ""}`}
            type="password"
            value={form.api_key}
            onChange={upd("api_key")}
            placeholder="Obligatorio — valor de API_KEY del servidor"
          />
          <span className="cm-hint">Requerido · Variable de entorno <code>API_KEY</code> en el servidor</span>
        </div>

        {testStatus !== "idle" && (
          <div className={`cm-status cm-status-${testStatus === "checking" ? "chk" : testStatus === "ok" ? "ok" : "err"}`}>
            {testStatus === "checking" && <div className="cm-spin" />}
            {testStatus === "ok"       && "✓"}
            {testStatus === "error"    && "✗"}
            {testStatus === "checking" ? "Verificando conexión..." : testMsg}
          </div>
        )}

        <div className="cm-form-footer">
          <button className="btn btn-ghost btn-sm" onClick={testConnection}
            disabled={!form.base_url.trim() || !form.api_key.trim() || testStatus === "checking"}>
            {testStatus === "checking" ? <><div className="cm-spin" /> Verificando...</> : "🔌 Probar"}
          </button>
          <div className="cm-form-footer-r">
            {onCancel && <button className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancelar</button>}
            <button className="btn btn-primary" onClick={() => onSave(form)} disabled={!canSave || saving}>
              {saving ? <><div className="cm-spin" style={{ borderColor: "rgba(255,255,255,.4)", borderTopColor: "#fff" }} /> Guardando...</> : "Guardar conexión"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Row ───────────────────────────────────────────────────────────────────────

function ConnRow({ conn, isActive, onActivate, onEdit, onDelete, activating, deleting }: {
  conn:       ReportServerConnectionResponse;
  isActive: boolean;
  onActivate: () => void;
  onEdit:     () => void;
  onDelete:   () => void;
  activating: boolean;
  deleting:   boolean;
}) {
  return (
    <div className={`cm-conn-row${isActive ? " active-conn" : ""}`}>
      <div className={`cm-conn-dot${isActive ? " on" : ""}`} />
      <div className="cm-conn-info">
        <div className="cm-conn-name">{conn.name}</div>
        <div className="cm-conn-url">{conn.base_url}</div>
      </div>
      {isActive && <span className="cm-conn-badge-active">Activa</span>}
      <div className="cm-conn-actions">
        {!isActive && (
          <button className="btn btn-green btn-sm" onClick={onActivate} disabled={activating}>
            {activating ? <div className="cm-spin" /> : "Conectar"}
          </button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={onEdit} title="Editar">✏</button>
        <button className="btn btn-danger btn-sm" onClick={onDelete} disabled={deleting} title="Eliminar">
          {deleting ? <div className="cm-spin" /> : "🗑"}
        </button>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ConnectionManager() {
  const { connection, setConnection, clear } = useReportStore();
  const [connections, setConnections] = useState<ReportServerConnectionResponse[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [showAdd,     setShowAdd]     = useState(false);
  const [editData,    setEditData]    = useState<ReportServerConnectionResponseFull | null>(null);
  const [saving,      setSaving]      = useState(false);
  const [activatingId,setActivatingId]= useState<number | null>(null);
  const [deletingId,  setDeletingId]  = useState<number | null>(null);
  const [error,       setError]       = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    try {
      const data = await GetReportServerConnectionsApi();
      setConnections(data);
    } catch {
      setError("No se pudo cargar la lista de conexiones");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(data: ReportServerConnectionRequest) {
    setSaving(true);
    try {
      await CreateReportServerConnectionApi(data);
      setShowAdd(false);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al crear la conexión");
    } finally { setSaving(false); }
  }

  async function handleUpdate(data: ReportServerConnectionRequest) {
    if (!editData) return;
    setSaving(true);
    try {
      await UpdateReportServerConnectionApi(editData.id, data);
      setEditData(null);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al actualizar la conexión");
    } finally { setSaving(false); }
  }

  async function handleActivate(id: number) {
    setActivatingId(id);
    try {
      // Fetch full record to get api_key — single GET to PRISMAR, nothing else
      const full = await GetReportServerConnectionByIDApi(id);
      // Store in context (persisted in sessionStorage — survives navigation)
      setConnection({
        id:           full.id,
        name:         full.name,
        base_url:     full.base_url,
        api_key:      full.api_key,
        connected_at: new Date().toISOString(),
      });
      // Mark active in local list UI
      setConnections(prev => prev.map(c => ({ ...c, is_active: c.id === id })));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al conectar");
    } finally { setActivatingId(null); }
  }

  async function handleDelete(id: number) {
    if (!confirm("¿Eliminar esta conexión?")) return;
    setDeletingId(id);
    try {
      await DeleteReportServerConnectionApi(id);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al eliminar la conexión");
    } finally { setDeletingId(null); }
  }

  async function handleEdit(id: number) {
    try {
      const full = await GetReportServerConnectionByIDApi(id);
      setEditData(full);
      setShowAdd(false);
    } catch {
      setError("No se pudo cargar la conexión");
    }
  }

  // Active connection comes from context (persisted in sessionStorage)
  const active = connection;

  return (
    <>
      <style>{CSS}</style>
      <div className="cm">

        <div className="cm-header">
          <div className="cm-logo-mark">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
          </div>
          <span className="cm-logo-name">prismar</span>
          <span className="cm-header-pill">Servidores de Informes</span>
        </div>

        {error && (
          <div style={{ width: "100%", maxWidth: 680 }}>
            <div className="cm-status cm-status-err">✗ {error}
              <button className="btn btn-ghost btn-sm" style={{ marginLeft: "auto" }} onClick={() => setError(null)}>✕</button>
            </div>
          </div>
        )}

        <div className="cm-card">
          <div className="cm-card-head">
            <span className="cm-card-title">
              Conexiones configuradas
              {connections.length > 0 && (
                <span style={{ fontWeight: 400, color: "var(--tx3)", marginLeft: 6 }}>({connections.length})</span>
              )}
            </span>
            {!showAdd && !editData && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
                + Nueva conexión
              </button>
            )}
          </div>

          <div className="cm-card-body">

            {/* Formulario nueva conexión */}
            {showAdd && (
              <ConnectionForm
                saving={saving}
                onSave={handleCreate}
                onCancel={() => setShowAdd(false)}
              />
            )}

            {/* Formulario edición */}
            {editData && (
              <ConnectionForm
                isEditing
                saving={saving}
                initial={{ name: editData.name, base_url: editData.base_url, api_key: editData.api_key }}
                onSave={handleUpdate}
                onCancel={() => setEditData(null)}
              />
            )}

            {/* Lista */}
            {loading ? (
              <div className="cm-loading"><div className="cm-spin" /> Cargando conexiones...</div>
            ) : connections.length === 0 && !showAdd ? (
              <div className="cm-empty">
                <div className="cm-empty-icon">🔌</div>
                Sin conexiones configuradas. Crea una para empezar.
              </div>
            ) : (
              <div className="cm-list">
                {connections.map(c => (
                  <ConnRow
                    key={c.id}
                    conn={c}
                    isActive={connection?.id === c.id}
                    activating={activatingId === c.id}
                    deleting={deletingId === c.id}
                    onActivate={() => handleActivate(c.id)}
                    onEdit={() => handleEdit(c.id)}
                    onDelete={() => handleDelete(c.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Resumen conexión activa */}
        {active && (
          <div className="cm-card">
            <div className="cm-card-head">
              <span className="cm-card-title">Conexión activa</span>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 600 }}>● Conectado</span>
                <button className="btn btn-ghost btn-sm" onClick={clear} style={{ fontSize:11 }}>Desconectar</button>
              </div>
            </div>
            <div className="cm-card-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[
                  ["Servidor",    active.name],
                  ["URL",         active.base_url],
                  ["Conectado el", active.connected_at ? new Date(active.connected_at).toLocaleString() : "—"],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "var(--tx3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 3 }}>{label}</div>
                    <div style={{ fontSize: 13, color: "var(--tx)", fontFamily: label === "URL" ? "'Courier New',monospace" : "inherit" }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}