// ============================================================
// FiadosModule.tsx — Módulo completo de gestión de fiados
// Prismar · Sistema POS para tiendas de barrio
// ============================================================

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ChatBubbleLeftEllipsisIcon,
  CurrencyDollarIcon,
  ClockIcon,
  UserPlusIcon,
  CheckIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { UserCircleIcon } from "@heroicons/react/24/solid";

// ─── Tipos e imports ─────────────────────────────────────────
import type {
  EstadoFiado, MovimientoFiado, Cliente,
  NuevoFiadoForm, AbonoForm,
  CuentaFiadoResponse, MovimientoFiadoResponse,
  RegistrarFiadoRequest, RegistrarAbonoRequest,
} from "./types";
import { adaptarCuenta, adaptarMovimiento } from "./types";
import {
  FiadosCuentasApi, GetHistorialCuentaApi,
  RegisterFiadoApi, RegisterAbonoApi,
} from "./api";

// IDs de comprobante definidos en 001_fiados_up.sql
// id_modulo=8, tipo_operacion 1=Fiado 2=Abono
const ID_COMP_FIADO = 1; // comprobante FI — ajustar al id real de la BD
const ID_COMP_ABONO = 2; // comprobante AB — ajustar al id real de la BD

// QR de cobro: se obtiene del campo qr_cobro_url de la cuenta
// Por defecto null hasta que el tendero lo configure
const TIENDA_QR_URL: string | null = null;

// ============================================================
// UTILIDADES
// ============================================================

const formatCOP = (valor: number): string =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);

const formatFecha = (fecha: Date): string =>
  new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short" }).format(fecha);

const estadoConfig: Record<
  EstadoFiado,
  { label: string; bg: string; text: string; dot: string }
> = {
  al_dia: {
    label: "Al día",
    bg: "bg-emerald-100 dark:bg-emerald-900/30",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  pendiente: {
    label: "Pendiente",
    bg: "bg-amber-100 dark:bg-amber-900/30",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  atrasado: {
    label: "Atrasado",
    bg: "bg-red-100 dark:bg-red-900/30",
    text: "text-red-700 dark:text-red-300",
    dot: "bg-red-500",
  },
};

const initiales = (nombre: string): string =>
  nombre
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

const colorAvatar = (id: number): string => {
  const paleta = [
    "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
    "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
    "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
    "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300",
  ];
  return paleta[id % paleta.length] || paleta[0];
};

// ============================================================
// SUBCOMPONENTES
// ============================================================

/** Badge de estado con punto de color */
const EstadoBadge: React.FC<{ estado: EstadoFiado }> = ({ estado }) => {
  const cfg = estadoConfig[estado];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium tracking-wide ${cfg.bg} ${cfg.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

// ============================================================
// ICONO WHATSAPP (SVG oficial)
// ============================================================
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

// ============================================================
// GENERADOR DE COMPROBANTE — estilo Nequi adaptado para Prismar
// ============================================================

/** Rectángulo con esquinas redondeadas (cross-browser) */
const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

/** Dibuja la ilustración de ciudad colombiana (tipo Nequi) usando solo canvas */
const dibujarCiudad = (ctx: CanvasRenderingContext2D, W: number, startY: number, H: number) => {
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = "#4f46e5";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // ── Suelo base ──────────────────────────────────────────
  ctx.beginPath();
  ctx.moveTo(0, startY + H - 20);
  ctx.lineTo(W, startY + H - 20);
  ctx.stroke();

  // ── Edificio izquierdo alto ──────────────────────────────
  const b1x = 18; const b1w = 38; const b1h = H * 0.7;
  ctx.strokeRect(b1x, startY + H - 20 - b1h, b1w, b1h);
  // Ventanas edificio 1
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.strokeRect(b1x + 6 + col * 14, startY + H - 20 - b1h + 10 + row * 18, 8, 10);
    }
  }
  // Antena
  ctx.beginPath();
  ctx.moveTo(b1x + b1w / 2, startY + H - 20 - b1h);
  ctx.lineTo(b1x + b1w / 2, startY + H - 20 - b1h - 18);
  ctx.stroke();

  // ── Edificio central bajo ancho ──────────────────────────
  const b2x = 62; const b2w = 55; const b2h = H * 0.45;
  ctx.strokeRect(b2x, startY + H - 20 - b2h, b2w, b2h);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.strokeRect(b2x + 7 + col * 16, startY + H - 20 - b2h + 10 + row * 18, 9, 10);
    }
  }

  // ── Torre con arco (tipo capilla / iglesia colonial) ─────
  const b3x = 124; const b3w = 32; const b3h = H * 0.62;
  ctx.strokeRect(b3x, startY + H - 20 - b3h + 18, b3w, b3h - 18);
  // Cúpula
  ctx.beginPath();
  ctx.arc(b3x + b3w / 2, startY + H - 20 - b3h + 18, b3w / 2, Math.PI, 0);
  ctx.stroke();
  // Cruz
  ctx.beginPath();
  ctx.moveTo(b3x + b3w / 2, startY + H - 20 - b3h - 6);
  ctx.lineTo(b3x + b3w / 2, startY + H - 20 - b3h - 22);
  ctx.moveTo(b3x + b3w / 2 - 7, startY + H - 20 - b3h - 15);
  ctx.lineTo(b3x + b3w / 2 + 7, startY + H - 20 - b3h - 15);
  ctx.stroke();
  // Ventana arco
  ctx.beginPath();
  ctx.arc(b3x + b3w / 2, startY + H - 20 - b3h + 36, 7, Math.PI, 0);
  ctx.stroke();
  ctx.strokeRect(b3x + b3w / 2 - 7, startY + H - 20 - b3h + 36, 14, 10);

  // ── Edificio moderno vidriado (derecha centro) ───────────
  const b4x = W - 130; const b4w = 48; const b4h = H * 0.75;
  ctx.strokeRect(b4x, startY + H - 20 - b4h, b4w, b4h);
  // Franjas vidrio (estilo moderno)
  for (let row = 0; row < 8; row++) {
    ctx.beginPath();
    ctx.moveTo(b4x + 2, startY + H - 20 - b4h + 10 + row * 16);
    ctx.lineTo(b4x + b4w - 2, startY + H - 20 - b4h + 10 + row * 16);
    ctx.stroke();
  }

  // ── Edificio derecha bajo ────────────────────────────────
  const b5x = W - 76; const b5w = 38; const b5h = H * 0.38;
  ctx.strokeRect(b5x, startY + H - 20 - b5h, b5w, b5h);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.strokeRect(b5x + 5 + col * 14, startY + H - 20 - b5h + 10 + row * 17, 9, 10);
    }
  }

  // ── Edificio extremo derecho ─────────────────────────────
  const b6x = W - 32; const b6w = 30; const b6h = H * 0.55;
  ctx.strokeRect(b6x, startY + H - 20 - b6h, b6w, b6h);
  for (let row = 0; row < 5; row++) {
    ctx.strokeRect(b6x + 6, startY + H - 20 - b6h + 10 + row * 16, 18, 9);
  }

  // ── Palmera (toque caribeño colombiano) ──────────────────
  const px = 172; const py = startY + H - 20;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.quadraticCurveTo(px - 4, py - 40, px + 4, py - 72);
  ctx.stroke();
  // Hojas palmera
  [[px + 4, py - 72, px + 28, py - 60, px + 16, py - 80],
   [px + 4, py - 72, px - 20, py - 58, px - 8, py - 80],
   [px + 4, py - 72, px + 4,  py - 50, px + 22, py - 70]].forEach(([x1,y1,x2,y2,x3,y3]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x2, y2, x3, y3);
    ctx.stroke();
  });

  // ── Avión pequeño (detalle Nequi) ────────────────────────
  ctx.save();
  ctx.translate(W - 50, startY + 30);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(20, 6); ctx.lineTo(0, 12);
  ctx.lineTo(4, 6); ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // ── Nubes ────────────────────────────────────────────────
  [[60, startY + 22, 20], [140, startY + 14, 14], [W - 90, startY + 28, 18]].forEach(([cx, cy, cr]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, cr as number, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + (cr as number) * 0.8, cy + 4, (cr as number) * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.restore();
};

/** Genera QR code minimalista en canvas (sin librerías externas) */
const dibujarQRSimbolico = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, texto: string) => {
  const s = size;
  const x = cx - s / 2;
  const y = cy - s / 2;

  // Fondo QR blanco
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x - 8, y - 8, s + 16, s + 16, 12);
  ctx.fill();

  // Borde QR
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  roundRect(ctx, x - 8, y - 8, s + 16, s + 16, 12);
  ctx.stroke();

  // Módulos QR simulados (patrón visual representativo)
  ctx.fillStyle = "#1f2937";
  const cell = s / 11;

  // Esquina superior izquierda — finder pattern
  const drawFinder = (ox: number, oy: number) => {
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(ox, oy, cell * 3, cell * 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ox + cell * 0.6, oy + cell * 0.6, cell * 1.8, cell * 1.8);
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(ox + cell, oy + cell, cell, cell);
  };
  drawFinder(x, y);
  drawFinder(x + s - cell * 3, y);
  drawFinder(x, y + s - cell * 3);

  // Módulos de datos (patrón pseudo-aleatorio determinístico)
  const seed = texto.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 11; col++) {
      // Saltar zonas de finder patterns
      if ((row < 4 && col < 4) || (row < 4 && col > 6) || (row > 6 && col < 4)) continue;
      const bit = (seed * (row + 1) * (col + 1) * 37 + row * 13 + col * 7) % 3 === 0;
      if (bit) {
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(x + col * cell + 1, y + row * cell + 1, cell - 1, cell - 1);
      }
    }
  }

  // Logo "P" en el centro del QR
  ctx.fillStyle = "#4f46e5";
  roundRect(ctx, cx - 14, cy - 14, 28, 28, 6);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 16px -apple-system,"Helvetica Neue",Arial,sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("P", cx, cy + 6);
};

/**
 * Carga una imagen desde una URL y la devuelve como HTMLImageElement.
 * Resuelve incluso si la carga falla (devuelve null).
 */
const cargarImagen = (url: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload  = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

/**
 * Dibuja el logo Prismar real (triángulo geométrico + wordmark)
 * directamente en canvas, idéntico al logo de la app.
 */
const dibujarLogoPrismar = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) => {
  const s = size;
  // ── Triángulo exterior (azul oscuro) ───────────────────
  ctx.beginPath();
  ctx.moveTo(cx,          cy - s * 0.55);  // vértice superior
  ctx.lineTo(cx - s * 0.5, cy + s * 0.38); // inferior izquierdo
  ctx.lineTo(cx + s * 0.5, cy + s * 0.38); // inferior derecho
  ctx.closePath();
  ctx.fillStyle = "#1e40af"; // blue-800
  ctx.fill();

  // ── Triángulo interior izquierdo (azul medio) ──────────
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.02, cy - s * 0.12);
  ctx.lineTo(cx - s * 0.32, cy + s * 0.38);
  ctx.lineTo(cx + s * 0.18, cy + s * 0.38);
  ctx.closePath();
  ctx.fillStyle = "#2563eb"; // blue-600
  ctx.fill();

  // ── Triángulo interior derecho (azul claro — brillo) ───
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.05, cy - s * 0.04);
  ctx.lineTo(cx + s * 0.18, cy + s * 0.38);
  ctx.lineTo(cx + s * 0.5,  cy + s * 0.38);
  ctx.closePath();
  ctx.fillStyle = "#60a5fa"; // blue-400
  ctx.fill();
};

/**
 * Genera el canvas del comprobante y lo devuelve (sin descargar).
 * Async porque puede cargar la imagen QR desde una URL externa.
 */
const generarCanvasComprobante = async (cliente: Cliente): Promise<HTMLCanvasElement> => {
  const SCALE  = 2;
  const W      = 480;
  const PADX   = 36;
  const cx     = W / 2;
  const f      = (w: number, s: number) =>
    `${w} ${s}px -apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif`;

  const recientes = [...cliente.movimientos]
    .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
    .slice(0, 4);

  // ── Altura dinámica ───────────────────────────────────────
  // Header degradado: 220
  // Sección datos (filas): 5 * 58 = 290
  // Sección historial: 44 + recientes*56 + 20
  // Footer: 64
  const H = 220 + 290 + 44 + recientes.length * 56 + 20 + 64;

  const canvas       = document.createElement("canvas");
  canvas.width       = W * SCALE;
  canvas.height      = H * SCALE;
  const ctx          = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);

  // ═══════════════════════════════════════════════════════
  // ZONA 1 — HEADER con gradiente profundo + identidad
  // ═══════════════════════════════════════════════════════
  const HEADER_H = 220;
  // Gradiente fiel a la landing de Prismar: azul marino → azul brillante
  const grad = ctx.createLinearGradient(0, 0, W, HEADER_H);
  grad.addColorStop(0,   "#0f2a4a"); // azul marino oscuro (navbar landing)
  grad.addColorStop(0.5, "#1e3a5f"); // azul medio (cuerpo landing)
  grad.addColorStop(1,   "#2563eb"); // azul brillante (botón CTA landing)
  ctx.fillStyle = grad;
  roundRect(ctx, 0, 0, W, HEADER_H, 0);
  ctx.fill();

  // Ilustración ciudad sobre el degradado (más visible, opacidad 0.18)
  ctx.save();
  ctx.globalAlpha = 0.18;
  dibujarCiudad(ctx, W, 40, 160);
  ctx.restore();

  // ── Logo Prismar real (triángulo geométrico) ─────────────
  ctx.save();
  ctx.shadowColor = "rgba(37,99,235,0.55)";  // blue-600 Prismar
  ctx.shadowBlur  = 18;
  dibujarLogoPrismar(ctx, cx, 52, 44);
  ctx.restore();

  // Wordmark "Prismar"
  ctx.fillStyle = "#ffffff";
  ctx.font = f(700, 20);
  ctx.textAlign = "center";
  ctx.fillText("Prismar", cx, 104);

  // Tagline
  ctx.fillStyle = "rgba(147,197,253,0.85)";  // blue-300 Prismar
  ctx.font = f(400, 11);
  ctx.fillText("Comprobante de saldo pendiente", cx, 120);

  // ── SALDO PROTAGONISTA dentro del header ─────────────────
  const saldoAccent =
    cliente.estado === "atrasado" ? "#fca5a5"   // red-300
    : cliente.estado === "pendiente" ? "#fcd34d" // amber-300
    : "#6ee7b7";                                  // emerald-300

  ctx.fillStyle = saldoAccent;
  ctx.font = f(800, 38);
  ctx.textAlign = "center";
  ctx.fillText(formatCOP(cliente.saldo), cx, 168);

  // Badge estado
  const estadoBadgeCfg: Record<EstadoFiado, { bg: string; fg: string; label: string }> = {
    al_dia:    { bg: "rgba(110,231,183,0.2)", fg: "#6ee7b7", label: "✓  Al día" },
    pendiente: { bg: "rgba(252,211,77,0.2)",  fg: "#fcd34d", label: "⏱  Pendiente" },
    atrasado:  { bg: "rgba(252,165,165,0.2)", fg: "#fca5a5", label: "⚠  En mora" },
  };
  const eb = estadoBadgeCfg[cliente.estado];
  const badgeW = 110;
  const badgeX = cx - badgeW / 2;
  roundRect(ctx, badgeX, 178, badgeW, 24, 12);
  ctx.fillStyle = eb.bg;
  ctx.fill();
  ctx.fillStyle = eb.fg;
  ctx.font = f(600, 11);
  ctx.textAlign = "center";
  ctx.fillText(eb.label, cx, 195);

  // ── QR DE COBRO parametrizable — esquina inferior derecha ─
  // TIENDA_QR_URL viene del perfil de la tienda (backend).
  // Puede ser Nequi, Bancolombia, Daviplata, etc.
  const qrS  = 76;   // tamaño caja QR
  const qrX  = W - PADX - qrS;
  const qrY  = HEADER_H - qrS - 16;
  const qrCx = qrX + qrS / 2;
  const qrCy = qrY + qrS / 2;

  // Label "Pagar con" encima del QR
  ctx.fillStyle = "rgba(147,197,253,0.85)";  // blue-300
  ctx.font = f(500, 9);
  ctx.textAlign = "center";
  ctx.fillText("Pagar con", qrCx, qrY - 12);

  // Fondo blanco de la caja QR
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, qrX - 6, qrY - 6, qrS + 12, qrS + 12, 12);
  ctx.fill();

  if (TIENDA_QR_URL) {
    // ── Imagen QR real cargada desde el backend ───────────
    const qrImg = await cargarImagen(TIENDA_QR_URL);
    if (qrImg) {
      // Dibujar imagen dentro de la caja con clip redondeado
      ctx.save();
      roundRect(ctx, qrX, qrY, qrS, qrS, 8);
      ctx.clip();
      ctx.drawImage(qrImg, qrX, qrY, qrS, qrS);
      ctx.restore();
    } else {
      // Si la imagen falla, mostrar QR simbólico de respaldo
      dibujarQRSimbolico(ctx, qrCx, qrCy, qrS, TIENDA_QR_URL);
    }
    // Etiqueta debajo — "Escanea para pagar"
    ctx.fillStyle = "rgba(147,197,253,0.85)";
    ctx.font = f(500, 8);
    ctx.textAlign = "center";
    ctx.fillText("Escanea para pagar", qrCx, qrY + qrS + 16);
  } else {
    // ── Placeholder: QR no configurado ───────────────────
    // Caja gris suave con ícono y texto indicativo
    ctx.fillStyle = "#dbeafe"; // blue-100 Prismar
    roundRect(ctx, qrX, qrY, qrS, qrS, 8);
    ctx.fill();

    // Ícono QR simplificado (3 esquinas finder)
    const cell = qrS / 8;
    const drawCorner = (ox: number, oy: number) => {
      ctx.fillStyle = "#2563eb"; // blue-600 Prismar
      ctx.fillRect(ox, oy, cell * 2.5, cell * 2.5);
      ctx.fillStyle = "#dbeafe";
      ctx.fillRect(ox + cell * 0.5, oy + cell * 0.5, cell * 1.5, cell * 1.5);
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(ox + cell, oy + cell, cell * 0.5, cell * 0.5);
    };
    const qxo = qrX + cell;
    const qyo = qrY + cell;
    drawCorner(qxo, qyo);
    drawCorner(qxo + cell * 4.5, qyo);
    drawCorner(qxo, qyo + cell * 4.5);

    ctx.fillStyle = "#1d4ed8"; // blue-700 Prismar
    ctx.font = f(500, 8);
    ctx.textAlign = "center";
    ctx.fillText("Configura", qrCx, qrY + qrS - 14);
    ctx.fillText("tu QR", qrCx, qrY + qrS - 5);

    ctx.fillStyle = "rgba(147,197,253,0.80)"; // blue-300
    ctx.font = f(400, 8);
    ctx.textAlign = "center";
    ctx.fillText("QR de cobro", qrCx, qrY + qrS + 16);
  }

  // ═══════════════════════════════════════════════════════
  // ZONA 2 — DATOS fila a fila, alineados, tipografía clara
  // ═══════════════════════════════════════════════════════
  let y = HEADER_H + 28;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, HEADER_H, W, H - HEADER_H);

  const drawFila = (
    label: string,
    value: string,
    yPos: number,
    valColor = "#111827"
  ) => {
    // Etiqueta
    ctx.fillStyle = "#9ca3af";
    ctx.font = f(400, 11);
    ctx.textAlign = "left";
    ctx.fillText(label, PADX, yPos);

    // Valor
    ctx.fillStyle = valColor;
    ctx.font = f(600, 15);
    ctx.fillText(value, PADX, yPos + 20);

    // Línea separadora suave
    ctx.strokeStyle = "#f3f4f6";
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(PADX, yPos + 34);
    ctx.lineTo(W - PADX, yPos + 34);
    ctx.stroke();
  };

  const saldoColorDatos =
    cliente.estado === "atrasado" ? "#dc2626"
    : cliente.estado === "pendiente" ? "#d97706"
    : "#16a34a";

  const estadoLabel: Record<EstadoFiado, string> = {
    al_dia: "Al día ✓", pendiente: "Pendiente", atrasado: "En mora ⚠",
  };

  const fechaStr = new Date().toLocaleDateString("es-CO", {
    day: "numeric", month: "long", year: "numeric",
  });
  const horaStr = new Date().toLocaleTimeString("es-CO", {
    hour: "2-digit", minute: "2-digit", hour12: true,
  });

  const filas: Array<{ label: string; value: string; color?: string }> = [
    { label: "Para",               value: cliente.nombre },
    { label: "¿Cuánto?",           value: formatCOP(cliente.saldo), color: saldoColorDatos },
    ...(cliente.telefono ? [{ label: "Número de contacto", value: cliente.telefono }] : []),
    { label: "Estado",             value: estadoLabel[cliente.estado], color: saldoColorDatos },
    { label: "Fecha",              value: `${fechaStr} a las ${horaStr}` },
  ];

  filas.forEach(({ label, value, color }) => {
    drawFila(label, value, y, color);
    y += 58;
  });

  // ═══════════════════════════════════════════════════════
  // ZONA 3 — HISTORIAL con diseño de lista limpio
  // ═══════════════════════════════════════════════════════
  y += 8;

  // Separador punteado
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(PADX, y);
  ctx.lineTo(W - PADX, y);
  ctx.stroke();
  ctx.setLineDash([]);
  y += 16;

  // Título sección
  ctx.fillStyle = "#6b7280";
  ctx.font = f(700, 10);
  ctx.textAlign = "left";
  ctx.letterSpacing = "0.08em";
  ctx.fillText("MOVIMIENTOS RECIENTES", PADX, y);
  ctx.letterSpacing = "0em";
  y += 18;

  recientes.forEach((m) => {
    const isAbono = m.tipo === "abono";
    const bg   = isAbono ? "#f0fdf4" : "#fff7f7";
    const dot  = isAbono ? "#16a34a" : "#dc2626";
    const valC = isAbono ? "#15803d" : "#dc2626";
    const ROW  = 44;

    // Fondo de fila
    roundRect(ctx, PADX, y, W - PADX * 2, ROW, 10);
    ctx.fillStyle = bg;
    ctx.fill();

    // Círculo tipo
    ctx.beginPath();
    ctx.arc(PADX + 18, y + ROW / 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = dot + "22"; // fondo suave
    ctx.fill();
    ctx.beginPath();
    ctx.arc(PADX + 18, y + ROW / 2, 4, 0, Math.PI * 2);
    ctx.fillStyle = dot;
    ctx.fill();

    // Tipo
    ctx.fillStyle = "#374151";
    ctx.font = f(600, 12);
    ctx.textAlign = "left";
    ctx.fillText(isAbono ? "Abono" : "Fiado", PADX + 34, y + ROW / 2 - 5);

    // Nota + fecha
    const meta = m.nota ? `${m.nota}` : formatFecha(m.fecha);
    ctx.fillStyle = "#9ca3af";
    ctx.font = f(400, 10);
    ctx.fillText(meta, PADX + 34, y + ROW / 2 + 9);

    // Valor alineado a la derecha
    ctx.fillStyle = valC;
    ctx.font = f(700, 13);
    ctx.textAlign = "right";
    ctx.fillText(`${isAbono ? "+" : "−"}${formatCOP(m.valor)}`, W - PADX - 10, y + ROW / 2 + 5);

    y += ROW + 8;
  });

  // ═══════════════════════════════════════════════════════
  // ZONA 4 — FOOTER con identidad Prismar
  // ═══════════════════════════════════════════════════════
  y += 12;

  // Línea separadora
  ctx.strokeStyle = "#f3f4f6";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PADX, y);
  ctx.lineTo(W - PADX, y);
  ctx.stroke();
  y += 14;

  // Logo pequeño
  ctx.beginPath();
  ctx.arc(cx, y + 10, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#4f46e5";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = f(800, 8);
  ctx.textAlign = "center";
  ctx.fillText("P", cx, y + 13);

  ctx.fillStyle = "#9ca3af";
  ctx.font = f(400, 10);
  ctx.fillText("Generado por Prismar · Solo válido como referencia", cx, y + 30);

  return canvas;
};

/**
 * Genera comprobante PNG estilo Nequi con ciudad colombiana,
 * lo descarga y abre WhatsApp con mensaje de recordatorio.
 */
const generarYEnviarWhatsApp = async (cliente: Cliente): Promise<void> => {
  // Reutiliza generarCanvasComprobante para no duplicar lógica
  const canvas = await generarCanvasComprobante(cliente);

  // ── Descargar PNG ─────────────────────────────────────────
  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) { resolve(); return; }
      const url = URL.createObjectURL(blob);
      const a   = document.createElement("a");
      a.href     = url;
      a.download = `comprobante-${cliente.nombre.replace(/\s+/g, "-")}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      resolve();
    }, "image/png");
  });

  // ── Abrir WhatsApp ────────────────────────────────────────
  await new Promise((r) => setTimeout(r, 800));
  const msg = encodeURIComponent(
    `Hola ${cliente.nombre.split(" ")[0]}, te envío el comprobante de tu saldo pendiente 👇`
  );
  window.open(`https://wa.me/57${cliente.telefono}?text=${msg}`, "_blank");
};

// ============================================================
// MODAL PREVIEW — Vista previa del comprobante antes de enviar
// ============================================================

const ModalPreviewComprobante: React.FC<{
  cliente: Cliente;
  onEnviar: () => void;
  onCerrar: () => void;
}> = ({ cliente, onEnviar, onCerrar }) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Generar preview al montar
  useEffect(() => {
    generarCanvasComprobante(cliente).then((canvas) => {
      setImgSrc(canvas.toDataURL("image/png"));
    });
  }, [cliente]);

  const handleEnviar = async () => {
    setEnviando(true);
    try {
      await generarYEnviarWhatsApp(cliente);
      onCerrar();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-gray-100 dark:bg-gray-950"
    >
      {/* Header — limpio, sobre fondo claro */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${colorAvatar(cliente.id)}`}>
            {initiales(cliente.nombre)}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-none">
              {cliente.nombre}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Vista previa · revisa antes de enviar</p>
          </div>
        </div>
        <button
          onClick={onCerrar}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Imagen scrolleable — centrada con sombra */}
      <div className="flex-1 overflow-y-auto py-5 px-4 flex flex-col items-center gap-4">
        {imgSrc ? (
          <motion.img
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            src={imgSrc}
            alt="Comprobante"
            className="w-full max-w-[360px] rounded-3xl shadow-2xl border border-gray-200/50"
            style={{ imageRendering: "auto" }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <svg className="w-8 h-8 animate-spin text-indigo-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V0a12 12 0 00-12 12h4z" />
            </svg>
            <p className="text-xs text-gray-400">Generando comprobante...</p>
          </div>
        )}
      </div>

      {/* Footer — botones con jerarquía clara */}
      <div className="shrink-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 px-4 pt-4 pb-8 space-y-2.5">
        <button
          onClick={handleEnviar}
          disabled={enviando || !imgSrc || !cliente.telefono}
          className={`w-full flex items-center justify-center gap-2.5 py-4 rounded-2xl font-semibold text-base transition-all active:scale-[0.98] shadow-sm ${
            !enviando && imgSrc && cliente.telefono
              ? "bg-[#25D366] hover:bg-[#1fbd5a] text-white shadow-green-200"
              : "bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed"
          }`}
        >
          {enviando ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V0a12 12 0 00-12 12h4z" />
              </svg>
              Enviando comprobante...
            </>
          ) : (
            <>
              <WhatsAppIcon className="w-5 h-5" />
              Enviar por WhatsApp
            </>
          )}
        </button>
        {!cliente.telefono && (
          <p className="text-center text-xs text-amber-500 font-medium">
            ⚠ Este cliente no tiene número registrado
          </p>
        )}
        <button
          onClick={onCerrar}
          className="w-full py-3 rounded-2xl text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          Cancelar
        </button>
      </div>
    </motion.div>
  );
};

/** Tarjeta de cliente con botones de acción en la parte inferior */
const ClienteCard: React.FC<{
  cliente: Cliente;
  onClick: (c: Cliente) => void;
  onAbono: (c: Cliente) => void;
  onWhatsApp: (c: Cliente) => void;
  onPreview: (c: Cliente) => void;
  isSelected?: boolean;
}> = ({ cliente, onClick, onAbono, onWhatsApp, onPreview, isSelected }) => {
  const tieneDeuda = cliente.saldo > 0;
  const [enviando, setEnviando] = useState(false);

  const saldoColor =
    cliente.saldo === 0
      ? "text-emerald-600 dark:text-emerald-400"
      : cliente.estado === "atrasado"
      ? "text-red-600 dark:text-red-400"
      : "text-amber-600 dark:text-amber-400";

  const handleWhatsApp = async () => {
    if (!tieneDeuda || !cliente.telefono || enviando) return;
    setEnviando(true);
    try {
      await generarYEnviarWhatsApp(cliente);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className={`rounded-2xl overflow-hidden border transition-all ${
        isSelected
          ? "border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-900/10 shadow-sm"
          : "border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md"
      }`}
    >
      {/* ── BLOQUE 1: Header — clickeable para abrir detalle ── */}
      <button
        onClick={() => onClick(cliente)}
        className="w-full flex items-center gap-4 px-5 pt-5 pb-4 text-left"
      >
        {/* Avatar */}
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${colorAvatar(cliente.id)}`}
        >
          {initiales(cliente.nombre)}
        </div>

        {/* Nombre + teléfono */}
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate leading-snug">
            {cliente.nombre}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            {cliente.telefono || "Sin teléfono"}
          </p>
        </div>

        {/* Saldo — protagonista */}
        <p className={`text-xl font-bold leading-none shrink-0 ${saldoColor}`}>
          {formatCOP(cliente.saldo)}
        </p>
      </button>

      {/* ── BLOQUE 2: Estado — fila propia ── */}
      <div className="px-5 pb-4">
        <EstadoBadge estado={cliente.estado} />
      </div>

      {/* ── Divisor ── */}
      <div className="h-px bg-gray-100 dark:bg-gray-800" />

      {/* ── BLOQUE 3: Acciones ── */}
      <div className="flex items-center gap-2 px-4 py-3">

        {/* Gestionar — icono de lista/cuenta, sin texto */}
        <button
          onClick={() => onAbono(cliente)}
          title="Gestionar cuenta"
          className="flex-1 flex items-center justify-center py-3 rounded-xl transition-all active:scale-[0.97] bg-gray-50 dark:bg-gray-800/60 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
        >
          {/* Icono "lista con cheque" — representa gestión de cuenta */}
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        </button>

        {/* Preview comprobante — icono ojo */}
        <button
          onClick={() => onPreview(cliente)}
          title="Ver comprobante antes de enviar"
          disabled={!tieneDeuda}
          className={`flex-1 flex items-center justify-center py-3 rounded-xl transition-all active:scale-[0.97] ${
            tieneDeuda
              ? "bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-indigo-500 dark:text-indigo-400"
              : "bg-gray-50 dark:bg-gray-800/40 text-gray-300 dark:text-gray-600 cursor-not-allowed"
          }`}
        >
          <EyeIcon className="w-5 h-5" />
        </button>

        {/* WhatsApp — icono oficial circular */}
        <button
          onClick={handleWhatsApp}
          disabled={!tieneDeuda || !cliente.telefono || enviando}
          title={
            !cliente.telefono
              ? "Sin teléfono registrado"
              : enviando
              ? "Generando comprobante..."
              : "Enviar por WhatsApp"
          }
          className={`w-11 h-11 flex items-center justify-center rounded-full transition-all active:scale-[0.92] shrink-0 ${
            tieneDeuda && cliente.telefono && !enviando
              ? "bg-[#E6F7EF] hover:bg-[#c8f0db] hover:shadow-md text-[#25D366]"
              : "bg-gray-100 dark:bg-gray-800/50 text-gray-300 dark:text-gray-600 cursor-not-allowed"
          }`}
        >
          {enviando ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V0a12 12 0 00-12 12h4z" />
            </svg>
          ) : (
            <WhatsAppIcon className="w-5 h-5" />
          )}
        </button>
      </div>
    </motion.div>
  );
};

/** Fila de movimiento en el historial */
const MovimientoRow: React.FC<{ mov: MovimientoFiado }> = ({ mov }) => (
  <div className="flex items-center gap-3 py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0">
    <div
      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
        mov.tipo === "fiado"
          ? "bg-red-100 dark:bg-red-900/30"
          : "bg-emerald-100 dark:bg-emerald-900/30"
      }`}
    >
      {mov.tipo === "fiado" ? (
        <ArrowDownIcon className="w-4 h-4 text-red-500 dark:text-red-400" />
      ) : (
        <ArrowUpIcon className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
      )}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
        {mov.tipo === "fiado" ? "Fiado" : "Abono"}
        {mov.nota && (
          <span className="text-gray-400 dark:text-gray-500 font-normal">
            {" "}· {mov.nota}
          </span>
        )}
      </p>
      <p className="text-xs text-gray-400 dark:text-gray-500">{formatFecha(mov.fecha)}</p>
    </div>
    <p
      className={`text-sm font-semibold ${
        mov.tipo === "fiado"
          ? "text-red-600 dark:text-red-400"
          : "text-emerald-600 dark:text-emerald-400"
      }`}
    >
      {mov.tipo === "fiado" ? "-" : "+"}
      {formatCOP(mov.valor)}
    </p>
  </div>
);

// ============================================================
// COMPONENTE — Campo "¿Qué llevó?" con micrófono (Web Speech API)
// ============================================================

/**
 * Convierte un texto dictado en una lista de ítems.
 * Separa por comas, "y", "más", puntos.
 */
const parsearDictado = (texto: string): string[] =>
  texto
    .split(/[,\.]+|\s+y\s+|\s+más\s+|\s+mas\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

const CampoVoz: React.FC<{
  nota: string;
  onCambio: (v: string) => void;
}> = ({ nota, onCambio }) => {
  const [escuchando, setEscuchando]     = useState(false);
  const [items, setItems]               = useState<string[]>(() =>
    nota ? parsearDictado(nota) : []
  );
  const [inputManual, setInputManual]   = useState("");
  const recognitionRef                  = useRef<any>(null);

  // Sincronizar items → nota (cadena separada por comas)
  useEffect(() => {
    onCambio(items.join(", "));
  }, [items]);

  const iniciarMicrofono = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Tu navegador no soporta el micrófono. Escribe los artículos manualmente.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = "es-CO";
    rec.continuous = false;
    rec.interimResults = false;
    recognitionRef.current = rec;

    rec.onstart  = () => setEscuchando(true);
    rec.onend    = () => setEscuchando(false);
    rec.onerror  = () => setEscuchando(false);

    rec.onresult = (e: any) => {
      const texto = e.results[0][0].transcript;
      const nuevos = parsearDictado(texto);
      setItems((prev) => {
        const combined = [...prev, ...nuevos];
        // Deduplicar por texto normalizado
        const seen = new Set<string>();
        return combined.filter((i) => {
          const k = i.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      });
    };

    rec.start();
  };

  const detenerMicrofono = () => {
    recognitionRef.current?.stop();
    setEscuchando(false);
  };

  const agregarManual = () => {
    const val = inputManual.trim();
    if (!val) return;
    const nuevos = parsearDictado(val);
    setItems((prev) => [...prev, ...nuevos]);
    setInputManual("");
  };

  const eliminarItem = (idx: number) =>
    setItems((prev) => prev.filter((_, i) => i !== idx));

  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 flex items-center gap-1">
        ¿Qué llevó?
        <span className="font-normal text-gray-400">(opcional)</span>
      </label>

      {/* Input manual + botón micrófono */}
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          value={inputManual}
          onChange={(e) => setInputManual(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregarManual(); }}}
          placeholder="Escribe o usa el micrófono..."
          className={`${inputCls} flex-1`}
        />
        {/* Botón micrófono */}
        <button
          type="button"
          onClick={escuchando ? detenerMicrofono : iniciarMicrofono}
          title={escuchando ? "Detener" : "Dictar artículos"}
          className={`w-11 h-11 flex items-center justify-center rounded-xl shrink-0 transition-all active:scale-[0.94] ${
            escuchando
              ? "bg-red-500 text-white animate-pulse shadow-lg shadow-red-200 dark:shadow-red-900/40"
              : "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-500 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/40"
          }`}
        >
          {escuchando ? (
            /* Ícono stop */
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="6" width="12" height="12" rx="2"/>
            </svg>
          ) : (
            /* Ícono micrófono */
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
              <path strokeLinecap="round" d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>
            </svg>
          )}
        </button>
      </div>

      {/* Indicador escuchando */}
      {escuchando && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mb-2 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800"
        >
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-xs text-red-600 dark:text-red-400 font-medium">
            Escuchando... habla claro y lento
          </span>
        </motion.div>
      )}

      {/* Lista de artículos */}
      {items.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-1"
        >
          {items.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800/60 rounded-xl"
            >
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                {idx + 1}
              </span>
              <span className="flex-1 text-sm text-gray-800 dark:text-gray-200 capitalize">
                {item}
              </span>
              <button
                type="button"
                onClick={() => eliminarItem(idx)}
                className="text-gray-300 hover:text-red-400 transition-colors"
              >
                <XMarkIcon className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
          {/* Limpiar todo */}
          <button
            type="button"
            onClick={() => setItems([])}
            className="text-xs text-gray-400 hover:text-red-400 transition-colors mt-1 pl-1"
          >
            Limpiar lista
          </button>
        </motion.div>
      )}
    </div>
  );
};

// ============================================================
// MODAL — Nuevo Fiado
// Paso 1: buscar cliente existente ─ o ─ registrar uno nuevo
// Paso 2: ingresar valor + nota
// ============================================================

interface ModalNuevoFiadoProps {
  clientes: Cliente[];
  clientePreseleccionado?: Cliente | null;
  onGuardar: (form: NuevoFiadoForm) => void;
  onCerrar: () => void;
}

/** Input reutilizable con label arriba */
const Campo: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
}> = ({ label, required, children }) => (
  <div>
    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 flex items-center gap-1">
      {label}
      {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = "w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all";

const ModalNuevoFiado: React.FC<ModalNuevoFiadoProps> = ({
  clientes,
  clientePreseleccionado,
  onGuardar,
  onCerrar,
}) => {
  // ── Paso: "buscar" | "nuevo_cliente" | "valor" ────────────
  const [paso, setPaso] = useState<"buscar" | "nuevo_cliente" | "valor">(
    clientePreseleccionado ? "valor" : "buscar"
  );

  // Paso buscar
  const [query, setQuery] = useState(clientePreseleccionado?.nombre ?? "");
  const [clienteSel, setClienteSel] = useState<Cliente | null>(clientePreseleccionado ?? null);

  // Paso nuevo cliente
  const [ncNombre,    setNcNombre]    = useState("");
  const [ncApellido,  setNcApellido]  = useState("");
  const [ncTelefono,  setNcTelefono]  = useState("");
  const [ncDireccion, setNcDireccion] = useState("");
  const [ncCedula,    setNcCedula]    = useState("");

  // Paso valor
  const [valor, setValor] = useState("");
  const [nota,  setNota]  = useState("");

  const valorRef    = useRef<HTMLInputElement>(null);
  const busquedaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (paso === "buscar") setTimeout(() => busquedaRef.current?.focus(), 120);
    if (paso === "valor")  setTimeout(() => valorRef.current?.focus(), 120);
  }, [paso]);

  const sugerencias = useMemo(() => {
    if (!query.trim() || clienteSel) return [];
    const q = query.toLowerCase();
    return clientes.filter(
      (c) => c.nombre.toLowerCase().includes(q) || c.cedula?.includes(q) || c.telefono?.includes(q)
    );
  }, [query, clientes, clienteSel]);

  // Validación paso nuevo_cliente
  const nuevoClienteValido = ncNombre.trim().length > 1 && ncApellido.trim().length > 1 && ncDireccion.trim() && ncCedula.trim().length >= 6;

  const handleGuardar = () => {
    const v = parseFloat(valor);
    if (!v || v <= 0) return;

    if (clienteSel) {
      onGuardar({ clienteId: clienteSel.id, valor: v, nota: nota || undefined });
    } else {
      onGuardar({
        clienteNuevo: {
              primer_nombre:   ncNombre.trim(),
              primer_apellido: ncApellido.trim(),
              telefono:        ncTelefono.trim(),
              direccion:       ncDireccion.trim(),
              cedula:          ncCedula.trim(),
            },
        valor: v,
        nota: nota || undefined,
      });
    }
    onCerrar();
  };

  const handleKeyValor = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleGuardar();
    if (e.key === "Escape") onCerrar();
  };

  // ── Paso BUSCAR ───────────────────────────────────────────
  const renderBuscar = () => (
    <>
      <div className="px-5 pt-5 pb-4 space-y-4">
        <div className="relative">
          <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block">
            Buscar cliente
          </label>
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              ref={busquedaRef}
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setClienteSel(null); }}
              placeholder="Nombre, cédula o celular..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
            />
          </div>

          {/* Sugerencias */}
          <AnimatePresence>
            {sugerencias.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute z-10 left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden"
              >
                {sugerencias.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { setClienteSel(c); setPaso("valor"); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/60 text-left transition-colors border-b border-gray-50 dark:border-gray-700/50 last:border-0"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${colorAvatar(c.id)}`}>
                      {initiales(c.nombre)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{c.nombre}</p>
                      <p className="text-xs text-gray-400">{c.cedula || c.telefono || "Sin datos"}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-bold ${c.saldo > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                        {formatCOP(c.saldo)}
                      </p>
                      <EstadoBadge estado={c.estado} />
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Alerta saldo pendiente al seleccionar */}
        {clienteSel && clienteSel.saldo > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800"
          >
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${colorAvatar(clienteSel.id)}`}>
              {initiales(clienteSel.nombre)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{clienteSel.nombre}</p>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Tiene saldo pendiente de <strong>{formatCOP(clienteSel.saldo)}</strong>
              </p>
            </div>
            <button onClick={() => { setClienteSel(null); setQuery(""); }} className="text-gray-400 hover:text-gray-600">
              <XMarkIcon className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </div>

      <div className="px-5 pb-5 space-y-2">
        {/* Continuar con cliente seleccionado */}
        <button
          onClick={() => clienteSel && setPaso("valor")}
          disabled={!clienteSel}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all"
        >
          <CheckIcon className="w-4 h-4" />
          Continuar con {clienteSel?.nombre.split(" ")[0] ?? "este cliente"}
        </button>

        {/* Registrar cliente nuevo */}
        <button
          onClick={() => { setNcNombre(query); setPaso("nuevo_cliente"); }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
        >
          <UserPlusIcon className="w-4 h-4" />
          Registrar cliente nuevo
        </button>
      </div>
    </>
  );

  // ── Paso NUEVO CLIENTE ────────────────────────────────────
  const renderNuevoCliente = () => (
    <>
      <div className="px-5 pt-5 pb-4 space-y-3.5 overflow-y-auto max-h-[60vh]">
        <p className="text-xs text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 rounded-lg px-3 py-2 border border-blue-100 dark:border-blue-800">
          Complete los datos del nuevo cliente para registrar el fiado.
        </p>

        <Campo label="Primer nombre" required>
          <input
            autoFocus
            type="text"
            value={ncNombre}
            onChange={(e) => setNcNombre(e.target.value)}
            placeholder="Ej: Juan Carlos"
            className={inputCls}
          />
        </Campo>

        <Campo label="Primer apellido" required>
          <input
            type="text"
            value={ncApellido}
            onChange={(e) => setNcApellido(e.target.value)}
            placeholder="Ej: Pérez García"
            className={inputCls}
          />
        </Campo>

        <Campo label="Celular (WhatsApp)">
          <input
            type="tel"
            inputMode="numeric"
            value={ncTelefono}
            onChange={(e) => setNcTelefono(e.target.value)}
            placeholder="Ej: 3001234567"
            maxLength={10}
            className={inputCls}
          />
        </Campo>

        <Campo label="Dirección" required>
          <input
            type="text"
            value={ncDireccion}
            onChange={(e) => setNcDireccion(e.target.value)}
            placeholder="Ej: Cra 5 #12-34, Barrio Centro"
            className={inputCls}
          />
        </Campo>

        <Campo label="Número de cédula" required>
          <input
            type="text"
            inputMode="numeric"
            value={ncCedula}
            onChange={(e) => setNcCedula(e.target.value)}
            placeholder="Ej: 1001234567"
            maxLength={12}
            className={inputCls}
          />
        </Campo>
      </div>

      <div className="px-5 pb-5">
        <button
          onClick={() => nuevoClienteValido && setPaso("valor")}
          disabled={!nuevoClienteValido}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all"
        >
          <CheckIcon className="w-4 h-4" />
          Continuar — ingresar valor
        </button>
      </div>
    </>
  );

  // ── Paso VALOR ────────────────────────────────────────────
  const renderValor = () => {
    const nombreMostrar = clienteSel?.nombre ?? ncNombre;
    const saldoPrevio   = clienteSel?.saldo ?? 0;

    return (
      <>
        <div className="px-5 pt-5 pb-4 space-y-4" onKeyDown={handleKeyValor}>
          {/* Chip cliente seleccionado */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${clienteSel ? colorAvatar(clienteSel.id) : "bg-blue-100 text-blue-700"}`}>
              {initiales(nombreMostrar)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{nombreMostrar}</p>
              {saldoPrevio > 0 && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Saldo anterior: {formatCOP(saldoPrevio)}
                </p>
              )}
            </div>
            <button
              onClick={() => setPaso(clienteSel ? "buscar" : "nuevo_cliente")}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Input valor grande */}
          <Campo label="¿Cuánto le fía?" required>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-300 dark:text-gray-600">
                $
              </span>
              <input
                ref={valorRef}
                type="number"
                inputMode="numeric"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="0"
                className="w-full pl-10 pr-4 py-4 text-3xl font-bold rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-200 dark:placeholder-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
              />
            </div>
          </Campo>

          {/* ── ¿Qué llevó? con micrófono y lista de compras ── */}
          <CampoVoz nota={nota} onCambio={setNota} />
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={handleGuardar}
            disabled={!valor || parseFloat(valor) <= 0}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed text-white font-semibold text-base transition-all"
          >
            <CheckIcon className="w-5 h-5" />
            Guardar fiado
          </button>
          <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-2">
            Enter para guardar · Esc para cancelar
          </p>
        </div>
      </>
    );
  };

  // ── Títulos por paso ──────────────────────────────────────
  const titulos = {
    buscar:       { icon: <MagnifyingGlassIcon className="w-4 h-4 text-blue-500" />, text: "Nuevo Fiado" },
    nuevo_cliente:{ icon: <UserPlusIcon className="w-4 h-4 text-blue-500" />,        text: "Registrar cliente" },
    valor:        { icon: <CurrencyDollarIcon className="w-4 h-4 text-blue-500" />,  text: "Valor del fiado" },
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:pb-0"
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.97 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Header con indicador de paso */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            {titulos[paso].icon}
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {titulos[paso].text}
            </h2>
            {/* Indicador de paso */}
            <div className="flex items-center gap-1 ml-2">
              {(["buscar","nuevo_cliente","valor"] as const).filter(p =>
                paso === "nuevo_cliente" ? true : p !== "nuevo_cliente"
              ).map((p, i) => {
                const steps = paso === "nuevo_cliente" ? ["buscar","nuevo_cliente","valor"] : ["buscar","valor"];
                const currentIdx = steps.indexOf(paso);
                const thisIdx    = steps.indexOf(p);
                return (
                  <div
                    key={p}
                    className={`h-1.5 rounded-full transition-all ${
                      thisIdx <= currentIdx
                        ? "bg-blue-500 w-4"
                        : "bg-gray-200 dark:bg-gray-700 w-2"
                    }`}
                  />
                );
              })}
            </div>
          </div>
          <button
            onClick={paso !== "buscar" ? () => setPaso(paso === "valor" && !clienteSel ? "nuevo_cliente" : "buscar") : onCerrar}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-400"
          >
            {paso !== "buscar" ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M19 12H5M12 5l-7 7 7 7" />
              </svg>
            ) : (
              <XMarkIcon className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Contenido según paso */}
        <AnimatePresence mode="wait">
          <motion.div
            key={paso}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.15 }}
          >
            {paso === "buscar"        && renderBuscar()}
            {paso === "nuevo_cliente" && renderNuevoCliente()}
            {paso === "valor"         && renderValor()}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};

// ============================================================
// SHEET DE ACCIONES — Abonar / Fiar más / Eliminar
// Se abre desde el botón "Abonar" de la card
// ============================================================

interface SheetAccionesProps {
  cliente: Cliente;
  onAbono:    (clienteId: number, form: AbonoForm) => void;
  onFiarMas:  (cliente: Cliente) => void;
  onEliminar: (clienteId: number) => void;
  onCerrar:   () => void;
}

const SheetAcciones: React.FC<SheetAccionesProps> = ({
  cliente, onAbono, onFiarMas, onEliminar, onCerrar,
}) => {
  // vista interna: "menu" | "abono" | "confirmar_eliminar"
  const [vista, setVista] = useState<"menu" | "abono" | "confirmar_eliminar">("menu");
  const [valor, setValor] = useState("");
  const valorRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (vista === "abono") setTimeout(() => valorRef.current?.focus(), 120);
  }, [vista]);

  const handleAbono = () => {
    const v = parseFloat(valor);
    if (!v || v <= 0) return;
    onAbono(cliente.id, { valor: v });
    onCerrar();
  };

  const Overlay = ({ children }: { children: React.ReactNode }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0,  opacity: 1 }}
        exit={{   y: 80, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="w-full max-w-md bg-white dark:bg-gray-900 rounded-t-3xl shadow-2xl overflow-hidden pb-safe"
      >
        {/* Tirador visual */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-200 dark:bg-gray-700" />
        </div>
        {children}
      </motion.div>
    </motion.div>
  );

  // ── MENÚ PRINCIPAL ────────────────────────────────────────
  if (vista === "menu") return (
    <Overlay>
      {/* Cabecera cliente */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${colorAvatar(cliente.id)}`}>
          {initiales(cliente.nombre)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{cliente.nombre}</p>
          <p className={`text-xs font-medium ${cliente.saldo > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
            Saldo: {formatCOP(cliente.saldo)}
          </p>
        </div>
        <button onClick={onCerrar} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400">
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Opciones */}
      <div className="px-4 py-3 space-y-2">
        {/* Registrar abono */}
        <button
          onClick={() => setVista("abono")}
          disabled={cliente.saldo === 0}
          className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all active:scale-[0.98] text-left ${
            cliente.saldo > 0
              ? "bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
              : "bg-gray-50 dark:bg-gray-800/40 opacity-40 cursor-not-allowed"
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
            <ArrowUpIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Registrar abono</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">El cliente pagó algo</p>
          </div>
        </button>

        {/* Fiar más */}
        <button
          onClick={() => { onCerrar(); onFiarMas(cliente); }}
          className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-all active:scale-[0.98] text-left"
        >
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
            <CurrencyDollarIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Fiar más</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Agregar nueva deuda a la cuenta</p>
          </div>
        </button>

        {/* Eliminar cliente */}
        <button
          onClick={() => setVista("confirmar_eliminar")}
          className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl hover:bg-red-50 dark:hover:bg-red-900/10 transition-all active:scale-[0.98] text-left"
        >
          <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M3 6h18M19 6l-1 14H6L5 6M10 6V4h4v2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">Eliminar cliente</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Borrar registro y todo su historial</p>
          </div>
        </button>
      </div>
      <div className="h-6" />
    </Overlay>
  );

  // ── FORMULARIO ABONO ──────────────────────────────────────
  if (vista === "abono") return (
    <Overlay>
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
        <button onClick={() => setVista("menu")} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Registrar abono</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Saldo actual: <span className="font-semibold text-amber-600">{formatCOP(cliente.saldo)}</span>
          </p>
        </div>
      </div>
      <div className="p-5" onKeyDown={(e) => { if (e.key === "Enter") handleAbono(); }}>
        <div className="relative mb-4">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-300 dark:text-gray-600">$</span>
          <input
            ref={valorRef}
            type="number"
            inputMode="numeric"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="0"
            className="w-full pl-10 pr-4 py-4 text-3xl font-bold rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-200 dark:placeholder-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all"
          />
        </div>
        <button
          onClick={handleAbono}
          disabled={!valor || parseFloat(valor) <= 0}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-40 text-white font-semibold text-base transition-all"
        >
          <CheckIcon className="w-5 h-5" />
          Confirmar abono
        </button>
      </div>
      <div className="h-4" />
    </Overlay>
  );

  // ── CONFIRMAR ELIMINAR ────────────────────────────────────
  return (
    <Overlay>
      <div className="px-5 py-6 text-center">
        <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M3 6h18M19 6l-1 14H6L5 6M10 6V4h4v2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 mb-1">
          ¿Eliminar a {cliente.nombre.split(" ")[0]}?
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Se borrará su registro y todo el historial de fiados. Esta acción no se puede deshacer.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setVista("menu")}
            className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={() => { onEliminar(cliente.id); onCerrar(); }}
            className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.98] text-sm font-semibold text-white transition-all"
          >
            Sí, eliminar
          </button>
        </div>
      </div>
      <div className="h-4" />
    </Overlay>
  );
};

// Mantener ModalAbono como alias para compatibilidad interna
const ModalAbono = SheetAcciones;

// ============================================================
// PANEL DETALLE CLIENTE
// ============================================================

interface PanelDetalleClienteProps {
  cliente: Cliente;
  onFiarMas: () => void;
  onAbonar: () => void;
  onCerrar: () => void;
}

const PanelDetalleCliente: React.FC<PanelDetalleClienteProps> = ({
  cliente,
  onFiarMas,
  onAbonar,
  onCerrar,
}) => {
  const whatsappLink = useMemo(() => {
    if (!cliente.telefono) return null;
    const msg = encodeURIComponent(
      `Hola ${cliente.nombre.split(" ")[0]}, tienes un saldo pendiente de ${formatCOP(cliente.saldo)} en la tienda. ¡Gracias!`
    );
    return `https://wa.me/57${cliente.telefono}?text=${msg}`;
  }, [cliente]);

  return (
    <motion.div
      key={cliente.id}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.2 }}
      className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
    >
      {/* Header cliente */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-base font-semibold ${colorAvatar(cliente.id)}`}>
              {initiales(cliente.nombre)}
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {cliente.nombre}
              </h3>
              <EstadoBadge estado={cliente.estado} />
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-colors"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Saldo destacado */}
        <div className={`rounded-xl p-4 ${
          cliente.saldo === 0
            ? "bg-emerald-50 dark:bg-emerald-900/20"
            : cliente.estado === "atrasado"
            ? "bg-red-50 dark:bg-red-900/20"
            : "bg-amber-50 dark:bg-amber-900/20"
        }`}>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            Saldo total
          </p>
          <p className={`text-3xl font-bold ${
            cliente.saldo === 0
              ? "text-emerald-700 dark:text-emerald-300"
              : cliente.estado === "atrasado"
              ? "text-red-700 dark:text-red-300"
              : "text-amber-700 dark:text-amber-300"
          }`}>
            {formatCOP(cliente.saldo)}
          </p>
        </div>
      </div>

      {/* Acciones */}
      <div className="grid grid-cols-3 gap-2 px-5 pb-4">
        <button
          onClick={onAbonar}
          className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.97] text-white font-semibold text-xs transition-all"
        >
          <ArrowUpIcon className="w-5 h-5" />
          Abonar
        </button>
        <button
          onClick={onFiarMas}
          className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.97] text-white font-semibold text-xs transition-all"
        >
          <CurrencyDollarIcon className="w-5 h-5" />
          Fiar más
        </button>
        {whatsappLink ? (
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-[#25D366] hover:bg-[#1fbd5a] active:scale-[0.97] text-white font-semibold text-xs transition-all"
          >
            <ChatBubbleLeftEllipsisIcon className="w-5 h-5" />
            WhatsApp
          </a>
        ) : (
          <button
            disabled
            className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-400 text-xs font-semibold cursor-not-allowed"
            title="Sin teléfono registrado"
          >
            <ChatBubbleLeftEllipsisIcon className="w-5 h-5" />
            WhatsApp
          </button>
        )}
      </div>

      {/* Historial */}
      <div className="border-t border-gray-100 dark:border-gray-800 px-5 py-4">
        <div className="flex items-center gap-2 mb-3">
          <ClockIcon className="w-4 h-4 text-gray-400" />
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            Historial
          </p>
        </div>
        <div className="space-y-0 max-h-52 overflow-y-auto pr-1">
          {cliente.movimientos.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">Sin movimientos</p>
          ) : (
            [...cliente.movimientos]
              .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
              .map((mov) => <MovimientoRow key={mov.id} mov={mov} />)
          )}
        </div>
      </div>
    </motion.div>
  );
};

// ============================================================
// COMPONENTE PRINCIPAL — SearchFiadosPage
// ============================================================

const SearchFiadosPage: React.FC = () => {
  const [clientes, setClientes]       = useState<Cliente[]>([]);
  const [cargando, setCargando]       = useState(false);
  const [busqueda, setBusqueda]       = useState("");
  const [clienteActivo, setClienteActivo] = useState<Cliente | null>(null);
  const [modal, setModal]             = useState<null | "nuevo_fiado" | "acciones" | "preview">(null);
  const [clienteParaModal, setClienteParaModal] = useState<Cliente | null>(null);
  const busquedaRef = useRef<HTMLInputElement>(null);

  // ── Carga cuentas desde el backend ───────────────────────
  const cargarCuentas = useCallback(async (q?: string) => {
    try {
      setCargando(true);
      const res = await FiadosCuentasApi(q);
      const data: CuentaFiadoResponse[] = res.data?.data ?? [];
      setClientes(data.map(adaptarCuenta));
    } catch (err) {
      console.error("Error cargando cuentas:", err);
    } finally {
      setCargando(false);
    }
  }, []);

  // ── Carga historial de movimientos de una cuenta ──────────
  const cargarHistorial = useCallback(async (idCuenta: number) => {
    try {
      const res = await GetHistorialCuentaApi(idCuenta);
      const movs: MovimientoFiadoResponse[] = res.data?.data ?? [];
      const movimientosAdaptados = movs.map(adaptarMovimiento);
      setClientes(prev =>
        prev.map(c => c.id === idCuenta ? { ...c, movimientos: movimientosAdaptados } : c)
      );
      setClienteActivo(prev =>
        prev?.id === idCuenta ? { ...prev, movimientos: movimientosAdaptados } : prev
      );
    } catch (err) {
      console.error("Error cargando historial:", err);
    }
  }, []);

  // ── Autofocus + carga inicial ─────────────────────────────
  useEffect(() => {
    busquedaRef.current?.focus();
    cargarCuentas();
  }, [cargarCuentas]);

  // ── Buscador: debounce 400ms → llama al backend ───────────
  useEffect(() => {
    const t = setTimeout(() => cargarCuentas(busqueda.trim() || undefined), 400);
    return () => clearTimeout(t);
  }, [busqueda, cargarCuentas]);

  // ── Seleccionar cliente y cargar su historial ─────────────
  const seleccionarCliente = useCallback((c: Cliente) => {
    setClienteActivo(c);
    cargarHistorial(c.id);
  }, [cargarHistorial]);

  // Los clientes ya vienen filtrados del backend
  const clientesFiltrados = clientes;

  const stats = useMemo(() => ({
    totalDeuda: clientes.reduce((s, c) => s + c.saldo, 0),
    conDeuda:   clientes.filter(c => c.saldo > 0).length,
    atrasados:  clientes.filter(c => c.estado === "atrasado").length,
  }), [clientes]);

  // Handlers de acciones
  const handleGuardarFiado = useCallback(async (form: NuevoFiadoForm) => {
    try {
      const payload: RegistrarFiadoRequest = form.clienteId
        ? {
            id_cuenta:      form.clienteId,
            id_comprobante: ID_COMP_FIADO,
            valor:          form.valor,
            observaciones:  form.nota ?? "",
          }
        : {
            nombre_cliente:  form.clienteNuevo!.primer_nombre,
            apellido_cliente: form.clienteNuevo!.primer_apellido,
            cedula:           form.clienteNuevo!.cedula,
            telefono:         form.clienteNuevo!.telefono,
            direccion:        form.clienteNuevo!.direccion,
            id_comprobante:   ID_COMP_FIADO,
            valor:            form.valor,
            observaciones:    form.nota ?? "",
          };

      await RegisterFiadoApi(payload);
      await cargarCuentas(busqueda.trim() || undefined);
      if (form.clienteId) await cargarHistorial(form.clienteId);
    } catch (err: any) {
      throw new Error(err?.response?.data?.error ?? "Error al registrar el fiado");
    }
  }, [busqueda, cargarCuentas, cargarHistorial]);

  const handleGuardarAbono = useCallback(async (clienteId: number, form: AbonoForm) => {
    try {
      const payload: RegistrarAbonoRequest = {
        id_cuenta:      clienteId,
        id_comprobante: ID_COMP_ABONO,
        valor:          form.valor,
      };
      await RegisterAbonoApi(payload);
      await cargarCuentas(busqueda.trim() || undefined);
      await cargarHistorial(clienteId);
    } catch (err: any) {
      throw new Error(err?.response?.data?.error ?? "Error al registrar el abono");
    }
  }, [busqueda, cargarCuentas, cargarHistorial]);

  // Soft-delete local hasta que se exponga DELETE /fiados/cuentas/:id en routes.go
  const handleEliminarCliente = useCallback((clienteId: number) => {
    setClientes(prev => prev.filter(c => c.id !== clienteId));
    if (clienteActivo?.id === clienteId) setClienteActivo(null);
  }, [clienteActivo]);

  const abrirFiarMas = (cliente: Cliente) => {
    setClienteParaModal(cliente);
    setModal("nuevo_fiado");
  };

  const abrirAcciones = (cliente: Cliente) => {
    setClienteParaModal(cliente);
    setModal("acciones");
  };

  return (
    <>
      {/* MODALES */}
      <AnimatePresence>
        {modal === "nuevo_fiado" && (
          <ModalNuevoFiado
            clientes={clientes}
            clientePreseleccionado={clienteParaModal}
            onGuardar={handleGuardarFiado}
            onCerrar={() => { setModal(null); setClienteParaModal(null);(''); }}
          />
        )}
        {modal === "acciones" && clienteParaModal && (
          <SheetAcciones
            cliente={clienteParaModal}
            onAbono={handleGuardarAbono}
            onFiarMas={(c) => { setModal(null); setTimeout(() => abrirFiarMas(c), 50); }}
            onEliminar={handleEliminarCliente}
            onCerrar={() => { setModal(null); setClienteParaModal(null); }}
          />
        )}
        {modal === "preview" && clienteParaModal && (
          <ModalPreviewComprobante
            cliente={clienteParaModal}
            onEnviar={() => {}}
            onCerrar={() => { setModal(null); setClienteParaModal(null); }}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-3xl mx-auto space-y-5 p-4 sm:p-6"
      >
        {/* ── Header ── */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Fiados
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {cargando ? "Cargando..." : `Cuaderno digital · ${clientes.length} clientes`}
            </p>
          </div>
          <button
            onClick={() => { setClienteParaModal(null); setModal("nuevo_fiado"); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.97] text-white font-semibold text-sm shadow-sm transition-all"
          >
            <PlusIcon className="w-4 h-4" />
            Nuevo fiado
          </button>
        </div>

        {/* ── Stats rápidos ── */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total deuda", value: formatCOP(stats.totalDeuda), color: "text-gray-900 dark:text-gray-100" },
            { label: "Con deuda", value: `${stats.conDeuda}`, color: "text-amber-600 dark:text-amber-400" },
            { label: "Atrasados", value: `${stats.atrasados}`, color: "text-red-600 dark:text-red-400" },
          ].map((s) => (
            <div key={s.label} className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{s.label}</p>
              <p className={`text-base font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* ── Buscador ── */}
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
          <input
            ref={busquedaRef}
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar cliente por nombre o número..."
            className="w-full pl-11 pr-10 py-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-sm transition-all"
          />
          {busqueda && (
            <button
              onClick={() => setBusqueda("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* ── Layout: lista + detalle ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
          {/* Lista clientes */}
          <div className={`space-y-3 ${clienteActivo ? "lg:col-span-2" : "lg:col-span-5"}`}>
            <AnimatePresence mode="popLayout">
              {clientesFiltrados.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="py-12 text-center"
                >
                  <UserCircleIcon className="w-12 h-12 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
                  <p className="text-sm text-gray-400">
                    {busqueda ? `Sin resultados para "${busqueda}"` : "No hay clientes registrados"}
                  </p>
                </motion.div>
              ) : (
                clientesFiltrados.map((cliente) => (
                  <ClienteCard
                    key={cliente.id}
                    cliente={cliente}
                    onClick={seleccionarCliente}
                    onAbono={(c) => abrirAcciones(c)}
                    onWhatsApp={generarYEnviarWhatsApp}
                    onPreview={(c) => { setClienteParaModal(c); setModal("preview"); }}
                    isSelected={clienteActivo?.id === cliente.id}
                  />
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Panel detalle */}
          <AnimatePresence mode="wait">
            {clienteActivo && (
              <motion.div
                key={clienteActivo.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="lg:col-span-3"
              >
                <PanelDetalleCliente
                  cliente={clienteActivo}
                  onFiarMas={() => abrirFiarMas(clienteActivo)}
                  onAbonar={() => abrirAcciones(clienteActivo)}
                  onCerrar={() => setClienteActivo(null)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </>
  );
};

export default SearchFiadosPage;

// ============================================================
// RUTAS — para integrar en el sistema Prismar
// ============================================================
// import { Route } from "react-router-dom";
// import SearchFiadosPage from "./pages/SearchFiadosPage";
//
// export const FiadosRoutes = () => (
//   <Route path="/fiados" element={<SearchFiadosPage />} />
// );