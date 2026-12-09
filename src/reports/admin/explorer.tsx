import { useState, useEffect, useCallback } from "react";
import { useReportStore, ActiveConnection, serverFetch } from "../../shared/context/reportContext";
import {
  GetReportServerConnectionsApi,
  GetReportServerConnectionByIDApi,
  ActivateReportServerConnectionApi,
  ReportServerConnectionResponse,
} from "./api";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ExplorerReport {
  id: number;
  nombre: string;
  descripcion: string;
  carpeta_id: number;
}

interface ExplorerNode {
  id: number;
  nombre: string;
  parent_id: number | null;
  children: ExplorerNode[];
  reports: ExplorerReport[];
}

// ReportServerConn = ActiveConnection from ReportStoreContext
type ReportServerConn = ActiveConnection & { is_active?: boolean };

// ── CSS ───────────────────────────────────────────────────────────────────────

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  .ex {
    --blue:   #2563eb; --blue-s: #eff6ff; --blue-b: #bfdbfe;
    --bg:     #f0f4f8; --sur:    #ffffff; --sur2:   #f8fafc; --sur3:   #f1f5f9;
    --bdr:    #e2e8f0; --bdr2:   #cbd5e1;
    --tx:     #0f172a; --tx2:    #475569; --tx3:    #94a3b8;
    --green:  #10b981; --green-s:#f0fdf4; --green-b:#bbf7d0;
    --red:    #ef4444; --red-s:  #fef2f2; --red-b:  #fecaca;
    --amber:  #d97706; --amber-s:#fffbeb; --amber-b:#fde68a;
    --sh:     0 1px 3px rgba(0,0,0,.06);
    --sh2:    0 8px 24px rgba(0,0,0,.12);
    --font:   'Plus Jakarta Sans', system-ui, sans-serif;

    font-family: var(--font);
    background: var(--bg);
    color: var(--tx);
    height: 100vh;
    display: grid;
    grid-template-rows: 52px 1fr;
    overflow: hidden;
  }

  /* ── topbar ── */
  .ex-top { display:flex; align-items:center; gap:10px; padding:0 16px; background:var(--sur); border-bottom:1px solid var(--bdr); box-shadow:var(--sh); }
  .ex-logo { display:flex; align-items:center; gap:7px; }
  .ex-logo-mark { width:26px; height:26px; border-radius:7px; background:var(--blue); display:flex; align-items:center; justify-content:center; color:#fff; flex-shrink:0; }
  .ex-logo-name { font-size:13px; font-weight:700; }
  .ex-top-r { margin-left:auto; display:flex; gap:8px; align-items:center; }

  /* server selector */
  .ex-server-sel { display:flex; align-items:center; gap:8px; }
  .ex-server-label { font-size:11px; font-weight:600; color:var(--tx3); text-transform:uppercase; letter-spacing:.05em; }
  .ex-server-select {
    height:30px; padding:0 28px 0 10px; min-width:180px;
    background:var(--sur2); border:1px solid var(--bdr); border-radius:7px;
    font-family:var(--font); font-size:12px; font-weight:500; color:var(--tx);
    outline:none; cursor:pointer; transition:border-color .15s,box-shadow .15s;
    appearance:none;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
    background-repeat:no-repeat; background-position:right 8px center;
  }
  .ex-server-select:focus { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-s); }
  .ex-server-dot { width:7px; height:7px; border-radius:50%; background:var(--green); flex-shrink:0; }
  .ex-server-dot.off { background:var(--tx3); }

  /* ── layout ── */
  .ex-body { display:grid; grid-template-columns:280px 1fr; overflow:hidden; }

  /* ── tree panel ── */
  .ex-tree { background:var(--sur); border-right:1px solid var(--bdr); display:flex; flex-direction:column; overflow:hidden; }
  .ex-tree-head { display:flex; align-items:center; gap:8px; padding:10px 12px; border-bottom:1px solid var(--bdr); background:var(--sur2); flex-shrink:0; }
  .ex-tree-title { font-size:11px; font-weight:700; color:var(--tx2); text-transform:uppercase; letter-spacing:.06em; flex:1; }
  .ex-tree-scroll { flex:1; overflow-y:auto; padding:6px; }

  /* nodes */
  .ex-node { user-select:none; }
  .ex-folder-row {
    display:flex; align-items:center; gap:5px;
    padding:5px 8px; border-radius:6px; cursor:pointer;
    transition:background .1s; border:1px solid transparent;
  }
  .ex-folder-row:hover { background:var(--sur2); }
  .ex-folder-row.sel { background:var(--blue-s); border-color:var(--blue-b); }

  .ex-chevron { width:12px; height:12px; flex-shrink:0; color:var(--tx3); transition:transform .15s; display:flex; align-items:center; justify-content:center; }
  .ex-chevron.open { transform:rotate(90deg); }
  .ex-chevron.leaf { opacity:0; pointer-events:none; }

  .ex-icon { font-size:14px; flex-shrink:0; line-height:1; }
  .ex-name { font-size:12px; font-weight:500; color:var(--tx); flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .ex-folder-row.sel .ex-name { color:var(--blue); font-weight:600; }
  .ex-badge { font-size:10px; font-weight:600; color:var(--tx3); background:var(--sur3); padding:1px 5px; border-radius:10px; flex-shrink:0; }

  .ex-children { padding-left:16px; }

  /* report row */
  .ex-report-row {
    display:flex; align-items:center; gap:5px;
    padding:4px 8px; border-radius:6px; cursor:pointer;
    border:1px solid transparent; transition:background .1s;
  }
  .ex-report-row:hover { background:var(--sur2); }
  .ex-report-row.sel { background:var(--blue-s); border-color:var(--blue-b); }
  .ex-report-row.sel .ex-name { color:var(--blue); font-weight:600; }

  /* ── preview / content panel ── */
  .ex-content { display:flex; flex-direction:column; overflow:hidden; }

  /* breadcrumb */
  .ex-breadcrumb { display:flex; align-items:center; gap:4px; padding:8px 16px; border-bottom:1px solid var(--bdr); background:var(--sur2); flex-shrink:0; font-size:12px; color:var(--tx3); }
  .ex-bc-item { cursor:pointer; color:var(--blue); font-weight:500; }
  .ex-bc-item:hover { text-decoration:underline; }
  .ex-bc-sep { color:var(--tx3); }

  /* toolbar */
  .ex-toolbar { display:flex; align-items:center; gap:6px; padding:8px 16px; border-bottom:1px solid var(--bdr); background:var(--sur); flex-shrink:0; }
  .ex-toolbar-r { margin-left:auto; display:flex; gap:6px; }

  /* content grid */
  .ex-grid { flex:1; overflow-y:auto; padding:16px; display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:10px; align-content:start; }

  /* folder/report cards */
  .ex-card {
    display:flex; flex-direction:column; align-items:center; gap:6px;
    padding:14px 10px; border-radius:8px; border:1px solid var(--bdr);
    background:var(--sur); cursor:pointer; transition:background .12s,border-color .12s,box-shadow .12s;
    position:relative; user-select:none;
  }
  .ex-card:hover { background:var(--sur2); border-color:var(--bdr2); box-shadow:var(--sh); }
  .ex-card.sel  { background:var(--blue-s); border-color:var(--blue-b); }
  .ex-card-icon { font-size:32px; line-height:1; }
  .ex-card-name { font-size:12px; font-weight:500; color:var(--tx); text-align:center; word-break:break-word; line-height:1.3; }
  .ex-card.sel .ex-card-name { color:var(--blue); }

  /* context menu */
  .ex-ctx {
    position:fixed; z-index:999; min-width:170px;
    background:var(--sur); border:1px solid var(--bdr); border-radius:8px;
    box-shadow:var(--sh2); padding:4px; overflow:hidden;
  }
  .ex-ctx-item {
    display:flex; align-items:center; gap:8px;
    padding:7px 10px; border-radius:5px; font-size:12px; font-weight:500;
    color:var(--tx2); cursor:pointer; transition:background .1s;
  }
  .ex-ctx-item:hover { background:var(--sur2); color:var(--tx); }
  .ex-ctx-item.danger { color:var(--red); }
  .ex-ctx-item.danger:hover { background:var(--red-s); }
  .ex-ctx-sep { height:1px; background:var(--bdr); margin:3px 0; }

  /* modal */
  .ex-modal-bg { position:fixed; inset:0; background:rgba(0,0,0,.35); z-index:1000; display:flex; align-items:center; justify-content:center; }
  .ex-modal { background:var(--sur); border-radius:12px; box-shadow:var(--sh2); width:360px; overflow:hidden; }
  .ex-modal-head { display:flex; align-items:center; justify-content:space-between; padding:14px 18px; border-bottom:1px solid var(--bdr); }
  .ex-modal-title { font-size:14px; font-weight:700; color:var(--tx); }
  .ex-modal-body  { padding:18px; display:flex; flex-direction:column; gap:12px; }
  .ex-modal-foot  { display:flex; gap:8px; justify-content:flex-end; padding:12px 18px; border-top:1px solid var(--bdr); background:var(--sur2); }

  /* form elements inside modal */
  .ex-field { display:flex; flex-direction:column; gap:4px; }
  .ex-label { font-size:11px; font-weight:600; color:var(--tx2); text-transform:uppercase; letter-spacing:.04em; }
  .ex-inp { height:34px; padding:0 10px; background:var(--sur2); border:1px solid var(--bdr); border-radius:6px; font-family:var(--font); font-size:13px; color:var(--tx); outline:none; transition:border-color .15s,box-shadow .15s; width:100%; }
  .ex-inp:focus { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-s); }
  .ex-inp::placeholder { color:var(--tx3); }
  .ex-textarea { min-height:60px; padding:8px 10px; resize:vertical; line-height:1.5; font-family:var(--font); font-size:13px; }

  /* buttons */
  .btn { display:inline-flex; align-items:center; gap:5px; padding:0 12px; height:30px; border-radius:6px; font-family:var(--font); font-size:12px; font-weight:600; cursor:pointer; border:none; transition:background .15s,transform .1s; white-space:nowrap; }
  .btn:active:not(:disabled) { transform:scale(.97); }
  .btn:disabled { opacity:.4; cursor:not-allowed; }
  .btn-primary { background:var(--blue); color:#fff; }
  .btn-primary:hover { background:#1d4ed8; }
  .btn-ghost   { background:transparent; color:var(--tx2); border:1px solid var(--bdr); }
  .btn-ghost:hover { background:var(--sur2); color:var(--tx); }
  .btn-danger  { background:var(--red-s); color:var(--red); border:1px solid var(--red-b); }
  .btn-sm { height:26px; padding:0 9px; font-size:11px; border-radius:5px; }

  /* states */
  .ex-state { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; padding:40px; text-align:center; }
  .ex-state-icon { font-size:36px; opacity:.25; }
  .ex-state-text { font-size:13px; font-weight:500; color:var(--tx2); }
  .ex-state-sub  { font-size:12px; color:var(--tx3); line-height:1.5; }

  .ex-spin { width:14px; height:14px; border:2px solid var(--bdr2); border-top-color:var(--blue); border-radius:50%; animation:spin .65s linear infinite; }
  @keyframes spin { to { transform:rotate(360deg); } }

  .ex-error { padding:12px 14px; background:var(--red-s); border:1px solid var(--red-b); border-radius:7px; margin:12px 16px; font-size:12px; color:var(--red); line-height:1.5; }

  /* iframe preview */
  .ex-preview { flex:1; display:flex; flex-direction:column; overflow:hidden; }
  .ex-preview-head { display:flex; align-items:center; gap:10px; padding:10px 16px; background:var(--sur); border-bottom:1px solid var(--bdr); flex-shrink:0; }
  .ex-preview-title { font-size:13px; font-weight:700; color:var(--tx); flex:1; }
  .ex-preview-frame { flex:1; border:none; width:100%; background:#fff; }

  .ex-pager { display:flex; align-items:center; gap:5px; font-size:12px; color:var(--tx2); }
`;

// ── Icons ─────────────────────────────────────────────────────────────────────

const ChevronIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// ── Context Menu ──────────────────────────────────────────────────────────────

interface CtxMenuState {
  x: number; y: number;
  type: "folder" | "report";
  item: ExplorerNode | ExplorerReport;
}

function ContextMenu({ menu, onAction, onClose }: {
  menu: CtxMenuState;
  onAction: (action: string, item: ExplorerNode | ExplorerReport) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const h = () => onClose();
    window.addEventListener("click", h);
    return () => window.removeEventListener("click", h);
  }, []);

  const isFolder = menu.type === "folder";

  return (
    <div className="ex-ctx" style={{ left: menu.x, top: menu.y }} onClick={e => e.stopPropagation()}>
      {isFolder ? (
        <>
          <div className="ex-ctx-item" onClick={() => { onAction("open", menu.item); onClose(); }}>
            📂 Abrir
          </div>
          <div className="ex-ctx-item" onClick={() => { onAction("new-folder", menu.item); onClose(); }}>
            📁 Nueva subcarpeta
          </div>
          <div className="ex-ctx-sep" />
          <div className="ex-ctx-item" onClick={() => { onAction("rename", menu.item); onClose(); }}>
            ✏ Renombrar
          </div>
          <div className="ex-ctx-sep" />
          <div className="ex-ctx-item danger" onClick={() => { onAction("delete-folder", menu.item); onClose(); }}>
            🗑 Eliminar
          </div>
        </>
      ) : (
        <>
          <div className="ex-ctx-item" onClick={() => { onAction("preview", menu.item); onClose(); }}>
            ▶ Vista previa
          </div>
          <div className="ex-ctx-item" onClick={() => { onAction("edit", menu.item); onClose(); }}>
            ✏ Editar en builder
          </div>
          <div className="ex-ctx-sep" />
          <div className="ex-ctx-item" onClick={() => { onAction("rename", menu.item); onClose(); }}>
            🏷 Renombrar
          </div>
          <div className="ex-ctx-sep" />
          <div className="ex-ctx-item danger" onClick={() => { onAction("delete-report", menu.item); onClose(); }}>
            🗑 Eliminar
          </div>
        </>
      )}
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children, footer }: {
  title: string; onClose: () => void;
  children: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <div className="ex-modal-bg" onClick={onClose}>
      <div className="ex-modal" onClick={e => e.stopPropagation()}>
        <div className="ex-modal-head">
          <span className="ex-modal-title">{title}</span>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="ex-modal-body">{children}</div>
        <div className="ex-modal-foot">{footer}</div>
      </div>
    </div>
  );
}

// ── Tree node ─────────────────────────────────────────────────────────────────

function TreeNode({ node, depth, selectedId, expandedIds, onToggle, onSelect, onCtx }: {
  node: ExplorerNode; depth: number;
  selectedId: string | null; expandedIds: Set<number>;
  onToggle: (id: number) => void;
  onSelect: (node: ExplorerNode) => void;
  onCtx: (e: React.MouseEvent, type: "folder" | "report", item: ExplorerNode | ExplorerReport) => void;
}) {
  const isOpen  = expandedIds.has(node.id);
  const hasKids = node.children.length > 0 || node.reports.length > 0;
  const total   = node.children.length + node.reports.length;
  const selKey  = `f-${node.id}`;

  return (
    <div className="ex-node">
      <div
        className={`ex-folder-row${selectedId === selKey ? " sel" : ""}`}
        onClick={() => { onToggle(node.id); onSelect(node); }}
        onContextMenu={e => { e.preventDefault(); onCtx(e, "folder", node); }}
      >
        <span className={`ex-chevron${isOpen ? " open" : ""}${!hasKids ? " leaf" : ""}`}>
          <ChevronIcon />
        </span>
        <span className="ex-icon">{isOpen ? "📂" : "📁"}</span>
        <span className="ex-name">{node.nombre}</span>
        {total > 0 && <span className="ex-badge">{total}</span>}
      </div>
      {isOpen && (
        <div className="ex-children">
          {node.children.map(c => (
            <TreeNode key={c.id} node={c} depth={depth + 1}
              selectedId={selectedId} expandedIds={expandedIds}
              onToggle={onToggle} onSelect={onSelect} onCtx={onCtx} />
          ))}
          {node.reports.map(r => (
            <div
              key={`r-${r.id}`}
              className={`ex-report-row${selectedId === `r-${r.id}` ? " sel" : ""}`}
              onContextMenu={e => { e.preventDefault(); onCtx(e, "report", r); }}
            >
              <span className="ex-chevron leaf"><ChevronIcon /></span>
              <span className="ex-icon">📄</span>
              <span className="ex-name">{r.nombre}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Preview iframe ─────────────────────────────────────────────────────────────

function ReportPreview({ report, conn, onBack }: {
  report: ExplorerReport;
  conn: ReportServerConn;
  onBack: () => void;
}) {
  const [html,    setHtml]    = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(1);

  const load = useCallback(async (pg: number) => {
    setLoading(true); setError(null);
    try {
      const res = await fetch(
        `${conn.base_url}/reports/render?path=db:${report.id}&format=view&page=${pg}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `ApiKey ${conn.api_key}`, "X-Tenant": "__default__" },
          body: JSON.stringify({ parameters: {} }),
        }
      );
      const text = await res.text();
      if (!res.ok) { setError(text); return; }
      const data = JSON.parse(text);
      setHtml(data.html); setPage(data.page); setTotal(data.totalPages);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally { setLoading(false); }
  }, [conn, report]);

  useEffect(() => { load(1); }, []);

  return (
    <div className="ex-preview">
      <div className="ex-preview-head">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>← Volver</button>
        <span className="ex-preview-title">📄 {report.nombre}</span>
        {total > 1 && (
          <div className="ex-pager">
            <button className="btn btn-ghost btn-sm" onClick={() => { const p = Math.max(1,page-1); setPage(p); load(p); }} disabled={page<=1}>‹</button>
            <span>{page} / {total}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => { const p = Math.min(total,page+1); setPage(p); load(p); }} disabled={page>=total}>›</button>
          </div>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => load(page)}>↺</button>
      </div>
      {loading && <div className="ex-state"><div className="ex-spin" /><div className="ex-state-text">Cargando reporte...</div></div>}
      {error   && <div className="ex-error">⚠ {error}</div>}
      {html && !loading && <iframe className="ex-preview-frame" srcDoc={html} sandbox="allow-same-origin" title={report.nombre} />}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ReportExplorer({ onEditReport }: { onEditReport?: (r: ExplorerReport) => void }) {
  // Global store
  const { setConnection, setFolder } = useReportStore();

  // Connection state
  const [connections, setConnections]   = useState<ReportServerConnectionResponse[]>([]);
  const [activeConn,  setActiveConn]    = useState<ReportServerConn | null>(null);
  const [connLoading, setConnLoading]   = useState(true);

  // Tree + navigation
  const [tree,        setTree]          = useState<ExplorerNode[]>([]);
  const [treeLoading, setTreeLoading]   = useState(false);
  const [treeError,   setTreeError]     = useState<string | null>(null);
  const [expandedIds, setExpandedIds]   = useState<Set<number>>(new Set());
  const [currentNode, setCurrentNode]   = useState<ExplorerNode | null>(null);
  const [breadcrumb,  setBreadcrumb]    = useState<ExplorerNode[]>([]);
  const [selectedKey, setSelectedKey]   = useState<string | null>(null);

  // Preview
  const [previewReport, setPreviewReport] = useState<ExplorerReport | null>(null);

  // Context menu
  const [ctxMenu, setCtxMenu] = useState<CtxMenuState | null>(null);

  // Modals
  const [modal, setModal] = useState<"new-folder" | "rename-folder" | "rename-report" | null>(null);
  const [modalInput, setModalInput] = useState("");
  const [modalTarget, setModalTarget] = useState<ExplorerNode | ExplorerReport | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Load connections from PRISMAR ──────────────────────────────────────────

  useEffect(() => {
    GetReportServerConnectionsApi()
      .then(data => { setConnections(data); setConnLoading(false); })
      .catch(() => setConnLoading(false));
  }, []);

  async function handleSelectServer(id: number) {
    const conn = connections.find(c => c.id === id);
    if (!conn) return;

    setTree([]); setCurrentNode(null); setBreadcrumb([]); setPreviewReport(null);
    setTreeLoading(true);

    try {
      // 1. Fetch full record to get api_key (list endpoint omits it)
      const full = await GetReportServerConnectionByIDApi(id);

      // 2. Mark as active in PRISMAR — non-blocking, ignore error
      ActivateReportServerConnectionApi(id).catch(() => {});

      // 3. Connect to the report server
      const resolved: ReportServerConn = {
        id:        full.id,
        name:      full.name,
        base_url:  full.base_url,
        api_key:   full.api_key,
        is_active: true,
      };
      setActiveConn(resolved);
      setConnection(resolved);   // ← sync global store
      loadTree(resolved);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Error al obtener los datos de la conexión";
      setTreeError(msg);
      setTreeLoading(false);
    }
  }

  // ── Load tree from Report Server ───────────────────────────────────────────

  async function loadTree(conn: ReportServerConn) {
    if (!conn) return;
    setTreeLoading(true); setTreeError(null);
    try {
      const res = await serverFetch(conn, "/explorer");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ExplorerNode[] = await res.json();
      setTree(data);
      setExpandedIds(new Set(data.map(n => n.id)));
    } catch (e: unknown) {
      setTreeError(e instanceof Error ? e.message : "Error cargando el árbol");
    } finally { setTreeLoading(false); }
  }

  // ── Navigation ─────────────────────────────────────────────────────────────

  function openFolder(node: ExplorerNode, bc?: ExplorerNode[]) {
    setCurrentNode(node);
    let nextBc: ExplorerNode[];
    setBreadcrumb(prev => {
      const idx = prev.findIndex(b => b.id === node.id);
      nextBc = idx >= 0 ? prev.slice(0, idx + 1) : [...prev, node];
      return nextBc;
    });
    setPreviewReport(null);
    setSelectedKey(`f-${node.id}`);

    // Sync selected folder to global store
    setTimeout(() => {
      setBreadcrumb(current => {
        const path = current.map(b => b.nombre).join(" / ");
        setFolder({ id: node.id, nombre: node.nombre, path: path || node.nombre });
        return current;
      });
    }, 0);
  }

  function navigateTo(idx: number) {
    if (idx < 0) {
      setCurrentNode(null);
      setBreadcrumb([]);
      setFolder(null);
    } else {
      const node = breadcrumb[idx];
      setCurrentNode(node);
      setBreadcrumb(b => {
        const next = b.slice(0, idx + 1);
        const path = next.map(n => n.nombre).join(" / ");
        setFolder({ id: node.id, nombre: node.nombre, path });
        return next;
      });
    }
    setPreviewReport(null);
  }

  function toggleTree(id: number) {
    setExpandedIds(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  // ── Context menu actions ───────────────────────────────────────────────────

  function openCtx(e: React.MouseEvent, type: "folder" | "report", item: ExplorerNode | ExplorerReport) {
    e.stopPropagation();
    setCtxMenu({ x: e.clientX, y: e.clientY, type, item });
  }

  function handleCtxAction(action: string, item: ExplorerNode | ExplorerReport) {
    if (action === "open")   openFolder(item as ExplorerNode);
    if (action === "preview") { setPreviewReport(item as ExplorerReport); setSelectedKey(`r-${(item as ExplorerReport).id}`); }
    if (action === "edit")    onEditReport?.(item as ExplorerReport);
    if (action === "new-folder") { setModalTarget(item); setModalInput(""); setModal("new-folder"); }
    if (action === "rename" && "nombre" in item) {
      setModalTarget(item);
      setModalInput(item.nombre);
      setModal(ctxMenu?.type === "folder" ? "rename-folder" : "rename-report");
    }
  }

  // ── Grid content (current folder children) ─────────────────────────────────

  const gridFolders  = currentNode ? currentNode.children : tree;
  const gridReports  = currentNode ? currentNode.reports  : [];

  // ── Current items displayed in grid ───────────────────────────────────────

  const contentArea = previewReport && activeConn ? (
    <ReportPreview
      report={previewReport}
      conn={activeConn}
      onBack={() => setPreviewReport(null)}
    />
  ) : (
    <div className="ex-content">
      {/* Breadcrumb */}
      <div className="ex-breadcrumb">
        <span className="ex-bc-item" onClick={() => navigateTo(-1)}>🖥 Servidor</span>
        {breadcrumb.map((b, i) => (
          <>
            <span key={`sep-${i}`} className="ex-bc-sep">›</span>
            <span key={`bc-${b.id}`} className="ex-bc-item" onClick={() => navigateTo(i)}>{b.nombre}</span>
          </>
        ))}
      </div>

      {/* Toolbar */}
      <div className="ex-toolbar">
        <button className="btn btn-ghost btn-sm" onClick={() => { setModalTarget(currentNode ?? null); setModalInput(""); setModal("new-folder"); }}>
          📁 Nueva carpeta
        </button>
        <div className="ex-toolbar-r">
          {activeConn && (
            <button className="btn btn-ghost btn-sm" onClick={() => loadTree(activeConn)}>↺ Actualizar</button>
          )}
        </div>
      </div>

      {/* Grid */}
      {treeLoading ? (
        <div className="ex-state"><div className="ex-spin" /><div className="ex-state-text">Cargando contenido...</div></div>
      ) : treeError ? (
        <div className="ex-error">⚠ {treeError}</div>
      ) : gridFolders.length === 0 && gridReports.length === 0 ? (
        <div className="ex-state">
          <div className="ex-state-icon">📁</div>
          <div className="ex-state-text">Esta carpeta está vacía</div>
          <div className="ex-state-sub">Crea una subcarpeta o agrega reportes desde el builder</div>
        </div>
      ) : (
        <div className="ex-grid">
          {gridFolders.map(f => (
            <div
              key={`f-${f.id}`}
              className={`ex-card${selectedKey === `f-${f.id}` ? " sel" : ""}`}
              onClick={() => { setSelectedKey(`f-${f.id}`); }}
              onDoubleClick={() => openFolder(f)}
              onContextMenu={e => { e.preventDefault(); setSelectedKey(`f-${f.id}`); openCtx(e, "folder", f); }}
            >
              <span className="ex-card-icon">📁</span>
              <span className="ex-card-name">{f.nombre}</span>
              {(f.children.length + f.reports.length) > 0 && (
                <span style={{ fontSize: 10, color: "var(--tx3)" }}>{f.children.length + f.reports.length} elementos</span>
              )}
            </div>
          ))}
          {gridReports.map(r => (
            <div
              key={`r-${r.id}`}
              className={`ex-card${selectedKey === `r-${r.id}` ? " sel" : ""}`}
              onClick={() => setSelectedKey(`r-${r.id}`)}
              onDoubleClick={() => { setPreviewReport(r); setSelectedKey(`r-${r.id}`); }}
              onContextMenu={e => { e.preventDefault(); setSelectedKey(`r-${r.id}`); openCtx(e, "report", r); }}
            >
              <span className="ex-card-icon">📄</span>
              <span className="ex-card-name">{r.nombre}</span>
              {r.descripcion && <span style={{ fontSize: 10, color: "var(--tx3)", textAlign: "center" }}>{r.descripcion.slice(0, 30)}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="ex">

        {/* ── Topbar ── */}
        <header className="ex-top">
          <div className="ex-logo">
            <div className="ex-logo-mark">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
            </div>
            <span className="ex-logo-name">prismar</span>
          </div>

          <div className="ex-server-sel">
            <span className="ex-server-label">Servidor</span>
            <div className={`ex-server-dot${activeConn ? "" : " off"}`} />
            <select
              className="ex-server-select"
              value={activeConn?.id ?? ""}
              onChange={e => handleSelectServer(Number(e.target.value))}
              disabled={connLoading}
            >
              <option value="">— Seleccionar servidor —</option>
              {connections.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.base_url})</option>
              ))}
            </select>
          </div>

          <div className="ex-top-r">
            {activeConn && (
              <span style={{ fontSize: 11, color: "var(--green)", fontWeight: 600 }}>● Conectado</span>
            )}
          </div>
        </header>

        <div className="ex-body">

          {/* ── Tree panel ── */}
          <aside className="ex-tree">
            <div className="ex-tree-head">
              <span className="ex-tree-title">Árbol de navegación</span>
            </div>
            <div className="ex-tree-scroll">
              {!activeConn ? (
                <div style={{ padding: 16, fontSize: 12, color: "var(--tx3)", lineHeight: 1.6 }}>
                  Selecciona un servidor de informes para explorar su contenido.
                </div>
              ) : treeLoading ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 14, fontSize: 12, color: "var(--tx3)" }}>
                  <div className="ex-spin" /> Cargando...
                </div>
              ) : tree.length === 0 ? (
                <div style={{ padding: 14, fontSize: 12, color: "var(--tx3)" }}>Sin carpetas</div>
              ) : (
                tree.map(n => (
                  <TreeNode key={n.id} node={n} depth={0}
                    selectedId={selectedKey} expandedIds={expandedIds}
                    onToggle={toggleTree}
                    onSelect={node => { setSelectedKey(`f-${node.id}`); }}
                    onCtx={openCtx} />
                ))
              )}
            </div>
          </aside>

          {/* ── Content area ── */}
          {!activeConn ? (
            <div className="ex-content">
              <div className="ex-state">
                <div className="ex-state-icon">🔌</div>
                <div className="ex-state-text">Sin servidor seleccionado</div>
                <div className="ex-state-sub">Elige un servidor de informes en el selector superior para explorar su contenido</div>
              </div>
            </div>
          ) : contentArea}

        </div>

        {/* ── Context menu ── */}
        {ctxMenu && (
          <ContextMenu menu={ctxMenu} onAction={handleCtxAction} onClose={() => setCtxMenu(null)} />
        )}

        {/* ── New folder modal ── */}
        {modal === "new-folder" && (
          <Modal
            title="Nueva carpeta"
            onClose={() => setModal(null)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
                <button className="btn btn-primary" disabled={!modalInput.trim() || saving}
                  onClick={async () => {
                    if (!activeConn) return;
                    setSaving(true);
                    try {
                      await fetch(`${activeConn.base_url}/folders`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Authorization": `ApiKey ${activeConn.api_key}`, "X-Tenant": "__default__" },
                        body: JSON.stringify({ nombre: modalInput.trim(), parent_id: (modalTarget as ExplorerNode)?.id ?? null }),
                      });
                      setModal(null);
                      loadTree(activeConn);
                    } finally { setSaving(false); }
                  }}>
                  {saving ? "Creando..." : "Crear"}
                </button>
              </>
            }
          >
            <div className="ex-field">
              <span className="ex-label">Nombre de la carpeta</span>
              <input className="ex-inp" value={modalInput} onChange={e => setModalInput(e.target.value)}
                placeholder="Ej: Reportes de Ventas" autoFocus
                onKeyDown={e => e.key === "Enter" && modalInput.trim()} />
            </div>
          </Modal>
        )}

        {/* ── Rename folder modal ── */}
        {modal === "rename-folder" && modalTarget && (
          <Modal
            title="Renombrar carpeta"
            onClose={() => setModal(null)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
                <button className="btn btn-primary" disabled={!modalInput.trim() || saving}
                  onClick={() => { setModal(null); }}>
                  Guardar
                </button>
              </>
            }
          >
            <div className="ex-field">
              <span className="ex-label">Nuevo nombre</span>
              <input className="ex-inp" value={modalInput} onChange={e => setModalInput(e.target.value)} autoFocus />
            </div>
          </Modal>
        )}

        {/* ── Rename report modal ── */}
        {modal === "rename-report" && modalTarget && (
          <Modal
            title="Renombrar reporte"
            onClose={() => setModal(null)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancelar</button>
                <button className="btn btn-primary" disabled={!modalInput.trim() || saving}
                  onClick={() => { setModal(null); }}>
                  Guardar
                </button>
              </>
            }
          >
            <div className="ex-field">
              <span className="ex-label">Nuevo nombre</span>
              <input className="ex-inp" value={modalInput} onChange={e => setModalInput(e.target.value)} autoFocus />
            </div>
          </Modal>
        )}

      </div>
    </>
  );
}