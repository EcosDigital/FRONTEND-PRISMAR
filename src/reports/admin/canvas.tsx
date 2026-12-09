/**
 * ReportCanvas.tsx — prismar designer
 * SaaS-grade visual design. Logic identical to previous version.
 */
import { useState, useRef, useCallback, useEffect } from "react";

// ── Types (unchanged) ─────────────────────────────────────────────────────────
export interface CanvasStyle {
  fontSize?: number; bold?: boolean; italic?: boolean; underline?: boolean;
  align?: "left"|"center"|"right"; color?: string; background?: string;
  borderColor?: string; borderWidth?: number;
}
export interface Binding { dataSet: string; field: string; }
export interface TableCell { text?: string; field?: string; style?: CanvasStyle; }
export interface TableColumnDef { header: TableCell; body: TableCell; width: number; }
export interface CanvasElement {
  id: string; type: "text"|"table"|"image"|"line"|"rectangle";
  x: number; y: number; width: number; height: number;
  text?: string; style?: CanvasStyle; binding?: Binding;
  dataSet?: string; columnDefs?: TableColumnDef[]; src?: string;
  noBorder?: boolean; // image: hide border in render, show guide in designer
}
export interface CanvasBody { type:"canvas"; width:number; height:number; elements:CanvasElement[]; }
export interface DSField { dsName:string; fieldName:string; }
interface EDRDataSet { id:string; name:string; fields?:string[]; }
interface Props {
  canvas: CanvasBody; dataSets: EDRDataSet[];
  onChange: (c:CanvasBody) => void;
  onRefreshFields?: () => Promise<void>;
}

const uid  = () => "_" + Math.random().toString(36).slice(2,9);
const SNAP = 4;
const snap = (v:number) => Math.round(v/SNAP)*SNAP;
const COL_W = 130;
type Dir = "nw"|"n"|"ne"|"e"|"se"|"s"|"sw"|"w";
const DIRS: Dir[] = ["nw","n","ne","e","se","s","sw","w"];

// ── Design tokens ─────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  /* ─────────────────────────────────────────────────────────────────────────
     Design tokens
  ───────────────────────────────────────────────────────────────────────── */
  .rc {
    --font: 'Inter', system-ui, sans-serif;

    /* neutrals */
    --n0:  #ffffff;
    --n50: #f8fafc;
    --n100:#f1f5f9;
    --n200:#e2e8f0;
    --n300:#cbd5e1;
    --n400:#94a3b8;
    --n500:#64748b;
    --n600:#475569;
    --n700:#334155;
    --n900:#0f172a;

    /* brand */
    --blue:    #2563eb;
    --blue-h:  #1d4ed8;
    --blue-s:  #eff6ff;
    --blue-b:  #bfdbfe;
    --blue-m:  #dbeafe;

    /* semantic */
    --green:   #059669;
    --red:     #ef4444;
    --red-s:   #fef2f2;
    --red-b:   #fecaca;
    --amber:   #d97706;

    /* surfaces */
    --sur:     var(--n0);
    --sur2:    var(--n50);
    --sur3:    var(--n100);
    --bdr:     var(--n200);
    --bdr2:    var(--n300);
    --tx:      var(--n900);
    --tx2:     var(--n600);
    --tx3:     var(--n400);

    /* radii */
    --r-xs: 4px; --r-sm: 6px; --r-md: 8px; --r-lg: 10px;

    /* shadows */
    --sh-sm: 0 1px 2px rgba(0,0,0,.05);
    --sh-md: 0 2px 8px rgba(0,0,0,.08), 0 0 0 1px rgba(0,0,0,.04);
    --sh-lg: 0 4px 20px rgba(0,0,0,.10), 0 0 0 1px rgba(0,0,0,.04);
    --sh-sel: 0 0 0 2px var(--blue), 0 2px 8px rgba(37,99,235,.15);

    font-family: var(--font);
    display: grid;
    grid-template-columns: 188px 1fr 240px;
    height: 100%;
    overflow: hidden;
    background: var(--sur2);
    color: var(--tx);
  }

  /* ── Left panel ── */
  .rc-left {
    background: var(--sur);
    border-right: 1px solid var(--bdr);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .rc-panel-title {
    padding: 14px 14px 0;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--tx3);
    margin-bottom: 8px;
  }

  .rc-sec { padding: 0 10px 10px; border-bottom: 1px solid var(--bdr); }

  /* component chips */
  .rc-chips { display: flex; flex-direction: column; gap: 3px; }
  .rc-chip {
    display: flex; align-items: center; gap: 9px;
    padding: 7px 10px;
    border-radius: var(--r-sm);
    border: 1px solid var(--bdr);
    background: var(--sur2);
    cursor: grab;
    font-size: 12px;
    font-weight: 500;
    color: var(--tx2);
    transition: background .1s, border-color .1s, color .1s, transform .1s;
    user-select: none;
  }
  .rc-chip:hover {
    background: var(--blue-s);
    border-color: var(--blue-b);
    color: var(--blue);
  }
  .rc-chip:active { cursor: grabbing; transform: scale(.97); }
  .rc-chip-icon {
    width: 22px; height: 22px;
    border-radius: var(--r-xs);
    background: var(--sur3);
    border: 1px solid var(--bdr);
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; flex-shrink: 0;
    transition: background .1s;
  }
  .rc-chip:hover .rc-chip-icon { background: var(--blue-m); border-color: var(--blue-b); }

  /* dataset fields */
  .rc-ds-section { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
  .rc-ds-header {
    padding: 10px 14px 6px;
    display: flex; align-items: center;
    border-bottom: 1px solid var(--bdr);
  }
  .rc-ds-header-title {
    font-size: 10px; font-weight: 700;
    letter-spacing: .08em; text-transform: uppercase; color: var(--tx3);
    flex: 1;
  }
  .rc-refresh {
    width: 22px; height: 22px;
    border-radius: var(--r-xs); background: transparent; border: none;
    color: var(--tx3); cursor: pointer; display: flex; align-items: center;
    justify-content: center; font-size: 12px; transition: all .1s;
  }
  .rc-refresh:hover { background: var(--sur3); color: var(--blue); }
  .rc-refresh:disabled { opacity: .4; cursor: not-allowed; }

  .rc-fields { flex: 1; overflow-y: auto; padding: 6px 8px; }
  .rc-fields::-webkit-scrollbar { width: 4px; }
  .rc-fields::-webkit-scrollbar-track { background: transparent; }
  .rc-fields::-webkit-scrollbar-thumb { background: var(--n200); border-radius: 2px; }

  .rc-ds-group { margin-bottom: 4px; }
  .rc-ds-name {
    display: flex; align-items: center; gap: 6px;
    padding: 5px 6px; border-radius: var(--r-sm);
    cursor: pointer; font-size: 11px; font-weight: 600; color: var(--tx);
    transition: background .1s;
  }
  .rc-ds-name:hover { background: var(--sur3); }
  .rc-ds-chevron { font-size: 8px; color: var(--tx3); transition: transform .15s; }
  .rc-ds-chevron.open { transform: rotate(90deg); }
  .rc-ds-icon { font-size: 12px; }

  .rc-field {
    display: flex; align-items: center; gap: 6px;
    padding: 4px 6px 4px 20px;
    border-radius: var(--r-sm);
    cursor: grab; font-size: 11px; color: var(--tx2);
    transition: background .1s, color .1s;
    user-select: none;
  }
  .rc-field:hover { background: var(--blue-s); color: var(--blue); }
  .rc-field:active { cursor: grabbing; }
  .rc-field-dot {
    width: 5px; height: 5px; border-radius: 50%;
    background: var(--n300); flex-shrink: 0;
    transition: background .1s;
  }
  .rc-field:hover .rc-field-dot { background: var(--blue-b); }
  .rc-no-fields { font-size: 10px; color: var(--tx3); padding: 4px 6px 4px 20px; }

  /* ── Canvas center ── */
  .rc-center {
    position: relative; overflow: auto;
    /* Neutral mid-grey — clearly distinct from white sidebars, not distracting */
    background: #dde1e9;
  }
  .rc-center::-webkit-scrollbar { width: 8px; height: 8px; }
  .rc-center::-webkit-scrollbar-track { background: transparent; }
  .rc-center::-webkit-scrollbar-thumb { background: var(--n300); border-radius: 4px; }
  .rc-workspace { position: relative; min-width: 2400px; min-height: 2400px; }
  .rc-drop-overlay {
    position: absolute; inset: 0;
    border: 2px dashed var(--blue);
    background: rgba(37,99,235,.04);
    pointer-events: none; z-index: 50;
  }

  /* ── Canvas elements ── */
  .rc-el {
    position: absolute; box-sizing: border-box;
    transition: box-shadow .12s;
    border-radius: 3px;
  }
  /* Always-visible ghost border so elements are always distinguishable */
  .rc-el .rc-ring {
    position: absolute; inset: -1px;
    border: 1px dashed #c8cfd8;
    border-radius: 3px;
    pointer-events: none;
    transition: border .1s, box-shadow .1s;
    z-index: 2;
  }
  .rc-el:hover .rc-ring {
    border: 1.5px solid var(--blue-b);
    box-shadow: 0 0 0 3px var(--blue-s);
  }
  .rc-el.sel { z-index: 10; }
  .rc-el.sel .rc-ring {
    border: 2px solid var(--blue);
    box-shadow: 0 0 0 3px var(--blue-s);
  }

  /* resize handles */
  .rc-h {
    position: absolute; width: 8px; height: 8px;
    background: var(--n0); border: 2px solid var(--blue);
    border-radius: 2px; z-index: 20;
    box-shadow: 0 1px 3px rgba(0,0,0,.15);
    transition: transform .1s;
  }
  .rc-h:hover { transform: scale(1.3); }
  .rc-h-nw { top:-4px; left:-4px; cursor:nw-resize; }
  .rc-h-n  { top:-4px; left:50%; transform:translateX(-50%); cursor:n-resize; }
  .rc-h-ne { top:-4px; right:-4px; cursor:ne-resize; }
  .rc-h-e  { right:-4px; top:50%; transform:translateY(-50%); cursor:e-resize; }
  .rc-h-se { bottom:-4px; right:-4px; cursor:se-resize; }
  .rc-h-s  { bottom:-4px; left:50%; transform:translateX(-50%); cursor:s-resize; }
  .rc-h-sw { bottom:-4px; left:-4px; cursor:sw-resize; }
  .rc-h-w  { left:-4px; top:50%; transform:translateY(-50%); cursor:w-resize; }

  /* text element */
  .rc-text-el {
    width: 100%; height: 100%;
    display: flex; align-items: center;
    padding: 0 8px;
    overflow: hidden; white-space: nowrap;
    cursor: move;
  }

  /* binding indicator — small dot in top-right corner */
  .rc-badge-dot {
    position: absolute; top: 3px; right: 3px;
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--blue); border: 1.5px solid #fff;
    pointer-events: none;
    box-shadow: 0 0 0 1px var(--blue-b);
  }

  /* table */
  .rc-tbl-wrap { width: 100%; height: 100%; overflow: hidden; cursor: move; }
  .rc-tbl-drop { outline: 2px dashed var(--green); outline-offset: -2px; border-radius: 4px; }
  .rc-tbl { border-collapse: collapse; table-layout: fixed; }
  .rc-tbl th, .rc-tbl td {
    padding: 5px 8px; font-size: 11px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    box-sizing: border-box;
    border: 1px solid var(--n200);
  }
  .rc-tbl th {
    background: #1e3a8a; color: #fff;
    font-weight: 600; font-size: 10px;
    letter-spacing: .04em; text-transform: uppercase;
    cursor: pointer; position: relative;
    border-color: #1e3a8a;
  }
  .rc-tbl td {
    background: var(--n0); color: var(--n500);
    font-style: italic; font-size: 10px;
  }
  .rc-tbl td.bd { color: var(--blue); font-style: normal; font-weight: 500; }
  .rc-col-resize {
    position: absolute; right: 0; top: 0; bottom: 0; width: 4px;
    cursor: col-resize; z-index: 5;
  }
  .rc-col-resize:hover { background: rgba(255,255,255,.5); }
  .rc-tbl-empty th {
    background: var(--n100); color: var(--n400);
    font-style: italic; font-weight: 400; text-transform: none; letter-spacing: 0;
    border: 2px dashed var(--n300);
  }

  /* line & rect */
  .rc-line-svg { display: block; overflow: visible; }
  .rc-rect-el { width: 100%; height: 100%; }

  /* ── Right panel ── */
  .rc-right {
    background: var(--sur);
    border-left: 1px solid var(--bdr);
    display: flex; flex-direction: column;
    overflow-y: auto;
  }
  .rc-right::-webkit-scrollbar { width: 4px; }
  .rc-right::-webkit-scrollbar-thumb { background: var(--n200); border-radius: 2px; }

  .rc-prop-header {
    padding: 12px 14px;
    border-bottom: 1px solid var(--bdr);
    display: flex; align-items: center; gap: 8px;
  }
  .rc-prop-type-badge {
    display: inline-flex; align-items: center; gap: 5px;
    height: 24px; padding: 0 8px;
    background: var(--sur3); border: 1px solid var(--bdr);
    border-radius: var(--r-sm);
    font-size: 11px; font-weight: 600; color: var(--tx2);
  }
  .rc-prop-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 12px; }

  /* section groups in properties */
  .rc-prop-group { display: flex; flex-direction: column; gap: 8px; }
  .rc-prop-group-title {
    font-size: 9px; font-weight: 700; letter-spacing: .08em;
    text-transform: uppercase; color: var(--tx3);
    padding-bottom: 4px;
    border-bottom: 1px solid var(--bdr);
  }
  .rc-prop-row { display: flex; flex-direction: column; gap: 4px; }
  .rc-prop-label { font-size: 10px; font-weight: 500; color: var(--tx3); }
  .rc-prop-input {
    height: 28px; padding: 0 8px;
    background: var(--sur2);
    border: 1px solid var(--bdr);
    border-radius: var(--r-sm);
    font-family: var(--font); font-size: 11px; color: var(--tx);
    outline: none; width: 100%;
    transition: border-color .15s, box-shadow .15s;
  }
  .rc-prop-input:focus { border-color: var(--blue); box-shadow: 0 0 0 3px var(--blue-s); }
  .rc-prop-select {
    height: 28px; padding: 0 8px;
    background: var(--sur2); border: 1px solid var(--bdr);
    border-radius: var(--r-sm);
    font-family: var(--font); font-size: 11px; color: var(--tx);
    outline: none; width: 100%; cursor: pointer;
    transition: border-color .15s;
  }
  .rc-prop-select:focus { border-color: var(--blue); }
  .rc-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .rc-checkbox {
    display: flex; align-items: center; gap: 6px;
    font-size: 11px; font-weight: 500; color: var(--tx2); cursor: pointer;
  }
  .rc-checkbox input { accent-color: var(--blue); }
  .rc-divider { height: 1px; background: var(--bdr); }

  /* column rows */
  .rc-col-row { display: flex; align-items: center; gap: 4px; }
  .rc-col-row input {
    flex: 1; height: 26px; padding: 0 6px;
    background: var(--sur2); border: 1px solid var(--bdr);
    border-radius: var(--r-xs); font-size: 10px; color: var(--tx);
    outline: none; font-family: var(--font);
    transition: border-color .12s;
  }
  .rc-col-row input:focus { border-color: var(--blue); }
  .rc-col-del {
    width: 20px; height: 20px; border-radius: var(--r-xs);
    background: var(--red-s); border: 1px solid var(--red-b);
    color: var(--red); font-size: 10px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: background .1s;
  }
  .rc-col-del:hover { background: #fee2e2; }
  .rc-add-col {
    font-size: 11px; font-weight: 600; color: var(--blue);
    background: none; border: none; cursor: pointer; padding: 2px 0;
    text-align: left; display: flex; align-items: center; gap: 4px;
    transition: opacity .1s;
  }
  .rc-add-col:hover { opacity: .75; }

  /* empty state */
  .rc-empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    gap: 10px; padding: 24px; text-align: center;
  }
  .rc-empty-icon {
    width: 40px; height: 40px; border-radius: var(--r-md);
    background: var(--sur3); border: 1px solid var(--bdr);
    display: flex; align-items: center; justify-content: center; font-size: 18px;
  }
  .rc-empty-text { font-size: 11px; color: var(--tx3); line-height: 1.5; }

  /* delete button */
  .rc-delete-btn {
    margin: 4px 14px 14px;
    padding: 7px 12px;
    background: var(--red-s); border: 1px solid var(--red-b);
    border-radius: var(--r-sm); color: var(--red);
    font-size: 11px; font-weight: 600; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 5px;
    transition: background .1s;
  }
  .rc-delete-btn:hover { background: #fee2e2; }

  /* ── Scrollbar global ── */
  .rc *::-webkit-scrollbar { width: 4px; height: 4px; }
  .rc *::-webkit-scrollbar-track { background: transparent; }
  .rc *::-webkit-scrollbar-thumb { background: var(--n200); border-radius: 2px; }
`;

// ── Icons (SVG inline, consistent Heroicons style) ────────────────────────────
const IconText = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 7V4h16v3M9 20h6M12 4v16"/>
  </svg>
);
const IconTable = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>
  </svg>
);
const IconImage = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
    <path d="m21 15-5-5L5 21"/>
  </svg>
);
const IconLine = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="4" y1="12" x2="20" y2="12"/>
  </svg>
);
const IconRect = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="3" y="5" width="18" height="14" rx="2"/>
  </svg>
);
const IconRefresh = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
  </svg>
);
const IconTrash = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
);
const IconPlus = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);
const IconChevron = () => (
  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);
const IconDataset = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
  </svg>
);

// ── Component ─────────────────────────────────────────────────────────────────
export default function ReportCanvas({ canvas, dataSets, onChange, onRefreshFields }: Props) {
  const [selId,      setSelId]      = useState<string|null>(null);
  const [expDS,      setExpDS]      = useState<Set<string>>(new Set(dataSets.map(d=>d.id)));
  const [dropFlash,  setDropFlash]  = useState(false);
  const [dropTbl,    setDropTbl]    = useState<string|null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const wsRef     = useRef<HTMLDivElement>(null);
  const dragComp  = useRef<CanvasElement["type"]|null>(null);
  const dragField = useRef<DSField|null>(null);
  const drag      = useRef<{kind:"move"|"resize";id:string;sx:number;sy:number;ox:number;oy:number;ow:number;oh:number;h?:Dir}|null>(null);
  const colDrag   = useRef<{eid:string;ci:number;sx:number;ow:number}|null>(null);

  const els = canvas.elements;
  const sel = els.find(e=>e.id===selId)??null;

  const patch  = useCallback((id:string,p:Partial<CanvasElement>)=>{ onChange({...canvas,elements:els.map(e=>e.id===id?{...e,...p}:e)}); },[canvas,els,onChange]);
  const addEl  = useCallback((el:CanvasElement)=>{ onChange({...canvas,elements:[...els,el]}); setSelId(el.id); },[canvas,els,onChange]);
  const delEl  = useCallback((id:string)=>{ onChange({...canvas,elements:els.filter(e=>e.id!==id)}); setSelId(null); },[canvas,els,onChange]);

  const onEMD = useCallback((e:React.MouseEvent,id:string,kind:"move"|"resize",h?:Dir)=>{
    e.stopPropagation(); e.preventDefault(); setSelId(id);
    const el=els.find(x=>x.id===id)!;
    drag.current={kind,id,sx:e.clientX,sy:e.clientY,ox:el.x,oy:el.y,ow:el.width,oh:el.height,h};
  },[els]);

  useEffect(()=>{
    const mv=(e:MouseEvent)=>{
      const d=drag.current;
      if(d){
        const dx=e.clientX-d.sx, dy=e.clientY-d.sy;
        if(d.kind==="move"){ patch(d.id,{x:snap(Math.max(0,d.ox+dx)),y:snap(Math.max(0,d.oy+dy))}); return; }
        const H=d.h!; let x=d.ox,y=d.oy,w=d.ow,h=d.oh; const MIN=16;
        if(H.includes("e")) w=snap(Math.max(MIN,d.ow+dx));
        if(H.includes("s")) h=snap(Math.max(MIN,d.oh+dy));
        if(H.includes("w")){ const nw=snap(Math.max(MIN,d.ow-dx)); x=d.ox+d.ow-nw; w=nw; }
        if(H.includes("n")){ const nh=snap(Math.max(MIN,d.oh-dy)); y=d.oy+d.oh-nh; h=nh; }
        patch(d.id,{x,y,width:w,height:h});
      }
      const cd=colDrag.current;
      if(cd){
        const nw=Math.max(40,cd.ow+(e.clientX-cd.sx));
        const el=els.find(x=>x.id===cd.eid);
        if(el?.columnDefs){ const cols=[...el.columnDefs]; cols[cd.ci]={...cols[cd.ci],width:snap(nw)}; patch(cd.eid,{columnDefs:cols}); }
      }
    };
    const up=()=>{ drag.current=null; colDrag.current=null; };
    window.addEventListener("mousemove",mv); window.addEventListener("mouseup",up);
    return ()=>{ window.removeEventListener("mousemove",mv); window.removeEventListener("mouseup",up); };
  },[els,patch]);

  const getXY=(e:React.DragEvent)=>{
    const r=wsRef.current!.getBoundingClientRect();
    return{x:snap(Math.max(0,e.clientX-r.left)),y:snap(Math.max(0,e.clientY-r.top))};
  };

  const onWSDrop=(e:React.DragEvent)=>{
    e.preventDefault(); setDropFlash(false);
    const{x,y}=getXY(e);
    if(dragComp.current){
      const t=dragComp.current;
      let el:CanvasElement;
      if(t==="text")       el={id:uid(),type:"text",      x,y,width:200,height:32, text:"Texto",style:{fontSize:13}};
      else if(t==="table") el={id:uid(),type:"table",     x,y,width:480,height:140,dataSet:"",columnDefs:[]};
      else if(t==="image") el={id:uid(),type:"image",     x,y,width:200,height:140,src:""};
      else if(t==="line")  el={id:uid(),type:"line",      x,y,width:220,height:2,  style:{borderColor:"#334155",borderWidth:2}};
      else                 el={id:uid(),type:"rectangle", x,y,width:180,height:80, style:{background:"transparent",borderColor:"#334155",borderWidth:1}};
      addEl(el); dragComp.current=null; return;
    }
    if(dragField.current){
      const f=dragField.current;
      // Show only the field name as text — binding is stored separately for render engine
      addEl({id:uid(),type:"text",x,y,width:200,height:28,text:f.fieldName,style:{fontSize:12},binding:{dataSet:f.dsName,field:f.fieldName}});
      dragField.current=null;
    }
  };

  const onElDO=(e:React.DragEvent,id:string)=>{
    if(!dragField.current) return;
    const el=els.find(x=>x.id===id);
    if(el?.type!=="table") return;
    e.preventDefault(); e.stopPropagation(); setDropTbl(id);
  };
  const onElDrop=(e:React.DragEvent,id:string)=>{
    e.preventDefault(); e.stopPropagation(); setDropTbl(null);
    if(!dragField.current) return;
    const el=els.find(x=>x.id===id);
    if(el?.type!=="table") return;
    const f=dragField.current;
    patch(id,{
      dataSet: el.dataSet||f.dsName,
      columnDefs:[...(el.columnDefs??[]),{header:{text:f.fieldName,style:{}},body:{field:f.fieldName,style:{}},width:COL_W}]
    });
    dragField.current=null;
  };

  const COMPONENTS = [
    { type:"text"      as const, icon:<IconText/>,    label:"Texto"      },
    { type:"table"     as const, icon:<IconTable/>,   label:"Tabla"      },
    { type:"image"     as const, icon:<IconImage/>,   label:"Imagen"     },
    { type:"line"      as const, icon:<IconLine/>,    label:"Línea"      },
    { type:"rectangle" as const, icon:<IconRect/>,    label:"Rectángulo" },
  ];

  return (
    <>
      <style>{CSS}</style>
      <div className="rc">

        {/* ── Left panel ── */}
        <div className="rc-left">

          {/* Components */}
          <div className="rc-sec" style={{padding:"12px 10px 10px"}}>
            <div className="rc-panel-title" style={{padding:0,marginBottom:8}}>Componentes</div>
            <div className="rc-chips">
              {COMPONENTS.map(({type,icon,label})=>(
                <div key={type} className="rc-chip" draggable
                  onDragStart={()=>{ dragComp.current=type; dragField.current=null; }}>
                  <div className="rc-chip-icon">{icon}</div>
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Datasets */}
          <div className="rc-ds-section">
            <div className="rc-ds-header">
              <span className="rc-ds-header-title">Datasets</span>
              {onRefreshFields && (
                <button className="rc-refresh" disabled={refreshing}
                  onClick={async()=>{ setRefreshing(true); await onRefreshFields(); setRefreshing(false); }}
                  title="Actualizar campos">
                  {refreshing ? "⏳" : <IconRefresh/>}
                </button>
              )}
            </div>
            <div className="rc-fields">
              {dataSets.length===0 && (
                <div className="rc-no-fields">Sin datasets configurados</div>
              )}
              {dataSets.map(ds=>(
                <div key={ds.id} className="rc-ds-group">
                  <div className="rc-ds-name"
                    onClick={()=>setExpDS(prev=>{const n=new Set(prev);n.has(ds.id)?n.delete(ds.id):n.add(ds.id);return n;})}>
                    <span className={`rc-ds-chevron${expDS.has(ds.id)?" open":""}`}><IconChevron/></span>
                    <span className="rc-ds-icon"><IconDataset/></span>
                    {ds.name}
                  </div>
                  {expDS.has(ds.id) && (
                    <>
                      {(ds.fields??[]).map(f=>(
                        <div key={f} className="rc-field" draggable
                          onDragStart={()=>{ dragField.current={dsName:ds.name,fieldName:f}; dragComp.current=null; }}>
                          <span className="rc-field-dot"/>
                          {f}
                        </div>
                      ))}
                      {(!ds.fields||ds.fields.length===0) && (
                        <div className="rc-no-fields">
                          {refreshing ? "Cargando..." : "Presiona ↺ para cargar"}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* ── Canvas ── */}
        <div className="rc-center" onMouseDown={()=>setSelId(null)}>
          <div ref={wsRef} className="rc-workspace"
            onDragOver={e=>{ e.preventDefault(); setDropFlash(true); }}
            onDragLeave={()=>setDropFlash(false)}
            onDrop={onWSDrop}>
            {dropFlash && <div className="rc-drop-overlay"/>}
            {els.map(el=>(
              <RCElement key={el.id} el={el}
                selected={selId===el.id}
                dropTarget={dropTbl===el.id}
                onMouseDown={onEMD}
                onElDragOver={onElDO}
                onElDrop={onElDrop}
                onColResizeStart={(ci,sx,ow)=>{ colDrag.current={eid:el.id,ci,sx,ow}; }}/>
            ))}
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="rc-right">
          {!sel
            ? <div className="rc-empty">
                <div className="rc-empty-icon">✏️</div>
                <div className="rc-empty-text">Selecciona un elemento para ver sus propiedades</div>
              </div>
            : <PropsPanel el={sel} dataSets={dataSets}
                onChange={p=>patch(sel.id,p)}
                onDelete={()=>delEl(sel.id)}/>
          }
        </div>

      </div>
    </>
  );
}

// ── Canvas Element ────────────────────────────────────────────────────────────
function RCElement({ el, selected, dropTarget, onMouseDown, onElDragOver, onElDrop, onColResizeStart }: {
  el: CanvasElement; selected: boolean; dropTarget: boolean;
  onMouseDown: (e:React.MouseEvent, id:string, k:"move"|"resize", h?:Dir)=>void;
  onElDragOver: (e:React.DragEvent, id:string)=>void;
  onElDrop: (e:React.DragEvent, id:string)=>void;
  onColResizeStart: (ci:number, sx:number, ow:number)=>void;
}) {
  const cols = el.columnDefs ?? [];
  const tblW = cols.reduce((s,c)=>s+c.width,0) || el.width;

  return (
    <div className={`rc-el${selected?" sel":""}`}
      style={{left:el.x, top:el.y, width:el.width, height:el.height}}
      onMouseDown={e=>onMouseDown(e,el.id,"move")}
      onDragOver={e=>onElDragOver(e,el.id)}
      onDrop={e=>onElDrop(e,el.id)}>

      <div className="rc-ring"/>

      {el.type==="text" && (
        <div className="rc-text-el" style={{
          fontSize:       el.style?.fontSize||13,
          fontWeight:     el.style?.bold ? 600 : 400,
          fontStyle:      el.style?.italic ? "italic" : "normal",
          textDecoration: el.style?.underline ? "underline" : "none",
          justifyContent: el.style?.align==="center" ? "center" : el.style?.align==="right" ? "flex-end" : "flex-start",
          color:          el.style?.color||"#0f172a",
          background:     el.style?.background||"transparent",
        }}>
          {el.text||""}
        </div>
      )}

      {el.type==="table" && (
        <div className={`rc-tbl-wrap${dropTarget?" rc-tbl-drop":""}`}>
          <table className="rc-tbl" style={{width:tblW}}>
            <colgroup>{cols.map((c,i)=><col key={i} style={{width:c.width}}/>)}</colgroup>
            <thead>
              <tr className={cols.length===0?"rc-tbl-empty":""}>
                {cols.length===0
                  ? <th style={{width:el.width}}>Arrastra campos aquí o agrega columnas</th>
                  : cols.map((c,i)=>(
                    <th key={i}>
                      {c.header.text||`Col ${i+1}`}
                      <div className="rc-col-resize"
                        onMouseDown={e=>{ e.stopPropagation(); e.preventDefault(); onColResizeStart(i,e.clientX,c.width); }}/>
                    </th>
                  ))
                }
              </tr>
            </thead>
            <tbody>
              <tr>
                {cols.length===0
                  ? <td style={{color:"#94a3b8"}}>—</td>
                  : cols.map((c,i)=>(
                    <td key={i} className={c.body.field?"bd":""}>
                      {c.body.field ? `{${c.body.field}}` : "—"}
                    </td>
                  ))
                }
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {el.type==="image" && (
        <div style={{
          width:"100%", height:"100%", position:"relative",
          // Designer guide: always show a subtle dashed border so element is locatable
          // noBorder only hides the visual border in the rendered output (visor/export)
          border: el.noBorder ? "1px dashed #bfdbfe" : "1px solid #e2e8f0",
          borderRadius: 3, overflow:"hidden", background: el.src ? "transparent" : "#f8fafc",
          boxSizing:"border-box",
        }}>
          {el.src
            ? <img src={el.src} alt="" style={{width:"100%",height:"100%",objectFit:"contain",display:"block"}}/>
            : <div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",color:"#94a3b8",fontSize:11,flexDirection:"column",gap:4}}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                <span>Sin imagen</span>
              </div>
          }
          {el.noBorder && (
            <div style={{position:"absolute",inset:0,border:"1px dashed #bfdbfe",borderRadius:3,pointerEvents:"none"}}/>
          )}
        </div>
      )}

      {el.type==="line" && (
        <svg className="rc-line-svg" width={el.width} height={Math.max(el.height,4)}>
          <line x1="0" y1="50%" x2="100%" y2="50%"
            stroke={el.style?.borderColor||"#334155"}
            strokeWidth={el.style?.borderWidth||2}/>
        </svg>
      )}

      {el.type==="rectangle" && (
        <div className="rc-rect-el" style={{
          border:`${el.style?.borderWidth||1}px solid ${el.style?.borderColor||"#334155"}`,
          background: el.style?.background||"transparent",
          borderRadius: 2,
        }}/>
      )}

      {/* Binding indicator — subtle dot only, no text label cluttering the canvas */}
      {el.binding && (
        <div className="rc-badge-dot" title={`Vinculado a: ${el.binding.dataSet}.${el.binding.field}`}/>
      )}

      {selected && DIRS.map(h=>(
        <div key={h} className={`rc-h rc-h-${h}`}
          onMouseDown={e=>{ e.stopPropagation(); onMouseDown(e,el.id,"resize",h); }}/>
      ))}
    </div>
  );
}

// ── Properties Panel ─────────────────────────────────────────────────────────
// INPUT STRATEGY: uncontrolled inputs (defaultValue, no value prop).
// This completely avoids the focus-loss bug caused by React re-renders.
// key={el.id} resets the DOM inputs when switching to a different element.
function PropsPanel({ el, dataSets, onChange, onDelete }: {
  el: CanvasElement; dataSets: EDRDataSet[];
  onChange: (p:Partial<CanvasElement>)=>void;
  onDelete: ()=>void;
}) {

  const F = ({label,children}:{label:string;children:React.ReactNode}) => (
    <div className="rc-prop-row">
      <div className="rc-prop-label">{label}</div>
      {children}
    </div>
  );

  const typeLabel = el.type==="text"?"Texto":el.type==="table"?"Tabla":el.type==="image"?"Imagen":el.type==="line"?"Línea":"Rectángulo";
  const typeIcon  = el.type==="text"?"T":el.type==="table"?"⊞":el.type==="image"?"⊡":el.type==="line"?"—":"□";

  return (
    <>
      <div className="rc-prop-header">
        <div className="rc-prop-type-badge">
          <span style={{fontWeight:700}}>{typeIcon}</span>
          {typeLabel}
        </div>
      </div>

      <div className="rc-prop-body">

        {/* Layout */}
        <div className="rc-prop-group">
          <div className="rc-prop-group-title">Layout</div>
          <div className="rc-grid2">
            <F label="X"><input className="rc-prop-input" type="number" value={el.x} onChange={e=>onChange({x:Math.max(0,+e.target.value)})}/></F>
            <F label="Y"><input className="rc-prop-input" type="number" value={el.y} onChange={e=>onChange({y:Math.max(0,+e.target.value)})}/></F>
            <F label="Ancho"><input className="rc-prop-input" type="number" value={el.width} onChange={e=>onChange({width:Math.max(10,+e.target.value)})}/></F>
            <F label="Alto"><input className="rc-prop-input" type="number" value={el.height} onChange={e=>onChange({height:Math.max(2,+e.target.value)})}/></F>
          </div>
        </div>

        {/* Text */}
        {el.type==="text" && <>
          <div className="rc-prop-group">
            <div className="rc-prop-group-title">Contenido</div>
            <F label="Texto">
              <input className="rc-prop-input"
                key={el.id + "-text"}
                defaultValue={el.text||""}
                onBlur={e => onChange({text: e.target.value})}
                onKeyDown={e => { if(e.key==="Enter"){ onChange({text:(e.target as HTMLInputElement).value}); } }}
                placeholder="Escribe el texto..."
              />
            </F>
            <F label="Binding">
              <select className="rc-prop-select"
                value={el.binding?`${el.binding.dataSet}::${el.binding.field}`:""}
                onChange={e=>{ if(!e.target.value){onChange({binding:undefined});return;} const[ds,f]=e.target.value.split("::"); onChange({binding:{dataSet:ds,field:f}}); }}>
                <option value="">Sin binding</option>
                {dataSets.flatMap(ds=>(ds.fields??[]).map(f=>(
                  <option key={`${ds.name}::${f}`} value={`${ds.name}::${f}`}>{ds.name}.{f}</option>
                )))}
              </select>
            </F>
          </div>
          <div className="rc-prop-group">
            <div className="rc-prop-group-title">Estilo</div>
            <div className="rc-grid2">
              <F label="Tamaño">
                <input className="rc-prop-input" type="number" value={el.style?.fontSize||13}
                  onChange={e=>onChange({style:{...el.style,fontSize:+e.target.value}})}/>
              </F>
              <F label="Alineación">
                <select className="rc-prop-select" value={el.style?.align||"left"}
                  onChange={e=>onChange({style:{...el.style,align:e.target.value as any}})}>
                  <option value="left">Izquierda</option>
                  <option value="center">Centro</option>
                  <option value="right">Derecha</option>
                </select>
              </F>
            </div>
            <div style={{display:"flex",gap:12}}>
              <label className="rc-checkbox">
                <input type="checkbox" checked={!!el.style?.bold} onChange={e=>onChange({style:{...el.style,bold:e.target.checked}})}/>
                Negrita
              </label>
              <label className="rc-checkbox">
                <input type="checkbox" checked={!!el.style?.italic} onChange={e=>onChange({style:{...el.style,italic:e.target.checked}})}/>
                Cursiva
              </label>
            </div>
          </div>
        </>}

        {/* Table */}
        {el.type==="table" && <>
          <div className="rc-prop-group">
            <div className="rc-prop-group-title">Datos</div>
            <F label="Dataset">
              <select className="rc-prop-select" value={el.dataSet||""}
                onChange={e=>onChange({dataSet:e.target.value})}>
                <option value="">— sin dataset —</option>
                {dataSets.map(ds=><option key={ds.id} value={ds.name}>{ds.name}</option>)}
              </select>
            </F>
          </div>
          <div className="rc-prop-group">
            <div className="rc-prop-group-title">Columnas</div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}>
              {(el.columnDefs??[]).map((col,i)=>(
                <ColRow key={i} col={col} idx={i}
                  onChangeHeader={v=>{ const c=[...(el.columnDefs??[])]; c[i]={...col,header:{...col.header,text:v}}; onChange({columnDefs:c}); }}
                  onChangeField={v=>{ const c=[...(el.columnDefs??[])]; c[i]={...col,body:{...col.body,field:v}}; onChange({columnDefs:c}); }}
                  onDelete={()=>onChange({columnDefs:(el.columnDefs??[]).filter((_,j)=>j!==i)})}/>
              ))}
              <button className="rc-add-col"
                onClick={()=>onChange({columnDefs:[...(el.columnDefs??[]),{header:{text:""},body:{field:""},width:COL_W}]})}>
                <IconPlus/> Agregar columna
              </button>
            </div>
          </div>
        </>}

        {/* Image */}
        {el.type==="image" && (
          <div className="rc-prop-group">
            <div className="rc-prop-group-title">Imagen</div>
            <F label="URL">
              <input className="rc-prop-input"
                key={el.id + "-src"}
                defaultValue={el.src||""}
                onBlur={e => onChange({src: e.target.value})}
                onKeyDown={e => { if(e.key==="Enter"){ onChange({src:(e.target as HTMLInputElement).value}); } }}
                placeholder="https://..."/>
            </F>
            <div style={{marginTop:4}}>
              <label className="rc-checkbox">
                <input type="checkbox" checked={!!el.noBorder}
                  onChange={e => onChange({noBorder: e.target.checked})}/>
                Sin borde en visor y exportación
              </label>
              <div style={{fontSize:9,color:"var(--n400)",marginTop:2,paddingLeft:18}}>
                La guía punteada siempre es visible en el diseñador
              </div>
            </div>
          </div>
        )}

        {/* Line & Rectangle */}
        {(el.type==="line"||el.type==="rectangle") && (
          <div className="rc-prop-group">
            <div className="rc-prop-group-title">Estilo</div>
            <div className="rc-grid2">
              <F label="Color">
                <input className="rc-prop-input" type="color"
                  value={el.style?.borderColor||"#334155"}
                  onChange={e=>onChange({style:{...el.style,borderColor:e.target.value}})}
                  style={{padding:2,cursor:"pointer",height:28}}/>
              </F>
              <F label="Grosor">
                <input className="rc-prop-input" type="number" min={1} max={20}
                  value={el.style?.borderWidth||(el.type==="line"?2:1)}
                  onChange={e=>onChange({style:{...el.style,borderWidth:+e.target.value}})}/>
              </F>
            </div>
            {el.type==="rectangle" && (
              <F label="Fondo">
                <input className="rc-prop-input" type="color"
                  value={el.style?.background||"#ffffff"}
                  onChange={e=>onChange({style:{...el.style,background:e.target.value}})}
                  style={{padding:2,cursor:"pointer",height:28}}/>
              </F>
            )}
          </div>
        )}

      </div>

      <button className="rc-delete-btn" onClick={onDelete}>
        <IconTrash/> Eliminar elemento
      </button>
    </>
  );
}

// ColRow — uncontrolled inputs, no focus loss
function ColRow({ col, idx, onChangeHeader, onChangeField, onDelete }: {
  col: TableColumnDef; idx: number;
  onChangeHeader: (v:string) => void;
  onChangeField:  (v:string) => void;
  onDelete:       () => void;
}) {
  return (
    <div className="rc-col-row">
      <input placeholder="Encabezado"
        key={`h-${idx}`}
        defaultValue={col.header.text||""}
        onBlur={e => onChangeHeader(e.target.value)}
        onKeyDown={e => { if(e.key==="Enter") onChangeHeader((e.target as HTMLInputElement).value); }}/>
      <input placeholder="Campo"
        key={`f-${idx}`}
        defaultValue={col.body.field||""}
        onBlur={e => onChangeField(e.target.value)}
        onKeyDown={e => { if(e.key==="Enter") onChangeField((e.target as HTMLInputElement).value); }}/>
      <button className="rc-col-del" onClick={onDelete}>✕</button>
    </div>
  );
}