import { useState, useEffect, useRef } from "react";
import { useReportStore, serverFetch } from "../../shared/context/reportContext";

// ── Types ─────────────────────────────────────────────────────────────────────
interface ReportItem { id:number; nombre:string; descripcion:string; }
interface CanvasStyle { fontSize?:number; bold?:boolean; italic?:boolean; underline?:boolean; align?:"left"|"center"|"right"; color?:string; background?:string; borderColor?:string; borderWidth?:number; }
interface ResolvedTableCol { header:string; headerStyle?:CanvasStyle; bodyStyle?:CanvasStyle; width:number; }
interface ResolvedEl { id:string; type:"text"|"table"|"image"|"line"|"rectangle"; x:number; y:number; width:number; height:number; text?:string; style?:CanvasStyle; tableColumns?:ResolvedTableCol[]; columns?:string[]; rows?:string[][]; src?:string; noBorder?:boolean; }
interface CanvasResult { title:string; width:number; height:number; elements:ResolvedEl[]; }

// ── Design System CSS ─────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .vs {
    --font: 'Inter', system-ui, sans-serif;
    --n0:   #ffffff;  --n50: #f8fafc; --n100:#f1f5f9;
    --n200: #e2e8f0;  --n300:#cbd5e1; --n400:#94a3b8;
    --n500: #64748b;  --n600:#475569; --n700:#334155; --n900:#0f172a;
    --blue: #2563eb;  --blue-h:#1d4ed8; --blue-s:#eff6ff; --blue-b:#bfdbfe;
    --green:#059669;  --green-d:#047857;
    --red:  #ef4444;  --red-s:#fef2f2; --red-b:#fecaca;
    --r-sm: 6px; --r-md:8px; --r-lg:12px; --r-xl:16px;
    --sh-sm: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --sh-md: 0 4px 16px rgba(0,0,0,.08), 0 0 0 1px rgba(0,0,0,.04);
    --sh-lg: 0 8px 32px rgba(0,0,0,.10), 0 0 0 1px rgba(0,0,0,.04);

    font-family: var(--font);
    background: var(--n100);
    color: var(--n900);
    height: 100vh;
    display: grid;
    grid-template-rows: 52px auto 1fr 22px;
    overflow: hidden;
  }

  /* ── Topbar ── */
  .vs-topbar {
    background: var(--n0);
    border-bottom: 1px solid var(--n200);
    display: flex; align-items: center;
    padding: 0 20px; gap: 12px;
    box-shadow: var(--sh-sm);
  }

  /* Brand */
  .vs-brand { display:flex; align-items:center; gap:8px; flex-shrink:0; padding-right:16px; border-right:1px solid var(--n200); }
  .vs-brand-logo {
    width:28px; height:28px; border-radius:8px;
    background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
    display:flex; align-items:center; justify-content:center;
    box-shadow: 0 2px 4px rgba(37,99,235,.3);
  }
  .vs-brand-name { font-size:14px; font-weight:700; color:var(--n900); letter-spacing:-.02em; }
  .vs-brand-dot  { font-size:14px; font-weight:300; color:var(--n300); }
  .vs-brand-sub  { font-size:11px; font-weight:500; color:var(--n400); }

  /* Report selector area */
  .vs-report-area { flex:1; display:flex; align-items:center; justify-content:center; }
  .vs-report-selector {
    display:flex; align-items:center; gap:8px;
    padding:5px 6px 5px 12px;
    background: var(--n50); border:1px solid var(--n200);
    border-radius:20px; min-width:280px; max-width:440px;
    cursor:pointer; transition:border-color .15s, box-shadow .15s;
  }
  .vs-report-selector:focus-within { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-s); }
  .vs-report-indicator { width:7px; height:7px; border-radius:50%; background:var(--green); flex-shrink:0; }
  .vs-report-indicator.inactive { background:var(--n300); }
  .vs-report-select {
    flex:1; background:transparent; border:none; outline:none;
    font-family:var(--font); font-size:13px; font-weight:500; color:var(--n900);
    cursor:pointer;
  }

  /* Action buttons */
  .vs-actions { display:flex; align-items:center; gap:8px; padding-left:16px; border-left:1px solid var(--n200); flex-shrink:0; }
  .vs-btn {
    display:inline-flex; align-items:center; gap:6px;
    height:32px; padding:0 14px; border-radius:var(--r-sm);
    font-family:var(--font); font-size:12px; font-weight:600;
    cursor:pointer; border:none; transition:all .15s; white-space:nowrap;
    letter-spacing:.01em;
  }
  .vs-btn-ghost { background:transparent; color:var(--n600); border:1px solid var(--n200); }
  .vs-btn-ghost:hover:not(:disabled) { background:var(--n50); color:var(--n900); border-color:var(--n300); }
  .vs-btn-primary { background:var(--blue); color:#fff; box-shadow:0 1px 3px rgba(37,99,235,.35); }
  .vs-btn-primary:hover:not(:disabled) { background:var(--blue-h); box-shadow:0 2px 6px rgba(37,99,235,.4); }
  .vs-btn-green { background:var(--green); color:#fff; box-shadow:0 1px 3px rgba(5,150,105,.35); }
  .vs-btn-green:hover:not(:disabled) { background:var(--green-d); }
  .vs-btn:disabled { opacity:.4; cursor:not-allowed; box-shadow:none; }
  .vs-btn-icon { width:32px; padding:0; justify-content:center; }

  /* Dropdown */
  .vs-ddw { position:relative; }
  .vs-dd {
    position:absolute; top:calc(100% + 6px); right:0;
    background:var(--n0); border:1px solid var(--n200);
    border-radius:var(--r-lg);
    box-shadow: 0 8px 24px rgba(0,0,0,.10), 0 2px 8px rgba(0,0,0,.06);
    min-width:190px; z-index:500; overflow:hidden;
    animation: vsSlideIn .12s ease-out;
  }
  @keyframes vsSlideIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }
  .vs-dd-item {
    display:flex; align-items:center; gap:10px;
    padding:11px 16px; font-size:12px; font-weight:500;
    color:var(--n600); cursor:pointer;
    transition:background .1s, color .1s;
  }
  .vs-dd-item:hover { background:var(--n50); color:var(--n900); }
  .vs-dd-item:first-child { border-radius:var(--r-lg) var(--r-lg) 0 0; }
  .vs-dd-item:last-child  { border-radius:0 0 var(--r-lg) var(--r-lg); }
  .vs-dd-sep { height:1px; background:var(--n100); margin:2px 0; }

  /* ── Filter bar ── */
  .vs-filterbar {
    background:var(--n0);
    border-bottom:1px solid var(--n200);
    padding:10px 20px;
    display:flex; align-items:flex-end; gap:12px; flex-wrap:wrap;
  }
  .vs-fg { display:flex; flex-direction:column; gap:4px; }
  .vs-fg-grow { flex:1; min-width:200px; }
  .vs-fg-date { min-width:158px; }
  .vs-fl { font-size:10px; font-weight:600; color:var(--n400); letter-spacing:.06em; text-transform:uppercase; }
  .vs-fi {
    height:32px; padding:0 10px;
    background:var(--n50); border:1.5px solid var(--n200);
    border-radius:var(--r-sm);
    font-family:var(--font); font-size:12px; color:var(--n900); outline:none;
    transition:border-color .15s, box-shadow .15s;
  }
  .vs-fi:focus { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-s); }
  .vs-fi.err { border-color:var(--red); box-shadow:0 0 0 3px var(--red-s); }
  .vs-fi-mono { font-family:'Courier New',monospace; font-size:11px; }
  .vs-fi-date { color-scheme:light; }

  /* Zoom control */
  .vs-zoom {
    display:flex; align-items:center;
    border:1.5px solid var(--n200); border-radius:var(--r-sm);
    overflow:hidden; background:var(--n50); height:32px;
  }
  .vs-zoom-btn {
    width:28px; height:100%; background:transparent; border:none;
    cursor:pointer; font-size:16px; font-weight:300; color:var(--n500);
    display:flex; align-items:center; justify-content:center;
    transition:background .1s, color .1s;
  }
  .vs-zoom-btn:hover { background:var(--n100); color:var(--n900); }
  .vs-zoom-val { width:44px; text-align:center; font-size:11px; font-weight:600; color:var(--n600); border-left:1px solid var(--n200); border-right:1px solid var(--n200); }

  /* ── Preview area ── */
  .vs-preview {
    overflow: auto;
    background: #f5f7fb;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 24px 32px;
    gap: 0;
  }
  .vs-preview::-webkit-scrollbar { width:8px; height:8px; }
  .vs-preview::-webkit-scrollbar-track { background:transparent; }
  .vs-preview::-webkit-scrollbar-thumb { background:var(--n300); border-radius:4px; }

  /* Report workspace — free canvas, no page boundary */
  .vs-sheet {
    position: relative;
    flex-shrink: 0;
    transform-origin: top center;
    /* no background, no border, no shadow — content floats on the workspace */
  }

  /* Canvas elements */
  .vs-el { position:absolute; overflow:visible; box-sizing:border-box; }
  .vs-text-el { width:100%; height:100%; display:flex; align-items:center; padding:0 6px; }

  /* Table */
  .vs-tbl-wrap { width:100%; overflow:visible; }
  .vs-tbl { border-collapse:collapse; table-layout:fixed; }
  .vs-tbl th {
    background:#1e3a8a; color:#fff; padding:7px 10px;
    font-weight:600; font-size:11px; text-align:left;
    letter-spacing:.03em; white-space:nowrap;
    border:1px solid #1e3a8a;
  }
  .vs-tbl td {
    padding:6px 10px; font-size:11px; color:var(--n700);
    white-space:nowrap; border:1px solid var(--n200);
    transition:background .1s;
  }
  .vs-tbl tbody tr:hover td { background:var(--blue-s); }
  .vs-tbl tbody tr:nth-child(even) td { background:var(--n50); }
  .vs-tbl tbody tr:nth-child(even):hover td { background:var(--blue-s); }
  .vs-tbl-empty td { text-align:center; color:var(--n400); padding:20px; font-style:italic; }

  /* States */
  .vs-state { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:60px; width:100%; }
  .vs-state-card {
    background:var(--n0); border:1px solid var(--n200);
    border-radius:var(--r-xl); padding:36px 48px;
    display:flex; flex-direction:column; align-items:center; gap:14px;
    box-shadow:var(--sh-md); max-width:380px; text-align:center;
  }
  .vs-state-icon {
    width:52px; height:52px; border-radius:var(--r-lg);
    background:var(--n100); border:1px solid var(--n200);
    display:flex; align-items:center; justify-content:center;
  }
  .vs-state-title { font-size:15px; font-weight:700; color:var(--n900); }
  .vs-state-sub   { font-size:12px; color:var(--n500); line-height:1.6; }
  .vs-loader {
    width:28px; height:28px;
    border:3px solid var(--blue-b); border-top-color:var(--blue);
    border-radius:50%; animation:vsspin .65s linear infinite;
  }
  @keyframes vsspin { to { transform:rotate(360deg); } }
  .vs-spin-sm {
    width:12px; height:12px;
    border:2px solid rgba(255,255,255,.3); border-top-color:#fff;
    border-radius:50%; animation:vsspin .65s linear infinite;
  }
  .vs-err-card {
    background:var(--red-s); border:1px solid var(--red-b);
    border-radius:var(--r-lg); padding:18px 24px; max-width:500px; text-align:center;
  }
  .vs-err-t { font-size:10px; font-weight:700; color:var(--red); text-transform:uppercase; letter-spacing:.08em; margin-bottom:8px; }
  .vs-err-m { font-size:12px; color:var(--n700); line-height:1.6; }

  /* ── Status bar ── */
  .vs-status {
    background:var(--n900); display:flex; align-items:center; gap:0;
    padding:0; font-size:10px; color:rgba(255,255,255,.5);
    overflow:hidden;
  }
  .vs-status-seg { padding:0 12px; height:100%; display:flex; align-items:center; gap:6px; border-right:1px solid rgba(255,255,255,.08); }
  .vs-status-ok  { color:#4ade80; font-weight:600; }
  .vs-status-val { color:rgba(255,255,255,.75); }
  .vs-status-end { margin-left:auto; border-right:none; border-left:1px solid rgba(255,255,255,.08); }

  /* ── Transitions ── */
  * { -webkit-font-smoothing:antialiased; }
`;

// ── Icons ─────────────────────────────────────────────────────────────────────
const IPlay    = ()=><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21"/></svg>;
const IRefresh = ()=><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>;
const ICheck   = ()=><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IDownload= ()=><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IChevron = ()=><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>;
const IDoc     = ()=><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;

// ── Component ─────────────────────────────────────────────────────────────────
export default function ReportViewer() {
  const { connection } = useReportStore();

  const [reports,   setReports]   = useState<ReportItem[]>([]);
  const [reportId,  setReportId]  = useState<number|"">("");
  const [rawParams, setRawParams] = useState("{}");
  const [zoom,      setZoom]      = useState(100);

  const [result,    setResult]    = useState<CanvasResult|null>(null);
  const [loading,   setLoading]   = useState(false);
  const [err,       setErr]       = useState<string|null>(null);
  const [meta,      setMeta]      = useState<{ms:number;ts:string;rows:number;name:string}|null>(null);
  const [exporting, setExporting] = useState<"pdf"|"excel"|null>(null);
  const [showDD,    setShowDD]    = useState(false);
  const ddRef = useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const h=(e:MouseEvent)=>{ if(ddRef.current&&!ddRef.current.contains(e.target as Node)) setShowDD(false); };
    document.addEventListener("mousedown",h); return ()=>document.removeEventListener("mousedown",h);
  },[]);

  useEffect(()=>{
    if(!connection) return;
    serverFetch(connection,"/reports/db").then(r=>r.json()).then(d=>{ if(Array.isArray(d)) setReports(d); }).catch(()=>{});
  },[connection]);

  useEffect(()=>{
    const h=(e:KeyboardEvent)=>{ if((e.ctrlKey||e.metaKey)&&e.key==="Enter") run(); };
    window.addEventListener("keydown",h); return ()=>window.removeEventListener("keydown",h);
  },[reportId,rawParams,connection]);

  const params = (()=>{ try{return{ok:true,v:JSON.parse(rawParams||"{}")}}catch{return{ok:false,v:{}}} })();
  const selRpt  = reports.find(r=>r.id===reportId);
  const canRun  = !!connection && reportId!=="" && params.ok && !loading && !exporting;

  function injectDate(key:string, val:string){
    try{ const p=JSON.parse(rawParams||"{}"); if(val) p[key]=val; else delete p[key]; setRawParams(JSON.stringify(p)); }catch{}
  }

  async function run(){
    if(!canRun||!connection) return;
    setLoading(true); setErr(null); setResult(null);
    const t0=Date.now();
    try{
      const res=await serverFetch(connection,"/reports/render-db",{method:"POST",body:JSON.stringify({id:reportId,format:"view",parameters:params.v})});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error||`HTTP ${res.status}`);
      setResult(data);
      const rows=data.elements?.filter((e:any)=>e.type==="table").reduce((s:number,e:any)=>s+(e.rows?.length??0),0)??0;
      setMeta({ms:Date.now()-t0,ts:new Date().toLocaleTimeString("es-CO"),rows,name:selRpt?.nombre??String(reportId)});
    }catch(e:unknown){ setErr(e instanceof Error?e.message:"Error al generar el reporte"); }
    finally{ setLoading(false); }
  }

  async function doExport(fmt:"pdf"|"excel"){
    if(!connection||reportId==="") return;
    setExporting(fmt); setShowDD(false);
    try{
      const res=await serverFetch(connection,"/reports/render-db",{method:"POST",body:JSON.stringify({id:reportId,format:fmt,parameters:params.v})});
      if(!res.ok){const d=await res.json().catch(()=>({}));throw new Error(d.error||`HTTP ${res.status}`);}
      const blob=await res.blob();
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a"); a.href=url; a.download=`${selRpt?.nombre??"reporte"}.${fmt==="pdf"?"pdf":"xlsx"}`; a.click();
      URL.revokeObjectURL(url);
    }catch(e:unknown){alert(e instanceof Error?e.message:"Error al exportar");}
    finally{setExporting(null);}
  }

  const canvasH = result ? Math.max(result.height,...result.elements.map(e=>e.y+e.height+24)) : 0;

  if(!connection) return (
    <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,background:"#f1f5f9",fontFamily:"Inter,system-ui,sans-serif"}}>
      <div style={{width:56,height:56,borderRadius:14,background:"linear-gradient(135deg,#1e40af,#3b82f6)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 12px rgba(37,99,235,.35)"}}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
      </div>
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:16,fontWeight:700,color:"#0f172a",marginBottom:4}}>prismar · Visor de Reportes</div>
        <div style={{fontSize:13,color:"#64748b"}}>Conéctate a un servidor de informes para continuar</div>
      </div>
    </div>
  );

  return(
    <>
      <style>{CSS}</style>
      <div className="vs">

        {/* ── Topbar ── */}
        <header className="vs-topbar">

          <div className="vs-brand">
            <div className="vs-brand-logo">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </div>
            <span className="vs-brand-name">prismar</span>
            <span className="vs-brand-dot">·</span>
            <span className="vs-brand-sub">Reportes</span>
          </div>

          <div className="vs-report-area">
            <div className="vs-report-selector">
              <span className={`vs-report-indicator${!selRpt?" inactive":""}`}/>
              <select className="vs-report-select" value={reportId}
                onChange={e=>setReportId(+e.target.value||"")}>
                <option value="">Selecciona un reporte...</option>
                {reports.map(r=><option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
              <IChevron/>
            </div>
          </div>

          <div className="vs-actions">
            <button className="vs-btn vs-btn-icon vs-btn-ghost" onClick={run} disabled={!canRun||loading} title="Actualizar">
              {loading?<div className="vs-spin-sm" style={{border:"2px solid var(--blue-b)",borderTopColor:"var(--blue)"}}/>:<IRefresh/>}
            </button>
            <button className="vs-btn vs-btn-green" onClick={run} disabled={!canRun} title="Ctrl+Enter">
              {loading?<><div className="vs-spin-sm"/>Generando...</>:<><IPlay/>Generar</>}
            </button>
            <div className="vs-ddw" ref={ddRef}>
              <button className="vs-btn vs-btn-primary" onClick={()=>setShowDD(v=>!v)} disabled={!result||!!exporting}>
                {exporting?<><div className="vs-spin-sm"/>{exporting}...</>:<><IDownload/>Exportar</>}
              </button>
              {showDD&&(
                <div className="vs-dd">
                  <div className="vs-dd-item" onClick={()=>doExport("pdf")}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    Descargar PDF
                  </div>
                  <div className="vs-dd-sep"/>
                  <div className="vs-dd-item" onClick={()=>doExport("excel")}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
                    Descargar Excel
                  </div>
                </div>
              )}
            </div>
          </div>

        </header>

        {/* ── Filter bar ── */}
        <div className="vs-filterbar">
          <div className="vs-fg vs-fg-grow" style={{maxWidth:360}}>
            <span className="vs-fl">Parámetros JSON</span>
            <input className={`vs-fi vs-fi-mono${!params.ok?" err":""}`}
              value={rawParams} onChange={e=>setRawParams(e.target.value)}
              placeholder='{"_estado":"Activo"}'
              title={!params.ok?"JSON inválido":"Parámetros"}/>
          </div>
          <div className="vs-fg vs-fg-date">
            <span className="vs-fl">Fecha inicial</span>
            <input type="date" className="vs-fi vs-fi-date" style={{minWidth:148}} onChange={e=>injectDate("_fecha_desde",e.target.value)}/>
          </div>
          <div className="vs-fg vs-fg-date">
            <span className="vs-fl">Fecha final</span>
            <input type="date" className="vs-fi vs-fi-date" style={{minWidth:148}} onChange={e=>injectDate("_fecha_hasta",e.target.value)}/>
          </div>
          <div className="vs-fg">
            <span className="vs-fl">Zoom</span>
            <div className="vs-zoom">
              <button className="vs-zoom-btn" onClick={()=>setZoom(z=>Math.max(25,z-25))}>−</button>
              <span className="vs-zoom-val">{zoom}%</span>
              <button className="vs-zoom-btn" onClick={()=>setZoom(z=>Math.min(200,z+25))}>+</button>
            </div>
          </div>
        </div>

        {/* ── Preview ── */}
        <main className="vs-preview">

          {!result&&!err&&!loading&&(
            <div className="vs-state">
              <div className="vs-state-card">
                <div className="vs-state-icon"><IDoc/></div>
                <div className="vs-state-title">Sin reporte generado</div>
                <div className="vs-state-sub">Selecciona un reporte arriba y presiona <strong>Generar</strong> para visualizarlo aquí</div>
              </div>
            </div>
          )}

          {loading&&(
            <div className="vs-state">
              <div className="vs-state-card">
                <div className="vs-loader"/>
                <div className="vs-state-title">Generando reporte...</div>
                <div className="vs-state-sub">Consultando datos y construyendo el layout</div>
              </div>
            </div>
          )}

          {err&&!loading&&(
            <div className="vs-state">
              <div className="vs-err-card">
                <div className="vs-err-t">Error al ejecutar</div>
                <div className="vs-err-m">{err}</div>
              </div>
              <button className="vs-btn vs-btn-ghost" onClick={run}>Reintentar</button>
            </div>
          )}

          {result&&!loading&&(
            <div style={{ position:"relative", width:result.width*(zoom/100), height:canvasH*(zoom/100) }}>
              <div className="vs-sheet" style={{
                width:    result.width,
                height:   canvasH,
                transform:`scale(${zoom/100})`,
                transformOrigin: "top left",
                position: "absolute", top:0, left:0,
              }}>
              {result.elements.map(el=><VSElement key={el.id} el={el}/>)}
              </div>
            </div>
          )}

        </main>

        {/* ── Status bar ── */}
        <footer className="vs-status">
          {loading?(
            <div className="vs-status-seg">
              <div className="vs-spin-sm"/>
              <span>Generando...</span>
            </div>
          ):meta&&result?(
            <>
              <div className="vs-status-seg"><span className="vs-status-ok"><ICheck/></span><span className="vs-status-ok">OK</span></div>
              <div className="vs-status-seg"><span className="vs-status-val">{meta.ms}ms</span></div>
              <div className="vs-status-seg"><span className="vs-status-val">{meta.ts}</span></div>
              <div className="vs-status-seg"><span className="vs-status-val">{meta.rows} fila{meta.rows!==1?"s":""}</span></div>
              <div className="vs-status-seg"><span className="vs-status-val">{result.elements.length} elementos</span></div>
            </>
          ):(
            <div className="vs-status-seg"><span>Listo</span></div>
          )}
          <div className="vs-status-seg vs-status-end">
            <span>{selRpt?.nombre??""}{connection?.name?` · ${connection.name}`:""}</span>
          </div>
        </footer>

      </div>
    </>
  );
}

// ── Canvas Element Renderer ───────────────────────────────────────────────────
function VSElement({el}:{el:ResolvedEl}){
  const tblCols = el.tableColumns
    ? el.tableColumns
    : (el.columns??[]).map(h=>({header:h,width:120}));
  const tblW = tblCols.reduce((s,c)=>s+c.width,0)||el.width;

  return(
    <div className="vs-el" style={{left:el.x,top:el.y,width:el.width,height:el.type==="table"?"auto":(el.height||100)}}>

      {el.type==="text"&&(
        <div className="vs-text-el" style={{
          height:         el.height,
          fontSize:       el.style?.fontSize||13,
          fontWeight:     el.style?.bold?600:400,
          fontStyle:      el.style?.italic?"italic":"normal",
          textDecoration: el.style?.underline?"underline":"none",
          justifyContent: el.style?.align==="center"?"center":el.style?.align==="right"?"flex-end":"flex-start",
          color:          el.style?.color||"#0f172a",
          background:     el.style?.background||"transparent",
        }}>
          {el.text??""}
        </div>
      )}

      {el.type==="table"&&(
        <div className="vs-tbl-wrap">
          <table className="vs-tbl" style={{width:tblW}}>
            <colgroup>{tblCols.map((c,i)=><col key={i} style={{width:c.width}}/>)}</colgroup>
            <thead>
              <tr>
                {tblCols.map((c,i)=>(
                  <th key={i} style={{
                    textAlign:(c.headerStyle?.align||"left") as any,
                    fontSize: c.headerStyle?.fontSize||11,
                    fontWeight:700, width:c.width,
                  }}>
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(el.rows??[]).map((row,ri)=>(
                <tr key={ri}>
                  {row.map((cell,ci)=>(
                    <td key={ci} style={{
                      textAlign:(tblCols[ci]?.bodyStyle?.align||"left") as any,
                      fontSize: tblCols[ci]?.bodyStyle?.fontSize||11,
                      width: tblCols[ci]?.width,
                    }}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              {(!el.rows||el.rows.length===0)&&(
                <tr className="vs-tbl-empty"><td colSpan={tblCols.length||1}>Sin datos</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {el.type==="image"&&(
        <div style={{
          width:el.width, height:el.height||100,
          border: el.noBorder ? "none" : "1px solid #e2e8f0",
          borderRadius:3, overflow:"hidden", boxSizing:"border-box" as any,
          background:"transparent",
        }}>
          {el.src
            ?<img src={el.src} alt="" style={{display:"block",width:"100%",height:"100%",objectFit:"contain"}}
                onError={e=>{(e.target as HTMLImageElement).style.display="none";}}/>
            :<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:"#f1f5f9",color:"#94a3b8",fontSize:11}}>🖼</div>
          }
        </div>
      )}

      {el.type==="line"&&(
        <svg style={{display:"block",width:el.width,height:Math.max(el.height,4)}}>
          <line x1="0" y1="50%" x2="100%" y2="50%"
            stroke={el.style?.borderColor||"#334155"}
            strokeWidth={el.style?.borderWidth||2}/>
        </svg>
      )}

      {el.type==="rectangle"&&(
        <div style={{
          width:el.width, height:el.height,
          border:`${el.style?.borderWidth||1}px solid ${el.style?.borderColor||"#334155"}`,
          background:el.style?.background||"transparent",
          borderRadius:2,
        }}/>
      )}

    </div>
  );
}