import { useState, useCallback, useEffect } from "react";
import ReportCanvas, { CanvasBody } from "./canvas";
import { useReportStore, serverFetch, ActiveConnection } from "../../shared/context/reportContext";
import { GetReportServerConnectionsApi, GetReportServerConnectionByIDApi, ReportServerConnectionResponse } from "./api";

// ── Types ─────────────────────────────────────────────────────────────────────

interface EDRStyle {
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: "left" | "center" | "right";
}
interface EDRDataSource {
  id:            string;
  name:          string;
  type:          string;   // "mock" | "postgres"
  host?:         string;
  port?:         number;
  username?:     string;
  password?:     string;
  databaseName?: string;
  sslMode?:      string;
  description?:  string;
}
interface EDRParameter  { id: string; name: string; type: string; label: string; required: boolean; default: string; source?: "auto" | "manual"; }
interface EDRDataSet    { id: string; name: string; dataSource: string; commandType: string; commandText: string; parameters: EDRParameter[]; }
interface EDRBlockParagraph { id: string; type: "paragraph"; text: string; style: EDRStyle; }
interface EDRBlockImage     { id: string; type: "image";     src: string; width: number; height: number; }
interface EDRBlockTable     { id: string; type: "table";     dataSet: string; columns: string[]; }
type EDRBlock = EDRBlockParagraph | EDRBlockImage | EDRBlockTable;
interface EDRReport { title: string; dataSources: EDRDataSource[]; dataSets: EDRDataSet[]; body: EDRBlock[]; canvas?: CanvasBody; }

// ── Helpers ───────────────────────────────────────────────────────────────────

const uid = () => "_" + Math.random().toString(36).slice(2, 9);

const blank = (): EDRReport => ({
  title: "Nuevo Reporte",
  dataSources: [],
  dataSets: [],
  body: [],
  canvas: { type: "canvas", width: 800, height: 1100, elements: [] },
});

const toExport = (r: EDRReport) => ({
  title: r.title,
  dataSources: r.dataSources.map(({ id: _id, ...rest }) => rest),
  dataSets: r.dataSets.map(({ id: _id, ...rest }) => ({
    ...rest,
    parameters: rest.parameters.map(({ id: _id2, ...p }) => p),
  })),
  header: { images: [] },
  body: r.body.map(({ id: _id, ...rest }) => rest),
  canvas: r.canvas,
});

// ── CSS ───────────────────────────────────────────────────────────────────────

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  :root {
    --blue:   #2563eb; --blue-h:#1d4ed8; --blue-s:#eff6ff; --blue-b:#bfdbfe;
    --bg:     #f0f4f8;
    --sur:    #ffffff;
    --sur2:   #f8fafc;
    --sur3:   #f1f5f9;
    --bdr:    #e2e8f0;
    --bdr2:   #cbd5e1;
    --tx:     #0f172a;
    --tx2:    #475569;
    --tx3:    #94a3b8;
    --green:  #10b981; --green-s:#f0fdf4; --green-b:#bbf7d0;
    --red:    #ef4444; --red-s:#fef2f2;   --red-b:#fecaca;
    --amber:  #d97706; --amber-s:#fffbeb; --amber-b:#fde68a;
    --purple: #7c3aed; --purple-s:#f5f3ff; --purple-b:#ddd6fe;
    --sh:     0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --sh2:    0 4px 16px rgba(0,0,0,.08);
    --r:      9px;
    --font:   'Plus Jakarta Sans', system-ui, sans-serif;
  }

  *, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }

  .ed { font-family:var(--font); background:var(--bg); color:var(--tx); height:100vh; display:grid; grid-template-rows:52px 36px 1fr; overflow:hidden; }

  /* topbar */
  .top { display:flex; align-items:center; gap:10px; padding:0 20px; background:var(--sur); border-bottom:1px solid var(--bdr); box-shadow:var(--sh); z-index:20; }
  .top-logo { display:flex; align-items:center; gap:8px; }
  .top-mark  { width:26px; height:26px; border-radius:7px; background:var(--blue); display:flex; align-items:center; justify-content:center; color:#fff; flex-shrink:0; }
  .top-name  { font-size:13px; font-weight:700; }
  .top-pill  { font-size:11px; font-weight:600; color:var(--blue); background:var(--blue-s); border:1px solid var(--blue-b); padding:2px 8px; border-radius:20px; }
  .top-right { margin-left:auto; display:flex; gap:8px; align-items:center; }

  /* layout */
  .layout { display:grid; grid-template-columns:240px 1fr 360px; height:calc(100vh - 88px); overflow:hidden; }

  /* nav */
  .nav { background:var(--sur); border-right:1px solid var(--bdr); display:flex; flex-direction:column; overflow:hidden; }
  .nav-section { padding:8px; }
  .nav-label  { font-size:10px; font-weight:700; color:var(--tx3); text-transform:uppercase; letter-spacing:.07em; padding:8px 8px 4px; }
  .nav-item   { display:flex; align-items:center; gap:8px; padding:7px 10px; border-radius:7px; cursor:pointer; transition:background .12s; font-size:13px; font-weight:500; color:var(--tx2); border:none; background:none; width:100%; text-align:left; }
  .nav-item:hover { background:var(--sur3); color:var(--tx); }
  .nav-item.active { background:var(--blue-s); color:var(--blue); }
  .nav-icon   { width:16px; height:16px; flex-shrink:0; }
  .nav-divider { height:1px; background:var(--bdr); margin:4px 8px; }
  .nav-title-wrap { display:flex; align-items:center; padding:12px 12px 4px; gap:6px; }
  .nav-section-title { font-size:11px; font-weight:700; color:var(--tx); flex:1; }

  /* workspace */
  .workspace { display:flex; flex-direction:column; overflow:hidden; }
  .ws-content { flex:1; overflow-y:auto; padding:24px; display:flex; flex-direction:column; gap:0; }

  /* tabs */
  .tabs { display:flex; border-bottom:1px solid var(--bdr); background:var(--sur); padding:0 24px; }
  .tab  { padding:12px 16px; font-size:13px; font-weight:600; color:var(--tx2); cursor:pointer; border-bottom:2px solid transparent; transition:color .15s, border-color .15s; white-space:nowrap; }
  .tab:hover  { color:var(--tx); }
  .tab.active { color:var(--blue); border-bottom-color:var(--blue); }

  /* section */
  .section { background:var(--sur); border-radius:var(--r); border:1px solid var(--bdr); box-shadow:var(--sh); overflow:hidden; }
  .section + .section { margin-top:16px; }
  .section-head { display:flex; align-items:center; gap:10px; padding:14px 18px; border-bottom:1px solid var(--bdr); }
  .section-title { font-size:13px; font-weight:700; color:var(--tx); }
  .section-count { font-size:11px; font-weight:600; color:var(--tx3); background:var(--sur3); padding:2px 7px; border-radius:20px; }
  .section-body  { padding:16px 18px; }

  /* list */
  .list { display:flex; flex-direction:column; gap:2px; }

  .list-row {
    display:flex; align-items:center; gap:10px;
    padding:10px 12px; border-radius:7px;
    cursor:pointer; transition:background .12s;
    border:1px solid transparent;
    position:relative;
  }
  .list-row:hover   { background:var(--sur2); border-color:var(--bdr); }
  .list-row.selected { background:var(--blue-s); border-color:var(--blue-b); }
  .list-row.selected .list-name { color:var(--blue); }

  .list-dot  { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
  .list-name { font-size:13px; font-weight:600; color:var(--tx); flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .list-sub  { font-size:11px; color:var(--tx3); }
  .list-actions { display:flex; gap:2px; opacity:0; transition:opacity .12s; }
  .list-row:hover .list-actions { opacity:1; }
  .list-row.selected .list-actions { opacity:1; }

  .list-badge { font-size:10px; font-weight:700; padding:2px 7px; border-radius:20px; text-transform:uppercase; letter-spacing:.04em; flex-shrink:0; }
  .lb-p  { background:var(--green-s);  color:var(--green);  border:1px solid var(--green-b);  }
  .lb-t  { background:var(--blue-s);   color:var(--blue);   border:1px solid var(--blue-b);   }
  .lb-i  { background:var(--amber-s);  color:var(--amber);  border:1px solid var(--amber-b);  }
  .lb-ds { background:var(--purple-s); color:var(--purple); border:1px solid var(--purple-b); }
  .lb-src { background:var(--sur3); color:var(--tx2); border:1px solid var(--bdr2); }

  /* add row button */
  .add-row { display:flex; align-items:center; gap:8px; padding:9px 12px; border-radius:7px; border:1.5px dashed var(--bdr2); color:var(--tx3); font-size:12px; font-weight:600; cursor:pointer; transition:border-color .15s,color .15s,background .15s; background:none; width:100%; margin-top:6px; }
  .add-row:hover { border-color:var(--blue); color:var(--blue); background:var(--blue-s); }

  /* empty */
  .empty { display:flex; flex-direction:column; align-items:center; gap:6px; padding:28px 16px; color:var(--tx3); font-size:12px; text-align:center; }
  .empty-icon { font-size:24px; opacity:.4; }

  /* edit panel */
  .panel { background:var(--sur); border-left:1px solid var(--bdr); display:flex; flex-direction:column; overflow:hidden; }
  .panel-head { padding:16px 18px; border-bottom:1px solid var(--bdr); background:var(--sur2); flex-shrink:0; }
  .panel-title { font-size:13px; font-weight:700; color:var(--tx); }
  .panel-sub   { font-size:11px; color:var(--tx3); margin-top:2px; }
  .panel-body  { flex:1; overflow-y:auto; padding:18px; display:flex; flex-direction:column; gap:14px; }
  .panel-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; color:var(--tx3); padding:40px 24px; text-align:center; }
  .panel-empty-icon { font-size:32px; opacity:.25; }
  .panel-empty-text { font-size:12px; line-height:1.5; }
  .panel-footer { padding:14px 18px; border-top:1px solid var(--bdr); display:flex; gap:8px; justify-content:flex-end; background:var(--sur2); }

  /* json panel */
  .json-panel { display:flex; flex-direction:column; overflow:hidden; }
  .json-head  { display:flex; align-items:center; justify-content:space-between; padding:12px 18px; border-bottom:1px solid var(--bdr); background:var(--sur2); flex-shrink:0; }
  .json-title { font-size:11px; font-weight:700; color:var(--tx2); text-transform:uppercase; letter-spacing:.06em; }
  .json-body  { flex:1; overflow:auto; padding:14px; }
  .json-code  { font-family:'Courier New',monospace; font-size:11px; line-height:1.65; color:var(--tx); white-space:pre; background:var(--sur2); border:1px solid var(--bdr); border-radius:6px; padding:12px; overflow:auto; }

  /* form */
  .f  { display:flex; flex-direction:column; gap:5px; }
  .fl { font-size:11px; font-weight:600; color:var(--tx2); letter-spacing:.04em; }
  .fi { height:32px; padding:0 10px; width:100%; background:var(--sur2); border:1px solid var(--bdr); border-radius:6px; font-family:var(--font); font-size:13px; color:var(--tx); outline:none; transition:border-color .15s, box-shadow .15s; }
  .fi:focus { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-s); }
  .fi::placeholder { color:var(--tx3); }
  .fi-ta { height:auto; min-height:72px; padding:8px 10px; resize:vertical; line-height:1.55; }
  .fi-sel { appearance:none; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 10px center; padding-right:30px; cursor:pointer; }
  .fg  { display:grid; gap:10px; }
  .fg2 { grid-template-columns:1fr 1fr; }
  .fg3 { grid-template-columns:1fr 1fr 1fr; }

  /* style toggles */
  .style-row { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .stog { display:flex; align-items:center; justify-content:center; width:30px; height:30px; border-radius:6px; border:1px solid var(--bdr); background:var(--sur2); cursor:pointer; font-size:12px; font-weight:700; color:var(--tx2); user-select:none; transition:background .12s,border-color .12s,color .12s; }
  .stog.on { background:var(--blue-s); border-color:var(--blue-b); color:var(--blue); }

  /* columns */
  .col-tags { display:flex; flex-wrap:wrap; gap:5px; min-height:30px; }
  .col-tag  { display:flex; align-items:center; gap:4px; background:var(--blue-s); border:1px solid var(--blue-b); border-radius:5px; padding:3px 8px; font-size:12px; color:var(--blue); font-weight:500; }
  .col-rm   { background:none; border:none; cursor:pointer; color:var(--blue); font-size:14px; opacity:.5; padding:0; line-height:1; }
  .col-rm:hover { opacity:1; }

  /* params table */
  .ptable { display:flex; flex-direction:column; gap:4px; }
  .pthead { display:grid; grid-template-columns:1fr 80px 1fr 50px 1fr 28px; gap:6px; padding:0 8px 4px; }
  .pth    { font-size:10px; font-weight:700; color:var(--tx3); text-transform:uppercase; letter-spacing:.05em; }
  .prow   { display:grid; grid-template-columns:1fr 80px 1fr 50px 1fr 28px; gap:6px; align-items:center; padding:6px 8px; background:var(--sur2); border:1px solid var(--bdr); border-radius:6px; }
  .fi-sm  { height:28px; font-size:12px; }
  .chk    { display:flex; align-items:center; justify-content:center; }
  .chk input { width:14px; height:14px; accent-color:var(--blue); cursor:pointer; }

  /* order buttons */
  .order-btns { display:flex; gap:2px; }

  /* buttons */
  .btn { display:inline-flex; align-items:center; gap:5px; padding:0 12px; height:30px; border-radius:6px; font-family:var(--font); font-size:12px; font-weight:600; cursor:pointer; border:none; white-space:nowrap; transition:background .15s,transform .1s; }
  .btn:active:not(:disabled) { transform:scale(.97); }
  .btn:disabled { opacity:.4; cursor:not-allowed; }
  .btn-primary { background:var(--blue); color:#fff; box-shadow:0 1px 3px rgba(37,99,235,.3); }
  .btn-primary:hover { background:var(--blue-h); }
  .btn-ghost  { background:transparent; color:var(--tx2); border:1px solid var(--bdr); }
  .btn-ghost:hover { background:var(--sur2); color:var(--tx); }
  .btn-danger { background:var(--red-s); color:var(--red); border:1px solid var(--red-b); }
  .btn-danger:hover { background:var(--red-b); }
  .btn-icon   { width:28px; height:28px; padding:0; display:inline-flex; align-items:center; justify-content:center; border-radius:6px; }
  .btn-icon-sm { width:24px; height:24px; }
  .btn-green  { background:var(--green); color:#fff; }
  .btn-green:hover { background:#0d9e72; }

  /* context + save */
  .ed-ctx-bar  { display:flex; align-items:center; gap:8px; padding:0 16px; height:36px; background:var(--sur2); border-bottom:2px solid var(--bdr); font-size:12px; flex-shrink:0; }
  .ed-ctx-conn { display:flex; align-items:center; gap:5px; font-weight:600; color:var(--tx2); }
  .ed-ctx-dot  { width:7px; height:7px; border-radius:50%; background:var(--green); flex-shrink:0; }
  .ed-ctx-dot.off { background:var(--red); }
  .ed-ctx-sep  { color:var(--tx3); margin:0 2px; }
  .ed-ctx-path { color:var(--blue); font-weight:600; }
  .ed-ctx-warn { color:var(--amber); font-weight:500; }
  .ed-save-btn { background:var(--blue); color:#fff; height:30px; padding:0 14px; font-size:12px; font-weight:600; border-radius:6px; cursor:pointer; border:none; display:flex; align-items:center; gap:5px; transition:background .15s; }
  .ed-save-btn:hover:not(:disabled) { background:#1d4ed8; }
  .ed-save-btn:disabled { opacity:.4; cursor:not-allowed; }
  .ed-save-ok  { font-size:11px; font-weight:600; color:var(--green); }
  .ed-save-err { font-size:11px; font-weight:600; color:var(--red); }
  .btn-lg     { height:36px; padding:0 18px; font-size:13px; }

  /* badge inside panel */
  .active-badge { display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:20px; font-size:11px; font-weight:600; }
  .active-badge.edit { background:var(--blue-s); color:var(--blue); border:1px solid var(--blue-b); }

  /* divider */
  .divider { height:1px; background:var(--bdr); }

  /* dataset test panel */
  .ds-test-btn { display:flex; align-items:center; gap:5px; height:28px; padding:0 11px; background:var(--purple-s,#f5f3ff); color:var(--purple,#7c3aed); border:1px solid var(--purple-b,#ddd6fe); border-radius:6px; font-family:var(--font); font-size:12px; font-weight:600; cursor:pointer; transition:background .12s; }
  .ds-test-btn:hover:not(:disabled) { background:var(--purple-b,#ddd6fe); }
  .ds-test-btn:disabled { opacity:.4; cursor:not-allowed; }
  .ds-test-wrap { border:1px solid var(--bdr); border-radius:7px; overflow:hidden; background:var(--sur2); }
  .ds-test-head { display:flex; align-items:center; justify-content:space-between; padding:7px 10px; background:var(--sur3); border-bottom:1px solid var(--bdr); font-size:11px; font-weight:600; color:var(--tx2); }
  .ds-test-err  { padding:10px 12px; font-size:12px; color:var(--red); background:var(--red-s); }
  .ds-test-scroll { overflow-x:auto; max-height:260px; }
  .ds-test-table { border-collapse:collapse; font-size:11px; min-width:100%; }
  .ds-test-table th { padding:5px 10px; background:var(--tx); color:#fff; text-align:left; white-space:nowrap; position:sticky; top:0; }
  .ds-test-table td { padding:4px 10px; border-bottom:1px solid var(--bdr); white-space:nowrap; color:var(--tx2); }
  .ds-test-table tr:nth-child(even) td { background:var(--sur3); }
  .ds-test-empty { padding:14px; text-align:center; font-size:12px; color:var(--tx3); }

  /* reorder strip */
  .reorder { display:flex; gap:2px; }
`;

// ── Tiny icon set ─────────────────────────────────────────────────────────────

const Svg = ({ d, size = 13 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const IPlus    = () => <Svg d="M12 5v14M5 12h14" />;
const ITrash   = () => <Svg d="M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2" />;
const IUp      = () => <Svg d="M18 15l-6-6-6 6" />;
const IDown    = () => <Svg d="M6 9l6 6 6-6" />;
const ICopy    = () => <Svg d="M8 16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2M10 20h8a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z" />;
const IEdit    = () => <Svg d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />;
const ICheck   = () => <Svg d="M20 6L9 17l-5-5" />;

// ── Field wrapper ─────────────────────────────────────────────────────────────

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="f"><span className="fl">{label}</span>{children}</div>;
}

function Inp({ value, onChange, placeholder, className = "" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; className?: string;
}) {
  return <input className={`fi ${className}`} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />;
}

function Sel({ value, onChange, options }: {
  value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select className="fi fi-sel" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

// ── Style editor ──────────────────────────────────────────────────────────────

function StyleEditor({ style = {}, onChange }: { style?: EDRStyle; onChange: (s: EDRStyle) => void }) {
  const tog = (k: "bold" | "italic" | "underline") => onChange({ ...style, [k]: !style[k] });
  return (
    <div className="style-row">
      {(["bold", "italic", "underline"] as const).map(k => (
        <div key={k} className={`stog${style[k] ? " on" : ""}`} onClick={() => tog(k)} title={k}>
          {k === "bold" ? <b>B</b> : k === "italic" ? <em>I</em> : <u>U</u>}
        </div>
      ))}
      <select className="fi fi-sel" style={{ height: 30, width: 130 }} value={style.align ?? ""}
        onChange={e => onChange({ ...style, align: (e.target.value as EDRStyle["align"]) || undefined })}>
        <option value="">Alineación</option>
        <option value="left">← Izquierda</option>
        <option value="center">↔ Centro</option>
        <option value="right">→ Derecha</option>
      </select>
      <input type="number" className="fi" style={{ width: 64, height: 30 }} placeholder="px" min={8} max={72}
        value={style.fontSize ?? ""}
        onChange={e => onChange({ ...style, fontSize: e.target.value ? +e.target.value : undefined })} />
    </div>
  );
}

// ── Column editor ─────────────────────────────────────────────────────────────

function ColEditor({ cols, onChange }: { cols: string[]; onChange: (c: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !cols.includes(v)) { onChange([...cols, v]); setDraft(""); }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="col-tags">
        {cols.length === 0 && <span style={{ fontSize: 12, color: "var(--tx3)" }}>Sin columnas aún</span>}
        {cols.map((c, i) => (
          <span key={i} className="col-tag">{c}
            <button className="col-rm" onClick={() => onChange(cols.filter((_, j) => j !== i))}>×</button>
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input className="fi" style={{ flex: 1 }} value={draft} placeholder="Nombre de columna + Enter"
          onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === "Enter" && add()} />
        <button className="btn btn-ghost" style={{ height: 32, width: 32, padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={add}><IPlus /></button>
      </div>
    </div>
  );
}

// ── Parameter editor ──────────────────────────────────────────────────────────

function ParamEditor({ params, onChange }: { params: EDRParameter[]; onChange: (p: EDRParameter[]) => void }) {
  const upd = (i: number, f: Partial<EDRParameter>) =>
    onChange(params.map((p, j) => j === i ? { ...p, ...f } : p));
  const del = (i: number) => onChange(params.filter((_, j) => j !== i));
  const add = () => onChange([...params, { id: uid(), name: "", type: "string", label: "", required: false, default: "" }]);

  return (
    <div className="ptable">
      {params.length > 0 && (
        <div className="pthead">
          {["Nombre", "Tipo", "Label", "Req.", "Default", ""].map(h => <span key={h} className="pth">{h}</span>)}
        </div>
      )}
      {params.map((p, i) => (
        <div key={p.id} className="prow">
          <div style={{ display:"flex", alignItems:"center", gap:4 }}>
            <input className="fi fi-sm" style={{ flex:1 }} value={p.name} placeholder="name"
              onChange={e => upd(i, { name: e.target.value, source: "manual" })} />
            {p.source === "auto" && (
              <span style={{ fontSize:9, fontWeight:700, color:"var(--blue)", background:"var(--blue-s)",
                border:"1px solid var(--blue-b)", borderRadius:3, padding:"1px 4px", flexShrink:0 }}>auto</span>
            )}
          </div>
          <select className="fi fi-sel fi-sm" value={p.type} onChange={e => upd(i, { type: e.target.value })}>
            {["string", "number", "date", "boolean"].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="fi fi-sm" value={p.label} placeholder="label" onChange={e => upd(i, { label: e.target.value })} />
          <div className="chk"><input type="checkbox" checked={p.required} onChange={e => upd(i, { required: e.target.checked })} /></div>
          <input className="fi fi-sm" value={p.default} placeholder="default" onChange={e => upd(i, { default: e.target.value })} />
          <button className="btn btn-danger btn-icon btn-icon-sm" onClick={() => del(i)}><ITrash /></button>
        </div>
      ))}
      <button className="add-row" onClick={add}><IPlus /> Agregar parámetro</button>
    </div>
  );
}

// ── Edit panels ───────────────────────────────────────────────────────────────

function SourcePanel({ item, sources, onChange, onClose }: {
  item: EDRDataSource;
  sources: EDRDataSource[];
  onChange: (d: EDRDataSource) => void;
  onClose: () => void;
}) {
  const { connection } = useReportStore();
  const [draft, setDraft] = useState<EDRDataSource>({
    host: "", port: 5432, username: "", password: "",
    databaseName: "",
    sslMode: "disable", description: "",
    ...item,
  });
  const isNew = !sources.find(s => s.id === item.id);
  const isPg  = draft.type === "postgres";

  // ── connection test ───────────────────────────────────────────────────────
  type TestStatus = "idle" | "testing" | "ok" | "error";
  const [testStatus, setTestStatus] = useState<TestStatus>("idle");
  const [testMsg,    setTestMsg]    = useState("");

  async function testConnection() {
    if (!draft.host?.trim())         { setTestStatus("error"); setTestMsg("El host es requerido"); return; }
    if (!draft.databaseName?.trim()) { setTestStatus("error"); setTestMsg("La base de datos es requerida"); return; }
    if (!connection)                 { setTestStatus("error"); setTestMsg("Conéctate a un servidor de informes primero"); return; }
    setTestStatus("testing"); setTestMsg("");
    try {
      const res = await serverFetch(connection, "/datasets/run", {
        method: "POST",
        body: JSON.stringify({
          dataSourceName: draft.name,
          host: draft.host ?? "", port: draft.port ?? 5432,
          username: draft.username ?? "", password: draft.password ?? "",
          databaseName: draft.databaseName ?? "", sslMode: draft.sslMode ?? "disable",
          commandType: "query",
          commandText: "SELECT current_database() AS db, current_user AS usr",
          params: {}, paramDefs: [],
        }),
      });
      const data = await res.json();
      if (data.error) { setTestStatus("error"); setTestMsg(data.error); }
      else { setTestStatus("ok"); setTestMsg(`Conectado a "${data.rows?.[0]?.[0] ?? draft.databaseName}" en ${draft.host}`); }
    } catch (e: unknown) {
      setTestStatus("error");
      setTestMsg(e instanceof Error ? e.message : "Error de conexión");
    }
  }

  return (
    <>
      <div className="panel-head">
        <span className="active-badge edit"><IEdit /> {isNew ? "Nuevo DataSource" : "Editar DataSource"}</span>
        <div className="panel-title" style={{ marginTop: 6 }}>{draft.name || "Sin nombre"}</div>
        {draft.description && <div className="panel-sub">{draft.description}</div>}
      </div>

      <div className="panel-body">

        {/* ── Identificación ── */}
        <div className="fg fg2">
          <F label="Nombre *">
            <Inp value={draft.name} onChange={v => setDraft(d => ({ ...d, name: v }))} placeholder="ventas_prod" />
          </F>
          <F label="Tipo">
            <Sel value={draft.type} onChange={v => setDraft(d => ({ ...d, type: v }))}
              options={[{ value: "mock", label: "Mock (simulado)" }, { value: "postgres", label: "PostgreSQL" }]} />
          </F>
        </div>

        <F label="Descripción">
          <Inp value={draft.description ?? ""} onChange={v => setDraft(d => ({ ...d, description: v }))} placeholder="Descripción opcional" />
        </F>

        {/* ── Postgres fields ── */}
        {isPg && (
          <>
            <div className="divider" />

            <div className="fg fg2">
              <F label="Host *">
                <Inp value={draft.host ?? ""} onChange={v => setDraft(d => ({ ...d, host: v }))} placeholder="localhost" />
              </F>
              <F label="Puerto">
                <input type="number" className="fi" value={draft.port ?? 5432}
                  onChange={e => setDraft(d => ({ ...d, port: +e.target.value }))} />
              </F>
            </div>

            <div className="fg fg2">
              <F label="Usuario *">
                <Inp value={draft.username ?? ""} onChange={v => setDraft(d => ({ ...d, username: v }))} placeholder="postgres" />
              </F>
              <F label="Contraseña">
                <input type="password" className="fi" value={draft.password ?? ""}
                  onChange={e => setDraft(d => ({ ...d, password: e.target.value }))}
                  placeholder="••••••••" />
              </F>
            </div>

            <F label="Base de datos *">
              <Inp value={draft.databaseName ?? ""} onChange={v => setDraft(d => ({ ...d, databaseName: v }))} placeholder="mi_base_de_datos" />
            </F>

            <div className="fg fg2">
              <F label="SSL Mode">
                <Sel value={draft.sslMode ?? "disable"} onChange={v => setDraft(d => ({ ...d, sslMode: v }))}
                  options={[
                    { value: "disable",     label: "Disable (local/dev)" },
                    { value: "require",     label: "Require" },
                    { value: "verify-full", label: "Verify Full (prod)" },
                  ]} />
              </F>
            </div>

            {/* ── Test connection ── */}
            <div className="divider" />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <button
                onClick={testConnection}
                disabled={testStatus === "testing"}
                style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 6,
                  height: 28, padding: "0 12px", borderRadius: 6,
                  background: "var(--sur2)", border: "1px solid var(--bdr2)",
                  fontSize: 12, fontWeight: 600, color: "var(--tx2)", cursor: "pointer" }}>
                {testStatus === "testing"
                  ? <><div style={{ width: 11, height: 11, border: "2px solid var(--bdr2)", borderTopColor: "var(--blue)", borderRadius: "50%", animation: "spin .65s linear infinite" }} /> Probando...</>
                  : <>🔌 Probar conexión</>
                }
              </button>

              {testStatus === "ok" && (
                <div style={{ padding: "7px 10px", background: "var(--green-s)", border: "1px solid var(--green-b)", borderRadius: 6, fontSize: 12, color: "var(--green)", fontWeight: 500 }}>
                  ✓ {testMsg}
                </div>
              )}
              {testStatus === "error" && (
                <div style={{ padding: "7px 10px", background: "var(--red-s)", border: "1px solid var(--red-b)", borderRadius: 6, fontSize: 12, color: "var(--red)" }}>
                  ✗ {testMsg}
                </div>
              )}

              <span style={{ fontSize: 11, color: "var(--tx3)", lineHeight: 1.4 }}>
                Ejecuta SELECT current_database() contra la base de datos con las credenciales definidas arriba.
              </span>
            </div>
          </>
        )}

      </div>

      <div className="panel-footer">
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={() => { onChange(draft); onClose(); }}><ICheck /> Guardar</button>
      </div>
    </>
  );
}

// ── DataSetTestPanel ─────────────────────────────────────────────────────────
// Inline test panel inside the DataSet editor panel.
// Calls POST /datasets/run and renders results as a simple table.

function DataSetTestPanel({ dataSource, commandType, commandText, parameters }: {
  dataSource: EDRDataSource;
  commandType: string;
  commandText: string;
  parameters: EDRParameter[];
}) {
  const { connection } = useReportStore();
  const conn = connection;
  const url  = conn?.base_url ?? "";
  const key  = conn?.api_key  ?? "";

  const [running, setRunning] = useState(false);
  const [result,  setResult]  = useState<{ columns: string[]; rows: string[][]; count: number } | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const [params,  setParams]  = useState<Record<string,string>>(() => {
    const init: Record<string,string> = {};
    parameters.forEach(p => { init[p.name] = p.default || ""; });
    return init;
  });

  async function run() {
    if (!commandText.trim() && commandType !== "mock") {
      setError("commandText es requerido"); return;
    }
    setRunning(true); setError(null); setResult(null);
    const headers = {
      "Content-Type":  "application/json",
      "Authorization": `ApiKey ${key}`,
      "X-Tenant":      "__test__",
    };
    const body = {
      dataSourceName: dataSource.name,
      host:           dataSource.host        ?? "",
      port:           dataSource.port        ?? 5432,
      username:       dataSource.username    ?? "",
      password:       dataSource.password    ?? "",
      databaseName:   dataSource.databaseName ?? "",
      sslMode:        dataSource.sslMode     ?? "disable",
      commandType,
      commandText,
      params,
      paramDefs: parameters.map(p => ({
        name: p.name, type: p.type, required: p.required, default: p.default ?? "",
      })),
    };
    try {
      // Step 1: run dataset to get data rows
      const res  = await fetch(`${url.replace(/\/$/, "")}/datasets/run`, { method:"POST", headers, body:JSON.stringify(body) });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }

      let columns: string[] = data.columns ?? [];
      let rows: string[][]  = data.rows    ?? [];

      // Step 2: if columns not returned by backend, get them via introspect
      if (columns.length === 0 && commandType !== "mock") {
        try {
          const ir = await fetch(`${url.replace(/\/$/, "")}/datasets/introspect`, {
            method: "POST", headers,
            body: JSON.stringify({
              dataSource: { host:body.host, port:body.port, username:body.username, password:body.password, databaseName:body.databaseName, sslMode:body.sslMode },
              commandType, commandText,
            }),
          });
          const id = await ir.json();
          // introspect returns parameter names — not column names.
          // For stored_procedure returning JSONB, run a SELECT to get column names from first row
          // by checking if rows[0] looks like field names (not data values)
        } catch { /* ignore introspect errors */ }
      }

      // Final normalization: if backend returned columns use them,
      // otherwise check if rows[0] are identifiers (field names)
      if (columns.length === 0 && rows.length > 0) {
        const first = rows[0];
        const looksLikeNames = first.every(v =>
          v !== "" && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(v)
        );
        if (looksLikeNames) {
          columns = first;
          rows    = rows.slice(1);
        }
      }

      setResult({ ...data, columns, rows, count: rows.length });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error de conexión");
    } finally { setRunning(false); }
  }

  // derive column names: use result.columns if set, else index from first row
  const cols = result?.columns?.length
    ? result.columns
    : result?.rows?.[0]?.map((_: string, i: number) => `col_${i + 1}`) ?? [];

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {/* param inputs — only shown when parameters are declared */}
      {parameters.length > 0 && (
        <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
          <span style={{ fontSize:10, fontWeight:700, color:"var(--tx3)", textTransform:"uppercase", letterSpacing:".05em" }}>Parámetros de prueba</span>
          {parameters.map(p => (
            <div key={p.name} style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:11, color:"var(--tx2)", fontWeight:600, minWidth:80, flexShrink:0 }}>{p.label || p.name}</span>
              <input
                className="fi" style={{ flex:1, height:28, fontSize:12 }}
                value={params[p.name] ?? ""}
                placeholder={p.default || p.type}
                onChange={e => setParams(prev => ({ ...prev, [p.name]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      )}

      <button className="ds-test-btn" onClick={run} disabled={running}>
        {running
          ? <><div style={{ width:11, height:11, border:"2px solid var(--purple-b,#ddd6fe)", borderTopColor:"var(--purple,#7c3aed)", borderRadius:"50%", animation:"spin .65s linear infinite" }} /> Ejecutando...</>
          : <>▶ Probar Dataset</>
        }
      </button>

      {error && (
        <div className="ds-test-wrap"><div className="ds-test-err">✗ {error}</div></div>
      )}

      {result && !error && (
        <div className="ds-test-wrap">
          <div className="ds-test-head">
            <span>Resultado</span>
            <span>{result.count} {result.count === 1 ? "fila" : "filas"}</span>
          </div>
          {result.rows.length === 0
            ? <div className="ds-test-empty">Sin resultados</div>
            : <div className="ds-test-scroll">
                <table className="ds-test-table">
                  <thead><tr>{cols.map((c: string, i: number) => <th key={i}>{c}</th>)}</tr></thead>
                  <tbody>
                    {result.rows.map((row: string[], ri: number) => (
                      <tr key={ri}>{row.map((cell: string, ci: number) => <td key={ci}>{cell ?? ""}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
          }
        </div>
      )}
    </div>
  );
}

function DataSetPanel({ item, sources, onChange, onClose }: {
  item: EDRDataSet;
  sources: EDRDataSource[];
  onChange: (d: EDRDataSet) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => ({
    ...item,
    dataSource: item.dataSource || sources[0]?.name || "",
  }));

  const { connection } = useReportStore();

  // ── Parameter introspection ─────────────────────────────────────────────────
  const [introspecting, setIntrospecting] = useState(false);
  const [introspectErr, setIntrospectErr] = useState<string | null>(null);

  async function detectParams() {
    if (!connection) { setIntrospectErr("Conéctate a un servidor de informes primero"); return; }
    if (!draft.commandText.trim()) { setIntrospectErr("Escribe el CommandText primero"); return; }
    if (draft.commandType === "mock") { setIntrospectErr("La detección no aplica para tipo Mock"); return; }
    const src = sources.find(s => s.name === draft.dataSource);
    setIntrospecting(true); setIntrospectErr(null);
    try {
      const res = await serverFetch(connection, "/datasets/introspect", {
        method: "POST",
        body: JSON.stringify({
          dataSource: { host: src?.host ?? "", port: src?.port ?? 5432, username: src?.username ?? "", password: src?.password ?? "", databaseName: src?.databaseName ?? "", sslMode: src?.sslMode ?? "disable" },
          commandType: draft.commandType,
          commandText: draft.commandText,
        }),
      });
      const data = await res.json();
      if (data.error) { setIntrospectErr(data.error); return; }
      const detected: EDRParameter[] = (data.parameters ?? []).map((p: any) => ({
        id: uid(), name: p.name, type: p.type ?? "string", label: p.name,
        required: p.required ?? false, default: p.default ?? "", source: "auto" as const,
      }));
      setDraft(d => {
        const manual = d.parameters.filter(p => p.source !== "auto");
        const autoNames = new Set(detected.map(p => p.name));
        return { ...d, parameters: [...manual.filter(p => !autoNames.has(p.name)), ...detected] };
      });
    } catch (e: unknown) {
      setIntrospectErr(e instanceof Error ? e.message : "Error al detectar parámetros");
    } finally { setIntrospecting(false); }
  }

  // DataSources come entirely from the .edr — no backend lookup needed.
  const allSourceOptions = sources.map(s => ({
    value: s.name,
    label: s.type === "postgres"
      ? `${s.name} — ${s.host ?? ""}${s.databaseName ? "/" + s.databaseName : ""}`
      : `${s.name} (mock)`,
  }));

  return (
    <>
      <div className="panel-head">
        <span className="active-badge edit"><IEdit /> Editar DataSet</span>
        <div className="panel-title" style={{ marginTop: 6 }}>{draft.name || "Sin nombre"}</div>
        <div className="panel-sub">{draft.commandType} · {draft.commandText || "sin comando"}</div>
      </div>
      <div className="panel-body">
        <F label="Nombre"><Inp value={draft.name} onChange={v => setDraft(d => ({ ...d, name: v }))} placeholder="ds_clientes" /></F>
        <div className="fg fg2">
          <F label="DataSource">
            {sources.length === 0
              ? <div style={{ padding: "8px 10px", background: "var(--red-s)", border: "1px solid var(--red-b)", borderRadius: 6, fontSize: 12, color: "var(--red)" }}>
                  ⚠ Debes crear al menos un DataSource primero
                </div>
              : <Sel value={draft.dataSource} onChange={v => setDraft(d => ({ ...d, dataSource: v }))}
                  options={allSourceOptions.length ? allSourceOptions : [{ value: "", label: "— sin fuentes —" }]} />
            }
          </F>
          <F label="CommandType">
            <Sel value={draft.commandType} onChange={v => setDraft(d => ({ ...d, commandType: v }))}
              options={[
                { value: "mock",             label: "Mock (simulado)" },
                { value: "query",            label: "Query SQL" },
                { value: "stored_procedure", label: "Function / SP" },
              ]} />
          </F>
        </div>
        <F label="CommandText">
          {draft.commandType === "mock"
            ? <Inp value={draft.commandText} onChange={v => setDraft(d => ({ ...d, commandText: v }))} placeholder="clientes_demo" />
            : <textarea
                className="fi fi-ta"
                value={draft.commandText}
                onChange={e => setDraft(d => ({ ...d, commandText: e.target.value }))}
                placeholder={draft.commandType === "stored_procedure"
                  ? "schema.nombre_funcion"
                  : "SELECT col1 FROM tabla WHERE campo >= _valor"}
                style={{ minHeight: 80, fontFamily: "'Courier New', monospace", fontSize: 12 }}
              />
          }
        </F>
        <div className="divider" />
        <F label="Parámetros">
          {draft.commandType !== "mock" && (
            <div style={{ marginBottom:8, display:"flex", flexDirection:"column", gap:5 }}>
              <button onClick={detectParams} disabled={introspecting}
                style={{ alignSelf:"flex-start", display:"flex", alignItems:"center", gap:6,
                  height:28, padding:"0 12px", borderRadius:6, cursor:"pointer",
                  background:"var(--blue-s)", border:"1px solid var(--blue-b)",
                  fontSize:12, fontWeight:600, color:"var(--blue)" }}>
                {introspecting
                  ? <><div style={{ width:11, height:11, border:"2px solid var(--blue-b)",
                      borderTopColor:"var(--blue)", borderRadius:"50%", animation:"spin .65s linear infinite" }} /> Detectando...</>
                  : <>🔍 Detectar parámetros</>}
              </button>
              {introspectErr && (
                <div style={{ padding:"6px 10px", background:"var(--red-s)", border:"1px solid var(--red-b)",
                  borderRadius:6, fontSize:11, color:"var(--red)" }}>✗ {introspectErr}</div>
              )}
            </div>
          )}
          <ParamEditor params={draft.parameters} onChange={p => setDraft(d => ({ ...d, parameters: p }))} />
        </F>
        <div className="divider" />
        <F label="Probar Dataset">
          <DataSetTestPanel
            dataSource={sources.find(s => s.name === draft.dataSource) ?? { id: "", name: draft.dataSource, type: "mock" }}
            commandType={draft.commandType}
            commandText={draft.commandText}
            parameters={draft.parameters}
          />
        </F>
      </div>
      <div className="panel-footer">
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={() => { onChange(draft); onClose(); }}><ICheck /> Guardar</button>
      </div>
    </>
  );
}

function BlockPanel({ item, dataSets, onChange, onClose }: {
  item: EDRBlock;
  dataSets: EDRDataSet[];
  onChange: (b: EDRBlock) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<EDRBlock>(item);

  return (
    <>
      <div className="panel-head">
        <span className={`active-badge edit`}><IEdit />
          {draft.type === "paragraph" ? "Párrafo" : draft.type === "table" ? "Tabla" : "Imagen"}
        </span>
        <div className="panel-title" style={{ marginTop: 6 }}>
          {draft.type === "paragraph" ? (draft.text?.slice(0, 50) || "Párrafo vacío") :
           draft.type === "table"     ? `→ ${draft.dataSet || "sin dataset"}` :
                                        draft.src?.slice(0, 40) || "Imagen"}
        </div>
      </div>
      <div className="panel-body">
        {draft.type === "paragraph" && (
          <>
            <F label="Texto">
              <textarea className="fi fi-ta" value={draft.text}
                onChange={e => setDraft(d => ({ ...d, text: e.target.value } as EDRBlock))}
                placeholder="Contenido del párrafo..." />
            </F>
            <F label="Estilo tipográfico">
              <StyleEditor style={(draft as EDRBlockParagraph).style}
                onChange={s => setDraft(d => ({ ...d, style: s } as EDRBlock))} />
            </F>
          </>
        )}

        {draft.type === "image" && (
          <>
            <F label="URL de la imagen">
              <Inp value={(draft as EDRBlockImage).src}
                onChange={v => setDraft(d => ({ ...d, src: v } as EDRBlock))}
                placeholder="https://..." />
            </F>
            <div className="fg fg2">
              <F label="Ancho (px)">
                <input type="number" className="fi" value={(draft as EDRBlockImage).width}
                  onChange={e => setDraft(d => ({ ...d, width: +e.target.value } as EDRBlock))} />
              </F>
              <F label="Alto (px)">
                <input type="number" className="fi" value={(draft as EDRBlockImage).height}
                  onChange={e => setDraft(d => ({ ...d, height: +e.target.value } as EDRBlock))} />
              </F>
            </div>
          </>
        )}

        {draft.type === "table" && (
          <>
            <F label="Dataset">
              <Sel value={(draft as EDRBlockTable).dataSet}
                onChange={v => setDraft(d => ({ ...d, dataSet: v } as EDRBlock))}
                options={[{ value: "", label: "— Seleccionar dataset —" },
                          ...dataSets.map(ds => ({ value: ds.name, label: ds.name }))]} />
            </F>
            <F label="Columnas a mostrar">
              <ColEditor cols={(draft as EDRBlockTable).columns}
                onChange={c => setDraft(d => ({ ...d, columns: c } as EDRBlock))} />
            </F>
          </>
        )}
      </div>
      <div className="panel-footer">
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={() => { onChange(draft); onClose(); }}><ICheck /> Guardar</button>
      </div>
    </>
  );
}

// ── List row components ───────────────────────────────────────────────────────

function SourceRow({ ds, selected, onSelect, onDelete }: {
  ds: EDRDataSource; selected: boolean;
  onSelect: () => void; onDelete: () => void;
}) {
  const isPg = ds.type === "postgres";
  const sub  = isPg
    ? [ds.host, ds.multiTenant ? `patrón: ${ds.tenantPattern}` : ds.databaseName].filter(Boolean).join(" · ")
    : "simulado";

  return (
    <div className={`list-row${selected ? " selected" : ""}`} onClick={onSelect}>
      <div className="list-dot" style={{ background: selected ? "var(--blue)" : "var(--tx3)" }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="list-name">{ds.name || <em style={{ color: "var(--tx3)" }}>sin nombre</em>}</div>
        {sub && <div className="list-sub">{sub}</div>}
      </div>
      <span className={`lb-src list-badge${isPg ? " lb-t" : ""}`}>{ds.type}</span>
      <div className="list-actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon btn-icon-sm" onClick={onSelect} title="Editar"><IEdit /></button>
        <button className="btn btn-danger btn-icon btn-icon-sm" onClick={onDelete} title="Eliminar"><ITrash /></button>
      </div>
    </div>
  );
}

function DataSetRow({ ds, selected, onSelect, onDelete }: {
  ds: EDRDataSet; selected: boolean;
  onSelect: () => void; onDelete: () => void;
}) {
  return (
    <div className={`list-row${selected ? " selected" : ""}`} onClick={onSelect}>
      <div className="list-dot" style={{ background: selected ? "var(--purple)" : "var(--tx3)" }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="list-name">{ds.name || <em style={{ color: "var(--tx3)" }}>sin nombre</em>}</div>
        <div className="list-sub">{ds.dataSource} · {ds.commandText || "—"} · {ds.parameters.length} param</div>
      </div>
      <span className="lb-ds list-badge">{ds.commandType}</span>
      <div className="list-actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon btn-icon-sm" onClick={onSelect} title="Editar"><IEdit /></button>
        <button className="btn btn-danger btn-icon btn-icon-sm" onClick={onDelete} title="Eliminar"><ITrash /></button>
      </div>
    </div>
  );
}

const BLOCK_COLORS: Record<string, string> = { paragraph: "var(--green)", table: "var(--blue)", image: "var(--amber)" };

function BlockRow({ b, index, total, selected, onSelect, onDelete, onMove }: {
  b: EDRBlock; index: number; total: number; selected: boolean;
  onSelect: () => void; onDelete: () => void; onMove: (d: -1 | 1) => void;
}) {
  const badgeClass = { paragraph: "lb-p", table: "lb-t", image: "lb-i" }[b.type];
  const label =
    b.type === "paragraph" ? (b.text?.slice(0, 46) || "Párrafo vacío") :
    b.type === "table"     ? `Dataset: ${b.dataSet || "—"}  (${b.columns.length} cols)` :
                             (b.src?.slice(0, 40) || "Sin URL");
  return (
    <div className={`list-row${selected ? " selected" : ""}`} onClick={onSelect}>
      <div className="list-dot" style={{ background: selected ? BLOCK_COLORS[b.type] : "var(--tx3)" }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className={`list-badge ${badgeClass}`} style={{ display: "inline-flex", marginBottom: 3 }}>{b.type}</div>
        <div className="list-name" style={{ fontSize: 12, fontWeight: 500, color: "var(--tx2)" }}>{label}</div>
      </div>
      <div className="list-actions" onClick={e => e.stopPropagation()} style={{ gap: 1 }}>
        <div className="reorder">
          <button className="btn btn-ghost btn-icon btn-icon-sm" disabled={index === 0} onClick={() => onMove(-1)} title="Subir"><IUp /></button>
          <button className="btn btn-ghost btn-icon btn-icon-sm" disabled={index === total - 1} onClick={() => onMove(1)} title="Bajar"><IDown /></button>
        </div>
        <button className="btn btn-ghost btn-icon btn-icon-sm" onClick={onSelect} title="Editar"><IEdit /></button>
        <button className="btn btn-danger btn-icon btn-icon-sm" onClick={onDelete} title="Eliminar"><ITrash /></button>
      </div>
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

type Tab = "sources" | "datasets" | "canvas" | "json";

// ── Folder node types ────────────────────────────────────────────────────────
interface FolderNode { id:number; nombre:string; parent_id:number|null; children:FolderNode[]; reports:any[]; }

// ── SaveFolderNode — mini folder tree for Save As modal ───────────────────────
function SaveFolderNode({ node, selectedId, expandedIds, onToggle, onSelect, path }: {
  node:       FolderNode;
  selectedId: number | null;
  expandedIds: Set<number>;
  onToggle:   (id: number) => void;
  onSelect:   (node: FolderNode, path: string) => void;
  path:       string;
}) {
  const isOpen = expandedIds.has(node.id);
  const isSel  = selectedId === node.id;

  return (
    <div style={{ userSelect:"none" }}>
      <div
        onClick={() => { onToggle(node.id); onSelect(node, path); }}
        style={{
          display:"flex", alignItems:"center", gap:6,
          padding:"5px 8px", borderRadius:6, cursor:"pointer",
          background: isSel ? "var(--blue-s)" : "transparent",
          border: `1px solid ${isSel ? "var(--blue-b)" : "transparent"}`,
          transition:"background .1s",
        }}
        onMouseEnter={e => { if (!isSel) e.currentTarget.style.background="var(--sur3)"; }}
        onMouseLeave={e => { if (!isSel) e.currentTarget.style.background="transparent"; }}
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
          style={{ color:"var(--tx3)", transform: isOpen ? "rotate(90deg)" : "none", transition:"transform .15s", flexShrink:0, opacity: node.children.length===0 ? 0 : 1 }}>
          <polyline points="9 18 15 12 9 6"/>
        </svg>
        <span style={{ fontSize:14, lineHeight:1 }}>{isOpen ? "📂" : "📁"}</span>
        <span style={{ fontSize:12, fontWeight: isSel ? 600 : 500, color: isSel ? "var(--blue)" : "var(--tx)", flex:1 }}>
          {node.nombre}
        </span>
        {isSel && <span style={{ fontSize:10, fontWeight:700, color:"var(--blue)" }}>✓</span>}
      </div>
      {isOpen && node.children.length > 0 && (
        <div style={{ paddingLeft:16 }}>
          {node.children.map(c => (
            <SaveFolderNode key={c.id} node={c}
              selectedId={selectedId} expandedIds={expandedIds}
              onToggle={onToggle} onSelect={onSelect}
              path={`${path} / ${c.nombre}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ReportEditor() {
  // Global store
  const { connection, folder } = useReportStore();

  // Editor state
  const [report, setReport] = useState<EDRReport>(blank);
  const [tab,    setTab]    = useState<Tab>("sources");
  const [selId,  setSelId]  = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // ── Document state (track where this report lives on the server) ─────────────
  const [docId,      setDocId]      = useState<number | null>(null);    // null = unsaved new report
  const [docNombre,  setDocNombre]  = useState<string>("");
  const [docConn,    setDocConn]    = useState<typeof connection>(null); // snapshot at save time
  const [docFolder,  setDocFolder]  = useState<typeof folder>(null);

  // ── Modal state ────────────────────────────────────────────────────────────
  // "saveas" = save new / save as dialog  |  "open" = open existing  |  null = closed
  const [modal,     setModal]     = useState<"saveas" | "open" | null>(null);
  const [saving,    setSaving]    = useState(false);
  const [saveMsg,   setSaveMsg]   = useState<{ ok: boolean; text: string } | null>(null);
  const [conflict,  setConflict]  = useState<{ existingId: number; nombre: string } | null>(null);

  // saveas form fields
  const [saveName,   setSaveName]   = useState("");
  const [saveConn,   setSaveConn]   = useState(connection);
  const [saveFolder, setSaveFolder] = useState(folder);

  // folder tree inside Save As modal
  const [folderTree,      setFolderTree]      = useState<FolderNode[]>([]);
  const [folderTreeLoad,  setFolderTreeLoad]  = useState(false);
  const [folderTreeErr,   setFolderTreeErr]   = useState<string|null>(null);
  const [expandedSave,    setExpandedSave]    = useState<Set<number>>(new Set());

  // open dialog
  // open dialog — tree navigation
  const [openConn,      setOpenConn]      = useState<ActiveConnection | null>(null);
  const [openTree,      setOpenTree]      = useState<FolderNode[]>([]);
  const [openTreeLoad,  setOpenTreeLoad]  = useState(false);
  const [openError,     setOpenError]     = useState<string|null>(null);
  const [openFolder,    setOpenFolder]    = useState<FolderNode | null>(null);   // current folder
  const [openBreadcrumb,setOpenBreadcrumb]= useState<FolderNode[]>([]);           // navigation path

  // server list for Save As picker
  const [connList, setConnList] = useState<ReportServerConnectionResponse[]>([]);
  const [connListLoading, setConnListLoading] = useState(false);
  function loadConnList() {
    setConnListLoading(true);
    GetReportServerConnectionsApi().then(d => { setConnList(d); setConnListLoading(false); }).catch(() => setConnListLoading(false));
  }

  const upd = useCallback((patch: Partial<EDRReport>) => setReport(r => ({ ...r, ...patch })), []);

  // ── Dataset fields cache — populated when canvas tab opens ───────────────────
  // key = dataset name, value = array of field names from first execution result
  const [dsFields, setDsFields] = useState<Record<string, string[]>>({});

  const resolveDataSetFields = useCallback(async () => {
    const conn = connection;
    if (!conn) return;
    const resolved: Record<string, string[]> = {};
    for (const ds of report.dataSets) {
      // Always re-fetch — user may have changed the dataset definition
      try {
        // Build a minimal paramDefs with defaults so optional params work
        const paramDefs = ds.parameters.map(p => ({
          name: p.name, type: p.type, required: p.required, default: p.default ?? "",
        }));
        // Build params map using defaults only
        const params: Record<string,string> = {};
        ds.parameters.forEach(p => { if (p.default) params[p.name] = p.default; });

        const src = report.dataSources.find(s => s.name === ds.dataSource);
        const res = await serverFetch(conn, "/datasets/run", {
          method: "POST",
          body: JSON.stringify({
            dataSourceName: ds.dataSource,
            host:         src?.host         ?? "",
            port:         src?.port         ?? 5432,
            username:     src?.username     ?? "",
            password:     src?.password     ?? "",
            databaseName: src?.databaseName ?? "",
            sslMode:      src?.sslMode      ?? "disable",
            commandType:  ds.commandType,
            commandText:  ds.commandText,
            params,
            paramDefs,
          }),
        });
        const data = await res.json();
        if (!data.error && Array.isArray(data.columns) && data.columns.length > 0) {
          resolved[ds.name] = data.columns;
        }
      } catch { /* silent — fields stay empty */ }
    }
    setDsFields(prev => ({ ...prev, ...resolved }));
  }, [connection, report.dataSets, report.dataSources]);

  // Auto-resolve when canvas tab becomes active — clear cache first
  useEffect(() => {
    if (tab === "canvas") {
      setDsFields({});          // clear stale cache
      resolveDataSetFields();
    }
  }, [tab]);
  const json = JSON.stringify(toExport(report), null, 2);

  function copy() {
    navigator.clipboard.writeText(json).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  // ── DataSources ──────────────────────────────────────────────────────────────
  function addSource() {
    const id = uid();
    upd({ dataSources: [...report.dataSources, { id, name: "", type: "mock" }] });
    setSelId(id);
  }
  function saveSource(ds: EDRDataSource) {
    upd({ dataSources: report.dataSources.map(s => s.id === ds.id ? ds : s) });
  }
  function delSource(id: string) {
    upd({ dataSources: report.dataSources.filter(s => s.id !== id) });
    if (selId === id) setSelId(null);
  }

  // ── DataSets ─────────────────────────────────────────────────────────────────
  function addDataSet() {
    const id = uid();
    upd({ dataSets: [...report.dataSets, { id, name: "", dataSource: report.dataSources[0]?.name ?? "", commandType: "mock", commandText: "", parameters: [] }] });
    setSelId(id);
  }
  function saveDataSet(ds: EDRDataSet) {
    upd({ dataSets: report.dataSets.map(d => d.id === ds.id ? ds : d) });
  }
  function delDataSet(id: string) {
    upd({ dataSets: report.dataSets.filter(d => d.id !== id) });
    if (selId === id) setSelId(null);
  }

  // ── Body ─────────────────────────────────────────────────────────────────────
  function addBlock(type: EDRBlock["type"]) {
    const id = uid();
    const b: EDRBlock =
      type === "paragraph" ? { id, type, text: "", style: {} } :
      type === "image"     ? { id, type, src: "", width: 300, height: 100 } :
                             { id, type, dataSet: "", columns: [] };
    upd({ body: [...report.body, b] });
    setSelId(id);
  }
  function saveBlock(b: EDRBlock) {
    upd({ body: report.body.map(x => x.id === b.id ? b : x) });
  }
  function delBlock(id: string) {
    upd({ body: report.body.filter(b => b.id !== id) });
    if (selId === id) setSelId(null);
  }
  function moveBlock(id: string, dir: -1 | 1) {
    const arr = [...report.body];
    const i = arr.findIndex(b => b.id === id);
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    upd({ body: arr });
  }

  // ── Selected item ─────────────────────────────────────────────────────────────
  const selSource  = report.dataSources.find(s => s.id === selId);
  const selDataSet = report.dataSets.find(d => d.id === selId);
  const selBlock   = report.body.find(b => b.id === selId);

  const hasPanel = selSource || selDataSet || selBlock;

  // ── Document actions ─────────────────────────────────────────────────────────

  // Ctrl+S — if already saved → save in place; if new → open Save As dialog
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (docId) handleSaveInPlace();
        else openSaveAs();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [docId, docConn, docFolder, docNombre, report]);

  // Load folder tree from a given connection
  async function loadFolderTree(conn: { id:number; name:string; base_url:string; api_key:string }) {
    setFolderTreeLoad(true); setFolderTreeErr(null); setFolderTree([]);
    // ensure we have api_key
    let resolvedConn = conn;
    if (!resolvedConn.api_key) {
      try {
        const full = await GetReportServerConnectionByIDApi(conn.id);
        resolvedConn = { id:full.id, name:full.name, base_url:full.base_url, api_key:full.api_key };
        setSaveConn(resolvedConn);
      } catch { setFolderTreeErr("No se pudo obtener el API Key"); setFolderTreeLoad(false); return; }
    }
    try {
      const res = await serverFetch(resolvedConn as ActiveConnection, "/explorer");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setFolderTree(data);
      // auto-expand first level
      setExpandedSave(new Set((data as FolderNode[]).map((n:FolderNode) => n.id)));
    } catch (e:unknown) {
      setFolderTreeErr(e instanceof Error ? e.message : "Error cargando carpetas");
    } finally { setFolderTreeLoad(false); }
  }

  // Save As — opens the dialog
  function openSaveAs() {
    setSaveName(docNombre || report.title || "");
    const initialConn = docConn || connection;
    setSaveConn(initialConn);
    setSaveFolder(docFolder || folder);
    setSaveMsg(null);
    setFolderTree([]); setFolderTreeErr(null);
    loadConnList();
    if (initialConn) loadFolderTree(initialConn as ActiveConnection);
    setModal("saveas");
  }

  // Save in place (already has a server + id)
  async function handleSaveInPlace() {
    if (!docId || !docConn) return;
    setSaving(true); setSaveMsg(null);
    try {
      const res = await serverFetch(docConn, `/reports/db/${docId}`, {
        method: "PUT",
        body: JSON.stringify({
          nombre:      docNombre,
          descripcion: report.title || "",
          edr_json:    toExport(report),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      persistDoc(docId!, docNombre, docConn!, docFolder);
      setSaveMsg({ ok: true, text: "Guardado ✓" });
      setTimeout(() => setSaveMsg(null), 3000);
    } catch (e: unknown) {
      setSaveMsg({ ok: false, text: e instanceof Error ? e.message : "Error al guardar" });
    } finally { setSaving(false); }
  }

  // Resolve connection — fetch full record if api_key is missing
  async function resolveConn(conn: ActiveConnection): Promise<ActiveConnection | null> {
    if (conn.api_key) return conn;
    try {
      const full = await GetReportServerConnectionByIDApi(conn.id);
      const resolved = { id: full.id, name: full.name, base_url: full.base_url, api_key: full.api_key };
      setSaveConn(resolved);
      return resolved;
    } catch {
      setSaveMsg({ ok: false, text: "No se pudo obtener el API Key del servidor" });
      return null;
    }
  }

  // Confirm Save As — creates new report, handles 409 conflict
  async function handleSaveAs() {
    const rawConn = saveConn || connection;
    const fldr    = saveFolder || folder;
    if (!rawConn || !fldr || !saveName.trim()) return;

    const conn = await resolveConn(rawConn);
    if (!conn) return;

    setSaving(true); setSaveMsg(null); setConflict(null);
    try {
      const res = await serverFetch(conn, "/reports/db", {
        method: "POST",
        body: JSON.stringify({
          nombre:      saveName.trim(),
          descripcion: report.title || "",
          carpeta_id:  fldr.id,
          edr_json:    toExport(report),
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.error === "REPORT_ALREADY_EXISTS") {
        // Surface conflict — let user decide whether to overwrite
        setConflict({ existingId: data.existing_id, nombre: data.nombre });
        setSaving(false);
        return;
      }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      persistDoc(data.id, saveName.trim(), conn, fldr);
      setSaveMsg({ ok: true, text: `Guardado en "${fldr.path}" (ID: ${data.id})` });
      setModal(null);
      setTimeout(() => setSaveMsg(null), 4000);
    } catch (e: unknown) {
      setSaveMsg({ ok: false, text: e instanceof Error ? e.message : "Error al guardar" });
    } finally { setSaving(false); }
  }

  // Overwrite — called when user confirms overwrite on conflict
  async function handleOverwrite() {
    const rawConn = saveConn || connection;
    const fldr    = saveFolder || folder;
    if (!rawConn || !fldr || !conflict) return;

    const conn = await resolveConn(rawConn);
    if (!conn) return;

    setSaving(true); setSaveMsg(null);
    try {
      const res = await serverFetch(conn, `/reports/db/${conflict.existingId}`, {
        method: "PUT",
        body: JSON.stringify({
          nombre:      saveName.trim(),
          descripcion: report.title || "",
          edr_json:    toExport(report),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      persistDoc(conflict.existingId, saveName.trim(), conn, fldr);
      setConflict(null);
      setSaveMsg({ ok: true, text: `"${saveName.trim()}" reemplazado correctamente` });
      setModal(null);
      setTimeout(() => setSaveMsg(null), 4000);
    } catch (e: unknown) {
      setSaveMsg({ ok: false, text: e instanceof Error ? e.message : "Error al sobrescribir" });
    } finally { setSaving(false); }
  }

  // Persist document location after any successful save
  function persistDoc(id: number, nombre: string, conn: ActiveConnection, fldr: typeof folder) {
    setDocId(id);
    setDocNombre(nombre);
    setDocConn(conn);
    setDocFolder(fldr);
  }

  // New — reset editor
  function handleNew() {
    if (!confirm("¿Crear un nuevo reporte? Los cambios no guardados se perderán.")) return;
    setReport(blank());
    setDocId(null); setDocNombre(""); setDocConn(null); setDocFolder(null);
    setSelId(null); setTab("sources"); setSaveMsg(null);
  }

  // Open dialog — reset and show modal
  function handleOpenDialog() {
    setOpenConn(null); setOpenTree([]); setOpenFolder(null);
    setOpenBreadcrumb([]); setOpenError(null); setOpenTreeLoad(false);
    loadConnList();
    // pre-select active connection if any
    const preConn = docConn || connection;
    if (preConn) loadOpenTree(preConn);
    setModal("open");
  }

  // Load folder tree for the open dialog
  async function loadOpenTree(conn: { id:number; name:string; base_url:string; api_key:string }) {
    setOpenTreeLoad(true); setOpenError(null); setOpenTree([]);
    setOpenFolder(null); setOpenBreadcrumb([]);
    let resolved = conn;
    if (!resolved.api_key) {
      try {
        const full = await GetReportServerConnectionByIDApi(conn.id);
        resolved = { id:full.id, name:full.name, base_url:full.base_url, api_key:full.api_key };
        setOpenConn(resolved as ActiveConnection);
      } catch { setOpenError("No se pudo obtener el API Key"); setOpenTreeLoad(false); return; }
    } else {
      setOpenConn(resolved as ActiveConnection);
    }
    try {
      const res = await serverFetch(resolved as ActiveConnection, "/explorer");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: FolderNode[] = await res.json();
      setOpenTree(data);
    } catch (e: unknown) {
      setOpenError(e instanceof Error ? e.message : "Error cargando carpetas");
    } finally { setOpenTreeLoad(false); }
  }

  // Navigate into a folder
  function openNavFolder(node: FolderNode) {
    setOpenFolder(node);
    setOpenBreadcrumb(prev => {
      const idx = prev.findIndex(b => b.id === node.id);
      return idx >= 0 ? prev.slice(0, idx + 1) : [...prev, node];
    });
  }

  // Navigate back via breadcrumb
  function openNavTo(idx: number) {
    if (idx < 0) { setOpenFolder(null); setOpenBreadcrumb([]); }
    else { setOpenFolder(openBreadcrumb[idx]); setOpenBreadcrumb(b => b.slice(0, idx + 1)); }
  }

  // Open report — load EDR content and populate editor
  async function handleOpenReport(id: number, nombre: string) {
    const conn = openConn;
    if (!conn) return;
    try {
      const res = await serverFetch(conn, `/reports/db/${id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const edr = typeof data.edr_json === "string" ? JSON.parse(data.edr_json) : data.edr_json;

      // Rebuild report with internal IDs
      const rebuilt: EDRReport = {
        title:       edr.title || nombre,
        dataSources: (edr.dataSources || []).map((s: EDRDataSource) => ({ ...s, id: uid() })),
        dataSets:    (edr.dataSets    || []).map((d: EDRDataSet)    => ({ ...d, id: uid(), parameters: (d.parameters||[]).map((p: EDRParameter) => ({...p, id: uid()})) })),
        body:        (edr.body        || []).map((b: EDRBlock)      => ({ ...b, id: uid() })),
      };
      setReport(rebuilt);
      setDocId(id);
      setDocNombre(nombre);
      setDocConn(conn);
      setDocFolder(folder);
      setModal(null); setSelId(null); setTab("sources");
    } catch (e: unknown) {
      setOpenError(e instanceof Error ? e.message : "Error al abrir reporte");
    }
  }

  // Derived display values
  const isSaved     = !!docId;
  const docTitle    = isSaved ? docNombre : "Nuevo reporte *";
  const serverLabel = (docConn || connection)?.name ?? null;
  const folderLabel = (docFolder || folder)?.path   ?? null;

  return (
    <>
      <style>{CSS}</style>
      <div className="ed">

        {/* ── topbar ── */}
        <header className="top">
          <div className="top-logo">
            <div className="top-mark">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
            </div>
            <span className="top-name">prismar</span>
          </div>
          <span className="top-pill">Editor de Reportes</span>

          {/* document title + status */}
          <div style={{ display:"flex", alignItems:"center", gap:8, marginLeft:12 }}>
            <span style={{ fontSize:13, fontWeight:600, color:"var(--tx)" }}>{docTitle}</span>
            {isSaved && <span style={{ fontSize:10, fontWeight:600, color:"var(--green)", background:"var(--green-s)", border:"1px solid var(--green-b)", padding:"1px 7px", borderRadius:20 }}>Guardado</span>}
            {!isSaved && <span style={{ fontSize:10, fontWeight:600, color:"var(--amber)", background:"var(--amber-s)", border:"1px solid var(--amber-b)", padding:"1px 7px", borderRadius:20 }}>Sin guardar</span>}
          </div>

          <div className="top-right">
            {/* File menu */}
            <button className="btn btn-ghost" onClick={handleNew} title="Nuevo reporte (descarta cambios actuales)">
              📄 Nuevo
            </button>
            <button className="btn btn-ghost" onClick={handleOpenDialog} title="Abrir reporte existente del servidor">
              📂 Abrir
            </button>
            <div style={{ width:1, height:20, background:"var(--bdr2)", margin:"0 2px" }} />
            {/* Save */}
            {isSaved ? (
              <button className="ed-save-btn" onClick={handleSaveInPlace} disabled={saving}>
                {saving ? "Guardando..." : "💾 Guardar"}
              </button>
            ) : null}
            <button className="ed-save-btn" style={{ background: isSaved ? "transparent" : "var(--blue)", color: isSaved ? "var(--tx2)" : "#fff", border: isSaved ? "1px solid var(--bdr)" : "none" }}
              onClick={openSaveAs} disabled={saving}>
              {isSaved ? "Guardar como..." : "💾 Guardar en servidor"}
            </button>
            <button className="btn btn-ghost" onClick={copy} title="Copiar JSON al portapapeles">
              <ICopy /> {copied ? "Copiado" : ".edr"}
            </button>
          </div>
        </header>

        {/* ── Location bar — only shown when report has a saved location ── */}
        <div className="ed-ctx-bar">
          {isSaved && serverLabel ? (
            <>
              <div className="ed-ctx-conn"><div className="ed-ctx-dot" />{serverLabel}</div>
              <span className="ed-ctx-sep">›</span>
              <span className="ed-ctx-path">📁 {folderLabel ?? "—"}</span>
            </>
          ) : (
            <span style={{ fontSize:12, color:"var(--tx3)" }}>
              Usa "Guardar en servidor" para elegir dónde guardar este reporte
            </span>
          )}
          {saveMsg && (
            <span className={saveMsg.ok ? "ed-save-ok" : "ed-save-err"} style={{ marginLeft:"auto" }}>
              {saveMsg.ok ? "✓" : "✗"} {saveMsg.text}
            </span>
          )}
        </div>

        <div className="layout">

          {/* ── workspace ── */}
          <div className="workspace" style={{ gridColumn: tab === "canvas" ? "1 / 4" : "1 / 3", display:"flex", flexDirection:"column", overflow: tab === "canvas" ? "hidden" : undefined }}>

            {/* tabs */}
            <div className="tabs">
              {([
                ["sources",  `DataSources (${report.dataSources.length})`],
                ["datasets", `DataSets (${report.dataSets.length})`],
                ["canvas",   "🎨 Canvas"],
                ["json",     "JSON Preview"],
              ] as [Tab, string][]).map(([t, label]) => (
                <div key={t} className={`tab${tab === t ? " active" : ""}`}
                  onClick={() => { setTab(t); setSelId(null); }}>{label}</div>
              ))}

              {/* title inline */}
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, paddingRight: 4 }}>
                <span style={{ fontSize: 11, color: "var(--tx3)" }}>Título:</span>
                <input className="fi" style={{ width: 200, height: 28, fontSize: 12 }}
                  value={report.title} onChange={e => upd({ title: e.target.value })} placeholder="Título del reporte" />
              </div>
            </div>

            {tab === "canvas" && (
              <div style={{ flex:1, overflow:"hidden" }}>
                <ReportCanvas
                  canvas={report.canvas ?? { type:"canvas", width:800, height:1100, elements:[] }}
                  dataSets={report.dataSets.map(ds => ({ id: ds.id, name: ds.name, fields: dsFields[ds.name] ?? [] }))}
                  onChange={c => upd({ canvas: c })}
                  onRefreshFields={resolveDataSetFields}
                />
              </div>
            )}
            <div className="ws-content" style={{ display: tab === "canvas" ? "none" : undefined }}>

              {/* DataSources tab */}
              {tab === "sources" && (
                <div className="section">
                  <div className="section-head">
                    <span className="section-title">Fuentes de datos</span>
                    <span className="section-count">{report.dataSources.length}</span>
                    <button className="btn btn-primary" style={{ marginLeft: "auto", height: 30 }} onClick={addSource}><IPlus /> Nueva fuente</button>
                  </div>
                  <div className="section-body">
                    {report.dataSources.length === 0
                      ? <div className="empty"><div className="empty-icon">🔌</div>Sin fuentes de datos. Crea una para conectar tus datasets.</div>
                      : <div className="list">
                          {report.dataSources.map(ds => (
                            <SourceRow key={ds.id} ds={ds} selected={selId === ds.id}
                              onSelect={() => setSelId(ds.id)}
                              onDelete={() => delSource(ds.id)} />
                          ))}
                        </div>
                    }
                  </div>
                </div>
              )}

              {/* DataSets tab */}
              {tab === "datasets" && (
                <div className="section">
                  <div className="section-head">
                    <span className="section-title">Datasets</span>
                    <span className="section-count">{report.dataSets.length}</span>
                    <button className="btn btn-primary" style={{ marginLeft: "auto", height: 30 }} onClick={addDataSet}><IPlus /> Nuevo dataset</button>
                  </div>
                  <div className="section-body">
                    {report.dataSets.length === 0
                      ? <div className="empty"><div className="empty-icon">📊</div>Sin datasets. Agrega uno para vincular tablas al reporte.</div>
                      : <div className="list">
                          {report.dataSets.map(ds => (
                            <DataSetRow key={ds.id} ds={ds} selected={selId === ds.id}
                              onSelect={() => setSelId(ds.id)}
                              onDelete={() => delDataSet(ds.id)} />
                          ))}
                        </div>
                    }
                  </div>
                </div>
              )}



              {/* JSON tab */}
              {tab === "json" && (
                <div className="section">
                  <div className="section-head">
                    <span className="section-title">JSON generado (.edr)</span>
                    <button className="btn btn-ghost" style={{ marginLeft: "auto", height: 30 }} onClick={copy}>
                      <ICopy /> {copied ? "¡Copiado!" : "Copiar"}
                    </button>
                  </div>
                  <div className="section-body">
                    <pre className="json-code">{json}</pre>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* ── right panel: edit form ── */}
          <div className="panel" style={{ display: tab === "canvas" ? "none" : undefined }}>
            {!hasPanel && (
              <div className="panel-empty">
                <div className="panel-empty-icon">✏️</div>
                <div className="panel-empty-text">
                  Selecciona un elemento de la lista para editarlo aquí.
                  <br /><br />
                  También puedes crear uno nuevo con los botones de cada sección.
                </div>
              </div>
            )}

            {selSource && (
              <SourcePanel item={selSource} sources={report.dataSources}
                onChange={saveSource} onClose={() => setSelId(null)} />
            )}

            {selDataSet && (
              <DataSetPanel item={selDataSet} sources={report.dataSources}
                onChange={saveDataSet} onClose={() => setSelId(null)} />
            )}

            {selBlock && (
              <BlockPanel item={selBlock} dataSets={report.dataSets}
                onChange={saveBlock} onClose={() => setSelId(null)} />
            )}
          </div>

        </div>
      </div>

      {/* ── Save As modal ── */}
      {modal === "saveas" && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.4)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center" }}
          onClick={() => setModal(null)}>
          <div style={{ background:"var(--sur)", borderRadius:12, width:440, overflow:"hidden", boxShadow:"0 8px 32px rgba(0,0,0,.2)" }}
            onClick={e => e.stopPropagation()}>

            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 18px", borderBottom:"1px solid var(--bdr)" }}>
              <span style={{ fontSize:14, fontWeight:700, color:"var(--tx)" }}>💾 Guardar en servidor</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>

            <div style={{ padding:18, display:"flex", flexDirection:"column", gap:14 }}>

              {/* Connection selector */}
              <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                <span style={{ fontSize:11, fontWeight:600, color:"var(--tx2)", textTransform:"uppercase", letterSpacing:".04em" }}>
                  Servidor de informes <span style={{ color:"var(--red)" }}>*</span>
                </span>
                {connListLoading ? (
                  <div style={{ padding:"8px 12px", background:"var(--sur2)", border:"1px solid var(--bdr)", borderRadius:7, fontSize:12, color:"var(--tx3)" }}>
                    Cargando servidores...
                  </div>
                ) : connList.length === 0 ? (
                  <div style={{ padding:"8px 12px", background:"var(--amber-s)", border:"1px solid var(--amber-b)", borderRadius:7, fontSize:12, color:"var(--amber)", fontWeight:500 }}>
                    ⚠ No hay servidores configurados — ve a Conexiones y agrega uno
                  </div>
                ) : (
                  <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                    {connList.map(c => (
                      <div key={c.id}
                        onClick={() => {
                          const conn = { id:c.id, name:c.name, base_url:c.base_url, api_key:"" };
                          setSaveConn(conn);
                          setSaveFolder(null);
                          loadFolderTree(conn);
                        }}
                        style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 12px", borderRadius:7, border:`1.5px solid ${saveConn?.id === c.id ? "var(--blue)" : "var(--bdr)"}`, background: saveConn?.id === c.id ? "var(--blue-s)" : "var(--sur2)", cursor:"pointer", transition:"all .12s" }}>
                        <div style={{ width:7, height:7, borderRadius:"50%", background: saveConn?.id === c.id ? "var(--blue)" : "var(--tx3)", flexShrink:0 }} />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:13, fontWeight:600, color: saveConn?.id === c.id ? "var(--blue)" : "var(--tx)" }}>{c.name}</div>
                          <div style={{ fontSize:11, color:"var(--tx3)", fontFamily:"monospace", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.base_url}</div>
                        </div>
                        {saveConn?.id === c.id && <span style={{ fontSize:11, fontWeight:700, color:"var(--blue)" }}>✓</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Folder tree selector */}
              <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                  <span style={{ fontSize:11, fontWeight:600, color:"var(--tx2)", textTransform:"uppercase", letterSpacing:".04em" }}>
                    Carpeta de destino <span style={{ color:"var(--red)" }}>*</span>
                  </span>
                  {saveFolder && (
                    <span style={{ fontSize:11, color:"var(--blue)", fontWeight:600 }}>📁 {saveFolder.path}</span>
                  )}
                </div>

                <div style={{ border:"1px solid var(--bdr)", borderRadius:8, overflow:"hidden", background:"var(--sur2)" }}>
                  {!saveConn ? (
                    <div style={{ padding:"12px 14px", fontSize:12, color:"var(--tx3)", textAlign:"center" }}>
                      Selecciona un servidor primero
                    </div>
                  ) : folderTreeLoad ? (
                    <div style={{ display:"flex", alignItems:"center", gap:8, padding:"12px 14px", fontSize:12, color:"var(--tx3)" }}>
                      <div style={{ width:12, height:12, border:"2px solid var(--bdr2)", borderTopColor:"var(--blue)", borderRadius:"50%", animation:"spin .65s linear infinite", flexShrink:0 }} />
                      Cargando carpetas...
                    </div>
                  ) : folderTreeErr ? (
                    <div style={{ padding:"10px 14px", fontSize:12, color:"var(--red)" }}>⚠ {folderTreeErr}</div>
                  ) : folderTree.length === 0 ? (
                    <div style={{ padding:"12px 14px", fontSize:12, color:"var(--tx3)", textAlign:"center" }}>
                      Sin carpetas — crea una en el Explorer primero
                    </div>
                  ) : (
                    <div style={{ maxHeight:200, overflowY:"auto", padding:6 }}>
                      {folderTree.map(node => (
                        <SaveFolderNode
                          key={node.id}
                          node={node}
                          selectedId={saveFolder?.id ?? null}
                          expandedIds={expandedSave}
                          onToggle={id => setExpandedSave(prev => { const n=new Set(prev); n.has(id)?n.delete(id):n.add(id); return n; })}
                          onSelect={(node, path) => setSaveFolder({ id:node.id, nombre:node.nombre, path })}
                          path={node.nombre}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Report name */}
              <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                <span style={{ fontSize:11, fontWeight:600, color:"var(--tx2)", textTransform:"uppercase", letterSpacing:".04em" }}>
                  Nombre del reporte <span style={{ color:"var(--red)" }}>*</span>
                </span>
                <input
                  value={saveName}
                  onChange={e => { setSaveName(e.target.value); setConflict(null); }}
                  placeholder="Ej: Resumen de Ventas Enero"
                  autoFocus
                  onKeyDown={e => e.key === "Enter" && saveName.trim() && saveFolder && saveConn && handleSaveAs()}
                  style={{ height:36, padding:"0 12px", background:"var(--sur2)", border:"1px solid var(--bdr)", borderRadius:7, fontFamily:"inherit", fontSize:13, color:"var(--tx)", outline:"none", width:"100%", transition:"border-color .15s" }}
                />
              </div>

              {/* ── Conflict warning ── */}
              {conflict && (
                <div style={{ background:"var(--amber-s)", border:"1.5px solid var(--amber-b)", borderRadius:8, padding:"12px 14px", display:"flex", flexDirection:"column", gap:10 }}>
                  <div style={{ display:"flex", alignItems:"flex-start", gap:8 }}>
                    <span style={{ fontSize:18, flexShrink:0 }}>⚠️</span>
                    <div>
                      <div style={{ fontSize:13, fontWeight:700, color:"var(--amber)" }}>Ya existe un reporte con este nombre</div>
                      <div style={{ fontSize:12, color:"var(--tx2)", marginTop:3, lineHeight:1.5 }}>
                        <strong>"{conflict.nombre}"</strong> ya está guardado en esta carpeta (ID #{conflict.existingId}).<br/>
                        ¿Deseas reemplazar su contenido con el reporte actual?
                      </div>
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setConflict(null)}>
                      Cancelar — elegir otro nombre
                    </button>
                    <button className="btn btn-sm" onClick={handleOverwrite} disabled={saving}
                      style={{ background:"var(--amber)", color:"#fff", border:"none", borderRadius:6, padding:"0 12px", height:28, fontSize:12, fontWeight:600, cursor:"pointer" }}>
                      {saving ? "Reemplazando..." : "✓ Sí, reemplazar"}
                    </button>
                  </div>
                </div>
              )}

              {saveMsg && !saveMsg.ok && !conflict && (
                <div style={{ padding:"8px 12px", background:"var(--red-s)", border:"1px solid var(--red-b)", borderRadius:6, fontSize:12, color:"var(--red)" }}>
                  ✗ {saveMsg.text}
                </div>
              )}
            </div>

            <div style={{ display:"flex", gap:8, justifyContent:"flex-end", padding:"12px 18px", borderTop:"1px solid var(--bdr)", background:"var(--sur2)" }}>
              <button className="btn btn-ghost" onClick={() => { setModal(null); setConflict(null); }}>Cancelar</button>
              <button className="ed-save-btn" onClick={handleSaveAs}
                disabled={!saveName.trim() || !saveFolder || !saveConn || saving || !!conflict}>
                {saving ? "Guardando..." : "💾 Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Open modal ── */}
      {modal === "open" && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.4)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center" }}
          onClick={() => setModal(null)}>
          <div style={{ background:"var(--sur)", borderRadius:12, width:640, height:560, overflow:"hidden", boxShadow:"0 8px 32px rgba(0,0,0,.2)", display:"flex", flexDirection:"column" }}
            onClick={e => e.stopPropagation()}>

            {/* ── header ── */}
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"13px 18px", borderBottom:"1px solid var(--bdr)", flexShrink:0 }}>
              <span style={{ fontSize:14, fontWeight:700, color:"var(--tx)" }}>📂 Abrir reporte</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>

            <div style={{ flex:1, overflow:"hidden", display:"grid", gridTemplateColumns:"190px 1fr" }}>

              {/* ── left: server list ── */}
              <div style={{ borderRight:"1px solid var(--bdr)", display:"flex", flexDirection:"column", overflow:"hidden", background:"var(--sur2)" }}>
                <div style={{ padding:"8px 12px", borderBottom:"1px solid var(--bdr)", fontSize:10, fontWeight:700, color:"var(--tx3)", textTransform:"uppercase", letterSpacing:".06em", flexShrink:0 }}>
                  Servidor
                </div>
                <div style={{ flex:1, overflowY:"auto", padding:6 }}>
                  {connListLoading
                    ? <div style={{ padding:12, fontSize:12, color:"var(--tx3)" }}>Cargando...</div>
                    : connList.length === 0
                      ? <div style={{ padding:12, fontSize:12, color:"var(--tx3)", lineHeight:1.5 }}>Sin servidores. Ve a Conexiones.</div>
                      : connList.map(c => (
                          <div key={c.id}
                            onClick={() => loadOpenTree({ id:c.id, name:c.name, base_url:c.base_url, api_key:"" })}
                            style={{ display:"flex", alignItems:"center", gap:7, padding:"8px 10px", borderRadius:7, cursor:"pointer", marginBottom:2,
                              background: openConn?.id === c.id ? "var(--blue-s)" : "transparent",
                              border:`1px solid ${openConn?.id === c.id ? "var(--blue-b)" : "transparent"}`,
                              transition:"background .1s" }}>
                            <div style={{ width:6, height:6, borderRadius:"50%", flexShrink:0, background: openConn?.id === c.id ? "var(--blue)" : "var(--tx3)" }} />
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontSize:12, fontWeight:600, color: openConn?.id === c.id ? "var(--blue)" : "var(--tx)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.name}</div>
                              <div style={{ fontSize:10, color:"var(--tx3)", fontFamily:"monospace", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.base_url}</div>
                            </div>
                          </div>
                        ))
                  }
                </div>
              </div>

              {/* ── right: folder tree + content ── */}
              <div style={{ display:"flex", flexDirection:"column", overflow:"hidden" }}>

                {/* breadcrumb */}
                <div style={{ display:"flex", alignItems:"center", gap:4, padding:"7px 12px", borderBottom:"1px solid var(--bdr)", flexShrink:0, fontSize:12, background:"var(--sur2)", flexWrap:"wrap" }}>
                  {openConn ? (
                    <>
                      <span style={{ color:"var(--blue)", fontWeight:600, cursor:"pointer" }} onClick={() => openNavTo(-1)}>🖥 {openConn.name}</span>
                      {openBreadcrumb.map((b, i) => (
                        <>
                          <span key={`sep${i}`} style={{ color:"var(--tx3)" }}>›</span>
                          <span key={`bc${b.id}`} style={{ color:"var(--blue)", fontWeight:600, cursor:"pointer" }} onClick={() => openNavTo(i)}>📁 {b.nombre}</span>
                        </>
                      ))}
                    </>
                  ) : (
                    <span style={{ color:"var(--tx3)" }}>Selecciona un servidor</span>
                  )}
                </div>

                {/* content area */}
                <div style={{ flex:1, overflowY:"auto", padding:8 }}>
                  {!openConn && (
                    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", gap:8, color:"var(--tx3)", textAlign:"center" }}>
                      <span style={{ fontSize:32, opacity:.2 }}>📂</span>
                      <span style={{ fontSize:12 }}>Selecciona un servidor para navegar</span>
                    </div>
                  )}

                  {openConn && openTreeLoad && (
                    <div style={{ display:"flex", alignItems:"center", gap:8, padding:16, color:"var(--tx3)", fontSize:12 }}>
                      <div style={{ width:12, height:12, border:"2px solid var(--bdr2)", borderTopColor:"var(--blue)", borderRadius:"50%", animation:"spin .65s linear infinite", flexShrink:0 }} />
                      Cargando...
                    </div>
                  )}

                  {openError && (
                    <div style={{ padding:"10px 12px", background:"var(--red-s)", border:"1px solid var(--red-b)", borderRadius:7, fontSize:12, color:"var(--red)", margin:4 }}>
                      ✗ {openError}
                    </div>
                  )}

                  {/* grid of items in current location */}
                  {openConn && !openTreeLoad && !openError && (() => {
                    const items = openFolder ? openFolder.children : openTree;
                    const reports = openFolder ? openFolder.reports : [];
                    const isEmpty = items.length === 0 && reports.length === 0;

                    return (
                      <>
                        {isEmpty && (
                          <div style={{ padding:24, textAlign:"center", color:"var(--tx3)", fontSize:12 }}>
                            {openFolder ? "Esta carpeta está vacía" : "No hay carpetas en este servidor"}
                          </div>
                        )}
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(120px,1fr))", gap:8 }}>
                          {items.map(f => (
                            <div key={f.id}
                              onDoubleClick={() => openNavFolder(f)}
                              onClick={() => openNavFolder(f)}
                              style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:5, padding:"12px 8px", borderRadius:8, border:"1px solid var(--bdr)", background:"var(--sur)", cursor:"pointer", transition:"all .12s", textAlign:"center" }}
                              onMouseEnter={e => { e.currentTarget.style.background="var(--sur2)"; e.currentTarget.style.borderColor="var(--bdr2)"; }}
                              onMouseLeave={e => { e.currentTarget.style.background="var(--sur)"; e.currentTarget.style.borderColor="var(--bdr)"; }}>
                              <span style={{ fontSize:28, lineHeight:1 }}>📁</span>
                              <span style={{ fontSize:11, fontWeight:500, color:"var(--tx)", wordBreak:"break-word", lineHeight:1.3 }}>{f.nombre}</span>
                              {(f.children.length + f.reports.length) > 0 && (
                                <span style={{ fontSize:10, color:"var(--tx3)" }}>{f.children.length + f.reports.length} elem.</span>
                              )}
                            </div>
                          ))}
                          {reports.map(r => (
                            <div key={r.id}
                              onClick={() => handleOpenReport(r.id, r.nombre)}
                              style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:5, padding:"12px 8px", borderRadius:8, border:"1px solid var(--bdr)", background:"var(--sur)", cursor:"pointer", transition:"all .12s", textAlign:"center" }}
                              onMouseEnter={e => { e.currentTarget.style.background="var(--blue-s)"; e.currentTarget.style.borderColor="var(--blue-b)"; }}
                              onMouseLeave={e => { e.currentTarget.style.background="var(--sur)"; e.currentTarget.style.borderColor="var(--bdr)"; }}>
                              <span style={{ fontSize:28, lineHeight:1 }}>📄</span>
                              <span style={{ fontSize:11, fontWeight:500, color:"var(--tx)", wordBreak:"break-word", lineHeight:1.3 }}>{r.nombre}</span>
                              {r.descripcion && (
                                <span style={{ fontSize:10, color:"var(--tx3)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", width:"100%" }}>{r.descripcion}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    );
                  })()}
                </div>

              </div>
            </div>
          </div>
        </div>
      )}


    </>
  );
}